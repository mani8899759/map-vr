"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { USDZExporter } from "three/examples/jsm/exporters/USDZExporter.js";
import { buildHouse, ft } from "../lib/house/build";
import { PLAN } from "../lib/plans/revisedGround";

const ENTRANCE = { x: 13.85, z: 27 };
const PLAN_WIDTH = 34;
const PLAN_DEPTH = 40.9;

function localPosition(x, z) {
  return { x: ft(x - ENTRANCE.x), z: ft(z - ENTRANCE.z) };
}

export default function SiteExperience() {
  const mountRef = useRef(null);
  const overlayRef = useRef(null);
  const runtime = useRef({});
  const [ready, setReady] = useState(false);
  const [activeSpot, setActiveSpot] = useState(null);
  const [cutaway, setCutaway] = useState(true);
  const [xrSupported, setXrSupported] = useState(false);
  const [hitReady, setHitReady] = useState(false);
  const [xrState, setXrState] = useState("idle");
  const [arBusy, setArBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [planOpen, setPlanOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    const mount = mountRef.current;
    if (!mount) return undefined;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0xe8e7e1, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType("local-floor");
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe8e7e1);
    const camera = new THREE.PerspectiveCamera(43, 1, 0.08, 500);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.5;
    controls.maxDistance = 45;
    controls.maxPolarAngle = Math.PI * 0.49;

    const site = new THREE.Group();
    site.name = "Revised Ground Floor · main entrance anchor";
    const housePlan = { ...PLAN, siteMode: true };
    const { root } = buildHouse(renderer, housePlan);
    root.name = "Floor plan in real-world metres";
    root.position.set(-ft(ENTRANCE.x), 0, -ft(ENTRANCE.z));
    site.add(root);
    scene.add(site);

    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.12, 0.18, 36),
      new THREE.MeshBasicMaterial({ color: 0xe4aa72, side: THREE.DoubleSide })
    );
    reticle.rotation.x = -Math.PI / 2;
    reticle.matrixAutoUpdate = false;
    reticle.visible = false;
    scene.add(reticle);

    const center = localPosition(17, 20);
    controls.target.set(center.x, 1.15, center.z);
    camera.position.set(center.x + 15, 12, center.z + 18);

    const resize = () => {
      const width = mount.clientWidth || window.innerWidth;
      const height = mount.clientHeight || window.innerHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    window.addEventListener("resize", resize);

    const frameLoop = (time, frame) => {
      const active = runtime.current;
      if (frame && active.hitSource && active.session) {
        const referenceSpace = renderer.xr.getReferenceSpace();
        const hits = referenceSpace ? frame.getHitTestResults(active.hitSource) : [];
        if (hits.length) {
          const pose = hits[0].getPose(referenceSpace);
          if (pose) {
            reticle.matrix.fromArray(pose.transform.matrix);
            reticle.visible = true;
            active.lastHit = pose.transform;
            if (!active.hasHit) { active.hasHit = true; setHitReady(true); }
          }
        } else {
          reticle.visible = false;
          active.lastHit = null;
          if (active.hasHit) { active.hasHit = false; setHitReady(false); }
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    renderer.setAnimationLoop(frameLoop);

    runtime.current = { renderer, scene, camera, controls, site, root, reticle, mount, frameLoop, session: null, hitSource: null, lastHit: null, orientation: 0 };
    setReady(true);

    if (navigator.xr?.isSessionSupported) {
      navigator.xr.isSessionSupported("immersive-ar").then((supported) => alive && setXrSupported(supported)).catch(() => {});
    }

    return () => {
      alive = false;
      observer.disconnect();
      window.removeEventListener("resize", resize);
      const active = runtime.current;
      if (active.session) active.session.end().catch(() => {});
      renderer.setAnimationLoop(null);
      controls.dispose();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      runtime.current = {};
    };
  }, []);

  const focusSpot = useCallback((spot) => {
    const { camera, controls, site } = runtime.current;
    if (!camera || !controls || !site) return;
    const viewpoint = spot.id === "bedroom"
      ? { ...spot, x: 18.8, z: 30.6, heading: 80 }
      : spot;
    const position = localPosition(viewpoint.x, viewpoint.z);
    const heading = (viewpoint.heading || 0) * Math.PI / 180;
    const eye = new THREE.Vector3(position.x, 1.58, position.z);
    const forward = new THREE.Vector3(Math.sin(heading), 0, -Math.cos(heading));
    camera.position.copy(eye);
    controls.target.copy(eye).addScaledVector(forward, 3.4);
    controls.minDistance = 0.45;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.92;
    controls.update();
    setActiveSpot(spot);
    setCutaway(true);
    setError("");
    setMessage(`${spot.room} · move the view to look around`);
  }, []);

  const showWholePlan = useCallback(() => {
    const { camera, controls } = runtime.current;
    if (!camera || !controls) return;
    const center = localPosition(17, 20);
    controls.target.set(center.x, 1.15, center.z);
    camera.position.set(center.x + 15, 12, center.z + 18);
    controls.minDistance = 2.5;
    controls.maxDistance = 45;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();
    setActiveSpot(null);
    setCutaway(true);
    setMessage("Whole ground floor · drag to orbit, pinch or scroll to zoom");
  }, []);

  const setCeilingVisibility = useCallback((visible) => {
    const { root } = runtime.current;
    if (!root) return;
    root.traverse((object) => {
      if (object.isMesh && object.userData.key === "ceiling") object.visible = visible;
    });
  }, []);

  useEffect(() => setCeilingVisibility(!cutaway), [cutaway, setCeilingVisibility]);

  const endXR = useCallback(() => {
    const active = runtime.current;
    if (active.session) active.session.end().catch(() => {});
    active.session = null;
    active.hitSource = null;
    active.lastHit = null;
    active.hasHit = false;
    active.orientation = 0;
    if (active.site) active.site.visible = true;
    if (active.site) {
      active.site.position.set(0, 0, 0);
      active.site.quaternion.identity();
    }
    if (active.reticle) active.reticle.visible = false;
    if (active.scene) active.scene.background = new THREE.Color(0xe8e7e1);
    if (active.renderer) active.renderer.setClearColor(0xe8e7e1, 1);
    if (active.controls) active.controls.enabled = true;
    if (active.camera && active.controls) {
      const center = localPosition(17, 20);
      active.controls.target.set(center.x, 1.15, center.z);
      active.camera.position.set(center.x + 15, 12, center.z + 18);
      active.controls.minDistance = 2.5;
      active.controls.maxDistance = 45;
      active.controls.maxPolarAngle = Math.PI * 0.49;
      active.controls.update();
    }
    setHitReady(false);
    setActiveSpot(null);
    setCutaway(true);
    setXrState("idle");
    setMessage("AR preview ended");
  }, []);

  const startXR = useCallback(async () => {
    const active = runtime.current;
    if (!active.renderer || !navigator.xr) return;
    setError("");
    try {
      const session = await navigator.xr.requestSession("immersive-ar", {
        requiredFeatures: ["hit-test"],
        optionalFeatures: ["local-floor", "dom-overlay"],
        domOverlay: { root: overlayRef.current },
      });
      active.session = session;
      active.site.visible = false;
      active.renderer.setClearColor(0x000000, 0);
      active.scene.background = null;
      active.controls.enabled = false;
      active.reticle.visible = false;
      await active.renderer.xr.setSession(session);
      const viewerSpace = await session.requestReferenceSpace("viewer");
      active.hitSource = await session.requestHitTestSource({ space: viewerSpace });
      active.hasHit = false;
      setHitReady(false);
      session.addEventListener("end", () => {
        if (runtime.current.session === session) endXR();
      }, { once: true });
      setXrState("searching");
      setMessage("Move the iPad slowly until the ground marker appears. Aim at the future main-door position.");
    } catch (err) {
      if (active.session) active.session.end().catch(() => {});
      active.session = null;
      active.site.visible = true;
      active.controls.enabled = true;
      active.scene.background = new THREE.Color(0xe8e7e1);
      active.renderer.setClearColor(0xe8e7e1, 1);
      setHitReady(false);
      const reason = err?.message || "This browser could not start a live AR session.";
      setError(reason);
      setXrState("idle");
    }
  }, [endXR]);

  const placeAtEntrance = useCallback(() => {
    const active = runtime.current;
    const hit = active.lastHit;
    if (!hit || !active.site) return;
    const cameraDirection = new THREE.Vector3();
    active.renderer.xr.getCamera(active.camera).getWorldDirection(cameraDirection);
    const facingYaw = Math.atan2(-cameraDirection.x, -cameraDirection.z);
    const placementYaw = facingYaw + active.orientation;
    const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), placementYaw);
    const entranceOffset = new THREE.Vector3(0, 0, 0).applyQuaternion(yaw);
    active.site.position.set(hit.position.x - entranceOffset.x, hit.position.y, hit.position.z - entranceOffset.z);
    active.site.quaternion.copy(yaw);
    active.site.visible = true;
    active.reticle.visible = false;
    setXrState("placed");
    setMessage("Placed at the entrance · use the turn controls to align North ← and East ↑ with the site");
  }, []);

  const rotatePlaced = useCallback((degrees) => {
    const active = runtime.current;
    if (!active.site) return;
    const step = degrees * Math.PI / 180;
    active.orientation += step;
    active.site.rotateY(step);
  }, []);

  const openAppleAR = useCallback(async () => {
    const active = runtime.current;
    if (!active.root) return;
    setArBusy(true);
    setError("");
    setMessage("Preparing the true-scale, open-roof AR model…");
    const prior = [];
    active.root.traverse((object) => {
      if (object.isMesh && object.userData.key === "ceiling") {
        prior.push([object, object.visible]);
        object.visible = false;
      }
    });
    try {
      const exporter = new USDZExporter();
      const bytes = await exporter.parseAsync(active.site, { quickLookCompatible: true, maxTextureSize: 1024 });
      const blob = new Blob([bytes], { type: "model/vnd.usdz+zip" });
      const url = URL.createObjectURL(blob);
      const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const link = document.createElement("a");
      link.href = url;
      if (isAppleMobile) {
        link.rel = "ar";
        const thumbnail = document.createElement("img");
        thumbnail.src = PLAN.map;
        thumbnail.alt = "Open the revised ground-floor design in AR";
        link.appendChild(thumbnail);
      } else {
        link.download = "revised-ground-floor.usdz";
      }
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setMessage(isAppleMobile ? "Opening the floor-plan model in Apple AR Quick Look." : "AR model exported as revised-ground-floor.usdz.");
    } catch (err) {
      setError(`Could not prepare the Apple AR model: ${err?.message || "USDZ export failed."}`);
    } finally {
      prior.forEach(([object, visible]) => { object.visible = visible; });
      setArBusy(false);
    }
  }, []);

  const enterAR = useCallback(() => {
    if (xrSupported) startXR();
    else openAppleAR();
  }, [openAppleAR, startXR, xrSupported]);

  return (
    <main className="site-experience" ref={overlayRef}>
      <header className="site-nav">
        <Link href="/" className="brand-lockup" aria-label="Back to project overview">
          <span className="brand-mark">M</span><span>MAP<span className="brand-light">/</span>AR</span>
        </Link>
        <div className="site-nav-title"><span className="status-dot" /> REVISED GROUND FLOOR <span className="nav-separator">/</span> SITE PREVIEW</div>
        <button className="nav-plan-button" onClick={() => setPlanOpen((open) => !open)} aria-expanded={planOpen}>Plan notes <span>⌄</span></button>
      </header>

      <div className="experience-grid">
        <section className={`model-stage ${xrState !== "idle" ? "xr-active" : ""}`} aria-label="Interactive 3D house preview">
          <div className="site-canvas" ref={mountRef} />
          <div className="stage-wash" />
          <div className="stage-toolbar">
            <div className="stage-label"><span className="stage-icon">⌂</span><span>{activeSpot ? activeSpot.room : "WHOLE HOME"}<small>{activeSpot ? "ROOM VIEW" : "DOLLHOUSE VIEW"}</small></span></div>
            <button className={`stage-chip ${!cutaway ? "active" : ""}`} onClick={() => setCutaway((value) => !value)}>{cutaway ? "Show roof" : "Open roof"}</button>
          </div>
          {xrState !== "idle" && (
            <div className="xr-instructions" role="status">
              <span className={`xr-indicator ${xrState}`} />
              <div><strong>{xrState === "searching" ? "Find the ground" : "Entrance placed"}</strong><span>{message}</span></div>
              {xrState === "searching" && <button className="stage-chip" onClick={placeAtEntrance} disabled={!hitReady}>Place entrance</button>}
              {xrState === "placed" && <div className="xr-turns"><button aria-label="Rotate plan left" onClick={() => rotatePlaced(-5)}>↶</button><button aria-label="Rotate plan right" onClick={() => rotatePlaced(5)}>↷</button></div>}
              <button className="xr-close" aria-label="Exit AR" onClick={endXR}>×</button>
            </div>
          )}
          {ready && xrState === "idle" && (
            <div className="stage-bottomline">
              <span>{message || "Drag to orbit · pinch or scroll to zoom"}</span>
              <button onClick={showWholePlan}>Reset view <span aria-hidden="true">↗</span></button>
            </div>
          )}
          {!ready && <div className="stage-loading"><span className="loading-dot" /> Building the floor-plan model…</div>}
          {error && <div className="stage-error" role="alert"><span>{error}</span><button onClick={() => setError("")}>Dismiss</button></div>}
        </section>

        <aside className="project-panel">
          <div className="panel-heading">
            <p className="eyebrow"><span className="eyebrow-line" /> SITE EXPERIENCE</p>
            <h1>Step into<br /><em>what’s next.</em></h1>
            <p>Explore a true-scale 3D interpretation of the supplied ground-floor plan.</p>
          </div>

          <button className="primary-site-action" onClick={enterAR} disabled={!ready || arBusy || xrState !== "idle"}>
            <span className="ar-action-icon">⌖</span>
            <span>{arBusy ? "Preparing AR model…" : xrSupported ? "Place on the site" : "Open AR model"}<small>{xrSupported ? "Scan for ground · align at main entrance" : "Apple Quick Look on iPad · USDZ export elsewhere"}</small></span>
            <span className="action-arrow">↗</span>
          </button>
          {xrState !== "idle" && <button className="secondary-site-action" onClick={endXR}>Exit site placement</button>}

          <div className="panel-divider" />
          <div className="room-section-head"><div><span className="section-index">01</span><h2>Explore a room</h2></div><button onClick={showWholePlan}>All rooms</button></div>
          <div className="room-selector">
            {PLAN.spots.filter((spot) => ["entrance", "hall", "foyer", "work", "bedroom", "washroom", "utility", "garden"].includes(spot.id)).map((spot) => (
              <button className={`room-choice ${activeSpot?.id === spot.id ? "selected" : ""}`} key={spot.id} onClick={() => focusSpot(spot)}>
                <span className="room-choice-dot" /><span>{spot.room}</span><span className="room-chevron">↗</span>
              </button>
            ))}
          </div>

          {planOpen && (
            <div className="plan-notes">
              <div className="plan-notes-head"><span>PLAN REFERENCE</span><button onClick={() => setPlanOpen(false)} aria-label="Close plan notes">×</button></div>
              <div className="plan-notes-image">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PLAN.map} alt="Revised ground-floor plan" />
              </div>
              <p><b>Site direction:</b> North is left; East is up on the drawing. Align the entrance and rotate the model to match the plot.</p>
            </div>
          )}

          <div className="plan-facts">
            <div><span>PLOT FOOTPRINT</span><b>{PLAN_WIDTH} × {PLAN_DEPTH} ft</b></div>
            <div><span>ENTRY ANCHOR</span><b>Main double door</b></div>
            <div><span>MODEL HEIGHT</span><b>{PLAN.height} ft</b></div>
          </div>
          <div className="panel-footnote"><span className="precision-mark">i</span><span>AR alignment starts at the main entrance. Match the plan compass to the land for a closer fit.</span></div>
          <Link href="/lens" className="room-lens-link">Open 360° room lens <span aria-hidden="true">↗</span></Link>
        </aside>
      </div>
      <footer className="experience-footer"><span>REVISION 02 · GROUND FLOOR</span><span>PLAN-BASED PREVIEW · NOT A CONSTRUCTION MODEL</span></footer>
    </main>
  );
}
