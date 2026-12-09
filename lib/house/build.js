import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import * as TX from "./textures";

// Generic house builder. A plan describes walls (with openings), floors, ceilings,
// furniture and QR spots, all in FEET on the plan: X to the right, Z down the page.
// 3D uses metres; "up on the plan" becomes -Z (forward).
export const FT = 0.3048;
export const ft = (v) => v * FT;
export const toFeet = (m) => m / FT;

const DOOR_H = 7, SILL = 3, VENT_SILL = 6.2;

export function buildHouse(renderer, plan) {
  const root = new THREE.Group();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const H = plan.height || 10;

  const std = (o) => new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: 0.6, ...o });
  const rep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };
  const marbleT = TX.marble(), woodT = TX.wood(), oakT = TX.wood([176, 132, 88]), walnutT = TX.wood([92, 58, 36]);
  const M = {
    wall: std({ color: 0xf3eee7, roughness: 0.92 }),
    accent: std({ color: 0xd9cbb6, roughness: 0.9 }),
    ceiling: std({ color: 0xfbfaf7, roughness: 0.95, side: THREE.DoubleSide }),
    marble: std({ map: rep(marbleT, 1, 1), roughness: 0.2 }),
    teak: std({ map: woodT, roughness: 0.45 }),
    oak: std({ map: oakT, roughness: 0.5 }),
    walnut: std({ map: walnutT, roughness: 0.45 }),
    lacquer: std({ color: 0xf4f1ec, roughness: 0.3 }),
    brass: std({ color: 0xc9a25e, metalness: 1, roughness: 0.3 }),
    steel: std({ color: 0xcfd2d6, metalness: 1, roughness: 0.3 }),
    black: std({ color: 0x161616, roughness: 0.4 }),
    white: std({ color: 0xfafafa, roughness: 0.2 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xc4dcec, roughness: 0.05, transparent: true, opacity: 0.28, envMap: env, envMapIntensity: 1.2, depthWrite: false }),
    tile: std({ map: TX.tiles(), roughness: 0.35 }),
    stone: std({ color: 0xcdc5b8, roughness: 0.9 }),
    paver: std({ map: TX.tiles([196, 188, 176], [168, 160, 150], 3), roughness: 0.9 }),
    granite: std({ color: 0x2c2b2a, roughness: 0.25 }),
    soil: std({ color: 0x5a4632, roughness: 1 }),
    grass: std({ map: TX.grass(), roughness: 1 }),
    lawn: std({ map: TX.grass(), roughness: 1 }),
    leaf: std({ color: 0x3f6b3a, roughness: 0.7, side: THREE.DoubleSide }),
    sofa: std({ map: TX.fabric([176, 98, 70]), roughness: 0.95 }),
    linen: std({ map: TX.fabric([236, 230, 220]), roughness: 1 }),
    blue: std({ map: TX.fabric([110, 132, 150]), roughness: 0.95 }),
    olive: std({ map: TX.fabric([128, 136, 96]), roughness: 0.95 }),
    sage: std({ color: 0x5b6b5d, roughness: 0.4 }),
    rug: std({ map: TX.fabric([200, 186, 160]), roughness: 1 }),
    car: std({ color: 0x8a9ba8, metalness: 0.6, roughness: 0.35 }),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd6a0).multiplyScalar(1.5) }),
  }
  const SOFT = new Set([M.sofa, M.linen, M.blue, M.olive]);
  const BEVEL = new Set([M.walnut, M.oak, M.teak, M.lacquer, M.white, M.sage]);
  M.frame = M.teak.clone(); M.wframe = M.black.clone(); M.wsill = M.lacquer.clone(); // part of walls (hidden in the site guide);

  // static geometry, merged per material at the end (few draw calls → smooth on phones)
  const bins = new Map();
  const put = (geo, mat, x, y, z, ry = 0, rx = 0) => {
    geo.rotateX(rx); geo.rotateY(ry); geo.translate(x, y, z);
    if (!bins.has(mat)) bins.set(mat, []);
    bins.get(mat).push(geo.index ? geo.toNonIndexed() : geo);
  };
  const colliders = [];
  const k = {
    M, H, root, colliders, siteMode: !!plan.siteMode,
    // box: centre (x, z), size w × d (feet), heights y0..y1 (feet)
    // soft furniture gets rounded, cushioned edges; wood/lacquer pieces a small bevel; walls stay sharp
    B: (mat, x, z, w, d, y0, y1, ry = 0) => {
      const h = y1 - y0, m = Math.min(w, d, h);
      const r = SOFT.has(mat) ? Math.min(0.3, m * 0.3) : BEVEL.has(mat) && m > 0.15 && m < 3 ? Math.min(0.06, m * 0.2) : 0;
      const g = r > 0 ? new RoundedBoxGeometry(ft(w), ft(h), ft(d), 3, ft(r)) : new THREE.BoxGeometry(ft(w), ft(h), ft(d));
      put(g, mat, ft(x), ft((y0 + y1) / 2), ft(z), ry);
    },
    C: (mat, x, z, r, y0, y1, seg = 20) => put(new THREE.CylinderGeometry(ft(r), ft(r), ft(y1 - y0), seg), mat, ft(x), ft((y0 + y1) / 2), ft(z)),
    S: (mat, x, y, z, r) => put(new THREE.SphereGeometry(ft(r), 16, 10), mat, ft(x), ft(y), ft(z)),
    floor: (mat, x0, z0, x1, z1, y = 0, tile = 4) => {
      const g = new THREE.PlaneGeometry(ft(x1 - x0), ft(z1 - z0));
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / tile, (uv.getY(i) * (z1 - z0)) / tile);
      put(g, mat, ft((x0 + x1) / 2), ft(y), ft((z0 + z1) / 2), 0, -Math.PI / 2);
    },
    ceiling: (x0, z0, x1, z1, y = H) => put(new THREE.PlaneGeometry(ft(x1 - x0), ft(z1 - z0)), M.ceiling, ft((x0 + x1) / 2), ft(y), ft((z0 + z1) / 2), 0, Math.PI / 2),
    block: (x0, z0, x1, z1) => colliders.push({ x0, z0, x1, z1 }),
    plant: (x, z, size = 1, y = 0) => {
      k.C(M.soil, x, z, 0.5 * size, y, y + 0.2);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4, r = 0.15 * size + (i % 4) * 0.12 * size, h = y + (1.2 + (i % 5) * 0.45) * size;
        const g = new THREE.SphereGeometry(ft(0.42 * size), 10, 6);
        g.scale(0.35, 0.06, 1.2);
        g.rotateZ(0.7 * Math.sin(a)); g.rotateX(0.7 * Math.cos(a)); g.rotateY(a);
        put(g, M.leaf, ft(x + Math.cos(a) * r), ft(h), ft(z + Math.sin(a) * r));
      }
      k.C(M.oak, x, z, 0.08 * size, y, y + 1.6 * size);
    },
  };

  // ---------- walls ----------
  const doors = [];
  for (const w of plan.walls) {
    const [x1, z1, x2, z2, t, openings = [], opts = {}] = w;
    const horiz = z1 === z2;
    const len = horiz ? x2 - x1 : z2 - z1;
    const top = opts.height || H;
    const mat = opts.mat ? M[opts.mat] : M.wall;
    const seg = (a, b, y0, y1, m = mat) => {
      if (b - a < 0.01 || y1 - y0 < 0.01) return;
      const mid = (a + b) / 2;
      if (horiz) k.B(m, x1 + mid, z1, b - a, t, y0, y1); else k.B(m, x1, z1 + mid, t, b - a, y0, y1);
      if (y0 < 1 && y1 > 3) colliders.push(horiz ? { x0: x1 + a, x1: x1 + b, z0: z1 - t / 2, z1: z1 + t / 2 } : { x0: x1 - t / 2, x1: x1 + t / 2, z0: z1 + a, z1: z1 + b });
    };
    let cur = 0;
    for (const o of [...openings].sort((p, q) => p.at - q.at)) {
      const a = o.at - o.w / 2, b = o.at + o.w / 2;
      seg(cur, a, 0, top);
      const dh = o.h || DOOR_H;
      if (o.type === "open") seg(a, b, Math.max(dh, 8), top);
      if (o.type === "door" || o.type === "fold") { seg(a, b, dh, top); addDoor(o, horiz, x1, z1, a, b, t, dh); }
      if (o.type === "window" || o.type === "vent") {
        const s = o.type === "vent" ? VENT_SILL : o.sill ?? SILL;
        seg(a, b, 0, s); seg(a, b, dh, top);
        const c = (a + b) / 2;
        if (horiz) { k.B(M.glass, x1 + c, z1, o.w, 0.05, s, dh); k.B(M.wframe, x1 + c, z1, 0.12, t, s, dh); k.B(M.wsill, x1 + c, z1, o.w + 0.2, t + 0.15, s - 0.1, s); }
        else { k.B(M.glass, x1, z1 + c, 0.05, o.w, s, dh); k.B(M.wframe, x1, z1 + c, t, 0.12, s, dh); k.B(M.wsill, x1, z1 + c, t + 0.15, o.w + 0.2, s - 0.1, s); }
      }
      if (o.type === "glass") {
        const c = (a + b) / 2;
        if (horiz) k.B(M.glass, x1 + c, z1, o.w, 0.06, 0, top); else k.B(M.glass, x1, z1 + c, 0.06, o.w, 0, top);
        colliders.push(horiz ? { x0: x1 + a, x1: x1 + b, z0: z1 - 0.2, z1: z1 + 0.2 } : { x0: x1 - 0.2, x1: x1 + 0.2, z0: z1 + a, z1: z1 + b });
      }
      cur = b;
    }
    seg(cur, len, 0, top);
  }

  function addDoor(o, horiz, wx, wz, a, b, t, dh) {
    const u = horiz ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    const p = horiz ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    const origin = new THREE.Vector3(ft(wx), 0, ft(wz));
    const leafMat = o.glass ? M.glass : M.teak;
    const center = new THREE.Object3D();
    center.position.copy(origin).addScaledVector(u, ft((a + b) / 2)).setY(ft(3.5));
    root.add(center);
    const collider = horiz ? { x0: wx + a, x1: wx + b, z0: wz - t / 2, z1: wz + t / 2 } : { x0: wx - t / 2, x1: wx + t / 2, z0: wz + a, z1: wz + b };
    colliders.push(collider);
    // frame
    const fr = (along, w) => (horiz ? k.B(M.frame, wx + along, wz, w, t + 0.1, 0, dh) : k.B(M.frame, wx, wz + along, t + 0.1, w, 0, dh));
    fr(a, 0.25); fr(b, 0.25);
    if (horiz) k.B(M.frame, wx + (a + b) / 2, wz, b - a + 0.5, t + 0.1, dh - 0.2, dh + 0.1); else k.B(M.frame, wx, wz + (a + b) / 2, t + 0.1, b - a + 0.5, dh - 0.2, dh + 0.1);

    if (o.type === "fold") {
      // accordion / bi-fold: panels zig-zag open along the wall
      const n = o.panels || 4, pw = (b - a) / n;
      const panels = [];
      for (let i = 0; i < n; i++) {
        const g = new THREE.Group();
        const panel = new THREE.Mesh(new THREE.BoxGeometry(ft(pw - 0.04), ft(dh - 0.08), ft(0.12)), o.glass ? M.glass : M.teak);
        panel.position.y = ft(dh / 2);
        g.add(panel);
        if (o.glass) {
          // wooden grill frame around the glass
          [[-1, 0], [1, 0]].forEach(([sx]) => { const s = new THREE.Mesh(new THREE.BoxGeometry(ft(0.18), ft(dh - 0.08), ft(0.14)), M.teak); s.position.set(sx * ft(pw / 2 - 0.1), ft(dh / 2), 0); g.add(s); });
          [0.1, 3.4, dh - 0.15].forEach((y) => { const s = new THREE.Mesh(new THREE.BoxGeometry(ft(pw - 0.05), ft(0.18), ft(0.14)), M.teak); s.position.set(0, ft(y), 0); g.add(s); });
        }
        root.add(g);
        panels.push(g);
      }
      const door = { type: "fold", name: o.name || "Folding door", t: 0, target: 0, panels, n, pw, a, origin, u, p, side: o.swing || 1, collider, center, partners: null, leaves: [] };
      panels.forEach((g) => g.children.forEach((c) => { c.userData.ref = door; door.leaves.push(c); }));
      door.partners = [door];
      layoutFold(door);
      doors.push(door);
      return;
    }

    const leaves = o.leaves || 1, lw = (b - a) / leaves, partners = [];
    for (let i = 0; i < leaves; i++) {
      const atStart = leaves === 2 ? i === 0 : (o.hinge || "start") === "start";
      const hinge = atStart ? a : b, dir = atStart ? 1 : -1;
      const pivot = new THREE.Group();
      pivot.position.copy(origin).addScaledVector(u, ft(hinge));
      const leaf = new THREE.Mesh(horiz ? new THREE.BoxGeometry(ft(lw - 0.05), ft(dh - 0.05), ft(0.15)) : new THREE.BoxGeometry(ft(0.15), ft(dh - 0.05), ft(lw - 0.05)), leafMat);
      leaf.position.copy(u).multiplyScalar(ft((dir * lw) / 2)).setY(ft(dh / 2));
      const knob = new THREE.Mesh(new THREE.SphereGeometry(ft(0.12), 12, 8), M.brass);
      knob.position.copy(u).multiplyScalar(ft(dir * (lw - 0.4))).addScaledVector(p, ft(0.12)).setY(ft(3.4));
      const knob2 = knob.clone(); knob2.position.addScaledVector(p, ft(-0.24));
      pivot.add(leaf, knob, knob2);
      root.add(pivot);
      const door = { type: "hinge", name: o.name || "Door", pivot, angle: 0, target: 0, swing: (o.swing || 1) * dir * (horiz ? -1 : 1), collider, center, partners, leaves: [leaf] };
      leaf.userData.ref = door;
      partners.push(door);
      doors.push(door);
    }
  }

  // ---------- floors, ceilings, furniture ----------
  plan.build(k);

  for (const [mat, list] of bins) {
    const merged = mergeGeometries(list, false);
    if (merged) {
      const mesh = new THREE.Mesh(merged, mat);
      mesh.userData.key = Object.keys(M).find((k) => M[k] === mat);
      if (mat === M.glass) mesh.renderOrder = 2;
      root.add(mesh);
    }
  }
  root.add(new THREE.HemisphereLight(0xfffaf2, 0xb8ad9e, 1.7));
  const sun = new THREE.DirectionalLight(0xfff1de, 1.0);
  sun.position.set(-20, 30, -10);
  root.add(sun);
  return { root, doors, colliders };
}

function layoutFold(d) {
  const th = d.t * 1.35; // up to ~77°
  const c = Math.cos(th), s = Math.sin(th);
  d.panels.forEach((g, i) => {
    const along = d.a + (i + 0.5) * d.pw * c;
    const perp = (d.pw * s) / 2;
    const dirAlong = c, dirPerp = i % 2 === 0 ? s : -s;
    const dir = new THREE.Vector3().addScaledVector(d.u, dirAlong).addScaledVector(d.p, dirPerp * d.side);
    g.position.copy(d.origin).addScaledVector(d.u, ft(along)).addScaledVector(d.p, ft(perp * d.side));
    g.rotation.set(0, Math.atan2(-dir.z, dir.x), 0);
  });
}

// ---------- doors: animation, toggle, collisions ----------
export function updateDoors(doors, dt) {
  const k = 1 - Math.exp(-dt * 6);
  for (const d of doors) {
    if (d.type === "fold") {
      if (Math.abs(d.t - d.target) > 0.001) { d.t += (d.target - d.t) * k; layoutFold(d); d.collider.disabled = d.t > 0.5; }
    } else if (Math.abs(d.angle - d.target) > 0.001) {
      d.angle += (d.target - d.angle) * k;
      d.pivot.rotation.y = d.angle;
      d.collider.disabled = Math.abs(d.angle) > 0.6;
    }
  }
}
export function toggleDoor(door) {
  const open = door.target === 0;
  for (const d of door.partners) d.target = open ? (d.type === "fold" ? 1 : d.swing * Math.PI * 0.5) : 0;
  return open;
}
// open a door AWAY from the person at world point `from` (so it never swings into their face)
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function openAway(door, from) {
  for (const d of door.partners) {
    if (d.type === "fold") { d.target = 1; continue; }
    const keep = d.pivot.rotation.y;
    d.pivot.rotation.y = Math.abs(d.swing) * Math.PI * 0.5; d.pivot.updateMatrixWorld(true);
    d.leaves[0].getWorldPosition(_a);
    d.pivot.rotation.y = -Math.abs(d.swing) * Math.PI * 0.5; d.pivot.updateMatrixWorld(true);
    d.leaves[0].getWorldPosition(_b);
    d.pivot.rotation.y = keep; d.pivot.updateMatrixWorld(true);
    _a.y = _b.y = from.y;
    d.target = (_a.distanceTo(from) >= _b.distanceTo(from) ? 1 : -1) * Math.PI * 0.5;
  }
  return true;
}
export function blocked(colliders, x, z, r = 0.55) {
  for (const c of colliders) {
    if (c.disabled) continue;
    if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true;
  }
  return false;
}
