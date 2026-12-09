import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { marbleTexture, woodTexture, fabricTexture, wallTexture, rugTexture } from "./textures";

// A detailed modern living room, built once and then "baked" into a high-resolution
// 360° cube image. Showing a baked image (instead of re-rendering the 3D scene every
// frame) keeps the lens smooth at 60 fps even on phones.
//
// Viewer stands at the origin at 1.5 m eye height. The TV wall is straight ahead (-Z).
function buildScene(renderer) {
  const scene = new THREE.Scene();
  const W = 5.6, D = 5.2, H = 3.1, EYE = 1.5;
  const F = -EYE, C = H - EYE; // floor / ceiling heights

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  // ---------- materials ----------
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const marble = phys({ map: marbleTexture([3, 3]), roughness: 0.12, clearcoat: 0.6, clearcoatRoughness: 0.08 });
  const wall = std({ map: wallTexture([242, 237, 229], [3, 2]), roughness: 0.92 });
  const ceiling = std({ color: 0xfbfaf7, roughness: 0.95 });
  const teak = std({ map: woodTexture([1, 1], [128, 74, 40]), roughness: 0.45 });
  const teakSlat = std({ map: woodTexture([0.15, 1], [118, 66, 34]), roughness: 0.5 });
  const lacquer = phys({ color: 0xf4f1ec, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  const brass = std({ color: 0xc9a25e, metalness: 1, roughness: 0.28 });
  const black = phys({ color: 0x050505, roughness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.35 });
  const sofaFab = std({ map: fabricTexture([176, 98, 70], [5, 3]), roughness: 0.95 });
  const cushionA = std({ map: fabricTexture([224, 214, 196], [3, 3], 3), roughness: 0.95 });
  const cushionB = std({ map: fabricTexture([62, 78, 88], [3, 3], 3), roughness: 0.95 });
  const rug = std({ map: rugTexture(), roughness: 1 });
  const glow = (c, i = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), toneMapped: true });
  const sheer = std({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const leaf = std({ color: 0x3f6b3a, roughness: 0.7, side: THREE.DoubleSide });

  const add = (geo, mat, x, y, z, { rx = 0, ry = 0, rz = 0, cast = true, receive = true } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = cast; m.receiveShadow = receive;
    scene.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, o) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
  const rbox = (w, h, d, r, mat, x, y, z, o) => add(new RoundedBoxGeometry(w, h, d, 4, r), mat, x, y, z, o);
  const plane = (w, h, mat, x, y, z, o) => add(new THREE.PlaneGeometry(w, h), mat, x, y, z, { cast: false, ...o });

  // ---------- shell ----------
  plane(W, D, marble, 0, F, 0, { rx: -Math.PI / 2 });
  plane(W, D, ceiling, 0, C, 0, { rx: Math.PI / 2 });
  plane(W, H, wall, 0, F + H / 2, -D / 2);
  plane(W, H, wall, 0, F + H / 2, D / 2, { ry: Math.PI });
  plane(D, H, wall, -W / 2, F + H / 2, 0, { ry: Math.PI / 2 });
  plane(D, H, wall, W / 2, F + H / 2, 0, { ry: -Math.PI / 2 });
  // skirting
  const skirt = std({ color: 0xe9e4dc, roughness: 0.4 });
  box(W, 0.1, 0.015, skirt, 0, F + 0.05, -D / 2 + 0.008);
  box(W, 0.1, 0.015, skirt, 0, F + 0.05, D / 2 - 0.008);
  box(0.015, 0.1, D, skirt, -W / 2 + 0.008, F + 0.05, 0);
  box(0.015, 0.1, D, skirt, W / 2 - 0.008, F + 0.05, 0);

  // ---------- false ceiling + cove + downlights ----------
  const fcH = 0.28, band = 0.55;
  box(W, fcH, band, ceiling, 0, C - fcH / 2, -D / 2 + band / 2);
  box(W, fcH, band, ceiling, 0, C - fcH / 2, D / 2 - band / 2);
  box(band, fcH, D - 2 * band, ceiling, -W / 2 + band / 2, C - fcH / 2, 0);
  box(band, fcH, D - 2 * band, ceiling, W / 2 - band / 2, C - fcH / 2, 0);
  const cove = glow(0xffd29a, 3);
  const cy = C - 0.06;
  box(W - 2 * band, 0.02, 0.02, cove, 0, cy, -D / 2 + band + 0.02, { cast: false });
  box(W - 2 * band, 0.02, 0.02, cove, 0, cy, D / 2 - band - 0.02, { cast: false });
  box(0.02, 0.02, D - 2 * band, cove, -W / 2 + band + 0.02, cy, 0, { cast: false });
  box(0.02, 0.02, D - 2 * band, cove, W / 2 - band - 0.02, cy, 0, { cast: false });
  // wood strip in ceiling centre
  box(1.4, 0.03, D - 2 * band - 0.6, teak, 0, C - 0.015, 0, { cast: false });

  const downs = [[-1.9, -1.7], [1.9, -1.7], [-1.9, 1.7], [1.9, 1.7]];
  downs.forEach(([x, z]) => {
    add(new THREE.CircleGeometry(0.06, 32), glow(0xfff1dc, 4), x, C - fcH - 0.001, z, { rx: Math.PI / 2, cast: false });
    const s = new THREE.SpotLight(0xffe7c8, 9, 8, Math.PI / 4.2, 0.6, 1.6);
    s.position.set(x, C - fcH - 0.02, z);
    s.target.position.set(x, F, z);
    s.castShadow = true;
    s.shadow.mapSize.set(1024, 1024);
    s.shadow.bias = -0.0005;
    scene.add(s, s.target);
  });

  // ---------- TV wall: fluted teak panel, TV, floating unit ----------
  const panelW = 3.4, slats = 34, slatW = panelW / slats;
  for (let i = 0; i < slats; i++) {
    box(slatW * 0.82, H - fcH, 0.035, teakSlat, -panelW / 2 + slatW * (i + 0.5), F + (H - fcH) / 2, -D / 2 + 0.03);
  }
  box(0.02, H - fcH - 0.1, 0.02, glow(0xffc98a, 3), -panelW / 2 - 0.03, F + (H - fcH) / 2, -D / 2 + 0.03, { cast: false });
  box(0.02, H - fcH - 0.1, 0.02, glow(0xffc98a, 3), panelW / 2 + 0.03, F + (H - fcH) / 2, -D / 2 + 0.03, { cast: false });
  rbox(2.0, 1.14, 0.05, 0.01, black, 0, F + 1.45, -D / 2 + 0.09);
  box(1.96, 1.1, 0.002, phys({ color: 0x0a0d12, roughness: 0.35, clearcoat: 0.3, clearcoatRoughness: 0.4, emissive: 0x0b1420, emissiveIntensity: 0.6 }), 0, F + 1.45, -D / 2 + 0.116, { cast: false });
  rbox(3.0, 0.42, 0.45, 0.02, lacquer, 0, F + 0.42, -D / 2 + 0.28);
  rbox(3.04, 0.04, 0.47, 0.01, teak, 0, F + 0.65, -D / 2 + 0.28);
  box(2.9, 0.015, 0.02, glow(0xffc98a, 2.5), 0, F + 0.2, -D / 2 + 0.5, { cast: false });
  // decor on unit
  add(new THREE.CylinderGeometry(0.07, 0.05, 0.32, 32), std({ color: 0x2f3a3c, roughness: 0.3 }), -1.1, F + 0.83, -D / 2 + 0.3);
  add(new THREE.SphereGeometry(0.09, 32, 16), brass, 1.05, F + 0.76, -D / 2 + 0.3);
  rbox(0.32, 0.05, 0.22, 0.01, teak, 1.2, F + 0.7, -D / 2 + 0.3);

  // ---------- left wall: big window with sheer curtains ----------
  const winW = 2.4, winH = 2.1, winY = F + 0.45 + winH / 2, winZ = -0.2;
  // outside view: soft sky, distant trees and buildings
  const view = document.createElement("canvas"); view.width = 1024; view.height = 896;
  const v = view.getContext("2d");
  const grad = v.createLinearGradient(0, 0, 0, 896);
  grad.addColorStop(0, "#9cc4ea"); grad.addColorStop(0.65, "#e6f0f8"); grad.addColorStop(1, "#f4efe6");
  v.fillStyle = grad; v.fillRect(0, 0, 1024, 896);
  let seed = 9; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 14; i++) {
    const bw = 50 + r() * 110, bh = 140 + r() * 320, bx = r() * 1024;
    v.fillStyle = `rgba(${150 + r() * 40},${160 + r() * 30},${175 + r() * 25},0.85)`; v.fillRect(bx, 640 - bh, bw, bh + 300);
    v.fillStyle = "rgba(255,255,255,0.35)";
    for (let wy = 640 - bh + 14; wy < 620; wy += 26) for (let wx = bx + 8; wx < bx + bw - 12; wx += 20) v.fillRect(wx, wy, 9, 12);
  }
  for (let i = 0; i < 40; i++) {
    v.fillStyle = `rgba(${60 + r() * 30},${100 + r() * 40},${55 + r() * 25},0.95)`;
    v.beginPath(); v.arc(r() * 1024, 650 + r() * 60, 30 + r() * 50, 0, Math.PI * 2); v.fill();
  }
  v.fillStyle = "#d9d2c6"; v.fillRect(0, 700, 1024, 196);
  const viewTex = new THREE.CanvasTexture(view); viewTex.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), new THREE.MeshBasicMaterial({ map: viewTex, color: new THREE.Color(1.6, 1.6, 1.6) }));
  sky.position.set(-W / 2 + 0.01, winY, winZ); sky.rotation.y = Math.PI / 2; scene.add(sky);
  const frameM = std({ color: 0x2b2b2b, roughness: 0.4, metalness: 0.6 });
  box(0.06, winH + 0.1, 0.05, frameM, -W / 2 + 0.03, winY, winZ - winW / 2);
  box(0.06, winH + 0.1, 0.05, frameM, -W / 2 + 0.03, winY, winZ + winW / 2);
  box(0.06, 0.05, winW, frameM, -W / 2 + 0.03, winY + winH / 2, winZ);
  box(0.06, 0.05, winW, frameM, -W / 2 + 0.03, winY - winH / 2, winZ);
  box(0.06, winH, 0.04, frameM, -W / 2 + 0.03, winY, winZ);
  // wavy sheer curtains
  const curtain = (z0, width) => {
    const g = new THREE.PlaneGeometry(width, H - fcH - 0.05, 48, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 28) * 0.035);
    g.computeVertexNormals();
    add(g, sheer, -W / 2 + 0.16, F + (H - fcH - 0.05) / 2, z0, { ry: Math.PI / 2, cast: false });
  };
  curtain(winZ - winW / 2 - 0.15, 0.9);
  curtain(winZ + winW / 2 + 0.15, 0.9);
  // daylight
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.2);
  sun.position.set(-6, 4, -0.5);
  sun.target.position.set(0.5, F, 0.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 15 });
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);

  // ---------- right wall: door + artwork ----------
  rbox(0.06, 2.2, 1.0, 0.01, teak, W / 2 - 0.03, F + 1.1, 1.5);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.25, 16), brass, W / 2 - 0.08, F + 1.05, 1.15);
  rbox(0.04, 0.95, 1.4, 0.005, std({ color: 0x1d1d1d, roughness: 0.6 }), W / 2 - 0.02, F + 1.65, -0.8);
  const art = document.createElement("canvas"); art.width = 512; art.height = 360;
  const g2 = art.getContext("2d");
  g2.fillStyle = "#efe8dc"; g2.fillRect(0, 0, 512, 360);
  [["#c46a3e", 160, 180, 120], ["#2f4b5a", 330, 150, 90], ["#d9b26a", 260, 250, 60]].forEach(([c, x, y, rad]) => {
    g2.fillStyle = c; g2.beginPath(); g2.arc(x, y, rad, 0, Math.PI * 2); g2.fill();
  });
  const artTex = new THREE.CanvasTexture(art); artTex.colorSpace = THREE.SRGBColorSpace;
  plane(1.3, 0.85, std({ map: artTex, roughness: 0.9 }), W / 2 - 0.045, F + 1.65, -0.8, { ry: -Math.PI / 2 });

  // ---------- back: L-shaped sofa, cushions, side table, floor lamp ----------
  const sz = D / 2 - 0.55;
  rbox(3.0, 0.42, 0.95, 0.08, sofaFab, -0.2, F + 0.24, sz);
  rbox(3.0, 0.48, 0.22, 0.08, sofaFab, -0.2, F + 0.66, D / 2 - 0.14);
  rbox(0.95, 0.42, 1.6, 0.08, sofaFab, -1.25, F + 0.24, sz - 1.25);
  rbox(0.22, 0.48, 1.6, 0.08, sofaFab, -1.62, F + 0.66, sz - 1.25);
  rbox(0.22, 0.58, 0.95, 0.08, sofaFab, 1.4, F + 0.3, sz);
  // seat cushions
  for (let i = 0; i < 3; i++) rbox(0.88, 0.14, 0.72, 0.06, sofaFab, -1.0 + i * 0.92, F + 0.5, sz - 0.05);
  rbox(0.75, 0.14, 1.3, 0.06, sofaFab, -1.2, F + 0.5, sz - 1.35);
  // throw cushions
  [[-0.9, cushionA], [-0.3, cushionB], [0.5, cushionA], [1.05, cushionB]].forEach(([x, m], i) =>
    rbox(0.46, 0.44, 0.14, 0.07, m, x, F + 0.78, D / 2 - 0.32, { rx: -0.25, ry: (i % 2 ? 0.08 : -0.08) }));
  // side table + lamp
  add(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 48), marble, 2.0, F + 0.55, sz);
  add(new THREE.CylinderGeometry(0.015, 0.015, 0.54, 16), brass, 2.0, F + 0.27, sz);
  add(new THREE.CylinderGeometry(0.012, 0.012, 1.5, 16), brass, 2.3, F + 0.75, D / 2 - 0.35);
  add(new THREE.CylinderGeometry(0.17, 0.22, 0.3, 48, 1, true), std({ color: 0xf3e6cf, roughness: 1, side: THREE.DoubleSide, emissive: 0xffd6a0, emissiveIntensity: 0.9 }), 2.3, F + 1.55, D / 2 - 0.35, { cast: false });
  const lamp = new THREE.PointLight(0xffcf96, 3, 4, 1.8);
  lamp.position.set(2.3, F + 1.5, D / 2 - 0.35);
  scene.add(lamp);

  // ---------- centre: rug + round coffee table ----------
  plane(3.4, 2.4, rug, -0.1, F + 0.004, 0.6, { rx: -Math.PI / 2 });
  add(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 64), marble, -0.1, F + 0.4, 0.55);
  add(new THREE.CylinderGeometry(0.2, 0.32, 0.37, 48), brass, -0.1, F + 0.185, 0.55);
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 32), teak, 0.15, F + 0.44, 0.45);
  add(new THREE.SphereGeometry(0.06, 24, 16), std({ color: 0x2f3a3c, roughness: 0.3 }), -0.3, F + 0.48, 0.65);

  // ---------- chandelier ----------
  add(new THREE.TorusGeometry(0.55, 0.02, 16, 96), brass, 0, C - 0.75, 0.3, { rx: Math.PI / 2, cast: false });
  add(new THREE.TorusGeometry(0.53, 0.008, 8, 96), glow(0xfff0d6, 4), 0, C - 0.77, 0.3, { rx: Math.PI / 2, cast: false });
  add(new THREE.TorusGeometry(0.36, 0.015, 16, 96), brass, 0, C - 0.6, 0.3, { rx: Math.PI / 2, cast: false });
  [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].forEach(([dx, dz]) =>
    add(new THREE.CylinderGeometry(0.003, 0.003, 0.75, 6), brass, dx * 0.9, C - 0.375, 0.3 + dz * 0.9, { cast: false }));
  const chand = new THREE.PointLight(0xffe2b8, 6, 6, 1.6);
  chand.position.set(0, C - 0.85, 0.3);
  scene.add(chand);

  // ---------- plant in the corner ----------
  const px = W / 2 - 0.45, pz = -D / 2 + 0.75;
  add(new THREE.CylinderGeometry(0.22, 0.17, 0.5, 40), std({ color: 0x3c3a37, roughness: 0.8 }), px, F + 0.25, pz);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, rr = 0.05 + (i % 5) * 0.04, h = 0.55 + (i % 7) * 0.13;
    const l = add(new THREE.SphereGeometry(0.17, 12, 8), leaf, px + Math.cos(a) * rr, F + h + 0.3, pz + Math.sin(a) * rr,
      { rx: 0.6 * Math.cos(a), rz: 0.6 * Math.sin(a), cast: true });
    l.scale.set(0.35, 0.05, 1.1);
  }

  scene.add(new THREE.HemisphereLight(0xfff6ea, 0xcabfb1, 0.45));
  return scene;
}

// Bake the room into a cube texture once (sharp, cheap to display, smooth to rotate).
export function bakeDemoRoom(renderer) {
  const size = Math.min(2048, renderer.capabilities.maxCubemapSize || 2048);
  const rt = new THREE.WebGLCubeRenderTarget(size, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  });
  const prevShadow = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = buildScene(renderer);
  const cam = new THREE.CubeCamera(0.05, 100, rt);
  scene.add(cam);
  cam.update(renderer, scene);
  renderer.shadowMap.enabled = prevShadow;
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.map?.dispose(); m.dispose(); }); }
  });
  rt.texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return rt.texture;
}
