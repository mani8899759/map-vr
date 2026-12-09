import * as THREE from "three";

// Small, fast value-noise + fBm for procedural textures (generated once, on the device).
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
  // tileable fBm over a period
  const fbm = (x, y, oct = 5, period = 8) => {
    let sum = 0, amp = 0.5, f = 1;
    for (let o = 0; o < oct; o++) {
      const P = period * f;
      const nx = x * f, ny = y * f;
      const fx = (nx % P) / P, fy = (ny % P) / P;
      const n =
        noise(nx, ny) * (1 - fx) * (1 - fy) +
        noise(nx - P, ny) * fx * (1 - fy) +
        noise(nx, ny - P) * (1 - fx) * fy +
        noise(nx - P, ny - P) * fx * fy;
      sum += n * amp; amp *= 0.5; f *= 2;
    }
    return sum;
  };
  return { noise, fbm };
}

function canvasTexture(size, paint, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  paint(img.data, size);
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.max(0, Math.min(1, v));

// Polished white marble with soft grey/gold veins
export function marbleTexture(repeat = [2, 2]) {
  const { fbm } = makeNoise(7);
  return canvasTexture(1024, (d, S) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = (x / S) * 8, v = (y / S) * 8;
      const t = fbm(u, v, 6, 8);
      const vein = Math.pow(1 - Math.abs(Math.sin((u * 0.9 + v * 0.35 + t * 6) * 1.3)), 18);
      const fine = Math.pow(1 - Math.abs(Math.sin((u * 2.2 - v * 0.8 + t * 9) * 1.7)), 40) * 0.5;
      const base = 238 + (t - 0.5) * 14;
      const k = clamp(vein * 0.55 + fine * 0.35);
      const i = (y * S + x) * 4;
      d[i] = mix(base, 150, k); d[i + 1] = mix(base - 2, 146, k); d[i + 2] = mix(base - 6, 136, k); d[i + 3] = 255;
    }
  }, { repeat });
}

// Warm teak/walnut wood grain (grain runs vertically)
export function woodTexture(repeat = [1, 1], tone = [122, 70, 38]) {
  const { fbm, noise } = makeNoise(3);
  return canvasTexture(1024, (d, S) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S;
      const warp = fbm(u * 4, v * 1, 4, 4) * 3;
      const ring = 0.5 + 0.5 * Math.sin((u * 40 + warp * 4) * Math.PI);
      const streak = noise(u * 300, v * 6) * 0.25;
      const k = clamp(ring * 0.35 + streak + (fbm(u * 2, v * 8, 3, 8) - 0.5) * 0.4);
      const i = (y * S + x) * 4;
      d[i] = tone[0] * (0.78 + k * 0.4); d[i + 1] = tone[1] * (0.78 + k * 0.4); d[i + 2] = tone[2] * (0.78 + k * 0.4); d[i + 3] = 255;
    }
  }, { repeat });
}

// Woven fabric for sofa / rug
export function fabricTexture(color = [168, 92, 66], repeat = [4, 4], weave = 2) {
  const { noise } = makeNoise(11);
  return canvasTexture(512, (d, S) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const w = ((Math.floor(x / weave) + Math.floor(y / weave)) % 2) * 0.06;
      const n = (noise(x * 0.15, y * 0.15) - 0.5) * 0.12;
      const k = 0.92 + w + n;
      const i = (y * S + x) * 4;
      d[i] = color[0] * k; d[i + 1] = color[1] * k; d[i + 2] = color[2] * k; d[i + 3] = 255;
    }
  }, { repeat });
}

// Subtle plaster / painted wall
export function wallTexture(color = [242, 237, 229], repeat = [2, 2]) {
  const { fbm } = makeNoise(5);
  return canvasTexture(512, (d, S) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = (fbm((x / S) * 8, (y / S) * 8, 4, 8) - 0.5) * 0.035;
      const i = (y * S + x) * 4;
      d[i] = color[0] * (1 + n); d[i + 1] = color[1] * (1 + n); d[i + 2] = color[2] * (1 + n); d[i + 3] = 255;
    }
  }, { repeat });
}

// Geometric rug pattern
export function rugTexture() {
  const { noise } = makeNoise(17);
  return canvasTexture(1024, (d, S) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S;
      const border = u < 0.06 || u > 0.94 || v < 0.06 || v > 0.94;
      const inner = (u > 0.09 && u < 0.91 && v > 0.09 && v < 0.91);
      const diamond = (Math.abs(((u * 6) % 1) - 0.5) + Math.abs(((v * 4) % 1) - 0.5)) < 0.18;
      let c = [214, 204, 188];
      if (border) c = [58, 64, 72];
      else if (!inner) c = [196, 160, 112];
      else if (diamond) c = [92, 104, 112];
      const n = 0.93 + noise(x * 0.5, y * 0.5) * 0.12;
      const i = (y * S + x) * 4;
      d[i] = c[0] * n; d[i + 1] = c[1] * n; d[i + 2] = c[2] * n; d[i + 3] = 255;
    }
  });
}
