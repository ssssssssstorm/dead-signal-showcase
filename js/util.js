'use strict';
// render style: pixel (default, live version) | hd (2x finer pixel grid) | smooth (anti-aliased cel art) | paint (painterly) | cine (smooth + cinematic post)
// default = smooth (style B, chosen by the client); ?style=pixel or any ?px= level gives the pixel-art build
const STYLE = (() => { const q = location.search, m = /[?&]style=(\w+)/.exec(q); const s = m ? m[1] : (/[?&]px=\d/.test(q) ? 'pixel' : 'smooth'); return ['pixel', 'hd', 'smooth', 'paint', 'cine'].includes(s) ? s : 'smooth'; })();
const SMOOTH = STYLE === 'smooth' || STYLE === 'paint' || STYLE === 'cine';
// pixel-density ladder for the pixel style: ?px=1..5 (1 = default 480x270 art buffer, 5 = native 1:1 at 1080p)
const PXL = (() => { if (STYLE !== 'pixel') return 1; const m = /[?&]px=([1-5])/.exec(location.search); return m ? Math.min(4, +m[1]) : 1; })(); // ?px=5 is an alias of 4 (1:1)
const PXD = [1, 1, 4 / 3, 2, 4][PXL]; // art pixels per world unit at each level
const WFONT = SMOOTH ? "'Rubik', 'Segoe UI', Roboto, sans-serif" : 'Tiny5, monospace';
// ===== Core helpers: math, seeded RNG, noise, canvas & colour utilities =====
const S = 2;            // sprite detail: baked sprites have S device pixels per world unit
const TILE = 32;        // world tile size in units
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const TAU = Math.PI * 2;
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = {
  make(seed) { const f = mulberry32(seed); f.range = (a, b) => a + f() * (b - a); f.int = (a, b) => Math.floor(a + f() * (b - a + 1)); f.pick = (arr) => arr[Math.floor(f() * arr.length)]; f.sign = () => f() < 0.5 ? -1 : 1; return f; },
};
// value noise 2D (tileable-free, hashed)
function hash2(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = smooth(xf), v = smooth(yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, s = 0, oct = 4) { let a = 0, amp = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { a += vnoise(x * f, y * f, s + i * 17) * amp; n += amp; amp *= 0.5; f *= 2.03; } return a / n; }
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); const x = c.getContext('2d'); return [c, x]; }
// colour helpers
function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgb2hex(r, g, b) { return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
function shade(h, k) { const [r, g, b] = hex2rgb(h); return k >= 0 ? rgb2hex(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k) : rgb2hex(r * (1 + k), g * (1 + k), b * (1 + k)); }
function mix(h1, h2, t) { const a = hex2rgb(h1), b = hex2rgb(h2); return rgb2hex(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)); }
function rgba(h, a) { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
const OUT = '#16110e'; // universal outline colour
// --- drawing kit for baked sprites (all coordinates in world units; ctx pre-scaled by S) ---
const D = {
  // path builder then fill with outline
  blob(ctx, pts, fill, outline = OUT, lw = 1) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); if (outline) { ctx.lineWidth = lw; ctx.strokeStyle = outline; ctx.lineJoin = 'round'; ctx.stroke(); } ctx.fillStyle = fill; ctx.fill(); },
  // smooth closed curve through points (Catmull-Rom → bezier)
  curve(ctx, pts) { const n = pts.length; ctx.beginPath(); for (let i = 0; i < n; i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n]; if (i === 0) ctx.moveTo(p1[0], p1[1]); ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); } ctx.closePath(); },
  sblob(ctx, pts, fill, outline = OUT, lw = 1) { D.curve(ctx, pts); if (outline) { ctx.lineWidth = lw; ctx.strokeStyle = outline; ctx.lineJoin = 'round'; ctx.stroke(); } ctx.fillStyle = fill; ctx.fill(); },
  ell(ctx, x, y, rx, ry, fill, outline = OUT, lw = 1, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); if (outline) { ctx.lineWidth = lw; ctx.strokeStyle = outline; ctx.stroke(); } if (fill) { ctx.fillStyle = fill; ctx.fill(); } },
  rr(ctx, x, y, w, h, r, fill, outline = OUT, lw = 1) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (outline) { ctx.lineWidth = lw; ctx.strokeStyle = outline; ctx.stroke(); } if (fill) { ctx.fillStyle = fill; ctx.fill(); } },
  line(ctx, pts, col, lw = 1, cap = 'round') { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = cap; ctx.lineJoin = 'round'; ctx.stroke(); },
  // limb: thick outlined capsule from a to b
  limb(ctx, a, b, w, fill, outline = OUT) { D.line(ctx, [a, b], outline, w + 1.1); D.line(ctx, [a, b], fill, w); },
  lgrad(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; },
  rgrad(ctx, x, y, r0, r1, stops, x1, y1) { const g = ctx.createRadialGradient(x, y, r0, x1 === undefined ? x : x1, y1 === undefined ? y : y1, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; },
  // soft inner shading: clip to current path, paint light top-left and dark bottom-right
  shadeIn(ctx, pathFn, bx, by, bw, bh, light = 0.22, dark = 0.32) {
    ctx.save(); pathFn(); ctx.clip();
    ctx.fillStyle = D.lgrad(ctx, bx, by, bx + bw * 0.6, by + bh, [[0, `rgba(255,240,210,${light})`], [0.45, 'rgba(255,240,210,0)'], [0.6, 'rgba(10,5,20,0)'], [1, `rgba(10,5,20,${dark})`]]);
    ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4); ctx.restore();
  },
};
// bake a sprite: draw fn in units, returns {c, w, h, ax, ay} (anchor in units)
const SB = STYLE === 'pixel' ? [3, 3, 3, 4, 5][PXL] : STYLE === 'hd' ? 5 : 4; // sprite bake resolution (4x the pixel grid, reduced later by pixel.js)
function bake(w, h, ax, ay, fn) { const [c, x] = mkCanvas(w * SB, h * SB); x.scale(SB, SB); fn(x, w, h); return { c, w, h, ax, ay }; }
function drawSpr(ctx, spr, x, y, flip = false, alpha = 1) {
  if (!spr) return; if (alpha <= 0) return;
  if (alpha < 1) ctx.globalAlpha = alpha;
  if (flip) { ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); ctx.drawImage(spr.c, -spr.ax, -spr.ay, spr.w, spr.h); ctx.restore(); }
  else ctx.drawImage(spr.c, x - spr.ax, y - spr.ay, spr.w, spr.h);
  if (alpha < 1) ctx.globalAlpha = 1;
}
function ptInPoly(x, y, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c; } return c; }
