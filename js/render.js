'use strict';
// ===== Renderer: camera, depth-sorted world, water, particles, dynamic lighting, glow =====
let LF = 2, SCR, SCX, LOW, CTX, LCV, LCX, GCV, GCX, GROUND, PONDBED, PONDPATH, PIX = 3;
G.cam = { x: 0, y: 0, w: 960, h: 540, z: PD };
function setupRender(canvas) {
  SCR = canvas; SCX = canvas.getContext('2d', { alpha: false });
  // pixel styles read pixels back every frame (palette snap, light banding) -> CPU canvases. Smooth styles never read back: keep every canvas
  // GPU-accelerated (willReadFrequently forces a software canvas on iOS Safari / Android Chrome) and draw the world straight into the screen canvas.
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 16; return [c, c.getContext('2d', SMOOTH ? { alpha: true } : { willReadFrequently: true })]; };
  if (SMOOTH) { LOW = SCR; CTX = SCX; canvas.style.imageRendering = 'auto'; } else [LOW, CTX] = mk(); [LCV, LCX] = mk(); [GCV, GCX] = mk();
  PONDPATH = new Path2D(); POND.pts.forEach(([x, y], i) => i ? PONDPATH.lineTo(x, y) : PONDPATH.moveTo(x, y)); PONDPATH.closePath();
}
// pw/ph: device pixels of the screen canvas, P: integer upscale (screen px per art pixel)
// smooth styles render the world at full resolution; cap the internal buffer on phones/tablets (fill-rate bound) and upscale with filtering
const MOBILE = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || /[?&]touch/.test(location.search);
const SMOOTH_CAP = () => (MOBILE ? 1.05e6 : 2.4e6) * RES.k;
// adaptive resolution (smooth styles): RES.k scales the pixel budget; lowered when frames run long, raised again when there is headroom
const RES = { k: 1, min: 0.3, last: null, acc: 0, n: 0, good: 0, fixed: /[?&]res=/.test(location.search) };
{ const m = /[?&]res=([\d.]+)/.exec(location.search); if (m) RES.k = Math.max(0.1, Math.min(2, +m[1])); }
function resTick(dt) { if (!SMOOTH || RES.fixed || !RES.last) return; RES.acc += dt; RES.n++; if (RES.acc < 1.5) return;
  const ms = RES.acc / RES.n * 1000; RES.acc = 0; RES.n = 0; if (RES.skip) { RES.skip = 0; return; } let k = RES.k; const now = performance.now();
  // a drop that did not make frames faster means we are not fill-bound (e.g. iOS Low Power Mode caps rAF at 30 Hz): undo it and hold for 30 s
  if (RES.prev && ms > RES.prev.ms * 0.92) { k = RES.prev.k; RES.prev = null; RES.hold = now + 30000; }
  else if (ms > 21 && k > RES.min && !(RES.hold > now)) { RES.prev = { ms, k }; k = Math.max(RES.min, k * (ms > 40 ? 0.6 : 0.8)); RES.good = 0; }
  else { RES.prev = null; if (ms < 17.5 && k < 1) { if (++RES.good >= 3) { k = Math.min(1, k * 1.15); RES.good = 0; } } else RES.good = 0; }
  if (k !== RES.k) { RES.k = k; RES.skip = 1; const v = RES.last; resizeRender(v[0], v[1], v[2]); } }
function resizeRender(pw, ph, P) { RES.last = [pw, ph, P]; let Z = PD;
  if (SMOOTH) { Z = P; P = 1; const cap = SMOOTH_CAP(); if (pw * ph > cap) { P = Math.sqrt(pw * ph / cap); Z /= P; }
    SCR.width = Math.ceil(pw / P); SCR.height = Math.ceil(ph / P); PIX = 1; G.cam.z = Z; G.cam.w = SCR.width / Z; G.cam.h = SCR.height / Z; LF = 4; LCV.width = Math.ceil(SCR.width / LF); LCV.height = Math.ceil(SCR.height / LF); GCV.width = GCV.height = 1; return; }
  else if (STYLE === 'hd') P = Math.max(1, Math.round(P / 2)); else if (PXON) P = Math.max(1, P / PXD); PIX = P; SCR.width = pw; SCR.height = ph; LOW.width = Math.ceil(pw / P); LOW.height = Math.ceil(ph / P); G.cam.z = Z; G.cam.w = LOW.width / Z; G.cam.h = LOW.height / Z; LF = PXON && PXD >= 4 ? 4 : 2; LCV.width = Math.ceil(LOW.width / LF); LCV.height = Math.ceil(LOW.height / LF); GCV.width = LOW.width; GCV.height = LOW.height; }
// banding: snap an image to stepped levels with 4x4 ordered dither -> pixel-art light rings
function bandCanvas(cv, step, dith, rc) {
  const X0 = rc ? rc[0] : 0, Y0 = rc ? rc[1] : 0, RW = rc ? rc[2] : cv.width, RH = rc ? rc[3] : cv.height; if (RW <= 0 || RH <= 0) return;
  const x = cv.getContext('2d', { willReadFrequently: true }), im = x.getImageData(X0, Y0, RW, RH), d = im.data, W = RW;
  for (let i = 0, n = d.length; i < n; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]); if (m < 3) { d[i] = d[i + 1] = d[i + 2] = 0; continue; }
    let t = 0; if (dith) { const p = i >> 2; t = BAYER4[((p / W | 0) & 3) * 4 + (p % W & 3)] * dith; }
    const q = Math.min(255, Math.max(0, Math.round((m + t) / step) * step)), k = q / m; d[i] = Math.min(255, d[i] * k); d[i + 1] = Math.min(255, d[i + 1] * k); d[i + 2] = Math.min(255, d[i + 2] * k); }
  x.putImageData(im, X0, Y0);
}
// world colour pass: snap every rendered pixel to the art palette (kills any AA from live vector drawing)
function paletteFrame(cv) {
  const x = cv.getContext('2d', { willReadFrequently: true }), im = x.getImageData(0, 0, cv.width, cv.height), d = new Uint32Array(im.data.buffer);
  for (let i = 0, n = d.length; i < n; i++) { const v = d[i]; d[i] = 0xff000000 | PAL_LUT[(((v & 255) >> 3) << 10) | ((((v >> 8) & 255) >> 3) << 5) | (((v >> 16) & 255) >> 3)]; }
  x.putImageData(im, 0, 0);
}
function ambientColor() {
  const h = G.time / 60;
  const keys = [[0, [0.17, 0.25, 0.33]], [4.3, [0.17, 0.25, 0.33]], [5.6, [0.55, 0.52, 0.6]], [7, [1, 0.96, 0.9]], [16.5, [1, 0.97, 0.92]], [18.6, [0.96, 0.76, 0.6]], [19.6, [0.56, 0.52, 0.56]], [20.4, [0.3, 0.38, 0.44]], [21.8, [0.2, 0.29, 0.36]], [24, [0.17, 0.25, 0.33]]];
  for (let i = 0; i < keys.length - 1; i++) if (h >= keys[i][0] && h <= keys[i + 1][0]) { const t = smooth((h - keys[i][0]) / (keys[i + 1][0] - keys[i][0])); return keys[i][1].map((v, k) => lerp(v, keys[i + 1][1][k], t)); }
  return [1, 1, 1];
}
function fireFlicker(seed = 0) { const t = G.t; return 0.82 + 0.1 * Math.sin(t * 11 + seed) * Math.sin(t * 7.3 + seed * 2) + 0.08 * Math.sin(t * 23 + seed * 3); }
function windowList() { const out = []; for (const b of W.buildings) { const fh = b.spr.ext.fh; for (const wx of (b.win || (b.id === 'lodge' ? [42, 158] : b.id === 'cabinB' ? [30, 106] : b.id === 'farmhouse' ? [36] : [40, 80]))) out.push({ b, x: b.x + wx, y: b.y + b.h - fh + 13.5, fy: b.y + b.h }); } return out; }
let WINDOWS = null;
let SPRQ = MOBILE ? 'low' : 'medium'; // sprite filtering in smooth styles: 'medium' = bilinear + mipmaps (sprites are baked at 4 px/unit and minified on phones)
// cached radial light sprites (one per colour): drawn with globalAlpha instead of building gradients every frame
const LSPR = new Map();
function lightSpr(col, mid) { const key = col + '|' + mid; let c = LSPR.get(key); if (c) return c;
  const R = mid < 0 ? 128 : 96, rgb = Array.isArray(col) ? col : [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)], f = (a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  c = document.createElement('canvas'); c.width = c.height = R * 2; const x = c.getContext('2d'), g = x.createRadialGradient(R, R, 0, R, R, R);
  g.addColorStop(0, f(1)); if (mid >= 0) g.addColorStop(0.35, f(mid)); g.addColorStop(1, f(0)); x.fillStyle = g; x.fillRect(0, 0, R * 2, R * 2); LSPR.set(key, c); return c; }
function render() {
  const c = G.cam, ctx = CTX, z = c.z, p = G.player;
  // camera follow with look-ahead, clamped to world
  let tx = p.x - c.w / 2, ty = p.y - 16 - c.h / 2;
  if (G.camOverride) { tx = G.camOverride[0] - c.w / 2; ty = G.camOverride[1] - c.h / 2; }
  if (G.camInit === undefined) { c.x = tx; c.y = ty; G.camInit = 1; }
  c.x = lerp(c.x, tx, G.camSnap ? 1 : 0.12); c.y = lerp(c.y, ty, G.camSnap ? 1 : 0.12); if (G.camSnap && !G.camOverride) G.camSnap = 0;
  c.x = clamp(c.x, 0, WW - c.w); c.y = clamp(c.y, 0, WH - c.h);
  let sx = 0, sy = 0; if (G.shake > 0) { sx = (Math.random() - 0.5) * 3 * G.shake * 10; sy = (Math.random() - 0.5) * 3 * G.shake * 10; }
  const cx = Math.round((c.x + sx) * z) / z, cy = Math.round((c.y + sy) * z) / z;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = SMOOTH; ctx.imageSmoothingQuality = 'low';
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  // ground (1:1 pixel blit; smooth styles scale the painted ground)
  if (SMOOTH) { ctx.drawImage(GROUND, cx * S, cy * S, c.w * S, c.h * S, 0, 0, LOW.width, LOW.height); ctx.imageSmoothingQuality = SPRQ; } // ground: plain bilinear (it is only magnified)
  else if (GCH.on) drawGroundChunks(ctx, cx, cy, z, LOW.width, LOW.height);
  else ctx.drawImage(GROUND, Math.round(cx * z), Math.round(cy * z), LOW.width, LOW.height, 0, 0, LOW.width, LOW.height);
  ctx.setTransform(z, 0, 0, z, -cx * z, -cy * z);
  // water
  drawWater(ctx);
  // decals (floor-level props)
  const vis = (x, y, m = 120) => x > cx - m && x < cx + c.w + m && y > cy - 30 && y < cy + c.h + m + 60;
  const insideAlpha = (o) => { if (!o.inside) return 1; const b = W.buildings[0]; return 1 - b.roofA; };
  for (const o of W.objs) if (o.k === 'decal' && vis(o.x, o.y)) { if (o.inside && W.buildings[0].roofA >= 1) continue; drawSpr(ctx, o.spr, o.x, o.y); }
  // watered garden darkening
  if (G.watered) { ctx.fillStyle = 'rgba(20,12,6,0.35)'; ctx.beginPath(); ctx.roundRect(FARM.x + 10, FARM.y + 16, 150, FARM.h - 26, 6); ctx.fill(); }
  // shadows pass
  ctx.fillStyle = 'rgba(8,10,14,0.32)';
  if (SMOOTH) { // one batched path per frame instead of ~120 separate fills (overlaps are rare; nonzero fill keeps each blob identical)
    ctx.beginPath(); for (const o of W.objs) if (o.shadow && o.k !== 'decal' && vis(o.x, o.y) && !o.hidden) { if (o.inside && W.buildings[0].roofA >= 1) continue; ctx.moveTo(o.x + o.shadow, o.y - 1); ctx.ellipse(o.x, o.y - 1, o.shadow, o.shadow * 0.32, 0, 0, TAU); }
    for (const t of W.trees) if (vis(t.x, t.y, 60)) { ctx.moveTo(t.x + 3 + t.spr.w * 0.3, t.y); ctx.ellipse(t.x + 3, t.y, t.spr.w * 0.3, t.spr.w * 0.1, 0, 0, TAU); } ctx.fill(); }
  else { for (const o of W.objs) if (o.shadow && o.k !== 'decal' && vis(o.x, o.y) && !o.hidden) { if (o.inside && W.buildings[0].roofA >= 1) continue; ctx.beginPath(); ctx.ellipse(o.x, o.y - 1, o.shadow, o.shadow * 0.32, 0, 0, TAU); ctx.fill(); }
  for (const t of W.trees) if (vis(t.x, t.y, 60)) { ctx.beginPath(); ctx.ellipse(t.x + 3, t.y, t.spr.w * 0.3, t.spr.w * 0.1, 0, 0, TAU); ctx.fill(); } }
  for (const e of G.ents) if (vis(e.x, e.y) && e.alpha > 0) { const sw = charShadow(e.key); ctx.globalAlpha = e.alpha; ctx.beginPath(); ctx.ellipse(e.x, e.y, sw, Math.min(sw * 0.36, 5), 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  // depth-sorted list
  const L = [];
  for (const o of W.objs) if (o.k !== 'decal' && !o.hidden && vis(o.x, o.y)) { if (o.inside && W.buildings[0].roofA >= 1) continue; L.push({ y: o.y, o }); }
  for (const t of W.trees) if (vis(t.x, t.y, 80)) L.push({ y: t.y, t });
  for (const e of G.ents) if (vis(e.x, e.y) && e.alpha > 0) L.push({ y: e.y, e });
  for (const b of W.buildings) if (vis(b.x + b.w / 2, b.y + b.h, b.w)) { L.push({ y: b.y + b.h, b }); if (b.enter && b.roofA < 1) { L.push({ y: b.y + 1, bw: b }); } }
  L.sort((a, b) => a.y - b.y);
  if (STYLE_SHADOWS) STYLE_SHADOWS(ctx, L);
  const wind = Math.sin(G.t * 0.35) * 0.5 + 0.5;
  for (const it of L) {
    if (it.o) { const o = it.o; const a = insideAlpha(o);
      if (o.sway) { ctx.save(); ctx.translate(o.x, o.y); ctx.transform(1, 0, Math.sin(G.t * 2 + o.x * 0.05) * 0.06 * o.sway, 1, 0, 0); drawSpr(ctx, o.spr, 0, 0, o.flip, a); ctx.restore(); }
      else if (o.rot) { ctx.save(); ctx.translate(o.x, o.y - 12); ctx.rotate(o.rot); drawSpr(ctx, o.spr, 0, 12, o.flip, a); ctx.restore(); }
      else drawSpr(ctx, o.spr, o.x, o.y, o.flip, a); }
    else if (it.t) { const t = it.t; const sk = (Math.sin(G.t * 1.1 + t.ph) * 0.018 + Math.sin(G.t * 2.7 + t.ph * 2) * 0.006) * (0.6 + wind * 0.8); ctx.save(); ctx.translate(t.x, t.y); ctx.transform(1, 0, sk, 1, 0, 0); ctx.drawImage(t.spr.c, -t.spr.ax, -t.spr.ay, t.spr.w, t.spr.h); ctx.restore(); }
    else if (it.e) drawEnt(ctx, it.e);
    else if (it.bw) { const b = it.bw, sp = b.spr, a = 1 - b.roofA; ctx.globalAlpha = a; ctx.drawImage(sp.backWall.c, b.x, b.y - sp.ext.fh + 1, sp.backWall.w, sp.backWall.h); ctx.drawImage(sp.sideWall.c, b.x - 2.5, b.y, sp.sideWall.w, sp.sideWall.h); ctx.drawImage(sp.sideWall.c, b.x + b.w - 2.5, b.y, sp.sideWall.w, sp.sideWall.h); ctx.globalAlpha = 1; }
    else if (it.b) { const b = it.b, sp = b.spr; if (b.enter && b.roofA < 1) { ctx.globalAlpha = 1 - b.roofA; ctx.drawImage(sp.stub.c, b.x - 2, b.y + b.h - 8, sp.stub.w, sp.stub.h); ctx.globalAlpha = 1; }
      if (!b.enter || b.roofA > 0) { const e = sp.ext; ctx.globalAlpha = b.enter ? b.roofA : 1; ctx.drawImage(e.c, b.x - e.ax, b.y + b.h - e.ay, e.w, e.h); ctx.globalAlpha = 1; } }
  }
  // fishing line & bobber
  if (G.fishing) { const f = G.fishing; const bob = f.bit ? Math.sin(G.t * 30) * 1.5 + 2 : Math.sin(G.t * 3) * 0.6; D.ell(ctx, f.bx, f.by + bob, 1.6, 1.2, '#e83a2a', OUT, 0.5); ctx.strokeStyle = 'rgba(200,220,230,0.35)'; ctx.lineWidth = 0.5; const rr = (G.t * 6) % 6; ctx.beginPath(); ctx.ellipse(f.bx, f.by + 1, 3 + rr, 1 + rr * 0.35, 0, 0, TAU); ctx.stroke(); }
  drawParticles(ctx, false);
  if (PAL_LUT) paletteFrame(LOW);
  // ---------- lighting ----------
  const amb = ambientColor(); const lw = LCV.width, lh = LCV.height, lz = z / LF;
  LCX.setTransform(1, 0, 0, 1, 0, 0); LCX.globalCompositeOperation = 'source-over';
  LCX.fillStyle = `rgb(${amb[0] * 255 | 0},${amb[1] * 255 | 0},${amb[2] * 255 | 0})`; LCX.fillRect(0, 0, lw, lh);
  LCX.globalCompositeOperation = 'lighter';
  const nk = clamp(1 - (amb[0] + amb[1] + amb[2]) / 3, 0, 1) * 1.25; // light strength grows at night
  const addLight = SMOOTH ? (x, y, rad, col, k) => { const X = (x - cx) * lz, Y = (y - cy) * lz, Rr = rad * lz; if (X < -Rr || Y < -Rr || X > lw + Rr || Y > lh + Rr || k <= 0) return; const sp = lightSpr(col, 0.55);
    for (let a = k; a > 0.004; a -= 1) { LCX.globalAlpha = Math.min(1, a); LCX.drawImage(sp, X - Rr, Y - Rr, Rr * 2, Rr * 2); } LCX.globalAlpha = 1; } : (x, y, rad, col, k) => { const X = (x - cx) * lz, Y = (y - cy) * lz, Rr = rad * lz; if (X < -Rr || Y < -Rr || X > lw + Rr || Y > lh + Rr || k <= 0) return; const g = LCX.createRadialGradient(X, Y, 0, X, Y, Rr); g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${k})`); g.addColorStop(0.35, `rgba(${col[0]},${col[1]},${col[2]},${k * 0.55})`); g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`); LCX.fillStyle = g; LCX.fillRect(X - Rr, Y - Rr, Rr * 2, Rr * 2); };
  const ff = fireFlicker(), fb = fireFlicker(3);
  addLight(W.fire.x, W.fire.y - 6, 220 * (0.94 + ff * 0.08), [255, 92, 12], 1.3 * nk);
  addLight(W.fire.x, W.fire.y - 6, 125 * ff, [255, 140, 40], 1.0 * nk);
  addLight(W.fire.x, W.fire.y - 6, 52 * ff, [255, 220, 150], 0.9 * nk);
  addLight(W.barrelFire.x, W.barrelFire.y, 150 * (0.92 + fb * 0.1), [255, 130, 50], 0.85 * nk);
  for (const [x, y] of [[LODGE.x + LODGE.door - 21, LODGE.y + LODGE.h - 20], [485, 668], [1383, 832], [1142, 578]]) addLight(x, y + 12, 105, [255, 200, 120], 0.7 * nk * (0.96 + Math.sin(G.t * 3 + x) * 0.04));
  { const p = G.player; if (p && G.started) addLight(p.x, p.y - 14, 62, [150, 175, 205], 0.42 * nk); } // faint moonlit halo keeps the player readable in dark areas
  if (!WINDOWS) WINDOWS = windowList();
  for (const wdw of WINDOWS) { addLight(wdw.x, wdw.fy + 16, 46, [255, 190, 110], 0.55 * nk); addLight(wdw.x, wdw.y, 22, [255, 200, 120], 0.6 * nk); }
  const lodge = W.buildings[0]; if (lodge.roofA < 1) { addLight(LODGE.x + 104, LODGE.y + 50, 150, [255, 196, 120], (1 - lodge.roofA) * 0.85 * nk); addLight(LODGE.x + 182, LODGE.y + 112, 60, [255, 140, 60], (1 - lodge.roofA) * 0.8 * nk * fb); }
  addLight(p.x, p.y - 10, 78, [200, 210, 255], 0.28 * nk);
  addLight(W.cave.x, W.cave.y - 14, 60, [120, 255, 120], 0.25 * nk * (0.7 + 0.3 * Math.sin(G.t * 2)));
  for (const e of G.ents) if (!e.dead && (e.key === 'boss' || e.key === 'mutant' || e.key === 'mutdog')) addLight(e.x, e.y - 20, e.key === 'boss' ? 70 : 34, [170, 255, 90], 0.3 * nk);
  if (G.flash > 0) addLight(p.x, p.y - 14, 120, [255, 220, 150], 0.9);
  for (const pp of G.parts) if (pp.k === 'muzzle') addLight(pp.x, pp.y, 90, [255, 220, 150], 0.9);
  for (const f of G.fireflies || []) { const k = (0.5 + 0.5 * Math.sin(f.ph * 2.3)) * nk; if (k > 0.2) addLight(f.x, f.y, 14, [200, 255, 120], k * 0.6); }
  // vignette baked into the light map, then stepped into bands
  LCX.globalCompositeOperation = 'multiply'; const vg = LCX.createRadialGradient(lw / 2, lh / 2, Math.min(lw, lh) * 0.38, lw / 2, lh / 2, Math.max(lw, lh) * 0.75); vg.addColorStop(0, '#fff'); const vv = 255 * (1 - (0.35 + nk * 0.2)) | 0; vg.addColorStop(1, `rgb(${vv},${vv},${vv + 8})`); LCX.fillStyle = vg; LCX.fillRect(0, 0, lw, lh);
  if (!SMOOTH) bandCanvas(LCV, STYLE === 'hd' ? 9 : PXON ? 11 : 17, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = SMOOTH; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(LCV, 0, 0, lw, lh, 0, 0, lw * LF, lh * LF);
  // ---------- glow pass (additive) ----------
  const gx = SMOOTH ? ctx : GCX; if (SMOOTH) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.setTransform(z, 0, 0, z, -cx * z, -cy * z); }
  else { gx.setTransform(1, 0, 0, 1, 0, 0); gx.globalCompositeOperation = 'source-over'; gx.fillStyle = '#000'; gx.fillRect(0, 0, GCV.width, GCV.height); gx.globalCompositeOperation = 'lighter'; gx.setTransform(z, 0, 0, z, -cx * z, -cy * z); }
  drawFire(gx, W.fire.x, W.fire.y - 2, 1.35, ff); drawFire(gx, W.barrelFire.x, W.barrelFire.y - 1, 0.55, fb);
  const GB = [1e9, 1e9, -1e9, -1e9], gbx = (x0, y0, x1, y1) => { GB[0] = Math.min(GB[0], x0); GB[1] = Math.min(GB[1], y0); GB[2] = Math.max(GB[2], x1); GB[3] = Math.max(GB[3], y1); };
  gbx(W.fire.x - 40, W.fire.y - 60, W.fire.x + 40, W.fire.y + 8); gbx(W.barrelFire.x - 20, W.barrelFire.y - 30, W.barrelFire.x + 20, W.barrelFire.y + 6);
  const halo = SMOOTH ? (x, y, rad, col, k) => { if (k <= 0.004 || !vis(x, y, rad + 40)) return; gx.globalAlpha = Math.min(1, k); gx.drawImage(lightSpr(col, -1), x - rad, y - rad, rad * 2, rad * 2); gx.globalAlpha = 1; } : (x, y, rad, col, k) => { gbx(x - rad, y - rad, x + rad, y + rad); const g = gx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, rgba(col, k)); g.addColorStop(1, rgba(col, 0)); gx.fillStyle = g; gx.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
  halo(W.fire.x, W.fire.y - 10, 70, '#ff7a20', 0.22 * ff * (0.4 + nk)); halo(W.fire.x, W.fire.y, 170, '#ff5a08', 0.17 * ff * nk); halo(W.barrelFire.x, W.barrelFire.y - 6, 40, '#ff6a10', 0.2 * fb * (0.4 + nk));
  for (const wdw of WINDOWS) { if (wdw.b.enter && wdw.b.roofA < 0.5) continue; halo(wdw.x, wdw.y, 16, '#ffb050', 0.28 * nk); }
  for (const [x, y] of [[LODGE.x + LODGE.door - 21, LODGE.y + LODGE.h - 19], [485, 667], [1383, 831], [1142, 579]]) halo(x, y, 12, '#ffd080', 0.55 * nk);
  for (const e of G.ents) { if (e.dead || !vis(e.x, e.y)) continue; const df = CHARS[e.key]; const eye = e.key === 'boss' ? '#ff3020' : e.key === 'mutant' || e.key === 'mutdog' ? '#ff6020' : e.key === 'zombie' ? '#e0f080' : e.key === 'wolf' && nk > 0.5 ? '#d0ff80' : null; if (eye && df.eye) { const fl = df.type === 'h' ? (e.dir === 'side' && e.flip) : e.flip; halo(e.x + (fl ? -df.eye[0] : df.eye[0]), e.y + df.eye[1], e.key === 'boss' ? 7 : 4, eye, 0.6 * (0.3 + nk)); } }
  // cave eyes in the dark
  const blink = Math.sin(G.t * 0.7) > -0.8; if (blink) for (const [ex, ey] of [[1612, 310], [1626, 306]]) halo(ex, ey, 3.2, '#ff4020', 0.9 * nk); if (Math.sin(G.t * 0.5 + 2) > -0.6) for (const [ex, ey] of [[1598, 318], [1604, 318]]) halo(ex, ey, 2.4, '#ffd040', 0.7 * nk);
  for (const f of G.fireflies || []) { const k = (0.5 + 0.5 * Math.sin(f.ph * 2.3)) * nk; if (k > 0.05) { halo(f.x, f.y, 5, '#d8ff80', k * 0.9); } }
  drawParticles(gx, true);
  if (!SMOOTH) { let rc; if (PXON) { for (const q of G.parts) if (q.k === 'tracer' || q.k === 'muzzle' || q.k === 'ember') gbx(Math.min(q.x, q.x2 ?? q.x) - 10, Math.min(q.y, q.y2 ?? q.y) - 10, Math.max(q.x, q.x2 ?? q.x) + 10, Math.max(q.y, q.y2 ?? q.y) + 10);
    const a0 = Math.max(0, Math.floor((GB[0] - cx) * z)), b0 = Math.max(0, Math.floor((GB[1] - cy) * z)); rc = [a0, b0, Math.min(GCV.width, Math.ceil((GB[2] - cx) * z)) - a0, Math.min(GCV.height, Math.ceil((GB[3] - cy) * z)) - b0]; }
    bandCanvas(GCV, STYLE === 'hd' ? 16 : PXON ? 18 : 34, 0, rc); }
  if (SMOOTH) ctx.restore(); else { if (STYLE_POST) STYLE_POST(ctx, GCV); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(GCV, 0, 0); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over';
  if (G.redT > 0) { ctx.fillStyle = `rgba(160,10,10,${G.redT * 0.6})`; ctx.fillRect(0, 0, LOW.width, LOW.height); }
  // ---------- world-space labels ----------
  ctx.setTransform(z, 0, 0, z, -cx * z, -cy * z);
  for (const e of G.ents) if (e.kind === 'enemy' && !e.dead && (e.hp < e.maxHp || e.aggroed) && vis(e.x, e.y)) { const big = e.key === 'boss' ? 2 : 1, w = 22 * big, y = e.y - charTop(e.key) - 4; ctx.fillStyle = 'rgba(10,8,8,0.8)'; ctx.fillRect(e.x - w / 2 - 0.5, y - 0.5, w + 1, 3.4); ctx.fillStyle = e.key === 'boss' ? '#e84a2a' : '#d84a3a'; ctx.fillRect(e.x - w / 2, y, w * clamp(e.hp / e.maxHp, 0, 1), 2.4); }
  // ---------- upscale to screen, integer nearest-neighbour ----------
  SCX.setTransform(1, 0, 0, 1, 0, 0); SCX.imageSmoothingEnabled = SMOOTH && PIX > 1; SCX.globalCompositeOperation = 'source-over'; SCX.globalAlpha = 1;
  if (STYLE_FRAME) STYLE_FRAME(LOW, CTX); if (LOW !== SCR) SCX.drawImage(LOW, 0, 0, LOW.width * PIX, LOW.height * PIX);
  { const k = z * PIX; SCX.setTransform(k, 0, 0, k, -Math.round(cx * z) * PIX, -Math.round(cy * z) * PIX); }
  const ctx2 = ctx; { const ctx = SCX;
  for (const f of G.floats) { ctx.globalAlpha = clamp(f.life * 2, 0, 1); ctx.font = '9px ' + WFONT; ctx.textAlign = 'center'; ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(f.txt, f.x, f.y); ctx.fillStyle = f.col; ctx.fillText(f.txt, f.x, f.y); ctx.globalAlpha = 1; }
  G.prompt = null; if (!G.dialog && !G.uiOpen && G.started) { const it = nearestInteract(); if (it) { G.prompt = it; const big = it.e && it.e.key === 'cow' ? 30 : it.e ? charTop(it.e.key) + 2 : 26; drawPrompt(ctx, it.x, it.y - big - 4, T(it.lab), it.e && it.e.name ? T(it.e.name) : null); } }
  }
}
function drawPrompt(ctx, x, y, label, name) {
  ctx.font = '7px ' + WFONT; ctx.textAlign = 'left';
  const key = G.touchMode ? '◉' : 'E'; const tw = ctx.measureText(label).width, w = tw + 15, h = 11, bob = Math.sin(G.t * 4) * 0.8;
  const X = Math.round(x - w / 2), Y = Math.round(y - h + bob);
  ctx.fillStyle = 'rgba(18,15,13,0.88)'; ctx.beginPath(); ctx.rect(X, Y, w, h); ctx.fill(); ctx.strokeStyle = 'rgba(214,170,100,0.7)'; ctx.lineWidth = 0.6; ctx.stroke();
  ctx.fillStyle = '#e8b45a'; ctx.beginPath(); ctx.rect(X + 2, Y + 2, 7, 7); ctx.fill(); ctx.fillStyle = '#1a1410'; ctx.font = '6px ' + WFONT; ctx.textAlign = 'center'; ctx.fillText(key, X + 5.5, Y + 7.6);
  ctx.fillStyle = '#f2e6cf'; ctx.font = '7px ' + WFONT; ctx.textAlign = 'left'; ctx.fillText(label, X + 11.5, Y + 8);
  if (name) { ctx.font = '6.5px ' + WFONT; ctx.textAlign = 'center'; ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(name, x, Y - 3); ctx.fillStyle = '#ffd890'; ctx.fillText(name, x, Y - 3); }
}
function entFrame(e) {
  const key = e.key, def = CHARS[key]; let dir = e.dir, flip = e.dir === 'side' ? e.flip : false;
  if (def.type !== 'h') return { fr: charFrame(key, dir, e.dead ? 'idle' : e.anim, e.dead ? 0 : e.at), flip: e.flip };
  const pl = e === G.player; let anim = e.anim, t = e.at, it = pl ? heldItem() : (def.hold || 'fist');
  if (e.dead) { anim = 'die'; t = Math.min(3, e.deadT / 0.13); if (dir !== 'side') { dir = 'side'; flip = e.flip; } }
  else if (pl && G.fishing) { anim = G.fishing.bit ? 'reel' : 'fish'; it = 'rod'; dir = 'up'; flip = false; t = G.t * (G.fishing.bit ? 12 : 2.5); }
  else if (anim === 'attack') { it = pl ? (e.atkItem || it) : it; anim = 'atk'; const a = SPR[key][dir]['atk:' + it]; const n = a ? a.length : 1; t = Math.min(n - 1, Math.floor((e.atkP || 0) * n)); }
  else if (e.hit > 0.04 || (pl && G.redT > 0.2)) { anim = 'hurt'; t = 0; }
  else if (anim === 'walk' && e.run) anim = 'run';
  return { fr: charFrame(key, dir, anim, t, it), flip };
}
function drawEnt(ctx, e) {
  const def = CHARS[e.key], { fr, flip } = entFrame(e); if (!fr) return;
  const x = Math.round(e.x * PXD) / PXD, y = Math.round(e.y * PXD) / PXD, rec = e.hit > 0 && !e.dead ? (flip ? 1 : -1) : 0; // 1px recoil
  ctx.save();
  if (e.dead && def.type !== 'h') {
    // crisp death: monsters topple 90deg backwards, animals roll belly-up (pixel-exact transforms only)
    ctx.translate(x, y);
    if (def.type === 'm') { ctx.translate(0, -Math.round(fr.w * 0.25)); ctx.rotate(flip ? Math.PI / 2 : -Math.PI / 2); }
    else { const my = Math.round(fr.h / 2) - fr.ay; ctx.translate(0, 2 * my); ctx.scale(1, -1); }
    drawSpr(ctx, fr, 0, 0, flip, e.alpha);
  } else {
    drawSpr(ctx, fr, x + rec, y, flip, e.alpha);
    if (e.hit > 0) { ctx.globalCompositeOperation = 'lighter'; drawSpr(ctx, fr, x + rec, y, flip, Math.min(1, e.hit * 4)); ctx.globalCompositeOperation = 'source-over'; }
  }
  ctx.restore(); ctx.globalAlpha = 1;
  // fishing line from the rod tip (crisp, 1 art px, with sag) to the bobber
  if (e === G.player && G.fishing && fr.tip) {
    const f = G.fishing, bob = f.bit ? Math.round(Math.sin(G.t * 30) * 1.5 + 2) : Math.round(Math.sin(G.t * 3) * 0.6);
    const tx = x - fr.ax + fr.tip[0], ty = y - fr.ay + fr.tip[1], bx = Math.round(f.bx), by = Math.round(f.by + bob);
    ctx.fillStyle = 'rgba(225,230,235,0.75)'; const n = Math.max(8, Math.round(Math.hypot(bx - tx, by - ty)));
    for (let i = 0; i <= n; i++) { const u = i / n, sag = f.bit ? 0 : Math.sin(u * Math.PI) * 4; ctx.fillRect(Math.round(tx + (bx - tx) * u), Math.round(ty + (by - ty) * u + sag), 1, 1); }
  }
}
function drawFire(ctx, x, y, s, fl) {
  const t = G.t;
  for (let i = 0; i < 7; i++) {
    const ph = t * (5 + i * 0.7) + i * 1.9, ox = Math.sin(ph) * 2.2 * s + (i - 3) * 1.7 * s, h = (14 + 6 * Math.sin(ph * 1.3) + (i % 3) * 3) * s * fl, w = (4.2 - Math.abs(i - 3) * 0.5) * s;
    const g = ctx.createLinearGradient(0, y, 0, y - h); g.addColorStop(0, 'rgba(255,170,60,0.85)'); g.addColorStop(0.45, 'rgba(255,110,30,0.6)'); g.addColorStop(1, 'rgba(200,40,10,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + ox - w, y); ctx.quadraticCurveTo(x + ox - w * 0.8, y - h * 0.5, x + ox + Math.sin(ph * 2) * 2 * s, y - h); ctx.quadraticCurveTo(x + ox + w * 0.8, y - h * 0.5, x + ox + w, y); ctx.closePath(); ctx.fill();
  }
  const g2 = ctx.createRadialGradient(x, y - 3 * s, 0, x, y - 3 * s, 7 * s); g2.addColorStop(0, 'rgba(255,240,190,0.95)'); g2.addColorStop(1, 'rgba(255,160,60,0)'); ctx.fillStyle = g2; ctx.fillRect(x - 8 * s, y - 11 * s, 16 * s, 16 * s);
}
function drawWater(ctx) {
  ctx.drawImage(PONDBED.c, PONDBED.x, PONDBED.y, PONDBED.w, PONDBED.h);
  ctx.save(); ctx.clip(PONDPATH);
  const t = G.t, r = (i, k) => hash2(i, k, 3);
  // drifting ripple strokes
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i++) { const x = POND.cx - 190 + r(i, 1) * 380 + Math.sin(t * 0.3 + i) * 6, y = POND.cy - 120 + r(i, 2) * 240, ph = (t * 0.5 + r(i, 3) * 6) % 6; const a = Math.sin(ph / 6 * Math.PI) * 0.22; if (a < 0.02) continue; ctx.strokeStyle = `rgba(160,200,210,${a})`; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x - 5 - ph, y); ctx.quadraticCurveTo(x, y - 0.8, x + 5 + ph, y); ctx.stroke(); }
  // moon reflection shimmer
  const mx = POND.cx + 40, my = POND.cy - 40; const mg = ctx.createRadialGradient(mx, my, 0, mx, my, 40); mg.addColorStop(0, 'rgba(200,215,255,0.22)'); mg.addColorStop(1, 'rgba(200,215,255,0)'); ctx.fillStyle = mg; ctx.fillRect(mx - 40, my - 40, 80, 80);
  for (let k = 0; k < 9; k++) { const yy = my - 14 + k * 3.6, ww = 16 - Math.abs(k - 4) * 2.6 + Math.sin(t * 2 + k) * 2.5; ctx.fillStyle = `rgba(230,236,255,${0.42 - Math.abs(k - 4) * 0.05})`; ctx.fillRect(mx - ww / 2 + Math.sin(t * 1.4 + k * 1.3) * 2, yy, ww, 0.9); }
  // warm light streaks (pier lantern, campfire glow)
  for (const [lx, ly, len] of [[1383, 800, 40]]) for (let k = 0; k < 8; k++) { const yy = ly - k * 4.5, ww = 6 - k * 0.5 + Math.sin(t * 2.4 + k) * 1.5; ctx.fillStyle = `rgba(255,190,100,${0.4 - k * 0.04})`; ctx.fillRect(lx - ww / 2 + Math.sin(t * 1.7 + k) * 1.5, yy, ww, 0.9); }
  // shore shimmer
  ctx.setLineDash([3, 5]); ctx.lineDashOffset = -t * 4; ctx.strokeStyle = 'rgba(190,210,200,0.22)'; ctx.lineWidth = 1.2; ctx.stroke(PONDPATH); ctx.setLineDash([]);
  // lily pads
  for (const l of W.lilies) drawSpr(ctx, ENV.lilies[l.i], l.x + Math.sin(t * 0.6 + l.ph) * 0.8, l.y + Math.cos(t * 0.5 + l.ph) * 0.4);
  // fish jumps
  if (!G.fishJ || G.t > G.fishJ.t + 1.2) { if (Math.random() < 0.004) G.fishJ = { t: G.t, x: POND.cx + (Math.random() - 0.5) * 220, y: POND.cy + (Math.random() - 0.5) * 120 }; }
  if (G.fishJ && G.t - G.fishJ.t < 1.2) { const k = (G.t - G.fishJ.t) / 1.2; ctx.strokeStyle = `rgba(200,225,235,${0.5 * (1 - k)})`; ctx.lineWidth = 0.7; for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.ellipse(G.fishJ.x, G.fishJ.y, 3 + k * 16 + j * 5, (3 + k * 16 + j * 5) * 0.35, 0, 0, TAU); ctx.stroke(); } if (k < 0.3) { const h = Math.sin(k / 0.3 * Math.PI) * 8; D.ell(ctx, G.fishJ.x + k * 20, G.fishJ.y - h, 2.6, 1, '#9ab0b8', OUT, 0.4, -0.5); } }
  ctx.restore();
}
function drawParticles(ctx, glow) {
  for (const p of G.parts) {
    const a = clamp(p.life / p.max, 0, 1);
    if (glow) {
      if (p.k === 'ember') { const s = 0.8 + Math.sin(G.t * 20 + p.ph) * 0.3; ctx.fillStyle = `rgba(255,${150 + a * 80 | 0},60,${a})`; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s); }
      else if (p.k === 'tracer') { D.line(ctx, [[p.x, p.y], [p.x2, p.y2]], `rgba(255,230,160,${a})`, 0.9); }
      else if (p.k === 'muzzle') { const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 8); g.addColorStop(0, 'rgba(255,240,180,1)'); g.addColorStop(1, 'rgba(255,140,40,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - 8, p.y - 8, 16, 16); }
      continue;
    }
    if (p.k === 'smoke') { if (p.roof && W.buildings[0].roofA < 0.5) continue; ctx.fillStyle = `rgba(70,66,70,${a * 0.22})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, TAU); ctx.fill(); }
    else if (p.k === 'leaf') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.landed ? 0.5 : Math.sin(G.t * 3 + p.ph) * 1.2); ctx.globalAlpha = clamp(p.life, 0, 1); D.ell(ctx, 0, 0, 1.8, 1, p.col, 'rgba(30,20,10,0.6)', 0.4); ctx.restore(); ctx.globalAlpha = 1; }
    else if (p.k === 'blood') { ctx.fillStyle = rgba(p.col, a); ctx.fillRect(p.x - 0.8, p.y - 0.8, 1.6, 1.6); }
    else if (p.k === 'shell') { ctx.fillStyle = '#e8b848'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1); ctx.fillStyle = '#7a5418'; ctx.fillRect(Math.round(p.x) + 1, Math.round(p.y), 1, 1); }
    else if (p.k === 'splash') { ctx.fillStyle = `rgba(190,220,240,${a})`; ctx.fillRect(p.x - 0.6, p.y - 0.6, 1.2, 1.2); }
    else if (p.k === 'dust') { ctx.fillStyle = `rgba(150,130,100,${a * 0.4})`; ctx.beginPath(); ctx.arc(p.x, p.y, 1.5 + (1 - a) * 2, 0, TAU); ctx.fill(); }
    else if (p.k === 'heart') { if (p.max - p.life < (p.d || 0)) continue; ctx.globalAlpha = a; ctx.fillStyle = '#ff5a6a'; ctx.font = '8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('❤', p.x, p.y); ctx.globalAlpha = 1; }
    else if (p.k === 'icon') { ctx.globalAlpha = clamp(a * 2, 0, 1); ctx.drawImage(ICON[p.id], p.x - 6, p.y - 6, 12, 12); ctx.globalAlpha = 1; }
    else if (p.k === 'coin') { ctx.globalAlpha = clamp(a * 2, 0, 1); D.ell(ctx, p.x, p.y, 2.6, 2.6, '#f0c040', OUT, 0.6); D.ell(ctx, p.x - 0.6, p.y - 0.6, 0.9, 0.9, '#fff0a0', null); ctx.font = '7px ' + WFONT; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd860'; ctx.fillText('+' + p.val, p.x + 4, p.y + 2.5); ctx.globalAlpha = 1; }
  }
}
