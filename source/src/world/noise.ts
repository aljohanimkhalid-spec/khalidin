/* Small deterministic 2D simplex noise + RNG, used to shape the valley. */

export function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const grad = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
const perm = new Uint8Array(512);
(() => {
  const r = rng(1448);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
})();

const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
export function simplex(xin: number, yin: number) {
  const s = (xin + yin) * F2;
  const i = Math.floor(xin + s), j = Math.floor(yin + s);
  const t = (i + j) * G2;
  const x0 = xin - (i - t), y0 = yin - (j - t);
  const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
  const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
  const ii = i & 255, jj = j & 255;
  let n = 0;
  const c = (x: number, y: number, g: number) => {
    let tt = 0.5 - x * x - y * y;
    if (tt < 0) return 0;
    tt *= tt; const gg = grad[g % 8];
    return tt * tt * (gg[0] * x + gg[1] * y);
  };
  n += c(x0, y0, perm[ii + perm[jj]]);
  n += c(x1, y1, perm[ii + i1 + perm[jj + j1]]);
  n += c(x2, y2, perm[ii + 1 + perm[jj + 1]]);
  return 70 * n;
}

export function fbm(x: number, y: number, oct = 4) {
  let a = 0.5, f = 1, v = 0;
  for (let o = 0; o < oct; o++) { v += a * simplex(x * f, y * f); f *= 2.03; a *= 0.5; }
  return v;
}
