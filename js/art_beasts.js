'use strict';
// ===== Beasts & monsters (side view, facing right, origin = feet centre). Authored as bold vector
// shapes, later reduced to the pixel grid by pixel.js. Types: 'b' = anatomical quadruped, 'm' = monster biped.
const rot2 = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]];
// tapered limb through pts with widths ws -> smooth closed outline, shaded
function tlimb(ctx, pts, ws, col, lw = 1.1) {
  const L = [], Rr = [], n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; const nx = -dy, ny = dx, w = ws[i] / 2; L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); Rr.push([pts[i][0] - nx * w, pts[i][1] - ny * w]); }
  const d0 = [pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]], m0 = Math.hypot(...d0) || 1, d1 = [pts[n - 1][0] - pts[n - 2][0], pts[n - 1][1] - pts[n - 2][1]], m1 = Math.hypot(...d1) || 1;
  const c0 = [pts[0][0] + d0[0] / m0 * ws[0] * 0.35, pts[0][1] + d0[1] / m0 * ws[0] * 0.35], c1 = [pts[n - 1][0] + d1[0] / m1 * ws[n - 1] * 0.4, pts[n - 1][1] + d1[1] / m1 * ws[n - 1] * 0.4];
  const poly2 = [c0, ...L, c1, ...Rr.reverse()]; const xs = poly2.map(p => p[0]), ys = poly2.map(p => p[1]);
  part(ctx, spoly(ctx, poly2), col, Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), lw, 0.24, 0.42);
}
function clipDo(ctx, pathFn, fn) { ctx.save(); pathFn(); ctx.clip(); fn(); ctx.restore(); }
function bbox(pts) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const x = Math.min(...xs), y = Math.min(...ys); return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; }
function shapeP(ctx, pts, col, lw = 1.2, li = 0.24, dk = 0.45) { const b = bbox(pts); part(ctx, spoly(ctx, pts), col, b[0], b[1], b[2], b[3], lw, li, dk); }
function spike(ctx, x, y, ang, len, w, col = '#e6dcc0') { const t = [x + Math.cos(ang) * len, y + Math.sin(ang) * len], n = [Math.cos(ang + Math.PI / 2) * w / 2, Math.sin(ang + Math.PI / 2) * w / 2]; D.blob(ctx, [[x + n[0], y + n[1]], t, [x - n[0], y - n[1]]], col, OUT, 0.8); D.line(ctx, [[x + n[0] * 0.4, y + n[1] * 0.4], [x + (t[0] - x) * 0.7, y + (t[1] - y) * 0.7]], 'rgba(255,255,240,0.5)', 0.4); }
function pust(ctx, x, y, r, col = '#b8ff50') { D.ell(ctx, x, y, r, r, shade(col, -0.35), OUT, 0.6); D.ell(ctx, x - r * 0.2, y - r * 0.2, r * 0.6, r * 0.6, col, null); D.ell(ctx, x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.25, '#f4ffd0', null); }

// ---------------- anatomical quadruped ----------------
function beast(ctx, q, anim, f) {
  const p = f * TAU, walk = anim === 'walk', idle = anim === 'idle', att = anim === 'attack' ? Math.floor(f * 4) % 4 : -1;
  const len = q.len, hs = q.hs, hh = q.hh, dep = q.depth, lw = q.legW;
  const bob = walk ? -Math.abs(Math.sin(p)) * 0.8 : idle ? Math.sin(p) * 0.35 : 0;
  const breathe = idle ? Math.sin(p) * 0.25 : 0;
  ctx.save();
  let lunge = att < 0 ? 0 : [-1.5, -2.5, 4.5, 2][att]; ctx.translate(lunge, 0);
  const rear = q.rears && att >= 0 ? [0.12, 0.42, 0.3, 0.08][att] : 0;
  const shX = len / 2, hipX = -len / 2;
  if (rear) { ctx.translate(hipX, 0); ctx.rotate(-rear); ctx.translate(-hipX, 0); }
  ctx.translate(0, bob);
  const g = q.dark || shade(q.col, -0.35);
  // legs
  const legSet = (front, far, ph) => {
    const top = front ? [shX - 0.5, -hs + dep * 0.5] : [hipX + 1.5, -hh + dep * 0.42];
    const gh = front ? hs - dep : hh - dep * 0.8;
    let pts = front ? [top, [shX - 1.2, -gh + 0.6], [shX - 0.4, -gh * 0.28], [shX + 1.4, -0.6]] : [top, [hipX + 3.8, -gh + 0.4], [hipX - 1.6, -gh * 0.42], [hipX - 0.2, -0.6]];
    let a = walk ? Math.sin(p + ph) * 0.42 : att >= 0 && front ? [0.25, 0.45, -0.55, -0.2][att] : 0;
    if (rear && front) a = -0.9;
    const lift = walk ? Math.max(0, Math.cos(p + ph)) * 2.2 : 0;
    pts = pts.map((pt, i) => { if (i === 0) return pt; const r = rot2([pt[0] - top[0], pt[1] - top[1]], -a); let o = [top[0] + r[0], top[1] + r[1]]; if (i >= 2) { o[1] -= lift * (i === 3 ? 1 : 0.6); if (front) o[0] += lift * 0.5; else o[0] -= lift * 0.3; } return o; });
    const ws = front ? [lw * 1.7, lw * 1.1, lw * 0.8, lw * 0.95] : [lw * 2.4, lw * 1.35, lw * 0.78, lw * 0.95];
    if (far) ctx.translate(1.2, -0.6);
    tlimb(ctx, pts, ws, far ? shade(q.leg || q.col, -0.38) : (q.leg || q.col));
    const pw = pts[3]; D.ell(ctx, pw[0] + 0.6, pw[1] + 0.2, lw * 0.75, lw * 0.42, q.paw || shade(q.leg || q.col, far ? -0.7 : -0.5), OUT, 0.8);
    if (q.claws && !far) for (let i = 0; i < 3; i++) D.line(ctx, [[pw[0] + 0.8 + i * 0.5, pw[1] + 0.3], [pw[0] + 1.6 + i * 0.6, pw[1] + 0.6]], '#e8e0cc', 0.4);
    if (far) ctx.translate(-1.2, 0.6);
  };
  legSet(true, true, Math.PI); legSet(false, true, 0);
  // tail
  ctx.save(); ctx.translate(hipX - 3.2, -hh + 2.2); ctx.rotate((walk ? Math.sin(p) * 0.18 : Math.sin(p * 0.5) * 0.12) + (q.tailRaise || 0));
  q.tailFn && q.tailFn(ctx, q);
  ctx.restore();
  // body silhouette (with neck)
  const hump = q.hump || 0, nr = q.neckRise || 0;
  const body = [[hipX - 4.2, -hh + 2.6], [hipX - 1.5, -hh - 0.9 - breathe], [0, -(hh + hs) / 2 - 0.4 + (q.dip || 0) - breathe], [shX - 2.5, -hs - hump - 0.6 - breathe], [shX + 3.2, -hs - 0.2 - nr], [shX + 6.4, -hs + dep * 0.5 - nr * 0.5], [shX + 3.6, -hs + dep * 0.95], [shX - 1.5, -hs + dep + 0.2], [0, -hs + dep - (q.tuck || 1)], [hipX + 2.5, -hh + dep * 0.85], [hipX - 2.5, -hh + dep * 0.65]];
  shapeP(ctx, body, q.col, 1.25);
  const bodyPath = spoly(ctx, body);
  clipDo(ctx, bodyPath, () => {
    if (q.belly) D.sblob(ctx, [[hipX, -hh + dep * 0.75], [shX + 4, -hs + dep * 0.6], [shX + 6, -hs + dep + 2], [hipX - 2, -hh + dep + 3]], q.belly, null);
    if (q.saddle) D.sblob(ctx, [[hipX - 2, -hh - 2], [shX - 1, -hs - hump - 2], [shX + 1, -hs + dep * 0.25], [hipX + 2, -hh + dep * 0.25]], q.saddle, null);
    q.markFn && q.markFn(ctx, q, { shX, hipX, hs, hh, dep });
    // fur texture
    const r = R.make(q.seed || 3); for (let i = 0; i < (q.fur || 0); i++) { const x = r.range(hipX - 3, shX + 5), y = r.range(-hs - 2, -hh + dep), l = r.range(1, 2.2); D.line(ctx, [[x, y], [x - l * 0.7, y + l]], r() < 0.5 ? rgba(shade(q.col, -0.4), 0.55) : rgba(shade(q.col, 0.25), 0.4), 0.45); }
    // shoulder & haunch muscle lines
    D.line(ctx, [[shX - 3, -hs + 1], [shX - 4, -hs + dep * 0.7]], rgba('#000000', 0.18), 0.7); D.line(ctx, [[hipX + 4, -hh + 0.5], [hipX + 3, -hh + dep * 0.6]], rgba('#000000', 0.18), 0.7);
  });
  q.backFn && q.backFn(ctx, q, { shX, hipX, hs, hh, dep, p, hump });
  // near legs
  legSet(true, false, 0); legSet(false, false, Math.PI);
  // head
  const jaw = att === 1 || att === 2 ? 1 : att === 3 ? 0.4 : 0;
  const nod = walk ? Math.sin(p * 2) * 0.5 : idle ? Math.sin(p) * 0.3 : 0;
  ctx.save(); ctx.translate(shX + 4.5 + (q.headDx || 0), -hs + (q.headDy || 0) - nr + nod); ctx.rotate((att >= 0 ? [0.12, -0.2, 0.18, 0.05][att] : 0) + (q.headTilt || 0)); ctx.scale(q.headS || 1, q.headS || 1);
  q.headFn(ctx, q, jaw);
  ctx.restore();
  ctx.restore();
}
// shared head pieces
function eyeG(ctx, x, y, glow, r = 0.75) { if (glow) { D.ell(ctx, x, y, r * 1.1, r * 0.9, glow, OUT, 0.4); D.ell(ctx, x + 0.2, y - 0.2, r * 0.4, r * 0.35, '#ffffe0', null); } else { D.ell(ctx, x, y, r, r * 0.9, '#120c0a', null); D.ell(ctx, x - 0.2, y - 0.3, r * 0.32, r * 0.3, 'rgba(255,255,255,0.8)', null); } }
function teeth(ctx, x0, x1, y, dn, n, col = '#f2ead6') { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; D.blob(ctx, [[x - 0.45, y], [x, y + dn], [x + 0.45, y]], col, null); } }
const HEADS = {
  wolf(ctx, q, jaw) {
    D.blob(ctx, [[0.2, -2.2], [0.6, -7], [3.2, -2.6]], shade(q.col, -0.3), OUT, 0.8);
    if (jaw) { ctx.save(); ctx.translate(3, 1.6); ctx.rotate(0.5 * jaw); shapeP(ctx, [[0, -0.6], [5.6, 0], [5.4, 1.2], [0, 1.4]], shade(q.col, -0.1), 0.9); teeth(ctx, 1, 5, 0, -0.8, 4); ctx.restore(); D.ell(ctx, 6, 1.9, 2.2, 0.8, '#5a1416', null); }
    shapeP(ctx, [[-2.5, 2.6], [-2.2, -1.6], [0.5, -3.2], [3.6, -2.6], [5.6, -1.4], [9.2, -0.4], [9.6, 0.9], [8.4, 1.7 - jaw * 0.6], [4.2, 2.6], [1.6, 4.2], [-0.8, 4.6]], q.col, 1.1);
    D.sblob(ctx, [[4.5, 0.4], [9.2, 0.3], [8.2, 1.6 - jaw * 0.6], [4.4, 2.4], [1.6, 3.6], [0.2, 2.6]], q.muzzle, null);
    D.blob(ctx, [[1.2, -2.6], [1.6, -6.3], [3.4, -2.4]], q.col, OUT, 0.8); D.blob(ctx, [[1.8, -2.8], [1.9, -5], [2.9, -2.7]], '#3a2a2c', null);
    D.ell(ctx, 9.4, -0.1, 0.9, 0.7, '#141012', OUT, 0.4);
    D.line(ctx, [[3.4, -1.6], [5.4, -1.1]], rgba('#000000', 0.5), 0.5); eyeG(ctx, 4.3, -1.15, q.eyeGlow, 0.7);
    // cheek ruff
    for (let i = 0; i < 4; i++) D.blob(ctx, [[-2.4 + i * 0.8, 2.2 + i * 0.4], [-3.4 + i * 0.6, 4.8 + i * 0.3], [-1.2 + i * 0.8, 3.6 + i * 0.3]], shade(q.muzzle, -0.1), null);
  },
  bear(ctx, q, jaw) {
    D.ell(ctx, 0.6, -3.6, 1.7, 1.6, q.col, OUT, 0.9); D.ell(ctx, 0.6, -3.6, 0.8, 0.8, '#3a2418', null);
    if (jaw) { ctx.save(); ctx.translate(4, 2.4); ctx.rotate(0.45 * jaw); shapeP(ctx, [[0, -0.6], [4.6, 0], [4.4, 1.3], [0, 1.6]], q.muzzle, 0.9); teeth(ctx, 0.8, 4.2, 0, -0.9, 3); ctx.restore(); D.ell(ctx, 6, 2.6, 1.8, 0.8, '#5a1416', null); }
    shapeP(ctx, [[-2.6, 2.6], [-2.4, -2.2], [0.4, -4.4], [4.2, -4.2], [6.2, -2.2], [7.6, -0.6], [9, 0.2], [9.2, 1.8], [7.4, 3 - jaw * 0.6], [4, 3.8], [0, 4.6]], q.col, 1.2);
    D.sblob(ctx, [[5.2, -0.8], [9.1, 0.3], [9.1, 1.8], [7.2, 2.9 - jaw * 0.6], [4.6, 2.6]], q.muzzle, null);
    D.ell(ctx, 9, 0.2, 1, 0.8, '#141012', OUT, 0.4); eyeG(ctx, 4.6, -1.6, null, 0.65);
    D.line(ctx, [[3.6, -2.6], [5.4, -2.2]], rgba('#000', 0.45), 0.5);
  },
  tiger(ctx, q, jaw) {
    D.ell(ctx, 0.8, -3.6, 1.4, 1.3, q.col, OUT, 0.9); D.ell(ctx, 0.8, -3.5, 0.7, 0.6, '#f2e8d8', null);
    if (jaw) { ctx.save(); ctx.translate(4, 2.2); ctx.rotate(0.55 * jaw); shapeP(ctx, [[0, -0.6], [4, 0], [3.8, 1.3], [0, 1.6]], '#f2e8d8', 0.9); teeth(ctx, 0.6, 3.6, 0, -1.2, 2); ctx.restore(); D.ell(ctx, 5.6, 2.4, 1.6, 0.8, '#6a1414', null); }
    shapeP(ctx, [[-2.4, 3.4], [-2.6, -1.4], [0, -4], [3.8, -4], [6, -2], [8, -0.6], [8.6, 0.8], [7.8, 2.4 - jaw * 0.6], [5, 3.6], [1.6, 4.6], [-0.8, 5]], q.col, 1.2);
    clipDo(ctx, spoly(ctx, [[-2.4, 3.4], [-2.6, -1.4], [0, -4], [3.8, -4], [6, -2], [8, -0.6], [8.6, 0.8], [7.8, 2.4], [5, 3.6], [1.6, 4.6], [-0.8, 5]]), () => {
      D.sblob(ctx, [[3.6, 0.2], [8.6, 0.4], [7.8, 2.6], [4.6, 3.8], [0.4, 4.6], [-1.4, 3.2], [1.6, 1.4]], '#f2e8d8', null);
      for (const [a, b] of [[[1, -3.8], [1.6, -1.6]], [[2.6, -4], [2.8, -2.2]], [[-1.6, -1], [0.4, 0]], [[-1.8, 1.4], [0.2, 1.6]], [[4.2, -3.6], [4.2, -2.6]]]) D.line(ctx, [a, b], '#1a1210', 0.7);
    });
    D.ell(ctx, 8.4, 0.3, 0.8, 0.6, '#c87a78', OUT, 0.4); eyeG(ctx, 4.8, -1.5, q.eyeGlow || '#e8c040', 0.7);
    for (let i = 0; i < 3; i++) D.line(ctx, [[6.8, 1.6], [9.6, 1 + i * 0.7]], 'rgba(255,255,255,0.6)', 0.25);
  },
  boar(ctx, q, jaw) {
    D.blob(ctx, [[0, -2.6], [-0.6, -6.2], [2.6, -3]], shade(q.col, -0.2), OUT, 0.8);
    shapeP(ctx, [[-2, 3], [-2.2, -2.4], [1.6, -3.6], [5, -2.2], [8.6, -0.2], [10.4, 0.4], [10.6, 2.6], [8, 3.2 - jaw * 0.4], [3.6, 4.4], [0, 4.8]], q.col, 1.2);
    D.ell(ctx, 10.6, 1.5, 0.9, 1.4, '#a88078', OUT, 0.6); D.ell(ctx, 10.6, 1.1, 0.25, 0.3, '#3a2020', null); D.ell(ctx, 10.6, 1.9, 0.25, 0.3, '#3a2020', null);
    // tusk
    D.line(ctx, [[8, 3], [9.4, 1.4], [9, -0.4]], OUT, 1.6); D.line(ctx, [[8, 3], [9.4, 1.4], [9, -0.4]], '#f2ead2', 0.9);
    eyeG(ctx, 4.4, -1.2, q.eyeGlow || null, 0.6); D.line(ctx, [[3.4, -2], [5.2, -1.6]], rgba('#000', 0.5), 0.5);
    for (let i = 0; i < 5; i++) D.line(ctx, [[-1 + i * 0.9, -3 + i * 0.2], [-1.6 + i * 0.9, -5 + i * 0.3]], q.bristle, 0.6);
  },
  mutdog(ctx, q, jaw) {
    // long split jaw full of teeth, three glowing eyes, no ears
    ctx.save(); ctx.translate(2, 2.2); ctx.rotate(0.15 + 0.5 * jaw); shapeP(ctx, [[-1, -0.6], [9, -0.2], [9.2, 1.6], [-1, 2]], shade(q.col, -0.15), 1); teeth(ctx, 0.5, 8.6, -0.3, -1.1, 7); ctx.restore();
    D.sblob(ctx, [[2.4, 2], [10, 1.6], [9, 3.6], [2.4, 3.6]], '#4a0e10', null);
    shapeP(ctx, [[-2.6, 2.4], [-2.2, -2.6], [1, -4], [5, -3], [10.2, -0.4], [10.4, 1.4], [6, 2.2], [1, 2.6]], q.col, 1.2);
    teeth(ctx, 3, 10, 1.6, 1.2, 7);
    for (const [x, y] of [[3.2, -2.2], [5.1, -1.6], [6.8, -1]]) eyeG(ctx, x, y, '#ff5a2a', 0.7);
    for (let i = 0; i < 3; i++) D.line(ctx, [[-1 + i * 1.6, -3 + i * 0.4], [0.2 + i * 1.6, 1.6]], rgba('#3a1010', 0.5), 0.5);
  },
};
const TAILS = {
  wolf(ctx, q) { shapeP(ctx, [[0.6, -1.2], [-4, 0.4], [-8, 4.2], [-9.4, 8], [-7, 8.6], [-4.6, 5.6], [-1, 2], [0.8, 1]], q.saddle || q.col, 1); D.blob(ctx, [[-8.6, 7.2], [-9.4, 8.2], [-7.4, 8.6]], '#2a2628', null); },
  tiger(ctx, q) { const pts = [[0, 0], [-4, 2.4], [-8, 3], [-11, 1], [-12.4, -2.4]]; tlimb(ctx, pts, [2.4, 2, 1.8, 1.6, 1.5], q.col); for (const k of [1, 2, 3]) { const a = pts[k]; D.line(ctx, [[a[0] - 0.4, a[1] - 1], [a[0] + 0.3, a[1] + 1]], '#1a1210', 0.8); } D.ell(ctx, -12.4, -2.6, 1, 1, '#1a1210', OUT, 0.5); },
  bear(ctx, q) { D.ell(ctx, -0.6, 0.8, 1.5, 1.3, q.col, OUT, 0.8); },
  boar(ctx, q) { D.line(ctx, [[0, 0], [-2, 1.6], [-2.4, 4]], OUT, 1.6); D.line(ctx, [[0, 0], [-2, 1.6], [-2.4, 4]], q.col, 0.8); D.blob(ctx, [[-2.8, 3.6], [-2.4, 6], [-1.8, 3.6]], q.bristle, null); },
  mutdog(ctx, q) { const pts = [[0, 0], [-3, -1], [-6, -0.5], [-9, -2.4], [-11.4, -5]]; tlimb(ctx, pts, [2.6, 2, 1.6, 1.2, 0.8], shade(q.col, -0.1)); for (let k = 1; k < 4; k++) spike(ctx, pts[k][0], pts[k][1] - 0.8, -1.9, 2.2, 1.2); },
};
const MARKS = {
  tiger(ctx, q, b) { const r = R.make(9); for (let i = 0; i < 9; i++) { const x = b.hipX - 3 + i * (b.shX - b.hipX + 4) / 8.5; const w = r.range(0.8, 1.3); D.blob(ctx, [[x - w, -b.hs - 3], [x + w, -b.hs - 3], [x + 0.4 + r.range(-0.6, 0.6), -b.hs + b.dep * r.range(0.5, 0.8)], [x - 0.2, -b.hs + b.dep * r.range(0.5, 0.8)]], '#1c1410', null); } },
  mutdog(ctx, q, b) {
    // exposed ribcage
    D.sblob(ctx, [[b.shX - 9, -b.hs + 1.2], [b.shX - 1, -b.hs + 0.6], [b.shX, -b.hs + b.dep], [b.shX - 9, -b.hs + b.dep - 1]], '#5a1416', null);
    for (let i = 0; i < 5; i++) { const x = b.shX - 8.5 + i * 1.8; D.line(ctx, [[x, -b.hs + 1], [x + 0.9, -b.hs + b.dep * 0.6], [x + 0.3, -b.hs + b.dep - 0.6]], '#e8dcc0', 0.75); }
    for (const [x, y, r] of [[b.hipX + 2, -b.hh + 2.5, 1.2], [b.hipX + 5, -b.hh + 4.5, 0.8], [0, -b.hh + 1.4, 0.9]]) pust(ctx, x, y, r);
  },
  bear(ctx, q, b) { D.sblob(ctx, [[b.shX - 6, -b.hs - b.hump - 1], [b.shX + 1, -b.hs - b.hump], [b.shX + 2, -b.hs + 2], [b.shX - 7, -b.hs + 1]], rgba(shade(q.col, 0.18), 0.7), null); },
};
const BACKS = {
  boar(ctx, q, b) { for (let i = 0; i < 12; i++) { const x = b.hipX - 1 + i * (b.shX - b.hipX + 2) / 11, y = -lerp(b.hh, b.hs + b.hump, i / 11) - 0.6; D.blob(ctx, [[x - 0.8, y + 0.8], [x - 0.4, y - 2.2 - (i % 2) * 0.8], [x + 0.6, y + 0.8]], q.bristle, null); } },
  wolf(ctx, q, b) { for (let i = 0; i < 6; i++) { const x = b.shX - 2 + i * 0.9, y = -b.hs - 0.4 + i * 0.6; D.blob(ctx, [[x - 1, y + 1], [x - 0.6, y - 1.4], [x + 0.6, y + 1]], q.saddle, null); } },
  mutdog(ctx, q, b) { for (let i = 0; i < 7; i++) { const x = b.hipX - 1 + i * (b.shX - b.hipX) / 6.5, y = -lerp(b.hh, b.hs, i / 6.5) - 0.6; spike(ctx, x, y, -Math.PI / 2 - 0.5, 2.6 + (i % 2) * 1.6, 1.4); } },
};

// ---------------- monster bipeds ----------------
function legChain(hip, a, bend, L1, L2) { const knee = add2(hip, rot2([0, L1], -a)); const ank = add2(knee, rot2([0, L2], -a + bend)); if (ank[1] > -0.4) ank[1] = -0.4; return [hip, knee, ank]; }
function monster(ctx, m, anim, f) {
  const p = f * TAU, walk = anim === 'walk', idle = anim === 'idle', att = anim === 'attack' ? Math.floor(f * 4) % 4 : -1;
  ctx.save(); ctx.scale(m.scale || 1, m.scale || 1);
  MONSTER[m.kind](ctx, m, { p, walk, idle, att, sw: walk ? Math.sin(p) : 0 });
  ctx.restore();
}
const MONSTER = {
  zombie(ctx, m, s) {
    const { p, walk, idle, att, sw } = s;
    const bob = walk ? -Math.abs(Math.sin(p)) * 0.7 : idle ? Math.sin(p) * 0.3 : 0;
    const hip = [0, -13.2 + bob], lean = 0.32 + (att >= 0 ? [0.05, -0.05, 0.25, 0.15][att] : 0) + (idle ? Math.sin(p) * 0.03 : 0);
    const sh = add2(hip, rot2([0, -10], lean)), head = add2(sh, [2.6, -3.4]);
    const skin = m.skin, shirt = m.shirt, pants = m.pants;
    // far arm, far leg
    const reach = att >= 0 ? [[2, -2], [-1, -5], [5, 2], [4, 0]][att] : [Math.sin(p * 0.5) * 0.6, Math.cos(p * 0.5) * 0.5];
    tlimb(ctx, [add2(sh, [-0.5, 1]), add2(sh, [4.4 + reach[0] * 0.5, 2 + reach[1] * 0.5]), add2(sh, [9 + reach[0], 1.6 + reach[1]])], [2.6, 2, 1.8], shade(skin, -0.35));
    const lf = legChain(hip, walk ? -sw * 0.35 : 0.05, walk ? 0.3 + Math.max(0, -sw) * 0.4 : 0.15, 6.8, 6.6);
    tlimb(ctx, lf, [3.6, 2.8, 2.4], shade(pants, -0.35)); D.ell(ctx, lf[2][0] + 1.4, -0.9, 2, 1, '#2a2622', OUT, 0.8);
    // torso
    const tor = [add2(hip, [-3.4, 1]), add2(hip, [3, 0.6]), add2(sh, [4.2, 1.6]), add2(sh, [2.4, -1.4]), add2(sh, [-2.8, -0.6]), add2(hip, [-3.8, -4])];
    shapeP(ctx, tor, shirt, 1.25);
    clipDo(ctx, spoly(ctx, tor), () => {
      // torn shirt showing skin + ribs, blood stain
      D.sblob(ctx, [add2(sh, [0.5, 3]), add2(sh, [4, 3.5]), add2(hip, [3.4, -2]), add2(hip, [0.6, -3])], skin, null);
      for (let i = 0; i < 3; i++) D.line(ctx, [add2(sh, [1.2, 4 + i * 1.4]), add2(sh, [3.6, 4.6 + i * 1.4])], shade(skin, -0.45), 0.5);
      D.sblob(ctx, [add2(sh, [-2, 2]), add2(sh, [1, 1.4]), add2(sh, [0.4, 5]), add2(sh, [-2.6, 4.4])], '#6a1a18', null);
      D.blob(ctx, [add2(hip, [-3.6, 0.5]), add2(hip, [-2.4, -1.8]), add2(hip, [-1.4, 0.6]), add2(hip, [0, -1.2]), add2(hip, [1.2, 1])], 'rgba(0,0,0,0)', null);
    });
    // ragged hem
    for (let i = 0; i < 4; i++) { const b = add2(hip, [-3 + i * 1.8, 0.4]); D.blob(ctx, [[b[0] - 0.8, b[1] - 0.4], [b[0] + 0.1, b[1] + 1.6 + (i % 2)], [b[0] + 0.9, b[1] - 0.4]], shirt, OUT, 0.6); }
    // near leg
    const ln = legChain(hip, walk ? sw * 0.35 : -0.08, walk ? 0.3 + Math.max(0, sw) * 0.4 : 0.2, 6.8, 6.6);
    tlimb(ctx, ln, [3.8, 3, 2.4], pants); D.line(ctx, [add2(ln[1], [-1.4, 1.2]), add2(ln[1], [1, 2])], shade(pants, -0.5), 0.5);
    // bare foot
    D.blob(ctx, [[ln[2][0] - 1, ln[2][1] - 0.6], [ln[2][0] + 2.8, ln[2][1] - 0.2], [ln[2][0] + 3, 0], [ln[2][0] - 1.2, 0]], skin, OUT, 0.8);
    // head (hanging forward), open jaw, one glowing eye
    const hx = head[0], hy = head[1] + (walk ? Math.sin(p * 2) * 0.4 : 0);
    shapeP(ctx, [[hx - 3, hy - 0.4], [hx - 2, hy - 3.4], [hx + 1.4, hy - 3.8], [hx + 3.6, hy - 1.8], [hx + 3.8, hy + 0.6], [hx + 2.6, hy + 2.4], [hx - 0.4, hy + 3], [hx - 2.6, hy + 2]], skin, 1.15);
    D.sblob(ctx, [[hx - 3.1, hy - 0.6], [hx - 2.2, hy - 3.6], [hx + 1.4, hy - 4], [hx + 0.4, hy - 2.6], [hx - 1.6, hy - 2]], m.hair, null);
    D.ell(ctx, hx + 2, hy - 1, 1.2, 1, '#2a1a1a', null); D.ell(ctx, hx + 2.2, hy - 1, 0.6, 0.55, m.eye, null);
    D.sblob(ctx, [[hx + 1, hy + 1.2], [hx + 3.6, hy + 0.8], [hx + 3, hy + 2.6 + (att === 2 ? 1 : 0)], [hx + 1, hy + 2.6]], '#3a0e0e', null); teeth(ctx, hx + 1.4, hx + 3.4, hy + 1, 0.6, 3, '#d8d0b0');
    D.ell(ctx, hx - 0.6, hy + 0.6, 0.9, 0.7, '#7a3530', null);
    // near arm reaching
    const r2 = att >= 0 ? [[1, -3], [-2, -6], [7, 3], [5, 1]][att] : [Math.sin(p * 0.5 + 1) * 0.6, Math.cos(p * 0.5 + 1) * 0.6];
    const hand = add2(sh, [8.6 + r2[0], 3 + r2[1]]);
    tlimb(ctx, [add2(sh, [0, 1.2]), add2(sh, [4 + r2[0] * 0.5, 3.6 + r2[1] * 0.5]), hand], [3, 2.2, 1.9], skin);
    D.blob(ctx, [add2(sh, [-1.6, 0]), add2(sh, [1.8, -0.4]), add2(sh, [2.4, 3]), add2(sh, [-1, 3.4])], shirt, OUT, 0.8);
    for (let i = 0; i < 3; i++) D.line(ctx, [add2(hand, [0.6, -0.6 + i * 0.6]), add2(hand, [2, -0.2 + i * 0.8])], shade(skin, -0.2), 0.6);
  },
  mutant(ctx, m, s) {
    const { p, walk, idle, att, sw } = s;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1 : idle ? Math.sin(p) * 0.4 : 0;
    const hip = [-2, -14 + bob], col = m.skin, dk = shade(col, -0.35);
    const sh = [5, -27 + bob + (idle ? Math.sin(p) * 0.3 : 0)];
    const lift = att >= 0 ? [[-2, -10], [-6, -16], [12, 4], [9, 1]][att] : [Math.sin(p) * 1.5 * (walk ? 1 : 0.3), 0];
    // far arm (long, knuckle-walking)
    tlimb(ctx, [add2(sh, [-1, 0]), add2(sh, [4 - sw * 2, 9]), [9 - sw * 3, -1.2]], [5, 3.6, 3.2], dk);
    D.ell(ctx, 9.6 - sw * 3, -1.2, 2.4, 1.4, shade(dk, -0.2), OUT, 0.8);
    // far leg (digitigrade)
    const lf = [hip, add2(hip, rot2([2.6, 6], walk ? -sw * 0.4 : 0)), [hip[0] - 1.4 - sw * 3, -3.4], [hip[0] + 0.8 - sw * 3.4, -0.4]];
    tlimb(ctx, lf, [6, 4.4, 2.6, 2.6], dk); for (let i = 0; i < 3; i++) D.line(ctx, [lf[3], add2(lf[3], [1.6 + i * 0.4, 0.4])], '#e8dcc0', 0.6);
    // torso: massive hunched back
    const tor = [[hip[0] - 5, hip[1] + 2], [hip[0] - 6, hip[1] - 6], [sh[0] - 9, sh[1] - 5], [sh[0] - 2, sh[1] - 8], [sh[0] + 4, sh[1] - 4], [sh[0] + 6, sh[1] + 2], [sh[0] + 3, sh[1] + 9], [hip[0] + 5, hip[1] - 1], [hip[0] + 3, hip[1] + 3]];
    shapeP(ctx, tor, col, 1.3);
    clipDo(ctx, spoly(ctx, tor), () => {
      D.sblob(ctx, [[sh[0] - 1, sh[1] + 3], [sh[0] + 6, sh[1] + 2], [sh[0] + 3, sh[1] + 10], [hip[0] + 4, hip[1] + 1], [hip[0] + 1, hip[1] - 3]], shade(col, 0.15), null);
      for (let i = 0; i < 4; i++) D.line(ctx, [[sh[0] - 1 + i * 0.6, sh[1] + 4 + i * 1.6], [sh[0] + 4, sh[1] + 4.6 + i * 1.6]], rgba(shade(col, -0.5), 0.7), 0.6);
      const r = R.make(21); for (let i = 0; i < 6; i++) { const x = r.range(hip[0] - 5, sh[0]), y = r.range(sh[1] - 4, hip[1] - 2); D.line(ctx, [[x, y], [x + r.range(-2, 2), y + r.range(1, 3)], [x + r.range(-2, 2), y + r.range(2, 5)]], rgba('#5a2a6a', 0.6), 0.5); }
    });
    for (let i = 0; i < 5; i++) { const t = i / 4, x = lerp(hip[0] - 6, sh[0] - 1, t), y = lerp(hip[1] - 6, sh[1] - 8, t) - Math.sin(t * Math.PI) * 4.4; spike(ctx, x, y, -Math.PI / 2 - 0.7 + t * 0.4, 3 + (i % 2) * 1.8, 1.8); }
    for (const [x, y, r] of [[hip[0] - 3, hip[1] - 7, 1.4], [sh[0] - 6, sh[1] - 2, 1.1], [hip[0] - 1, hip[1] - 3, 0.9]]) pust(ctx, x, y, r);
    // near leg
    const ln = [hip, add2(hip, rot2([3, 6.2], walk ? sw * 0.4 : 0)), [hip[0] + 0.6 + sw * 3, -3.4], [hip[0] + 2.8 + sw * 3.4, -0.4]];
    tlimb(ctx, ln, [6.4, 4.6, 2.8, 2.8], col); for (let i = 0; i < 3; i++) D.line(ctx, [ln[3], add2(ln[3], [1.8 + i * 0.4, 0.4])], '#e8dcc0', 0.6);
    // near arm: huge, ends in three long talons
    const elb = add2(sh, [3 + lift[0] * 0.4, 8 + lift[1] * 0.4]), hand = add2(sh, [8 + lift[0], 19 + lift[1] + (walk ? -Math.max(0, sw) * 2 : 0)]);
    tlimb(ctx, [add2(sh, [0, -1]), elb, hand], [7, 5.2, 4.6], col);
    D.ell(ctx, sh[0] + 0.4, sh[1] + 0.4, 4.6, 4.2, col, OUT, 1.1); D.ell(ctx, sh[0] - 0.6, sh[1] - 0.8, 2.4, 1.8, shade(col, 0.2), null);
    const ang = Math.atan2(hand[1] - elb[1], hand[0] - elb[0]);
    for (let i = -1; i <= 1; i++) { const a = ang + i * 0.35 - 0.2; const b = add2(hand, [Math.cos(a) * 1.5, Math.sin(a) * 1.5]); D.line(ctx, [b, add2(b, [Math.cos(a) * 3.2, Math.sin(a) * 3.2]), add2(b, [Math.cos(a + 0.7) * 4.6, Math.sin(a + 0.7) * 4.6])], OUT, 1.6); D.line(ctx, [b, add2(b, [Math.cos(a) * 3.2, Math.sin(a) * 3.2]), add2(b, [Math.cos(a + 0.7) * 4.6, Math.sin(a + 0.7) * 4.6])], '#ece2c8', 0.8); }
    // head sunk low in front: split jaw, three eyes
    const hd = [sh[0] + 7.4, sh[1] + 0.6 + (walk ? Math.sin(p * 2) * 0.4 : 0)], jaw = att === 2 ? 1 : att === 1 ? 0.6 : 0.15;
    ctx.save(); ctx.translate(hd[0], hd[1] + 1.6); ctx.rotate(0.5 * jaw); shapeP(ctx, [[-2, -0.4], [4, 0], [3.4, 2], [-2, 1.8]], dk, 0.9); teeth(ctx, -1, 3.4, -0.1, -1, 5); ctx.restore();
    shapeP(ctx, [[hd[0] - 4, hd[1] + 2.2], [hd[0] - 4, hd[1] - 3.2], [hd[0] + 0.6, hd[1] - 4.8], [hd[0] + 4.6, hd[1] - 2.2], [hd[0] + 5.6, hd[1] + 1.8]], col, 1.1);
    teeth(ctx, hd[0] - 1, hd[0] + 4, hd[1] + 1.3, 1, 5);
    for (const [x, y] of [[1.2, -1.4], [2.8, -0.8], [0, -2.4]]) eyeG(ctx, hd[0] + x, hd[1] + y, m.eye, 0.6);
  },
  boss(ctx, m, s) {
    const { p, walk, idle, att, sw } = s;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1.6 : idle ? Math.sin(p) * 0.7 : 0;
    const col = m.skin, dk = shade(col, -0.38), bone = '#e2d6b8';
    const hip = [-3, -28 + bob], sh = [6, -56 + bob + (idle ? Math.sin(p) * 0.5 : 0)];
    const a = att, club = a < 0 ? [25 + sw * 2, -27 + bob] : [[4, -74], [-6, -80], [26, -8], [22, -6]][a];
    const clubElb = a < 0 ? [19, -40 + bob] : [[12, -62], [6, -68], [22, -32], [20, -28]][a];
    // far arm with long claws
    const fh = [sh[0] + 10 - sw * 4, -14 + bob];
    tlimb(ctx, [add2(sh, [-3, 2]), [sh[0] + 4 - sw * 2, -32 + bob], fh], [10, 7.6, 6.4], dk);
    for (let i = -1; i <= 1; i++) D.line(ctx, [add2(fh, [1, i * 1.4]), add2(fh, [5, 2 + i * 2]), add2(fh, [6, 5 + i * 2])], '#d8ccb0', 1.1);
    // far leg
    const lf = [hip, [hip[0] + 4 - sw * 5, -14], [hip[0] - 1 - sw * 6, -1]];
    tlimb(ctx, lf, [14, 11, 10], dk); D.ell(ctx, lf[2][0] + 2.4, -1.4, 6.4, 2.6, shade(dk, -0.25), OUT, 1);
    // torso: colossal, bloated belly
    const tor = [[hip[0] - 11, hip[1] + 4], [hip[0] - 14, hip[1] - 10], [sh[0] - 18, sh[1] + 2], [sh[0] - 12, sh[1] - 8], [sh[0] + 2, sh[1] - 11], [sh[0] + 11, sh[1] - 4], [sh[0] + 13, sh[1] + 8], [sh[0] + 15, hip[1] - 6], [hip[0] + 13, hip[1] + 4], [hip[0] + 2, hip[1] + 7]];
    shapeP(ctx, tor, col, 1.5, 0.26, 0.5);
    clipDo(ctx, spoly(ctx, tor), () => {
      D.sblob(ctx, [[sh[0] - 2, sh[1] + 10], [sh[0] + 14, sh[1] + 8], [sh[0] + 16, hip[1] - 4], [hip[0] + 12, hip[1] + 6], [hip[0] - 2, hip[1] + 2]], shade(col, 0.12), null);
      for (let i = 0; i < 5; i++) D.line(ctx, [[sh[0] + 4, sh[1] + 12 + i * 3.2], [sh[0] + 13, sh[1] + 12.6 + i * 3.2]], rgba(shade(col, -0.55), 0.7), 0.8);
      const r = R.make(33); for (let i = 0; i < 12; i++) { const x = r.range(hip[0] - 12, sh[0] + 10), y = r.range(sh[1] - 6, hip[1] + 4); D.line(ctx, [[x, y], [x + r.range(-3, 3), y + r.range(2, 4)], [x + r.range(-3, 3), y + r.range(4, 7)]], rgba('#3a4a2a', 0.65), 0.7); }
      // stitched wound
      D.line(ctx, [[sh[0] - 6, sh[1] + 6], [sh[0] - 2, sh[1] + 18]], '#4a1010', 1.4); for (let i = 0; i < 5; i++) D.line(ctx, [[sh[0] - 6.4 + i * 0.8, sh[1] + 7 + i * 2.4], [sh[0] - 3.6 + i * 0.8, sh[1] + 6.4 + i * 2.4]], '#c8b890', 0.5);
    });
    // belt / rope remains
    D.line(ctx, [[hip[0] - 11, hip[1] + 1], [hip[0] + 13, hip[1] + 2]], OUT, 3.2); D.line(ctx, [[hip[0] - 11, hip[1] + 1], [hip[0] + 13, hip[1] + 2]], '#5a3a24', 2.2);
    // pustules glowing on belly & back
    for (const [x, y, r] of [[sh[0] + 9, hip[1] - 8, 2.2], [sh[0] + 4, hip[1] - 3, 1.6], [hip[0] - 8, hip[1] - 12, 2], [hip[0] - 4, hip[1] - 6, 1.3], [sh[0] + 11, sh[1] + 14, 1.4]]) pust(ctx, x, y, r, m.glow);
    // back spikes / bone plates
    for (let i = 0; i < 7; i++) { const t = i / 6, x = lerp(hip[0] - 13, sh[0] + 2, t), y = lerp(hip[1] - 10, sh[1] - 11, t) - Math.sin(t * Math.PI) * 7; spike(ctx, x, y, -Math.PI / 2 - 0.9 + t * 0.6, 6 + (i % 2) * 4, 3.6, bone); }
    // near leg
    const ln = [hip, [hip[0] + 6 + sw * 5, -14], [hip[0] + 4 + sw * 6, -1]];
    tlimb(ctx, ln, [15, 12, 10.5], col); D.ell(ctx, ln[2][0] + 3, -1.4, 6.8, 2.8, shade(col, -0.4), OUT, 1); for (let i = 0; i < 3; i++) D.line(ctx, [[ln[2][0] + 6 + i * 1.2, -2], [ln[2][0] + 9 + i * 1.2, -0.6]], bone, 1);
    // near arm: giant bone club
    tlimb(ctx, [add2(sh, [2, 2]), clubElb, club], [12, 10, 9], col);
    D.ell(ctx, sh[0] + 2, sh[1] + 1, 9, 8, col, OUT, 1.4); D.ell(ctx, sh[0], sh[1] - 1.6, 4.4, 3.2, shade(col, 0.2), null);
    for (let i = 0; i < 3; i++) spike(ctx, sh[0] - 4 + i * 4, sh[1] - 5 - (i === 1 ? 1.5 : 0), -Math.PI / 2 - 0.3 + i * 0.3, 6, 3, bone);
    const ca = Math.atan2(club[1] - clubElb[1], club[0] - clubElb[0]);
    ctx.save(); ctx.translate(club[0], club[1]); ctx.rotate(ca);
    shapeP(ctx, [[-2, -5], [6, -7.6], [13, -6], [14.6, 0], [13, 6], [6, 7.6], [-2, 5]], bone, 1.4, 0.3, 0.45);
    for (const [x, y, ang] of [[6, -7, -1.4], [11, -5.4, -0.9], [14, 0, 0], [11, 5.4, 0.9], [6, 7, 1.4]]) spike(ctx, x, y, ang, 3.6, 2.2, '#f0e6cc');
    for (const [x, y] of [[4, -2], [9, 2], [10, -2.6]]) pust(ctx, x, y, 1.3, m.glow);
    D.line(ctx, [[0, -2], [11, -3.6]], rgba('#6a5a3a', 0.6), 0.7);
    ctx.restore();
    // head: small, sunk between shoulders, glowing red eyes, huge jaw
    const hd = [sh[0] + 11, sh[1] - 7 + (walk ? Math.sin(p * 2) * 0.6 : 0)], jaw = a === 2 ? 1 : a === 1 ? 0.5 : 0.12 + (idle ? Math.max(0, Math.sin(p)) * 0.15 : 0);
    ctx.save(); ctx.translate(hd[0], hd[1]); ctx.scale(1.35, 1.35); ctx.translate(-hd[0], -hd[1]); ctx.save(); ctx.translate(hd[0] - 1, hd[1] + 3); ctx.rotate(0.45 * jaw); shapeP(ctx, [[-4, -1], [7.6, -0.6], [7, 3.6], [-3.6, 3.4]], dk, 1.2); teeth(ctx, -2, 7, -0.6, -2, 6); ctx.restore();
    shapeP(ctx, [[hd[0] - 6, hd[1] + 3], [hd[0] - 6, hd[1] - 4], [hd[0] - 1, hd[1] - 7], [hd[0] + 5, hd[1] - 5], [hd[0] + 7.6, hd[1] - 1], [hd[0] + 7.4, hd[1] + 3]], col, 1.3);
    teeth(ctx, hd[0] - 3, hd[0] + 7, hd[1] + 2.6, 2.2, 6);
    D.line(ctx, [[hd[0] + 0.6, hd[1] - 3.6], [hd[0] + 5.4, hd[1] - 2]], OUT, 1.2);
    for (const x of [1.4, 4.8]) { D.ell(ctx, hd[0] + x, hd[1] - 1.6, 1.9, 1.5, '#2a0808', null); D.ell(ctx, hd[0] + x, hd[1] - 1.6, 1.3, 1.05, m.eye, null); D.ell(ctx, hd[0] + x + 0.3, hd[1] - 2, 0.45, 0.4, '#ffe0a0', null); }
    spike(ctx, hd[0] - 3, hd[1] - 5, -2.2, 5, 2.4, bone); spike(ctx, hd[0], hd[1] - 6.4, -1.8, 4, 2, bone);
    ctx.restore();
  },
};

// ---------------- catalogue overrides ----------------
Object.assign(CHARS, {
  zombie: { type: 'm', name: ['Зомби', 'Zombie'], box: [40, 36], shadow: 8, top: 32, eye: [8, -27], m: { kind: 'zombie', skin: '#8ea27a', shirt: '#566078', pants: '#3a3e4c', hair: '#2a2a22', eye: '#e8f0a0' } },
  mutant: { type: 'm', name: ['Мутант двуногий', 'Mutant (biped)'], box: [56, 52], shadow: 12, top: 44, eye: [11.6, -25.8], m: { kind: 'mutant', skin: '#b47a8c', eye: '#ff6a3a' } },
  boss: { type: 'm', name: ['Босс: Гнилой Колосс', 'Boss: Rotten Colossus'], box: [96, 100], shadow: 22, top: 86, eye: [18, -59.6], m: { kind: 'boss', skin: '#7c8a62', glow: '#b8ff50', eye: '#ff3a2a' } },
  wolf: { type: 'b', name: ['Волк', 'Wolf'], box: [56, 30], shadow: 12, top: 24, eye: [16.3, -15.6], q: { len: 15, hs: 13, hh: 12.5, depth: 6.5, legW: 2, col: '#8a8890', saddle: '#55525c', belly: '#c8c2ba', muzzle: '#d4ccc2', fur: 40, neckRise: 1.5, headFn: HEADS.wolf, tailFn: TAILS.wolf, backFn: BACKS.wolf, eyeGlow: '#e8d040', tailRaise: 0.1, seed: 4 } },
  bear: { type: 'b', name: ['Медведь', 'Bear'], box: [64, 44], shadow: 16, top: 34, q: { len: 20, hs: 19, hh: 16, depth: 11, legW: 3.6, col: '#5e3e28', muzzle: '#a07a58', hump: 2.6, fur: 80, headS: 1.15, headDy: 2.5, neckRise: -1, rears: true, claws: true, headFn: HEADS.bear, tailFn: TAILS.bear, markFn: MARKS.bear, seed: 5 } },
  tiger: { type: 'b', name: ['Тигр', 'Tiger'], box: [70, 34], shadow: 15, top: 24, q: { len: 22, hs: 14.5, hh: 14, depth: 7.5, legW: 2.8, col: '#e08a30', belly: '#f4e6cc', fur: 30, headS: 1, headDy: 0.5, neckRise: 0.5, claws: true, headFn: HEADS.tiger, tailFn: TAILS.tiger, markFn: MARKS.tiger, tailRaise: -0.2, seed: 6 } },
  boar: { type: 'b', name: ['Кабан', 'Boar'], box: [52, 30], shadow: 12, top: 22, q: { len: 15, hs: 12.5, hh: 11, depth: 8, legW: 2.2, col: '#5a4434', leg: '#4a382c', bristle: '#2a1e18', hump: 1.6, headDy: 3, neckRise: -2, headTilt: 0.15, fur: 60, headFn: HEADS.boar, tailFn: TAILS.boar, backFn: BACKS.boar, seed: 7 } },
  mutdog: { type: 'b', name: ['Мутант четырёхногий', 'Mutant (quadruped)'], box: [62, 38], shadow: 13, top: 28, eye: [18, -16.6], q: { len: 17, hs: 15, hh: 15, depth: 7, tuck: 3, legW: 2.2, col: '#b08484', leg: '#9a7070', claws: true, headFn: HEADS.mutdog, tailFn: TAILS.mutdog, markFn: MARKS.mutdog, backFn: BACKS.mutdog, fur: 0, neckRise: 0.5, headDy: 1, seed: 8 } },
});
function bakeChar(key) {
  const def = CHARS[key]; const out = {};
  let W, Hh;
  if (def.box) { W = def.box[0]; Hh = def.box[1]; }
  else { const big = def.c && def.c.scale ? def.c.scale : (def.q && def.q.scale ? def.q.scale : 1); W = Math.ceil((def.type === 'h' ? 36 : 48) * big); Hh = Math.ceil((def.type === 'h' ? 40 : 34) * big); }
  const dirs = def.type === 'h' ? DIRS : ['side'];
  const anims = Object.assign({}, ANIMS, (key === 'survivorA' || key === 'survivorB' || key === 'civilian' || key === 'player' || key === 'trader' || key === 'dog' || key === 'cat') ? { sit: 4 } : {});
  for (const d of dirs) { out[d] = {}; for (const [a, n] of Object.entries(anims)) { out[d][a] = []; for (let i = 0; i < n; i++) out[d][a].push(bake(W, Hh, W / 2, Hh - 2, (ctx) => { ctx.translate(W / 2, Hh - 2); if (def.type === 'h') human(ctx, def.c, d, a, i / n); else if (def.type === 'b') beast(ctx, def.q, a, i / n); else if (def.type === 'm') monster(ctx, def.m, a, i / n); else quad(ctx, def.q, a, i / n); })); } }
  SPR[key] = out; return out;
}
// helpers used by the renderer
function charShadow(key) { const d = CHARS[key]; return d.shadow || (d.type === 'q' ? d.q.L * 0.58 : 7); }
function charTop(key) { const d = CHARS[key]; return d.top || (d.type === 'q' ? 26 : 36); }
