'use strict';
// ===== Pixel-art pipeline =====
// The art is authored as vector shapes (S px/unit). At boot every baked sprite, the ground and the pond bed
// are reduced onto a true pixel grid (PD px per world unit), alpha-thresholded, snapped to one shared
// limited palette (median-cut) and given a crisp 1px dark outline. The world is then rendered into a
// low-res buffer (~640x360) and upscaled with nearest-neighbour at an integer factor.
const PD = STYLE === 'hd' ? 2 : PXD;                  // art pixels per world unit (player ~22px tall, tile 24px)
let XPAL = null, PAL_LUT = null;  // palette [[r,g,b]...], LUT 32^3 -> packed rgb
const OUTLINE_RGB = [22, 14, 20];
function _down(src, sw, sh, dw, dh, dx = 0, dy = 0) {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(dw)); c.height = Math.max(1, Math.ceil(dh)); const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, src.width, src.height, dx, dy, sw, sh); return c;
}
// reduce one sprite in place: keeps drawSpr / drawImage(spr.c, x-ax, y-ay, w, h) semantics but 1:1 on the pixel grid
function pixelSpr(spr) {
  if (!spr || !spr.c || spr._px) return;
  const ax = spr.ax || 0, ay = spr.ay || 0;
  const apx = Math.round(ax * PD), apy = Math.round(ay * PD);
  const offX = apx - ax * PD, offY = apy - ay * PD;
  const dw = Math.max(1, Math.ceil(spr.w * PD + offX + 0.5)), dh = Math.max(1, Math.ceil(spr.h * PD + offY + 0.5));
  // 4x supersample on the target grid, then pick a representative (non-blended) colour per 4x4 block
  const K = PD >= 2 ? 2 : 4, KK = K * K / 16, hi = _down(spr.c, spr.w * PD * K, spr.h * PD * K, dw * K, dh * K, offX * K, offY * K);
  const sd = hi.getContext('2d').getImageData(0, 0, dw * K, dh * K).data, HW = dw * K;
  const c = document.createElement('canvas'); c.width = dw; c.height = dh; const x = c.getContext('2d', { willReadFrequently: true }); const im = x.createImageData(dw, dh), d = im.data;
  const thr = (spr.thin ? 4 : 7) * KK, ndk = K === 4 ? 5 : 2;
  for (let y = 0; y < dh; y++) for (let xx = 0; xx < dw; xx++) {
    let n = 0, r = 0, g = 0, b = 0, nd = 0, dr = 0, dg = 0, db = 0, dl = 1e9;
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const k = ((y * K + j) * HW + xx * K + i) * 4; if (sd[k + 3] < 128) continue; n++; const R0 = sd[k], G0 = sd[k + 1], B0 = sd[k + 2]; r += R0; g += G0; b += B0; const l = R0 * 0.3 + G0 * 0.59 + B0 * 0.11; if (l < 42) { nd++; if (l < dl) { dl = l; dr = R0; dg = G0; db = B0; } } }
    const o = (y * dw + xx) * 4; if (n < thr) continue;
    if (nd >= ndk) { d[o] = dr; d[o + 1] = dg; d[o + 2] = db; d[o + 3] = 255; continue; }
    r /= n; g /= n; b /= n; let best = 1e9;
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const k = ((y * K + j) * HW + xx * K + i) * 4; if (sd[k + 3] < 128) continue; const R0 = sd[k], G0 = sd[k + 1], B0 = sd[k + 2]; if (R0 * 0.3 + G0 * 0.59 + B0 * 0.11 < 42) continue; const e = (R0 - r) ** 2 + (G0 - g) ** 2 + (B0 - b) ** 2; if (e < best) { best = e; d[o] = R0; d[o + 1] = G0; d[o + 2] = B0; d[o + 3] = 255; } }
  }
  x.putImageData(im, 0, 0);
  spr.c = c; spr.ax = apx / PD; spr.ay = apy / PD; spr.w = dw / PD; spr.h = dh / PD; spr._px = 1;
}
function collectSprs(root, out, seen, depth = 0) {
  if (!root || typeof root !== 'object' || seen.has(root) || depth > 6) return; seen.add(root);
  if (root.c && root.c.getContext && typeof root.w === 'number') { out.push(root); }
  if (root instanceof HTMLCanvasElement) return;
  for (const k of Object.keys(root)) { const v = root[k]; if (v && typeof v === 'object') collectSprs(v, out, seen, depth + 1); }
}
// ---- palette (median cut over the reduced art) ----
function medianCut(px, n) {
  let boxes = [px];
  while (boxes.length < n) {
    let bi = -1, bs = -1, bc = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let lo = 255, hi = 0; for (let j = 0; j < b.length; j += 3) { const v = b[j][c]; if (v < lo) lo = v; if (v > hi) hi = v; } const s = (hi - lo) * (c === 1 ? 1.2 : 1) * Math.sqrt(b.length); if (s > bs) { bs = s; bi = i; bc = c; } } });
    if (bi < 0) break; const b = boxes[bi]; b.sort((p, q) => p[bc] - q[bc]); const m = b.length >> 1; boxes.splice(bi, 1, b.slice(0, m), b.slice(m));
  }
  return boxes.map(b => { let r = 0, g = 0, bl = 0; for (const p of b) { r += p[0]; g += p[1]; bl += p[2]; } return [r / b.length | 0, g / b.length | 0, bl / b.length | 0]; });
}
function buildPalette(canvases, n) {
  const px = [];
  for (const c of canvases) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const step = Math.max(1, Math.floor(d.length / 4 / 3000)) * 4; for (let i = 0; i < d.length; i += step) if (d[i + 3] > 160) px.push([d[i], d[i + 1], d[i + 2]]); }
  const pal = medianCut(px, n);
  // add fixed anchors: outline, deep night, highlight
  pal.push(OUTLINE_RGB, [10, 8, 14], [244, 232, 208], [255, 214, 120], [232, 90, 40], [196, 255, 120], [14, 26, 56], [30, 52, 92], [255, 150, 50], [120, 160, 200]);
  return pal;
}
function buildLUT() {
  PAL_LUT = new Uint32Array(32768);
  for (let r = 0; r < 32; r++) for (let g = 0; g < 32; g++) for (let b = 0; b < 32; b++) {
    const R = r * 8 + 4, Gc = g * 8 + 4, B = b * 8 + 4; let best = 0, bd = 1e9;
    for (let i = 0; i < XPAL.length; i++) { const p = XPAL[i]; const rm = (R + p[0]) / 2; const dr = R - p[0], dg = Gc - p[1], db = B - p[2]; const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db; if (d < bd) { bd = d; best = i; } }
    const p = XPAL[best]; PAL_LUT[(r << 10) | (g << 5) | b] = p[0] | (p[1] << 8) | (p[2] << 16);
  }
}
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);
// snap a canvas to the palette; opts: outline (1px inner dark rim), dither (ordered, amplitude in 0..255), solid (no alpha)
function quantize(c, opts = {}) {
  const x = c.getContext('2d'), W = c.width, H = c.height, im = x.getImageData(0, 0, W, H), d = im.data;
  const sat = opts.sat || 1.12, con = opts.con || 1.06, dith = opts.dither || 0;
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    const i = (y * W + xx) * 4; let a = d[i + 3];
    if (!opts.solid) { if (a < 128) { d[i + 3] = 0; continue; } d[i + 3] = 255; if (a < 250) { const k = 255 / a; d[i] = Math.min(255, d[i] * k); d[i + 1] = Math.min(255, d[i + 1] * k); d[i + 2] = Math.min(255, d[i + 2] * k); } }
    let r = d[i], g = d[i + 1], b = d[i + 2]; const l = (r * 0.3 + g * 0.59 + b * 0.11);
    r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat; r = 128 + (r - 128) * con; g = 128 + (g - 128) * con; b = 128 + (b - 128) * con;
    if (dith) { const t = BAYER4[(y & 3) * 4 + (xx & 3)] * dith; r += t; g += t; b += t; }
    r = r < 0 ? 0 : r > 255 ? 255 : r; g = g < 0 ? 0 : g > 255 ? 255 : g; b = b < 0 ? 0 : b > 255 ? 255 : b;
    const p = PAL_LUT[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)]; d[i] = p & 255; d[i + 1] = (p >> 8) & 255; d[i + 2] = (p >> 16) & 255;
  }
  if (opts.outline && W > 4 && H > 4) {
    const op = (xx, y) => xx >= 0 && y >= 0 && xx < W && y < H && d[(y * W + xx) * 4 + 3] > 0;
    const edge = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) if (op(xx, y) && (!op(xx - 1, y) || !op(xx + 1, y) || !op(xx, y - 1) || !op(xx, y + 1))) edge[y * W + xx] = 1;
    for (let k = 0; k < W * H; k++) if (edge[k]) { const i = k * 4; const lum = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; if (lum > 200 && opts.keepLight) continue; const m = 0.78; const r = d[i] * (1 - m) + OUTLINE_RGB[0] * m, g = d[i + 1] * (1 - m) + OUTLINE_RGB[1] * m, b = d[i + 2] * (1 - m) + OUTLINE_RGB[2] * m; const p = PAL_LUT[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)]; d[i] = p & 255; d[i + 1] = (p >> 8) & 255; d[i + 2] = (p >> 16) & 255; }
  }
  if (opts.rim && W > 6 && H > 6) {
    // light from top-left: pixels whose up/left neighbour is empty or outline get one ramp step lighter
    const src = new Uint8ClampedArray(d); const A = (xx, y) => xx < 0 || y < 0 || xx >= W || y >= H ? 0 : src[(y * W + xx) * 4 + 3];
    const dark = (xx, y) => { const i = (y * W + xx) * 4; return src[i] + src[i + 1] + src[i + 2] < 110; };
    for (let y = 1; y < H - 1; y++) for (let xx = 1; xx < W - 1; xx++) { const i = (y * W + xx) * 4; if (!src[i + 3] || dark(xx, y)) continue;
      const up = !A(xx, y - 1) || dark(xx, y - 1), lf = !A(xx - 1, y) || dark(xx - 1, y);
      if (up && (lf || !A(xx, y - 2) || dark(xx, y - 2))) { const r = d[i] + (255 - d[i]) * 0.28 + 6, g = d[i + 1] + (240 - d[i + 1]) * 0.26, b = d[i + 2] + (200 - d[i + 2]) * 0.18; const q = PAL_LUT[((Math.min(255, r) >> 3) << 10) | ((Math.min(255, g) >> 3) << 5) | (Math.min(255, b) >> 3)]; d[i] = q & 255; d[i + 1] = (q >> 8) & 255; d[i + 2] = (q >> 16) & 255; } }
  }
  x.putImageData(im, 0, 0); return c;
}
// scatter pixel grass clusters on the quantized ground
function grassClusters(c, seed = 77) {
  const x = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height, im = x.getImageData(0, 0, W, H), d = im.data; const r = R.make(seed);
  const set = (xx, y, k) => { if (xx < 0 || y < 0 || xx >= W || y >= H) return; const i = (y * W + xx) * 4; const R0 = d[i], G0 = d[i + 1], B0 = d[i + 2]; if (!(G0 > R0 + 4 && G0 > B0 + 4)) return; let rr, gg, bb; if (k > 0) { rr = R0 + 22; gg = G0 + 26; bb = B0 + 8; } else { rr = R0 * 0.72; gg = G0 * 0.74; bb = B0 * 0.8; } const q = PAL_LUT[((Math.min(255, rr) >> 3) << 10) | ((Math.min(255, gg) >> 3) << 5) | (Math.min(255, bb) >> 3)]; d[i] = q & 255; d[i + 1] = (q >> 8) & 255; d[i + 2] = (q >> 16) & 255; };
  const shapes = [[[0, 0], [1, -1], [2, 0]], [[0, 0], [0, -1], [1, -2], [2, -1], [2, 0]], [[0, 0], [1, -1]], [[0, 0], [1, 0], [1, -1], [2, 0], [3, -1]], [[0, 0]]];
  for (let n = 0; n < W * H / 26; n++) { const xx = r.int(0, W - 1), y = r.int(0, H - 1), s = shapes[r.int(0, shapes.length - 1)], k = r() < 0.55 ? 1 : -1; for (const [a, b] of s) set(xx + a, y + b, k); if (k > 0 && r() < 0.5) for (const [a, b] of s) set(xx + a, y + b + 1, -1); }
  if (STYLE === 'pixel' && PD >= 2) { // finer levels: taller hand-pixelled blades (dark root, lit tip) and clover dots
    const bl = Math.round(PD * 1.5);
    for (let n = 0; n < W * H / 70; n++) { let xx = r.int(0, W - 1), y = r.int(0, H - 1); const len = r.int(Math.max(2, bl - 2), bl + 1), lean = r() < 0.5 ? -1 : 1;
      for (let k = 0; k < len; k++) { set(xx, y - k, k < len / 2 ? -1 : 1); if (k > 0 && r() < 0.35) xx += lean; } }
    for (let n = 0; n < W * H / 900; n++) { const xx = r.int(0, W - 1), y = r.int(0, H - 1); set(xx, y, 1); set(xx + 1, y, 1); set(xx, y + 1, -1); set(xx + 1, y + 1, -1); }
  }
  x.putImageData(im, 0, 0);
}
// hand-placed pixel dirt: clustered tones, ragged grass edge, pebbles and cracks (replaces soft blob clearing)
function pixelDirt(c, cx, cy, rx, ry, patch) {
  const X0 = Math.floor((cx - rx - 12) * PD), Y0 = Math.floor((cy - ry - 12) * PD), W = Math.ceil((rx + 12) * 2 * PD), H = Math.ceil((ry + 12) * 2 * PD);
  if (patch) { c = document.createElement('canvas'); c.width = W; c.height = H; }
  const x = c.getContext('2d', { willReadFrequently: true });
  const im = patch ? x.createImageData(W, H) : x.getImageData(X0, Y0, W, H), d = im.data, r = R.make(91), DS = STYLE === 'pixel' ? PD : 1, DN = DS * DS;
  const snap = (h) => { const v = parseInt(h.slice(1), 16); const q = PAL_LUT[(((v >> 16) >> 3) << 10) | ((((v >> 8) & 255) >> 3) << 5) | ((v & 255) >> 3)]; return [q & 255, (q >> 8) & 255, (q >> 16) & 255]; };
  const T = (STYLE === 'pixel' && PD >= 2 ? ['#463c30', '#544838', '#62553f', '#6f6248', '#7d6f53'] : ['#4c3c2a', '#5c4a32', '#6a563a', '#7a6444', '#8a7450']).map(snap), GR = ['#3e5a2a', '#4e6c30'].map(snap), PB = ['#a09480', '#6a6058', '#3a302a'].map(snap);
  const inside = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const wx = (X0 + i) / PD, wy = (Y0 + j) / PD, dd = Math.hypot((wx - cx) / rx, (wy - cy) / ry);
    const edge = 0.78 + vnoise(wx / 11, wy / 11, 5) * 0.32 + vnoise(wx / 3.5, wy / 3.5, 6) * 0.12;
    if (dd > edge) continue; inside[j * W + i] = 1;
    // tone: big soft clusters + small clumps, banded (no dither), darker toward the rim, lighter where trampled near the fire
    const fq = STYLE === 'hd' ? 0.55 : 1; let v = vnoise(wx / (7 * fq), wy / (7 * fq), 7) * 0.65 + vnoise(wx / (2.6 * fq), wy / (2.6 * fq), 8) * 0.35 + (0.5 - dd) * 0.35;
    let k = v < 0.32 ? 0 : v < 0.45 ? 1 : v < 0.6 ? 2 : v < 0.74 ? 3 : 4; if (STYLE === 'hd') k = Math.min(3, Math.max(1, k)); let col = T[k];
    if (edge - dd < 0.07 && vnoise(wx / 2, wy / 2, 9) > 0.45) col = GR[(i + j) & 1]; // grass creeping onto the dirt
    const o = (j * W + i) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  const set = (i, j, col) => { if (i < 0 || j < 0 || i >= W || j >= H || !inside[j * W + i]) return; const o = (j * W + i) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; };
  // shadow pixel under each dirt-edge pixel that borders grass above (gives the clearing a slight sunken edge)
  for (let j = 1; j < H; j++) for (let i = 0; i < W; i++) if (inside[j * W + i] && !inside[(j - 1) * W + i]) set(i, j, T[0]);
  // pebbles: light top, dark underside
  if (DS < 2) for (let n = 0; n < Math.round(70 * DN); n++) { const i = r.int(0, W - 1), j = r.int(0, H - 1); if (!inside[j * W + i]) continue; const big = r() < 0.3; set(i, j, PB[0]); if (big) { set(i + 1, j, PB[0]); set(i, j + 1, PB[1]); set(i + 1, j + 1, PB[1]); set(i, j + 2, PB[2]); set(i + 1, j + 2, PB[2]); } else set(i, j + 1, PB[2]); }
  else { // finer grids: pebbles are little shaded ovals (lit top-left, dark underside, 1px cast shadow) instead of 2x3 blocks
    for (let n = 0; n < Math.round(46 * DN); n++) { const i = r.int(0, W - 1), j = r.int(0, H - 1); if (!inside[j * W + i]) continue; const rw = r.range(0.5, r() < 0.2 ? 1.6 : 1) * DS * 0.9, rh = rw * r.range(0.55, 0.8);
      for (let b = -Math.ceil(rh) - 1; b <= Math.ceil(rh) + 1; b++) for (let a = -Math.ceil(rw) - 1; a <= Math.ceil(rw) + 1; a++) { const e = (a / Math.max(0.6, rw)) ** 2 + (b / Math.max(0.6, rh)) ** 2; if (e <= 1) set(i + a, j + b, (a + b) / (rw + rh) < -0.25 ? PB[0] : b > rh * 0.35 ? PB[2] : PB[1]); else if (e <= 1.9 && b > 0 && a >= 0) set(i + a, j + b, T[0]); } }
    for (let n = 0; n < Math.round(900 * DN); n++) { const i = r.int(0, W - 1), j = r.int(0, H - 1); if (inside[j * W + i]) set(i, j, r() < 0.5 ? T[1] : T[3]); }
  }
  // short cracks / footprints
  for (let n = 0; n < Math.round(26 * DN); n++) { let i = r.int(0, W - 1), j = r.int(0, H - 1); if (!inside[j * W + i]) continue; const len = r.int(3, 6) * (DS < 2 ? 1 : Math.round(DS * 0.75)); for (let k = 0; k < len; k++) { set(i, j, T[0]); if (DS >= 2 && k % 2) set(i, j + 1, T[3]); i += r() < 0.7 ? 1 : 0; j += r() < 0.35 ? (r() < 0.5 ? 1 : -1) : 0; } }
  for (let n = 0; n < Math.round(18 * DN); n++) { const i = r.int(0, W - 3), j = r.int(0, H - 2); if (!inside[j * W + i]) continue; set(i, j, T[1]); set(i + 1, j, T[1]); set(i, j + 1, T[0]); set(i + 1, j + 1, T[0]); }
  if (patch) { x.putImageData(im, 0, 0); return { c, X0, Y0 }; }
  x.putImageData(im, X0, Y0);
}
// crisp foliage: scalloped leaf-clump pattern (dark crescent under each clump, light fleck on the lit side)
function leafCrisp(c, trunkFrac) {
  const x = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height, im = x.getImageData(0, 0, W, H), d = im.data, src = new Uint8ClampedArray(d);
  const lum = (i) => src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11, A = (xx, y) => xx >= 0 && y >= 0 && xx < W && y < H && src[(y * W + xx) * 4 + 3] > 0 && lum((y * W + xx) * 4) > 34;
  const put = (i, r, g, b) => { r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b)); const q = PAL_LUT[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)]; d[i] = q & 255; d[i + 1] = (q >> 8) & 255; d[i + 2] = (q >> 16) & 255; };
  const yMax = Math.round(H * (1 - trunkFrac)); let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0; y < yMax; y++) for (let xx = 0; xx < W; xx++) if (A(xx, y)) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.max(1, (x1 - x0) / 2), ry = Math.max(1, (y1 - y0) / 2);
  const CX = PXON ? Math.round(5 * Math.sqrt(PD)) : 5, CY = PXON ? Math.round(4 * Math.sqrt(PD)) : 4, ctr = (gx, gy) => [gx * CX + 1 + hash2(gx, gy, 11) * (CX - 1), gy * CY + 1 + hash2(gx, gy, 12) * (CY - 1)];
  for (let y = 0; y < yMax; y++) for (let xx = 0; xx < W; xx++) {
    if (!A(xx, y)) continue; const i = (y * W + xx) * 4, gx = Math.floor(xx / CX), gy = Math.floor(y / CY);
    let d1 = 1e9, d2 = 1e9, c1 = null;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const c = ctr(gx + ox, gy + oy), dx = (xx - c[0]) / 1.25, dy = y - c[1], dd = dx * dx + dy * dy; if (dd < d1) { d2 = d1; d1 = dd; c1 = c; } else if (dd < d2) d2 = dd; }
    const edge = Math.sqrt(d2) - Math.sqrt(d1), below = y > c1[1], lit = -(xx - cx) / rx * 0.45 - (y - cy) / ry * 0.75;
    if (edge < 1.1 && below && A(xx, y + 1)) put(i, src[i] * 0.72, src[i + 1] * 0.74, src[i + 2] * 0.82); // clump underside shadow
    else if (d1 < 1.3 && y < c1[1] && xx <= c1[0] + 0.5 && lit > -0.25) put(i, src[i] + 26, src[i + 1] + 24, src[i + 2] + 10); // lit fleck
  }
  x.putImageData(im, 0, 0);
}
function pixelizeWorld() {
  if (SMOOTH) { smoothWorld(); return; }
  const t0 = performance.now();
  const sprs = [], seen = new Set();
  collectSprs(SPR, sprs, seen); const charN = sprs.length; collectSprs(ENV, sprs, seen); for (const b of W.buildings) collectSprs(b.spr, sprs, seen);
  for (const s of sprs) pixelSpr(s);
  // ground + pond bed
  const gw = Math.round(WW * PD), gh = Math.round(WH * PD);
  if (STYLE === 'pixel' && PD > 2) { GCH.on = true; GCH.src = GROUND; GROUND = _down(GROUND, WW, WH, WW, WH); } // finest levels: chunked ground, PD1 proxy only feeds the palette
  else GROUND = _down(GROUND, gw, gh, gw, gh);
  const pb = PONDBED; const px0 = Math.floor(pb.x * PD), py0 = Math.floor(pb.y * PD), pw = Math.ceil((pb.x + pb.w) * PD) - px0, ph = Math.ceil((pb.y + pb.h) * PD) - py0;
  PONDBED = { c: _down(pb.c, pb.w * PD, pb.h * PD, pw, ph, pb.x * PD - px0, pb.y * PD - py0), x: px0 / PD, y: py0 / PD, w: pw / PD, h: ph / PD };
  // icons: 24px pixel icons
  for (const id of Object.keys(ICON)) { ICON[id] = _down(ICON[id], 24, 24, 24, 24); }
  // palette from everything
  const base = sprs.filter(s => !s.hand); // hand-pixelled humans already use their own exact colours
  XPAL = buildPalette([...base.filter((s, i) => i % 3 === 0).map(s => s.c), GROUND, PONDBED.c, ...Object.values(ICON)], STYLE === 'hd' ? 150 : [74, 74, 84, 96, 120][PXL]);
  if (typeof HUM !== 'undefined') for (const hx of HUM.COLORS) { const v = parseInt(hx.slice(1), 16), c = [v >> 16, (v >> 8) & 255, v & 255]; if (!XPAL.some(p => Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) + Math.abs(p[2] - c[2]) < 7)) XPAL.push(c); }
  buildLUT();
  for (let i = 0; i < sprs.length; i++) { const s = sprs[i]; if (s.hand) continue; quantize(s.c, { outline: !s.noOutline && s.c.width > 5 && s.c.height > 5, rim: true }); }
  for (const t of ENV.leafy) leafCrisp(t.c, 0.42); for (const b of ENV.bushes) leafCrisp(b.c, 0);
  if (PXON) { for (const t of ENV.leafy) leafTex(t.c, 0.42); for (const b of ENV.bushes) leafTex(b.c, 0); }
  if (GCH.on) { GCH.patch = pixelDirt(null, 960, 626, 112, 72, true); GROUND = null; }
  else { quantize(GROUND, { solid: true, dither: 0, sat: 1.08, con: 1.1 }); grassClusters(GROUND); pixelDirt(GROUND, 960, 626, 112, 72); }
  if (PXON) { for (const s of sprs) if (!s.hand && s.c.width * s.c.height > 120) pixTexture(s.c, s.c.width * s.c.height > 20000 ? 'big' : ''); }
  quantize(PONDBED.c, { dither: 18 });
  for (const id of Object.keys(ICON)) { quantize(ICON[id], { outline: true, keepLight: true }); try { ICON_URL[id] = ICON[id].toDataURL('image/png'); } catch (e) {} }
  console.log('pixelize ms', Math.round(performance.now() - t0), 'sprites', sprs.length, 'chars', charN, 'palette', XPAL.length);
}
