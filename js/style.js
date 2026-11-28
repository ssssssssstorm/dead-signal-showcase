'use strict';
// ===== Alternative render styles (?style=hd|smooth|paint|cine). Default 'pixel' is untouched. =====
let STYLE_POST = null, STYLE_FRAME = null;
// --- painterly: outlines become thin, translucent edges (set before any sprite is baked) ---
let PAINT_BAKE = STYLE === 'paint';
if (STYLE === 'paint') {
  // any dark outline stroke drawn while baking becomes a faint edge (painterly look has no ink lines)
  const desc = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'strokeStyle');
  const dark = (v) => { if (typeof v !== 'string' || v[0] !== '#' || v.length < 7) return false; const n = parseInt(v.slice(1, 7), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) < 40; };
  Object.defineProperty(CanvasRenderingContext2D.prototype, 'strokeStyle', { configurable: true, get() { return desc.get.call(this); }, set(v) { desc.set.call(this, PAINT_BAKE && dark(v) ? 'rgba(24,18,14,0.16)' : v); } });
  const soft = (col, lw) => { if (typeof col !== 'string') return [col, lw]; const h = col[0] === '#' && col.length >= 7 ? col : null; if (!h) return [col, lw]; const [r, g, b] = hex2rgb(h); if (r * 0.3 + g * 0.59 + b * 0.11 > 46) return [col, lw]; return ['rgba(24,18,14,0.16)', lw * 0.6]; };
  const wrap = (k, oi) => { const f = D[k]; D[k] = function (ctx, ...a) { const o = a.length > oi ? a[oi] : OUT; if (o) { const [c2, l2] = soft(o, a.length > oi + 1 && a[oi + 1] !== undefined ? a[oi + 1] : 1); a[oi] = c2; a[oi + 1] = l2; } return f.call(D, ctx, ...a); }; };
  wrap('blob', 2); wrap('sblob', 2); wrap('ell', 5); wrap('rr', 6);
  const fl = D.line; D.line = function (ctx, pts, col, lw = 1, cap) { if (col === OUT || col === '#1a1216' || col === '#16110e') { col = 'rgba(30,22,16,0.2)'; } return fl.call(D, ctx, pts, col, lw, cap); };
}
// scale2x (EPX) for the hand-pixelled humans on the 2x HD grid: keeps the drawn faces, doubles the resolution, smooths diagonals
function scale2x(src) {
  const w = src.width, h = src.height, sd = src.getContext('2d').getImageData(0, 0, w, h).data, c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
  const x = c.getContext('2d'), im = x.createImageData(w * 2, h * 2), d = new Uint32Array(im.data.buffer), s = new Uint32Array(sd.buffer.slice(0));
  const P = (i, j) => (i < 0 || j < 0 || i >= w || j >= h) ? 0 : s[j * w + i];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const E = P(i, j), B = P(i, j - 1), Dd = P(i - 1, j), F = P(i + 1, j), H = P(i, j + 1); let e0 = E, e1 = E, e2 = E, e3 = E;
    if (B !== H && Dd !== F) { if (Dd === B) e0 = Dd; if (B === F) e1 = F; if (Dd === H) e2 = Dd; if (H === F) e3 = F; }
    const o = j * 2 * w * 2 + i * 2; d[o] = e0; d[o + 1] = e1; d[o + w * 2] = e2; d[o + w * 2 + 1] = e3; }
  x.putImageData(im, 0, 0); return c;
}
HUM.upscale = function (spr) { const seen = new Set(); (function walk(o) { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); if (o.c && o.hand) { o.c = scale2x(o.c); return; } for (const k of Object.keys(o)) walk(o[k]); })(spr); };
// --- smooth styles: no pixel grid; ground gets a painted dirt clearing, sprites stay anti-aliased ---
function smoothClearing(g, cx, cy, rx, ry) {
  const x = g.getContext('2d'); x.save(); x.scale(S, S); const r = R.make(404);
  const shape = (k, sd) => { const pts = []; for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, n = k * (0.84 + vnoise(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2 + 5, sd) * 0.3); pts.push([cx + Math.cos(a) * rx * n, cy + Math.sin(a) * ry * n]); } x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); };
  x.filter = `blur(${2.5 * S}px)`; shape(1.04, 3); x.fillStyle = 'rgba(70,56,36,0.75)'; x.fill(); shape(0.96, 3); x.fillStyle = '#6a5438'; x.fill(); x.filter = 'none';
  x.save(); shape(0.98, 3); x.clip();
  for (let i = 0; i < 70; i++) { const a = r() * TAU, d = Math.sqrt(r()), px = cx + Math.cos(a) * rx * d, py = cy + Math.sin(a) * ry * d, rad = r.range(6, 18); const g2 = x.createRadialGradient(px, py, 0, px, py, rad); const c = r() < 0.5 ? '120,98,66' : '78,60,40'; g2.addColorStop(0, `rgba(${c},0.45)`); g2.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g2; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
  for (let i = 0; i < 900; i++) { const a = r() * TAU, d = Math.sqrt(r()), px = cx + Math.cos(a) * rx * d, py = cy + Math.sin(a) * ry * d; x.fillStyle = r() < 0.5 ? 'rgba(40,30,20,0.35)' : 'rgba(150,128,94,0.35)'; x.beginPath(); x.ellipse(px, py, r.range(0.3, 0.9), r.range(0.2, 0.5), 0, 0, TAU); x.fill(); }
  for (let i = 0; i < 46; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.95, px = cx + Math.cos(a) * rx * d, py = cy + Math.sin(a) * ry * d, s = r.range(0.8, 2); x.fillStyle = 'rgba(30,22,16,0.45)'; x.beginPath(); x.ellipse(px + 0.3, py + 0.5, s, s * 0.6, 0, 0, TAU); x.fill(); x.fillStyle = r() < 0.5 ? '#8e8474' : '#6e675e'; x.beginPath(); x.ellipse(px, py, s, s * 0.62, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(220,210,190,0.5)'; x.beginPath(); x.ellipse(px - s * 0.3, py - s * 0.25, s * 0.35, s * 0.2, 0, 0, TAU); x.fill(); }
  x.restore();
  // grass blades creeping over the rim
  x.lineCap = 'round'; for (let i = 0; i < 520; i++) { const a = r() * TAU, n = 0.84 + vnoise(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2 + 5, 3) * 0.3, d = n * r.range(0.9, 1.06), px = cx + Math.cos(a) * rx * d, py = cy + Math.sin(a) * ry * d; x.strokeStyle = r() < 0.5 ? 'rgba(74,104,46,0.85)' : 'rgba(100,130,60,0.8)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px + r.range(-1.2, 1.2), py - r.range(1.5, 3.5)); x.stroke(); }
  x.restore();
}
// painterly brush texture laid over every sprite (keeps the sprite's alpha)
let BRUSH = null;
function brushTex() { if (BRUSH) return BRUSH; const [c, x] = mkCanvas(256, 256); const r = R.make(9); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256); x.lineCap = 'round';
  for (let i = 0; i < 1400; i++) { const px = r() * 256, py = r() * 256, a = -0.6 + r.range(-0.35, 0.35), l = r.range(4, 14), v = r() < 0.5 ? r.int(150, 200) : r.int(60, 110); x.strokeStyle = `rgba(${v},${v},${v},${r.range(0.25, 0.55)})`; x.lineWidth = r.range(1.2, 3.2); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  return (BRUSH = c); }
// Kuwahara filter (integral images): flattens detail into brush-like patches with preserved edges
function kuwahara(c, r) {
  const W = c.width, H = c.height; if (W < 2 * r + 2 || H < 2 * r + 2) return; const x = c.getContext('2d', { willReadFrequently: true }), im = x.getImageData(0, 0, W, H), d = im.data;
  const W1 = W + 1, N = W1 * (H + 1), SR = new Float64Array(N), SG = new Float64Array(N), SBb = new Float64Array(N), SA = new Float64Array(N), SL = new Float64Array(N);
  for (let y = 0; y < H; y++) { let r0 = 0, g0 = 0, b0 = 0, a0 = 0, l0 = 0; for (let i = 0; i < W; i++) { const o = (y * W + i) * 4, a = d[o + 3] / 255, R0 = d[o] * a, G0 = d[o + 1] * a, B0 = d[o + 2] * a, L = R0 * 0.3 + G0 * 0.59 + B0 * 0.11; r0 += R0; g0 += G0; b0 += B0; a0 += a; l0 += L * L; const k = (y + 1) * W1 + i + 1, k2 = y * W1 + i + 1; SR[k] = SR[k2] + r0; SG[k] = SG[k2] + g0; SBb[k] = SBb[k2] + b0; SA[k] = SA[k2] + a0; SL[k] = SL[k2] + l0; } }
  const box = (A, x0, y0, x1, y1) => A[y1 * W1 + x1] - A[y0 * W1 + x1] - A[y1 * W1 + x0] + A[y0 * W1 + x0];
  const out = new Uint8ClampedArray(d);
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const o = (y * W + i) * 4; if (d[o + 3] < 8) continue; let best = 1e18, br = 0, bg = 0, bb = 0, ba = 1;
    for (let q = 0; q < 4; q++) { const x0 = Math.max(0, q & 1 ? i : i - r), x1 = Math.min(W, (q & 1 ? i + r : i) + 1), y0 = Math.max(0, q & 2 ? y : y - r), y1 = Math.min(H, (q & 2 ? y + r : y) + 1);
      const a = box(SA, x0, y0, x1, y1); if (a < 0.5) continue; const R0 = box(SR, x0, y0, x1, y1), G0 = box(SG, x0, y0, x1, y1), B0 = box(SBb, x0, y0, x1, y1), L2 = box(SL, x0, y0, x1, y1), Lm = (R0 * 0.3 + G0 * 0.59 + B0 * 0.11) / a, v = L2 / a - Lm * Lm;
      if (v < best) { best = v; br = R0; bg = G0; bb = B0; ba = a; } }
    out[o] = br / ba; out[o + 1] = bg / ba; out[o + 2] = bb / ba; }
  im.data.set(out); x.putImageData(im, 0, 0);
}
function paintSprite(spr) {
  const c = spr.c, W = c.width, H = c.height; if (W < 6 || H < 6) return; const [t, tx] = mkCanvas(W, H); tx.drawImage(c, 0, 0);
  const x = c.getContext('2d'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 0.8; const B = brushTex(); for (let yy = 0; yy < H; yy += 256) for (let xx = 0; xx < W; xx += 256) x.drawImage(B, xx, yy);
  // soft top-left light / bottom-right shade for volume
  x.globalAlpha = 1; const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,240,210,0.35)'); g.addColorStop(0.55, 'rgba(128,128,128,0)'); g.addColorStop(1, 'rgba(10,10,30,0.4)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(t, 0, 0); x.restore();
}
function smoothWorld() {
  smoothClearing(GROUND, 960, 626, 112, 72);
  { const x = GROUND.getContext('2d'); x.save(); x.scale(S, S); for (const [px, py, rad] of [[960, 620, 34]]) { const g = x.createRadialGradient(px, py, 2, px, py, rad); g.addColorStop(0, 'rgba(26,18,12,0.75)'); g.addColorStop(0.6, 'rgba(50,36,24,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); } x.restore(); }
  if (STYLE === 'paint') {
    const sprs = [], seen = new Set(); collectSprs(SPR, sprs, seen); collectSprs(ENV, sprs, seen); for (const b of W.buildings) collectSprs(b.spr, sprs, seen);
    const t0 = performance.now(); for (const s of sprs) { kuwahara(s.c, 2); paintSprite(s); } kuwahara(GROUND, 3); console.log('paint ms', Math.round(performance.now() - t0));
    // ground: broad soft strokes
    const x = GROUND.getContext('2d'), r = R.make(5); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 0.5; const B = brushTex(); for (let yy = 0; yy < GROUND.height; yy += 512) for (let xx = 0; xx < GROUND.width; xx += 512) x.drawImage(B, xx, yy, 512, 512); x.restore();
  }
  PAINT_BAKE = false; console.log('style', STYLE);
}
// ---- per-frame post for the smooth family ----
if (SMOOTH) {
  let A = null, AX = null, Bc = null, BX = null;
  const ensure = (W, H) => { if (!A || A.width !== W || A.height !== H) { [A, AX] = mkCanvas(W, H); [Bc, BX] = mkCanvas(Math.ceil(W / 4), Math.ceil(H / 4)); } };
  let SB8 = null, SX8 = null, sfn = 0;
  if (STYLE === 'smooth') STYLE_FRAME = (low) => { // gentle bloom on lights only.
    // Mobile-light: bright-pass into a 1/8-res canvas every 2nd frame (no ctx.filter), shown as a CSS layer over the game canvas with
    // mix-blend-mode:screen, so the browser compositor does the full-screen blend on the GPU instead of a canvas pass. CSS scaling = the blur.
    const W = low.width, H = low.height; const bw = Math.ceil(W / 8), bh = Math.ceil(H / 8);
    if (!SB8) { SB8 = document.createElement('canvas'); SB8.id = 'bloom'; SB8.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen;opacity:0.2;image-rendering:auto'; low.after(SB8); SX8 = SB8.getContext('2d'); }
    if (SB8.width !== bw || SB8.height !== bh) { SB8.width = bw; SB8.height = bh; sfn = 0; }
    if (sfn++ % 2 === 0) { SX8.setTransform(1, 0, 0, 1, 0, 0); SX8.globalCompositeOperation = 'source-over'; SX8.imageSmoothingEnabled = true; SX8.imageSmoothingQuality = 'low'; SX8.drawImage(low, 0, 0, bw, bh);
      SX8.globalCompositeOperation = 'multiply'; SX8.drawImage(SB8, 0, 0); SX8.drawImage(SB8, 0, 0); SX8.globalCompositeOperation = 'lighter'; SX8.drawImage(SB8, 0, 0); SX8.globalCompositeOperation = 'source-over'; } }; // v^3 x2 keeps only the bright lights
  if (STYLE === 'paint') STYLE_FRAME = (low, ctx) => { // warm/cool grade + canvas grain + soft bloom
    const W = low.width, H = low.height; ensure(W, H); BX.setTransform(1, 0, 0, 1, 0, 0); BX.filter = 'brightness(0.85) contrast(2) blur(10px)'; BX.drawImage(low, 0, 0, Bc.width, Bc.height); BX.filter = 'none';
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.3; ctx.drawImage(Bc, 0, 0, W, H);
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.35; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a5a8a'); g.addColorStop(1, '#a8683a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.18; const B = brushTex(); for (let yy = 0; yy < H; yy += 512) for (let xx = 0; xx < W; xx += 512) ctx.drawImage(B, xx, yy, 512, 512); ctx.restore(); };
  if (STYLE === 'cine') {
    let GR = null, FOG = null;
    const grain = () => { if (GR) return GR; const [c, x] = mkCanvas(256, 256); const im = x.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 110; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); return (GR = c); };
    const fog = () => { if (FOG) return FOG; const [c, x] = mkCanvas(256, 256); const im = x.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let i = 0; i < 256; i++) { const u = i / 256, v = y / 256; let n = 0, a = 0.5, f = 3; for (let o = 0; o < 4; o++) { n += a * (vnoise(u * f, v * f, 50 + o) + vnoise((u - 1) * f, v * f, 50 + o) * 0) ; a *= 0.5; f *= 2; } const k = Math.max(0, n - 0.42) * 2.4; const o4 = (y * 256 + i) * 4; im.data[o4] = 150; im.data[o4 + 1] = 175; im.data[o4 + 2] = 205; im.data[o4 + 3] = Math.min(255, k * 255); } x.putImageData(im, 0, 0); const [m, mx] = mkCanvas(512, 512); for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { mx.save(); mx.translate(sx < 0 ? 512 : 0, sy < 0 ? 512 : 0); mx.scale(sx, sy); mx.drawImage(c, 0, 0); mx.restore(); } return (FOG = m); };
    STYLE_FRAME = (low, ctx) => { // ground mist, bloom, tilt-shift depth of field, teal/orange grade, grain, heavy vignette
      const W = low.width, H = low.height, c = G.cam, z = c.z; ensure(W, H);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.06; const F = fog(), fs = 900 * z / 4, ox = -((c.x * z * 0.9 + G.t * 6) % fs), oy = -((c.y * z * 0.9) % fs); for (let yy = oy - fs; yy < H; yy += fs) for (let xx = ox - fs; xx < W; xx += fs) ctx.drawImage(F, xx, yy, fs, fs);
      ctx.restore();
      BX.setTransform(1, 0, 0, 1, 0, 0); BX.filter = 'brightness(0.95) contrast(2.6) blur(10px)'; BX.drawImage(low, 0, 0, Bc.width, Bc.height); BX.filter = 'none';
      AX.setTransform(1, 0, 0, 1, 0, 0); AX.globalCompositeOperation = 'source-over'; AX.clearRect(0, 0, W, H); AX.filter = `blur(${Math.round(H / 140)}px)`; AX.drawImage(low, 0, 0); AX.filter = 'none';
      AX.globalCompositeOperation = 'destination-in'; const m = AX.createLinearGradient(0, 0, 0, H); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.36, 'rgba(0,0,0,0)'); m.addColorStop(0.7, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)'); AX.fillStyle = m; AX.fillRect(0, 0, W, H);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(A, 0, 0);
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.45; ctx.drawImage(Bc, 0, 0, W, H);
      ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = 0.28; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.7; const g = ctx.createRadialGradient(W * 0.42, H * 0.62, 0, W * 0.42, H * 0.62, W * 0.62); g.addColorStop(0, '#e08a3a'); g.addColorStop(0.5, '#5a6a70'); g.addColorStop(1, '#0e3a5a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.12; const GRc = grain(); for (let yy = 0; yy < H; yy += 256) for (let xx = 0; xx < W; xx += 256) ctx.drawImage(GRc, xx, yy);
      ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 1; const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.6); v.addColorStop(0, '#fff'); v.addColorStop(1, '#2a2a36'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); ctx.restore(); };
  }
}

// ---- cine: long shadows cast away from the campfire (silhouettes projected on the ground) ----
let STYLE_SHADOWS = null;
if (STYLE === 'cine') {
  const SIL = new WeakMap(); const sil = (c) => { let k = SIL.get(c); if (k) return k; const [m, x] = mkCanvas(c.width, c.height); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#05070c'; x.fillRect(0, 0, c.width, c.height); SIL.set(c, m); return m; };
  STYLE_SHADOWS = (ctx, items) => {
    const fx = W.fire.x, fy = W.fire.y, R = 250, fl = fireFlicker();
    for (const it of items) { let spr, x, y, flip = false; if (it.o) { if (!it.o.spr || it.o.k === 'tree') continue; spr = it.o.spr; x = it.o.x; y = it.o.y; flip = it.o.flip; } else if (it.t) { spr = it.t.spr; x = it.t.x; y = it.t.y; } else if (it.e) { const r = entFrame(it.e); spr = r.fr; flip = r.flip; x = it.e.x; y = it.e.y; } else continue;
      if (!spr || !spr.c) continue; const dx = x - fx, dy = y - fy, d = Math.hypot(dx, dy); if (d < 18 || d > R) continue; if (spr.h < 6 || (it.o && spr.h < spr.w * 0.9)) continue;
      const ux = dx / d, uy = dy / d, k = clamp(d / 70, 0.7, 2.4) * (0.96 + fl * 0.05), a = 0.78 * Math.pow(1 - d / R, 0.7);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.transform(flip ? uy : -uy, flip ? -ux : ux, -ux * k * 0.75, -uy * k * 0.75, 0, 0); ctx.drawImage(sil(spr.c), -spr.ax, -spr.ay, spr.w, spr.h); ctx.restore(); }
    ctx.globalAlpha = 1; };
}
