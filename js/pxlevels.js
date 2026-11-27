'use strict';
// ===== Pixel-density ladder (?px=1..5, pixel style only). Level 1 = the default build, untouched. =====
// Finer levels keep the same framing (480x270 world units on screen) but put more art pixels into every unit,
// and the art is re-pixelled for that density instead of being scaled:
//  - vector-authored sprites are re-baked and reduced straight onto the finer grid; ink lines stay 1 art px
//  - flat fills get hand-style pixel clusters (grain, specks); foliage clumps / grass blades scale with the grid
//  - hand-pixelled humans are EPX-magnified to a 4x master, re-reduced to the level grid, outlines thinned back
//    to 1px, cloth/hair get ramp shading, and the faces are re-drawn at the level's density
//  - ground at the two finest levels is generated in chunks on demand (a full 4x ground would be ~165 MB)
const PXON = STYLE === 'pixel' && PXL > 1;
let PX_THIN = PXON;
const OW = PXON ? Math.min(1, 1.3 / PXD) : 1; // outline-blob margin scale (keeps fill-style outlines ~1 art px)
if (PXON) {
  // ---- 1px ink lines at any density: dark thin strokes are scaled down to the art grid ----
  const f = Math.min(1, 1.45 / PXD), CP = CanvasRenderingContext2D.prototype, st = CP.stroke;
  const lumOf = (v) => { if (typeof v !== 'string') return 255; if (v[0] === '#') { const n = parseInt(v.slice(1, 7), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; } const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(v); return m ? m[1] * 0.3 + m[2] * 0.59 + m[3] * 0.11 : 255; };
  let bypass = 0;
  CP.stroke = function (...a) {
    if (PX_THIN && !bypass && (typeof SCR === 'undefined' || this.canvas !== SCR)) { const lw = this.lineWidth; if (lw <= 2.2 && lumOf(this.strokeStyle) < 62) { this.lineWidth = lw * f; st.apply(this, a); this.lineWidth = lw; return; } }
    return st.apply(this, a);
  };
  const L0 = D.line; D.limb = function (ctx, a, b, w, fill, outline = OUT) { bypass++; L0.call(D, ctx, [a, b], outline, w + 1.1 * f); bypass--; L0.call(D, ctx, [a, b], fill, w); };
  HUM.hiFace = true;
}
// ---------------- humans: 4x EPX master -> level grid -> 1px outlines, shading, new faces ----------------
function epx32(s, w, h) {
  const W2 = w * 2, d = new Uint32Array(W2 * h * 2), P = (i, j) => (i < 0 || j < 0 || i >= w || j >= h) ? 0 : s[j * w + i];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const E = s[j * w + i], B = P(i, j - 1), Dd = P(i - 1, j), F = P(i + 1, j), H = P(i, j + 1); let e0 = E, e1 = E, e2 = E, e3 = E;
    if (B !== H && Dd !== F) { if (Dd === B) e0 = Dd; if (B === F) e1 = F; if (Dd === H) e2 = Dd; if (H === F) e3 = F; }
    const o = j * 2 * W2 + i * 2; d[o] = e0; d[o + 1] = e1; d[o + W2] = e2; d[o + W2 + 1] = e3; }
  return d;
}
const _U = new Map(), _SH = new Map();
const hexU = (hx) => { let v = _U.get(hx); if (v === undefined) { const [r, g, b] = hex2rgb(hx); v = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0; _U.set(hx, v); } return v; };
const uHex = (u) => rgb2hex(u & 255, (u >> 8) & 255, (u >> 16) & 255);
function shU(u, k) { const key = u + ':' + k; let v = _SH.get(key); if (v === undefined) { const hx = shade(uHex(u), k); HUM.COLORS.add(hx); v = hexU(hx); _SH.set(key, v); } return v; }
HUM.hi = !PXON ? null : function (g, head, extra) {
  const { CW, CH, OX, OY } = HUM.GRID, K = PXD, OUTU = hexU(HUM.OUT);
  let x0 = CW, y0 = CH, x1 = -1, y1 = -1;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (g[y * CW + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { x0 = x1 = OX; y0 = y1 = OY; }
  const sw = x1 - x0 + 3, sh = y1 - y0 + 3, s = new Uint32Array(sw * sh);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = g[y * CW + x]; if (c) s[(y - y0 + 1) * sw + x - x0 + 1] = hexU(c); }
  const m = epx32(epx32(s, sw, sh), sw * 2, sh * 2), mw = sw * 4, mh = sh * 4;
  // reduce the 4x master onto the level grid (mode filter, majority alpha)
  const tw = Math.ceil(sw * K), th = Math.ceil(sh * K), fr = 4 / K, t = new Uint32Array(tw * th);
  for (let ty = 0; ty < th; ty++) { const ya = Math.floor(ty * fr), yb = Math.min(mh, Math.max(ya + 1, Math.floor((ty + 1) * fr)));
    for (let tx = 0; tx < tw; tx++) { const xa = Math.floor(tx * fr), xb = Math.min(mw, Math.max(xa + 1, Math.floor((tx + 1) * fr))); const area = (yb - ya) * (xb - xa);
      if (area === 1) { t[ty * tw + tx] = m[ya * mw + xa]; continue; }
      let n = 0, best = 0, bc = 0; const cnt = new Map();
      for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { const v = m[y * mw + x]; if (!v) continue; n++; const c = (cnt.get(v) || 0) + 1; cnt.set(v, c); if (c > bc || (c === bc && v === OUTU)) { bc = c; best = v; } }
      if (n * 2 >= area) t[ty * tw + tx] = best; } }
  const at = (x, y) => (x < 0 || y < 0 || x >= tw || y >= th) ? 0 : t[y * tw + x];
  // outline thinning: silhouette ring 1px, interior ink lines 1px (first row/column of each thick band)
  if (K >= 2) {
    const dist = new Uint8Array(tw * th).fill(99);
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const i = y * tw + x; if (!t[i]) { dist[i] = 0; continue; } let d = 99; if (x > 0) d = Math.min(d, dist[i - 1] + 1); else d = 1; if (y > 0) { d = Math.min(d, dist[i - tw] + 1); if (x > 0) d = Math.min(d, dist[i - tw - 1] + 1); if (x < tw - 1) d = Math.min(d, dist[i - tw + 1] + 1); } else d = 1; dist[i] = d; }
    for (let y = th - 1; y >= 0; y--) for (let x = tw - 1; x >= 0; x--) { const i = y * tw + x; if (!t[i]) continue; let d = dist[i]; if (x < tw - 1) d = Math.min(d, dist[i + 1] + 1); else d = 1; if (y < th - 1) { d = Math.min(d, dist[i + tw] + 1); if (x < tw - 1) d = Math.min(d, dist[i + tw + 1] + 1); if (x > 0) d = Math.min(d, dist[i + tw - 1] + 1); } else d = 1; dist[i] = d; }
    const band = Math.round(K), kill = new Uint8Array(tw * th);
    const fill = (x, y) => { const v = at(x, y); return v && v !== OUTU; };
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const i = y * tw + x; if (t[i] !== OUTU) continue; const d = dist[i];
      if (d === 1) { if (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1)) continue; kill[i] = 1; continue; }
      if (d <= band) { kill[i] = 1; continue; }
      if (fill(x, y - 1) || fill(x - 1, y)) continue; kill[i] = 1; }
    for (let pass = 0; pass < band + 3; pass++) { let left = 0; for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const i = y * tw + x; if (kill[i] !== 1) continue; let v = 0; for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= tw || Y >= th) continue; const j = Y * tw + X; if (t[j] && t[j] !== OUTU && kill[j] !== 1) { v = t[j]; break; } } if (v) { t[i] = v; kill[i] = 2; } else left++; } if (!left) break; }
    for (let i = 0; i < t.length; i++) if (kill[i] === 1) t[i] = OUTU;
  }
  // ramp shading + cloth folds + hair strands (finer levels have room for it)
  if (K >= 2 && head) {
    const p = head.p, src = t.slice(), A = (x, y) => (x < 0 || y < 0 || x >= tw || y >= th) ? 0 : src[y * tw + x];
    const cloth = new Set([p.tp, p.pn, p.sl, p.hd, p.vest, p.pk].filter(Boolean).map(hexU)), hair = new Set([p.hr, p.bd].map(hexU)), skin = hexU(p.sk);
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const i = y * tw + x, v = src[i]; if (!v || v === OUTU) continue;
      const below = A(x, y + 1), right = A(x + 1, y), up = A(x, y - 1), lf = A(x - 1, y), hsh = hash2(x, y, 31);
      if (cloth.has(v)) {
        if (below === OUTU || !below || right === OUTU || !right) t[i] = shU(v, -0.2);
        else if (K >= 8 / 3 && (up === OUTU || lf === OUTU)) t[i] = shU(v, 0.12);
        else if (hsh < 0.05 && A(x, y + 1) === v && A(x, y + 2) === v) { t[i] = shU(v, -0.16); t[i + tw] = shU(v, -0.16); }
      } else if (hair.has(v)) { if ((x + (y >> 1)) % 3 === 0 && hsh < 0.6) t[i] = shU(v, (y & 2) ? -0.2 : 0.16); }
      else if (v === skin && K >= 8 / 3 && (below === OUTU || right === OUTU)) t[i] = shU(v, -0.12);
    }
  }
  // face at the level's own density
  if (head && head.dir !== 'up') hiFace(t, tw, th, (OX + head.X - x0 + 1) * K, (OY + head.Y - y0 + 1) * K, K, head);
  const c = document.createElement('canvas'); c.width = tw; c.height = th; const x = c.getContext('2d'), im = x.createImageData(tw, th); new Uint32Array(im.data.buffer).set(t); x.putImageData(im, 0, 0);
  const spr = { c, w: tw / K, h: th / K, ax: OX - x0 + 1, ay: OY - y0 + 1, _px: 1, hand: 1 };
  if (extra) { Object.assign(spr, extra); if (extra.tip) spr.tip = [extra.tip[0] + 1, extra.tip[1] + 1]; }
  return spr;
};
function hiFace(t, tw, th, hx, hy, K, h) {
  const p = h.p, c = h.c, U = (hx2) => { HUM.COLORS.add(hx2); return hexU(hx2); };
  const F = (u, v, wu, hu, col) => { const a = Math.round(hx + u * K), b = Math.round(hy + v * K); const e = Math.max(a + 1, Math.round(hx + (u + wu) * K)), f = Math.max(b + 1, Math.round(hy + (v + hu) * K)); for (let y = b; y < f; y++) for (let x = a; x < e; x++) if (x >= 0 && y >= 0 && x < tw && y < th && t[y * tw + x]) t[y * tw + x] = col; };
  const P1 = (u, v, col) => { const x = Math.round(hx + u * K), y = Math.round(hy + v * K); if (x >= 0 && y >= 0 && x < tw && y < th && t[y * tw + x]) t[y * tw + x] = col; };
  const EYE = U(p.eye), WH = U(p.wh), BROW = U(c.hairStyle === 'bald' ? shade(p.sk, -0.4) : p.hrS), LIP = U(p.lip), LIPD = U(shade(p.lip, -0.3)), SKS = U(p.skS), SKD = U(p.skD), SKH = U(p.skH), BL = U(p.blush), MOU = U('#4a2420');
  const IR = U(c.eyeCol || mix(p.eye, '#5a7a8a', 0.55)), fine = K >= 2, vfine = K >= 8 / 3, hurt = h.ex === 'hurt';
  const eye = (x, iris, mir) => { // x: white start, iris: iris start (units)
    if (hurt) { F(x, 5.6, 2, 0.5, EYE); return; }
    F(x, 5, 2.05, 1.55, WH); F(iris, 5, 1, 1.9, fine ? IR : EYE); if (fine) { F(iris + (mir ? 0 : 0.35), 5.5, 0.65, 1.2, EYE); P1(iris + (mir ? 0.15 : 0.2), 5.1, WH); }
    if (vfine) F(x - 0.1, 4.8, 2.25, 0.3, EYE);
  };
  if (h.dir === 'down') {
    eye(1.9, 2.95, false); eye(6.05, 6.05, true);
    F(1.8, 4.05, 2.2, fine ? 0.45 : 0.6, BROW); F(6.0, 4.05, 2.2, fine ? 0.45 : 0.6, BROW); if (vfine) { P1(1.7, 4.4, BROW); P1(8.1, 4.4, BROW); }
    if (!c.mask) {
      if (fine) { F(4.55, 6.3, 0.45, 0.9, SKH); F(5.1, 6.6, 0.5, 0.9, SKS); F(4.4, 7.45, 1.3, 0.35, SKD); } else F(5, 7, 1, 1, SKS);
      if (c.beard) F(3.9, 8.05, 2.2, 0.6, MOU);
      else if (hurt) { F(4.1, 8, 1.8, 0.9, MOU); }
      else { F(3.8, 8.05, 2.4, 0.55, LIP); if (vfine) { F(4.0, 8.05, 2.0, 0.3, LIPD); F(4.3, 8.65, 1.4, 0.3, SKS); } }
      if (!c.beard) { F(1.5, 7.0, 1.2, 0.6, BL); F(7.3, 7.0, 1.2, 0.6, BL); }
    }
  } else { // side, facing right
    if (hurt) F(6.2, 5.8, 1.7, 0.5, EYE); else { F(6.0, 5, 1.0, 1.55, WH); F(6.95, 5, 1.0, 1.9, fine ? IR : EYE); if (fine) { F(7.25, 5.5, 0.7, 1.2, EYE); P1(7.15, 5.1, WH); } if (vfine) F(5.9, 4.8, 2.1, 0.3, EYE); }
    F(5.9, 4.05, 2.6, fine ? 0.45 : 0.6, BROW);
    if (!c.mask) { if (fine) { F(9.6, 7.3, 0.6, 0.45, SKD); F(9.2, 6.0, 0.5, 0.8, SKH); }
      if (c.beard) F(8.8, 8.05, 1.0, 0.6, MOU); else { F(8.6, 8.05, 1.1, 0.55, hurt ? MOU : LIP); if (!hurt) F(7.4, 7.1, 1.0, 0.55, BL); } }
  }
}
// ---------------- non-human sprites: hand-style pixel clusters on flat fills ----------------
function pixTexture(cv, kind) {
  const W = cv.width, H = cv.height; if (W < 8 || H < 8) return;
  const x = cv.getContext('2d', { willReadFrequently: true }), im = x.getImageData(0, 0, W, H), d = new Uint32Array(im.data.buffer), s = d.slice();
  const lut = (r, g, b) => { r = r < 0 ? 0 : r > 255 ? 255 : r; g = g < 0 ? 0 : g > 255 ? 255 : g; b = b < 0 ? 0 : b > 255 ? 255 : b; const q = PAL_LUT[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)]; return (0xff000000 | q) >>> 0; };
  const tone = (v, k) => { const r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255; return k < 0 ? lut(r * (1 + k), g * (1 + k), b * (1 + k)) : lut(r + (255 - r) * k, g + (255 - g) * k * 0.95, b + (255 - b) * k * 0.8); };
  const same = (i, j) => s[i] === s[j];
  const len = Math.max(2, Math.round(PXD * (kind === 'big' ? 1.6 : 0.9))), dens = kind === 'big' ? 0.026 : 0.03;
  for (let y = 1; y < H - 2; y++) for (let xx = 1; xx < W - len - 1; xx++) {
    const i = y * W + xx, v = s[i]; if (!(v >>> 24)) continue; const r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255; if (r * 0.3 + g * 0.59 + b * 0.11 < 45) continue;
    if (!same(i, i - 1) || !same(i, i + 1) || !same(i, i - W) || !same(i, i + W)) continue;
    const hsh = hash2(xx, y, 57);
    if (hsh < dens) { const dk = tone(v, -0.13); for (let k = 0; k < len; k++) if (s[i + k] === v) d[i + k] = dk; if (s[i + W] === v && hsh < dens * 0.4) d[i + W] = dk; }
    else if (hsh > 1 - dens * 0.45) { const lt = tone(v, 0.1); d[i] = lt; if (s[i + 1] === v) d[i + 1] = lt; }
  }
  x.putImageData(im, 0, 0);
}
// ---------------- ground chunks (finest levels) ----------------
const GCH = { on: false, src: null, size: 192, cache: new Map(), patch: null, warm: 0 };
function groundChunk(i, j) {
  const k = i + ',' + j; let c = GCH.cache.get(k); if (c) return c;
  const U = GCH.size, P = Math.round(U * PD), c2 = document.createElement('canvas'); c2.width = P; c2.height = P; const x = c2.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; const pad = 2;
  x.drawImage(GCH.src, (i * U - pad) * S, (j * U - pad) * S, (U + pad * 2) * S, (U + pad * 2) * S, -pad * PD, -pad * PD, (U + pad * 2) * PD, (U + pad * 2) * PD);
  quantize(c2, { solid: true, dither: 0, sat: 1.08, con: 1.1 }); grassClusters(c2, 77 + i * 131 + j * 977);
  const pt = GCH.patch; if (pt) x.drawImage(pt.c, pt.X0 - i * P, pt.Y0 - j * P);
  GCH.cache.set(k, c2); return c2;
}
function drawGroundChunks(ctx, cx, cy, z, LW, LH) {
  const U = GCH.size, P = Math.round(U * PD), ox = Math.round(cx * z), oy = Math.round(cy * z);
  for (let j = Math.floor(oy / P); j * P < oy + LH; j++) for (let i = Math.floor(ox / P); i * P < ox + LW; i++) { if (i < 0 || j < 0 || i * U >= WW || j * U >= WH) continue; ctx.drawImage(groundChunk(i, j), i * P - ox, j * P - oy); }
  if (GCH.cache.size > 40) { const keys = [...GCH.cache.keys()]; for (let n = 0; n < keys.length - 30; n++) GCH.cache.delete(keys[n]); }
}
// foliage at finer levels: many small leaf clusters (lit top-left, shaded bottom-right, dark gaps) on top of the clumps
function leafTex(cv, trunkFrac) {
  const W = cv.width, H = cv.height, x = cv.getContext('2d', { willReadFrequently: true }), im = x.getImageData(0, 0, W, H), d = new Uint32Array(im.data.buffer), s = d.slice();
  const lut = (r, g, b) => { r = r < 0 ? 0 : r > 255 ? 255 : r | 0; g = g < 0 ? 0 : g > 255 ? 255 : g | 0; b = b < 0 ? 0 : b > 255 ? 255 : b | 0; return (0xff000000 | PAL_LUT[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)]) >>> 0; };
  const ok = (i) => { const v = s[i]; if (!(v >>> 24)) return false; const r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255; return g >= r && g >= b - 6 && r * 0.3 + g * 0.59 + b * 0.11 > 30; };
  const yMax = Math.round(H * (1 - trunkFrac)), r = R.make(W * 7 + H), n = W * yMax / 9;
  const shapes = [[[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]]];
  for (let k = 0; k < n; k++) { const px = r.int(1, W - 3), py = r.int(1, yMax - 3), i = py * W + px; if (!ok(i)) continue;
    const lit = -(px / W - 0.5) * 0.8 - (py / yMax - 0.5) * 1.2 + (r() - 0.5) * 0.9, v = s[i], R0 = v & 255, G0 = (v >> 8) & 255, B0 = (v >> 16) & 255;
    const col = lit > 0.35 ? lut(R0 + 18, G0 + 26, B0 + 8) : lit < -0.35 ? lut(R0 * 0.7, G0 * 0.74, B0 * 0.82) : null; if (!col) continue;
    for (const [a, b] of shapes[r.int(0, 3)]) { const j = (py + b) * W + px + a; if (ok(j)) d[j] = col; }
    if (lit < -0.35) { const j = (py + 2) * W + px; if (ok(j) && r() < 0.5) d[j] = lut(R0 * 0.5, G0 * 0.55, B0 * 0.65); } }
  x.putImageData(im, 0, 0);
}
