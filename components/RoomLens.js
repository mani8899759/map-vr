"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { bakeDemoRoom } from "../lib/demoRoom";
import { bakeSpot, pickDoor, toggleDoorAt, stepDoors } from "../lib/houseBake";
import { PLAN } from "../lib/plans/revisedGround";

const DEG = Math.PI / 180;

// Device orientation (alpha/beta/gamma) -> camera quaternion (W3C convention)
const zee = new THREE.Vector3(0, 0, 1);
const euler = new THREE.Euler();
const q0 = new THREE.Quaternion();
const q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
function orientationToQuaternion(q, alpha, beta, gamma, orient) {
  euler.set(beta, alpha, -gamma, "YXZ");
  q.setFromEuler(euler);
  q.multiply(q1);
  q.multiply(q0.setFromAxisAngle(zee, -orient));
}

// Each design source says where its "front" is, so Lock and the hint line up.
// Demo cube: front is -Z (no offset). Equirect image: its centre column is +X, so +90°.
const BASE_YAW = { demo: 0, pano: Math.PI / 2, house: 0 };

export default function RoomLens() {
  const videoRef = useRef(null);
  const mountRef = useRef(null);
  const three = useRef({});
  const input = useRef({ orientation: null, gyro: false, locked: false, yawOffset: 0, lon: 0, lat: 0, base: 0 });

  const [started, setStarted] = useState(false);
  const [locked, setLocked] = useState(false);
  const [gyro, setGyro] = useState(false);
  const [camError, setCamError] = useState("");
  const [opacity, setOpacity] = useState(100);
  const [split, setSplit] = useState(false);
  const [splitPos, setSplitPos] = useState(50);
  const [fov, setFov] = useState(60);
  const [source, setSource] = useState("Demo living room");
  const [panel, setPanel] = useState(false);
  const [busy, setBusy] = useState("Preparing the room…");
  const [picker, setPicker] = useState(false);
  const [spot, setSpot] = useState(null);
  const [doorMsg, setDoorMsg] = useState("");
  const [real, setReal] = useState(null); // { before, after, loading, error, show }
  const doorAnim = useRef(false);

  // ---- Three.js setup ----
  useEffect(() => {
    const mount = mountRef.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 1000);

    const resize = () => {
      const w = mount.clientWidth, h = mount.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    const target = new THREE.Quaternion();
    const yawEuler = new THREE.Euler();
    let last = performance.now();

    renderer.setAnimationLoop(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = input.current;
      if (s.gyro && s.orientation) {
        const { alpha, beta, gamma } = s.orientation;
        const orient = ((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) * DEG;
        orientationToQuaternion(target, alpha * DEG, beta * DEG, gamma * DEG, orient);
        // Smooth out sensor jitter (frame-rate independent)
        camera.quaternion.slerp(target, 1 - Math.exp(-dt * 18));
        if (!s.locked) {
          yawEuler.setFromQuaternion(camera.quaternion, "YXZ");
          s.yawOffset = yawEuler.y;
        }
      } else {
        target.setFromEuler(new THREE.Euler(s.lat, s.lon, 0, "YXZ"));
        camera.quaternion.slerp(target, 1 - Math.exp(-dt * 14));
      }
      scene.backgroundRotation.set(0, s.base + s.yawOffset, 0);
      renderer.render(scene, camera);
    });

    three.current = { renderer, scene, camera };
    if (location.search.includes("debug")) window.__lens = input.current;

    // Bake the demo room after first paint so the page appears instantly.
    const t = setTimeout(() => {
      const tex = bakeDemoRoom(renderer);
      setDesign(tex, "demo");
      setBusy("");
    }, 50);

    return () => {
      clearTimeout(t);
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const { camera } = three.current;
    if (!camera) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }, [fov]);

  function setDesign(texture, kind, baseYaw = BASE_YAW[kind]) {
    const { scene, renderer } = three.current;
    const old = scene.background;
    scene.background = texture;
    input.current.base = baseYaw;
    // Photos are shown exactly as rendered; 3D rooms get filmic tone mapping.
    renderer.toneMapping = kind === "pano" ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = kind === "pano" ? 1 : kind === "house" ? 0.85 : 1.05;
    if (old && old !== texture) old.dispose();
  }

  // ---- Start: camera + motion permission (must run from a tap on iOS) ----
  async function start() {
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      try { await DeviceOrientationEvent.requestPermission(); } catch (e) { /* denied: drag mode */ }
    }
    window.addEventListener("deviceorientation", (e) => {
      if (e.alpha == null) return;
      input.current.orientation = { alpha: e.alpha, beta: e.beta, gamma: e.gamma };
      if (!input.current.gyro) { input.current.gyro = true; setGyro(true); }
    });

    setStarted(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    } catch (e) {
      setCamError("Camera not available. Open this page over HTTPS and allow camera access.");
    }
  }

  // ---- Alignment ----
  function toggleLock() {
    const s = input.current;
    s.locked = !s.locked;
    setLocked(s.locked);
  }
  function nudge(deg) {
    const s = input.current;
    if (s.gyro && !s.locked) { s.locked = true; setLocked(true); }
    s.yawOffset += deg * DEG;
  }

  // Drag: fine-tune yaw (gyro mode), look around (no gyro), or move the split line
  const drag = useRef(null);
  function onPointerDown(e) { drag.current = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false }; }
  function onPointerMove(e) {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y;
    drag.current.x = e.clientX; drag.current.y = e.clientY;
    if (Math.hypot(e.clientX - drag.current.sx, e.clientY - drag.current.sy) > 10) drag.current.moved = true;
    const s = input.current;
    if (split) { setSplitPos((p) => Math.min(100, Math.max(0, p + (dx / window.innerWidth) * 100))); return; }
    if (s.gyro) {
      if (s.locked) s.yawOffset += dx * 0.0015;
    } else {
      s.lon += dx * 0.004;
      s.lat = Math.max(-1.4, Math.min(1.4, s.lat + dy * 0.004));
    }
  }
  function onPointerUp(e) {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved && e.type === "pointerup" && spot && !split) tapDoor(e.clientX, e.clientY);
  }

  // ---- Tap a door to open / close it ----
  function tapDoor(cx, cy) {
    if (doorAnim.current) return;
    const { renderer, camera } = three.current;
    const r = mountRef.current.getBoundingClientRect();
    const ndc = new THREE.Vector3(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1, 0.5);
    const dir = ndc.unproject(camera).sub(camera.position).normalize();
    // undo the background rotation to get the direction inside the house model
    const s = input.current;
    dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), -(s.base + s.yawOffset));
    const door = pickDoor(renderer, PLAN, spot, dir);
    if (!door) { flash("Tap on a door to open it"); return; }
    const opening = toggleDoorAt(PLAN, spot, door);
    setDoorMsg(`${door.name} · ${opening ? "opening" : "closing"}`);
    doorAnim.current = true;
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.25, (now - last) / 1000); // time-based: same speed on slow and fast phones
      last = now;
      const moving = stepDoors(dt);
      if (moving) {
        setDesign(bakeSpot(renderer, PLAN, spot, { size: 512, shadows: false }), "house", s.base);
        requestAnimationFrame(frame);
      } else {
        stepDoors(10); // settle exactly open / closed
        setDesign(bakeSpot(renderer, PLAN, spot), "house", s.base);
        doorAnim.current = false;
        setDoorMsg(`${door.name} · ${opening ? "open" : "closed"}`);
        setTimeout(() => setDoorMsg(""), 1500);
      }
    };
    requestAnimationFrame(frame);
  }
  // ---- "Real photo": Gemini redraws the current view photo-realistically ----
  async function makeReal() {
    const { renderer, scene, camera } = three.current;
    renderer.render(scene, camera); // draw now so the canvas can be read
    const src = renderer.domElement;
    const scale = Math.min(1, 1536 / Math.max(src.width, src.height));
    const c = document.createElement("canvas");
    c.width = Math.round(src.width * scale); c.height = Math.round(src.height * scale);
    c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
    const before = c.toDataURL("image/jpeg", 0.88);
    setReal({ before, after: null, loading: true, error: "", show: "after" });
    try {
      const res = await fetch("/api/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: before, room: spot ? spot.room : source }),
      });
      const data = await res.json();
      if (!res.ok || !data.image) throw new Error(data.error || "Could not create the photo");
      setReal((r) => r && { ...r, after: data.image, loading: false });
    } catch (e) {
      setReal((r) => r && { ...r, loading: false, error: e.message });
    }
  }

  const flashT = useRef(0);
  function flash(msg) {
    setDoorMsg(msg);
    clearTimeout(flashT.current);
    flashT.current = setTimeout(() => setDoorMsg(""), 1400);
  }

  // ---- Load a full-resolution 360° render from the device ----
  async function loadPano(file) {
    if (!file) return;
    setSpot(null);
    setPanel(false);
    setBusy("Loading render in full quality…");
    try {
      const { renderer } = three.current;
      const max = Math.min(renderer.capabilities.maxTextureSize, 16384);
      let bmp = await createImageBitmap(file, { imageOrientation: "flipY" });
      if (bmp.width > max) {
        // Keep as much detail as this device's GPU allows
        const w = max, h = Math.round((bmp.height * max) / bmp.width);
        bmp = await createImageBitmap(file, { imageOrientation: "flipY", resizeWidth: w, resizeHeight: h, resizeQuality: "high" });
      }
      const tex = new THREE.Texture(bmp);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      tex.needsUpdate = true;
      setDesign(tex, "pano");
      setSource(`${file.name} · ${bmp.width}×${bmp.height}`);
    } catch (e) {
      setCamError("Could not open that image. Use a 2:1 equirectangular JPG or PNG.");
    }
    setBusy("");
  }
  // ---- Ground floor plan: stand in a room, see it finished ----
  function chooseSpot(sp) {
    setPicker(false);
    setPanel(false);
    setBusy(`Preparing ${sp.room}…`);
    setTimeout(() => {
      const tex = bakeSpot(three.current.renderer, PLAN, sp);
      // the direction the spot faces becomes "straight ahead" until you Lock
      setDesign(tex, "house", (sp.heading || 0) * DEG);
      setSpot(sp);
      setSource(`Ground floor · ${sp.room}`);
      input.current.locked = false;
      setLocked(false);
      setBusy("");
    }, 30);
  }

  function showDemo() {
    setSpot(null);
    setPanel(false);
    setBusy("Preparing the room…");
    setTimeout(() => {
      setDesign(bakeDemoRoom(three.current.renderer), "demo");
      setSource("Demo living room");
      setBusy("");
    }, 30);
  }

  const canvasStyle = split
    ? { opacity: 1, clipPath: `inset(0 0 0 ${splitPos}%)` }
    : { opacity: opacity / 100 };

  return (
    <div className="lens">
      <video ref={videoRef} className="lens-video" playsInline muted autoPlay />
      <div ref={mountRef} className="lens-canvas" style={canvasStyle} />
      {split && (
        <div className="split-line" style={{ left: `${splitPos}%` }}>
          <span>Now ◂ ▸ Finished</span>
        </div>
      )}

      <div
        className="lens-touch"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <header className="lens-top">
        <Link href="/" className="chip" aria-label="Back">←</Link>
        <span className="chip title">{source}</span>
        <button className="chip" onClick={() => setPanel((p) => !p)}>Design ▾</button>
      </header>

      {panel && (
        <div className="sheet">
          <label className="btn">
            Load 360° render
            <input type="file" accept="image/*" hidden onChange={(e) => loadPano(e.target.files[0])} />
          </label>
          <button className="btn primary" onClick={() => { setPanel(false); setPicker(true); }}>Ground floor plan · pick room</button>
          <button className="btn" onClick={showDemo}>Demo living room</button>
          <p className="muted">Best: a 2:1 equirectangular JPG (6K–8K) exported from Enscape, D5, Lumion or V-Ray, taken at the standing spot about 1.5 m high.</p>
        </div>
      )}

      {picker && (
        <div className="overlay picker">
          <div className="card wide">
            <div className="picker-head">
              <div>
                <p className="eyebrow">{PLAN.name}</p>
                <h2>Which room are you in?</h2>
              </div>
              <button className="chip" onClick={() => setPicker(false)}>✕</button>
            </div>
            <div className="plan">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={PLAN.map} alt="Ground floor plan" />
              {PLAN.spots.map((sp, i) => {
                const m = PLAN.mapPoint(sp.x, sp.z);
                return (
                  <button key={sp.id} className={`pin ${spot?.id === sp.id ? "on" : ""}`}
                    style={{ left: `${m.px * 100}%`, top: `${m.py * 100}%` }}
                    onClick={() => chooseSpot(sp)} aria-label={sp.room}>{i + 1}</button>
                );
              })}
            </div>
            <div className="room-list">
              {PLAN.spots.map((sp, i) => (
                <button key={sp.id} className={`btn ${spot?.id === sp.id ? "primary" : ""}`} onClick={() => chooseSpot(sp)}>
                  <span className="num">{i + 1}</span>{sp.room}
                </button>
              ))}
            </div>
            <p className="muted">Stand at the numbered spot in that room, face the direction shown, then tap Lock.</p>
          </div>
        </div>
      )}

      {real && (
        <div className="overlay real">
          <div className="real-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={real.show === "after" && real.after ? real.after : real.before} alt="Room view" />
            {real.loading && <div className="busy"><div className="spinner" />Creating a real photo of this view… (10–30 s)</div>}
            {real.error && <div className="hint warn" style={{ position: "absolute", bottom: 16, top: "auto" }}>{real.error}</div>}
          </div>
          <div className="row">
            {real.after && (
              <button className="btn" onClick={() => setReal((r) => ({ ...r, show: r.show === "after" ? "before" : "after" }))}>
                {real.show === "after" ? "Show 3D view" : "Show real photo"}
              </button>
            )}
            {real.after && <a className="btn" href={real.after} download={`${(spot?.room || "room").replace(/[^a-z0-9]+/gi, "-")}-real.png`}>Save</a>}
            {!real.loading && <button className="btn" onClick={makeReal}>Try again</button>}
            <button className="btn primary" onClick={() => setReal(null)}>Close</button>
          </div>
        </div>
      )}

      {busy && <div className="busy"><div className="spinner" />{busy}</div>}

      {!started && (
        <div className="overlay">
          <div className="card">
            <p className="eyebrow">Room Lens</p>
            <h2>Stand on the spot, then tap Start</h2>
            <p className="muted">Allow camera and motion access when asked.</p>
            <button className="btn primary big" onClick={start}>Start</button>
          </div>
        </div>
      )}

      {started && gyro && !locked && !busy && (
        <div className="hint">Face {spot ? spot.face : "the reference wall (demo: TV wall)"}, then tap <b>Lock</b></div>
      )}
      {started && !gyro && !busy && !spot && <div className="hint">No motion sensor: drag to look around</div>}
      {started && spot && (locked || !gyro) && !busy && !doorMsg && <div className="hint">Tap any door to open or close it</div>}
      {doorMsg && <div className="hint door">{doorMsg}</div>}
      {camError && <div className="hint warn">{camError}</div>}

      {started && (
        <footer className="lens-bottom">
          <div className="dock">
            <div className="row">
              {gyro && (
                <button className={`btn ${locked ? "" : "primary"}`} onClick={toggleLock}>
                  {locked ? "Unlock" : "Lock"}
                </button>
              )}
              <button className="btn icon" onClick={() => nudge(-2)} aria-label="Rotate left">⟲</button>
              <button className="btn icon" onClick={() => nudge(2)} aria-label="Rotate right">⟳</button>
              <button className={`btn ${split ? "primary" : ""}`} onClick={() => setSplit((s) => !s)}>Split</button>
              <button className="btn" onClick={() => setPicker(true)}>Rooms</button>
              <button className="btn primary" onClick={makeReal} disabled={!!busy || real?.loading}>✨ Real photo</button>
            </div>
            {!split && (
              <label className="slider">
                <span>Now</span>
                <input type="range" min="0" max="100" value={opacity} onChange={(e) => setOpacity(+e.target.value)} />
                <span>Finished</span>
              </label>
            )}
            <label className="slider">
              <span>Zoom</span>
              <input type="range" min="35" max="95" value={fov} onChange={(e) => setFov(+e.target.value)} />
              <span>{fov}°</span>
            </label>
          </div>
        </footer>
      )}
    </div>
  );
}
