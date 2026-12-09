import * as THREE from "three";

// Small procedural textures, generated once on the device (no image downloads).

function makeNoise(seed = 1) {
  const p = new Uint8Array(512);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const fade = (t) => t * t * (3 - 2 * t);
  const h = (x, y) => p[(p[x & 255] + y) & 511] / 255;
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = fade(xf), v = fade(yf);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, oct = 5) => {
    let sum = 0, amp = 0.5, f = 1;
    for (let o = 0; o < oct; o++) { sum += noise(x * f, y * f) * amp; amp *= 0.5; f *= 2; }
    return sum;
  };
  return { noise, fbm };
}

function canvasTexture(size, paint) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  paint(img.data, size);
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.max(0, Math.min(1, v));

export function marble() {
  const { fbm } = makeNoise(7);
  return canvasTexture(512, (d, S) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = (x / S) * 6, v = (y / S) * 6, t = fbm(u, v, 5);
      const vein = Math.pow(1 - Math.abs(Math.sin((u * 0.9 + v * 0.35 + t * 6) * 1.3)), 18);
      const base = 238 + (t - 0.5) * 12, k = clamp(vein * 0.5);
      const i = (y * S + x) * 4;
      d[i] = mix(base, 160, k); d[i + 1] = mix(base - 2, 155, k); d[i + 2] = mix(base - 6, 146, k); d[i + 3] = 255;
    }
  });
}

export function wood(tone = [128, 74, 40]) {
  const { fbm, noise } = makeNoise(3);
  return canvasTexture(512, (d, S) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S;
      const ring = 0.5 + 0.5 * Math.sin((u * 30 + fbm(u * 4, v, 3) * 12) * Math.PI);
      const k = clamp(ring * 0.35 + noise(u * 200, v * 5) * 0.25 + (fbm(u * 2, v * 8, 3) - 0.5) * 0.4);
      const i = (y * S + x) * 4;
      d[i] = tone[0] * (0.78 + k * 0.4); d[i + 1] = tone[1] * (0.78 + k * 0.4); d[i + 2] = tone[2] * (0.78 + k * 0.4); d[i + 3] = 255;
    }
  });
}

export function fabric(color = [168, 92, 66]) {
  const { noise } = makeNoise(11);
  return canvasTexture(256, (d, S) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const k = 0.92 + (((x >> 1) + (y >> 1)) % 2) * 0.06 + (noise(x * 0.15, y * 0.15) - 0.5) * 0.12;
      const i = (y * S + x) * 4;
      d[i] = color[0] * k; d[i + 1] = color[1] * k; d[i + 2] = color[2] * k; d[i + 3] = 255;
    }
  });
}

export function tiles(base = [222, 226, 228], grout = [190, 192, 194], n = 4) {
  return canvasTexture(256, (d, S) => {
    const cell = S / n;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const g = x % cell < 2 || y % cell < 2;
      const c = g ? grout : base;
      const i = (y * S + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
  });
}

export function grass() {
  const { noise } = makeNoise(5);
  return canvasTexture(256, (d, S) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const k = 0.8 + noise(x * 0.3, y * 0.3) * 0.35;
      const i = (y * S + x) * 4;
      d[i] = 96 * k; d[i + 1] = 138 * k; d[i + 2] = 70 * k; d[i + 3] = 255;
    }
  });
}
