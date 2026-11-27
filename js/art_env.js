'use strict';
// ===== Environment sprites: trees, rocks, props, cars, buildings, cave =====
const ENV = {};
const PAL = {
  pine: ['#26483e', '#2a4e40', '#244438'], pineMid: '#36624c', pineHi: '#5a8a62', pineSh: '#15292a',
  bark: '#5a3e2a', barkD: '#3a2618', wood: '#8a6440', woodL: '#a87c50', woodD: '#5a3e28', plank: '#7a5a3c',
  rock: '#7a7670', rockL: '#a09a90', rockD: '#4a4642', moss: '#4f6a34',
};
// ---------- trees ----------
function pineTree(seed, h) {
  const r = R.make(seed), w = Math.round(h * 0.7), W = w + 12, H = h + 8;
  const col = PAL.pine[seed % 3];
  return bake(W, H, W / 2, H - 4, (ctx) => {
    ctx.translate(W / 2, H - 4);
    // trunk
    D.blob(ctx, [[-2.6, 0], [-2, -h * 0.22], [2, -h * 0.22], [2.8, 0], [4, 1], [-4, 1]], PAL.bark, OUT, 1);
    D.line(ctx, [[-0.8, -1], [-0.6, -h * 0.2]], 'rgba(0,0,0,0.3)', 0.8);
    const tiers = 5 + (h > 70 ? 1 : 0);
    for (let t = 0; t < tiers; t++) {
      const k = t / (tiers - 1), ty = -h * 0.14 - k * h * 0.7, tw = (w / 2) * (1 - k * 0.78), th = h * 0.26 * (1 - k * 0.35);
      const pts = []; const n = 9 + Math.round(tw / 3);
      pts.push([0, ty - th]);
      for (let i = 0; i <= n; i++) { const u = i / n; const x = lerp(tw, -tw, u); const droop = Math.sin(u * Math.PI) * 2.2; const jag = (i % 2 === 0 ? 2.8 : -0.6) + r() * 1.2; pts.push([x + r.range(-0.8, 0.8), ty + droop + jag * (1 - k * 0.3)]); }
      const fn = () => { ctx.beginPath(); ctx.moveTo(0, ty - th); ctx.quadraticCurveTo(tw * 0.35, ty - th * 0.55, pts[1][0], pts[1][1]); for (let i = 2; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.quadraticCurveTo(-tw * 0.35, ty - th * 0.55, 0, ty - th); ctx.closePath(); };
      fn(); ctx.lineWidth = 2.2; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = col; ctx.fill();
      ctx.save(); fn(); ctx.clip();
      // flat pixel-art ramp: dark underside band, lit top-left cluster, small highlight cluster
      ctx.fillStyle = PAL.pineSh; ctx.beginPath(); ctx.ellipse(tw * 0.25, ty + 3, tw * 1.05, th * 0.42, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = PAL.pineMid; ctx.beginPath(); ctx.ellipse(-tw * 0.3, ty - th * 0.45, tw * 0.62, th * 0.42, -0.25, 0, TAU); ctx.fill();
      ctx.fillStyle = PAL.pineHi; ctx.beginPath(); ctx.ellipse(-tw * 0.42, ty - th * 0.55, tw * 0.3, th * 0.22, -0.3, 0, TAU); ctx.fill();
      // needle clumps (chunky, so they survive pixelization)
      for (let i = 0; i < tw * 1.6; i++) { const x = r.range(-tw, tw), y = r.range(ty - th * 0.6, ty + 2); const lit = x < tw * 0.1 && y < ty - th * 0.2 && r() < 0.7; D.line(ctx, [[x, y], [x + (x < 0 ? -1.8 : 1.8), y + 2.2]], lit ? PAL.pineHi : PAL.pineSh, 1.1); }
      // the tier above casts a dark band
      ctx.fillStyle = 'rgba(8,16,14,0.7)'; ctx.beginPath(); ctx.ellipse(0, ty - th * 1.02, tw * 0.62, th * 0.22, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  });
}
function leafTree(seed, h, palette) {
  const r = R.make(seed), w = Math.round(h * 0.8), W = w + 12, H = h + 8;
  const [c0, c1, c2, c3] = palette; // shadow, base, light, highlight
  return bake(W, H, W / 2, H - 4, (ctx) => {
    ctx.translate(W / 2, H - 4);
    const birch = palette.birch;
    const tc = birch ? '#e8e2d4' : PAL.bark;
    D.blob(ctx, [[-2.4, 0], [-1.6, -h * 0.45], [1.8, -h * 0.45], [2.6, 0], [3.6, 1], [-3.6, 1]], tc, OUT, 1);
    if (birch) for (let i = 0; i < 6; i++) D.line(ctx, [[-1.8 + r() * 0.8, -2 - i * h * 0.07], [0.4 + r(), -2.3 - i * h * 0.07]], '#2a2420', 0.8);
    D.line(ctx, [[0, -h * 0.35], [-6, -h * 0.55]], OUT, 2.4); D.line(ctx, [[0, -h * 0.35], [-6, -h * 0.55]], tc, 1.4);
    D.line(ctx, [[0, -h * 0.4], [5, -h * 0.6]], OUT, 2.2); D.line(ctx, [[0, -h * 0.4], [5, -h * 0.6]], tc, 1.2);
    const cy = -h * 0.62, rx = w / 2 - 2, ry = h * 0.36;
    const clumps = []; for (let i = 0; i < 22; i++) { const a = r() * TAU, d = Math.sqrt(r()); clumps.push([Math.cos(a) * rx * d * 0.75, cy + Math.sin(a) * ry * d * 0.72, r.range(5, 8.5)]); }
    clumps.sort((a, b) => a[1] - b[1]);
    // outline pass
    for (const [x, y, s] of clumps) D.ell(ctx, x, y + 0.4, s + 1.3 * OW, s * 0.86 + 1.3 * OW, OUT, null);
    for (const [x, y, s] of clumps) { const lit = clamp(0.5 - (x / rx) * 0.3 - ((y - cy) / ry) * 0.5, 0, 1); D.ell(ctx, x, y, s, s * 0.86, c0, null); D.ell(ctx, x - s * 0.12, y - s * 0.18, s * 0.86, s * 0.68, lit > 0.25 ? c1 : mix(c0, c1, 0.5), null); if (lit > 0.3) D.ell(ctx, x - s * 0.3, y - s * 0.34, s * 0.55, s * 0.4, c2, null); if (lit > 0.62) D.ell(ctx, x - s * 0.4, y - s * 0.44, s * 0.24, s * 0.18, c3, null); }
    for (let i = 0; i < 40; i++) { const x = r.range(-rx, rx) * 0.9, y = cy + r.range(-ry, ry) * 0.85; D.ell(ctx, x, y, 0.9, 0.7, rgba(r() < 0.5 ? c3 : c0, 0.7), null); }
  });
}
function bush(seed, w, palette) {
  const r = R.make(seed), h = w * 0.7; const [c0, c1, c2] = palette;
  return bake(w + 4, h + 4, (w + 4) / 2, h + 2, (ctx) => {
    ctx.translate((w + 4) / 2, h + 2);
    const cl = []; for (let i = 0; i < 8; i++) cl.push([r.range(-w * 0.32, w * 0.32), -h * 0.4 + r.range(-h * 0.25, h * 0.2), r.range(w * 0.16, w * 0.24)]);
    cl.sort((a, b) => a[1] - b[1]);
    for (const [x, y, s] of cl) D.ell(ctx, x, y, s + 0.6 * OW, s * 0.8 + 0.6 * OW, OUT, null);
    for (const [x, y, s] of cl) { D.ell(ctx, x, y, s, s * 0.8, c1, null); D.ell(ctx, x - s * 0.25, y - s * 0.3, s * 0.55, s * 0.4, c2, null); D.ell(ctx, x + s * 0.3, y + s * 0.35, s * 0.5, s * 0.3, rgba(c0, 0.8), null); }
    if (palette.berries) for (let i = 0; i < 7; i++) D.ell(ctx, r.range(-w * 0.3, w * 0.3), -h * 0.45 + r.range(-h * 0.2, h * 0.25), 0.9, 0.9, palette.berries, OUT, 0.4);
  });
}
// ---------- rocks ----------
function rock(seed, w, h, mossy = false) {
  const r = R.make(seed), W = w + 4, H = h + 4;
  return bake(W, H, W / 2, H - 2, (ctx) => {
    ctx.translate(W / 2, H - 2);
    const n = 9, pts = []; for (let i = 0; i < n; i++) { const a = Math.PI + (i / (n - 1)) * Math.PI; pts.push([Math.cos(a) * w / 2 * r.range(0.85, 1), Math.sin(a) * h * r.range(0.8, 1) * (i === 0 || i === n - 1 ? 0.15 : 1)]); }
    pts.push([w * 0.45, 0.5], [-w * 0.45, 0.5]);
    const fn = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineTo(w * 0.45, 0.8); ctx.lineTo(-w * 0.45, 0.8); ctx.closePath(); };
    fn(); ctx.lineWidth = 1.2; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = PAL.rock; ctx.fill();
    ctx.save(); fn(); ctx.clip();
    // top facet
    ctx.fillStyle = PAL.rockL; ctx.beginPath(); ctx.moveTo(-w * 0.42, -h * 0.55); ctx.lineTo(-w * 0.1, -h * 0.98); ctx.lineTo(w * 0.3, -h * 0.85); ctx.lineTo(w * 0.15, -h * 0.45); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba(PAL.rockD, 0.8); ctx.beginPath(); ctx.moveTo(w * 0.15, -h * 0.45); ctx.lineTo(w * 0.3, -h * 0.85); ctx.lineTo(w * 0.55, -h * 0.4); ctx.lineTo(w * 0.55, 1); ctx.lineTo(w * 0.05, 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(20,16,20,0.35)'; ctx.fillRect(-w, -h * 0.18, w * 2, h);
    D.line(ctx, [[-w * 0.42, -h * 0.55], [w * 0.15, -h * 0.45]], 'rgba(30,26,26,0.6)', 0.6);
    for (let i = 0; i < 6; i++) D.ell(ctx, r.range(-w * 0.4, w * 0.4), r.range(-h * 0.8, -h * 0.1), 0.5, 0.4, 'rgba(255,255,240,0.25)', null);
    if (mossy) for (let i = 0; i < 5; i++) D.ell(ctx, r.range(-w * 0.35, w * 0.1), -h * r.range(0.6, 0.95), r.range(1.5, 3.5), r.range(1, 2), rgba(PAL.moss, 0.85), null);
    ctx.restore();
  });
}
// ---------- small props ----------
function stump() { return bake(18, 14, 9, 11, (ctx) => { ctx.translate(9, 11); D.blob(ctx, [[-6, -6], [-6.5, 0], [-8, 1.5], [8, 1.5], [6.5, 0], [6, -6]], PAL.bark, OUT, 1); D.ell(ctx, 0, -6, 6, 2.6, '#c8a070', OUT, 1); D.ell(ctx, 0, -6, 4, 1.6, null, '#9a7048', 0.5); D.ell(ctx, 0, -6, 2, 0.8, null, '#9a7048', 0.5); D.line(ctx, [[-3, -4], [-3.4, 0]], 'rgba(0,0,0,0.3)', 0.7); }); }
function logH(len) { return bake(len + 6, 12, (len + 6) / 2, 10, (ctx) => { ctx.translate((len + 6) / 2, 10); D.rr(ctx, -len / 2, -8, len, 7, 3.4, PAL.bark, OUT, 1); D.line(ctx, [[-len / 2 + 2, -6.5], [len / 2 - 3, -6.5]], 'rgba(255,220,170,0.25)', 0.8); for (let i = 0; i < 5; i++) D.line(ctx, [[-len / 2 + 4 + i * len / 5, -4], [-len / 2 + 8 + i * len / 5, -3.6]], 'rgba(0,0,0,0.35)', 0.6); D.ell(ctx, len / 2 - 0.5, -4.5, 2.4, 3.4, '#c8a070', OUT, 0.9); D.ell(ctx, len / 2 - 0.5, -4.5, 1.2, 1.8, null, '#8a6040', 0.5); }); }
function fencePieceH(len) { return bake(len + 2, 22, 1, 19, (ctx) => { ctx.translate(1, 19); for (let x = 0; x <= len; x += 6) { D.blob(ctx, [[x, 0], [x, -14], [x + 1.6, -16.5], [x + 3.2, -14], [x + 3.2, 0]], '#d8ccb4', OUT, 0.9); D.line(ctx, [[x + 2.4, -14], [x + 2.4, -1]], 'rgba(60,40,30,0.35)', 0.8); } D.rr(ctx, -0.5, -11, len + 4, 2.2, 0.5, '#bcae94', OUT, 0.8); D.rr(ctx, -0.5, -5, len + 4, 2.2, 0.5, '#bcae94', OUT, 0.8); }); }
function fencePieceV(len) { return bake(8, len + 20, 4, len + 18, (ctx) => { ctx.translate(4, len + 18); for (let y = 0; y <= len; y += 10) { D.blob(ctx, [[-1.6, -y], [-1.6, -y - 14], [0, -y - 16.5], [1.6, -y - 14], [1.6, -y]], '#d8ccb4', OUT, 0.9); } D.rr(ctx, -0.8, -len - 12, 1.6, len + 6, 0.5, '#bcae94', OUT, 0.8); }); }
function scarecrow() { return bake(30, 44, 15, 41, (ctx) => { ctx.translate(15, 41); D.rr(ctx, -1.2, -34, 2.4, 34, 0.6, PAL.woodD, OUT, 0.9); D.rr(ctx, -13, -27, 26, 2.4, 0.6, PAL.woodD, OUT, 0.9);
  D.blob(ctx, [[-6, -28], [6, -28], [8, -14], [4, -12], [0, -13], [-4, -12], [-8, -14]], '#6a5a8a', OUT, 1); for (let i = 0; i < 4; i++) D.line(ctx, [[-5 + i * 3, -14], [-5.5 + i * 3, -10.5]], '#d8b860', 0.8);
  D.blob(ctx, [[-12, -27.5], [-6, -28], [-6, -24.5], [-12, -24.8]], '#6a5a8a', OUT, 0.8); D.blob(ctx, [[12, -27.5], [6, -28], [6, -24.5], [12, -24.8]], '#6a5a8a', OUT, 0.8);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) D.line(ctx, [[sx * 12, -26 + i], [sx * 14.5, -25 + i * 1.6]], '#d8b860', 0.7);
  D.ell(ctx, 0, -32, 4.4, 4.6, '#d8c090', OUT, 1); D.line(ctx, [[-2, -33], [-1, -32]], OUT, 0.8); D.line(ctx, [[1, -33], [2, -32]], OUT, 0.8); D.line(ctx, [[-1.8, -29.8], [1.8, -29.8]], OUT, 0.6);
  D.ell(ctx, 0, -35.4, 7, 1.8, '#6a4a2a', OUT, 1); D.blob(ctx, [[-3.6, -35.6], [-3, -39.5], [3, -39.5], [3.6, -35.6]], '#7a5a32', OUT, 1); }); }
function tomatoPlant(seed, ripe = 1) { const r = R.make(seed); return bake(14, 22, 7, 20, (ctx) => { ctx.translate(7, 20); D.line(ctx, [[0.5, 0], [0.5, -18]], '#8a6a40', 1.2);
  for (let i = 0; i < 9; i++) { const x = r.range(-4.5, 4.5), y = r.range(-16, -2); D.ell(ctx, x, y, r.range(2, 3.2), r.range(1.4, 2.2), r() < 0.5 ? '#3e6a2c' : '#4e7a34', OUT, 0.6, r.range(-0.5, 0.5)); }
  for (let i = 0; i < 4 * ripe; i++) { const x = r.range(-3.5, 3.5), y = r.range(-14, -3); D.ell(ctx, x, y, 1.5, 1.4, r() < 0.8 ? '#d83a2a' : '#e88a2a', OUT, 0.5); D.ell(ctx, x - 0.5, y - 0.5, 0.45, 0.4, 'rgba(255,230,210,0.8)', null); } }); }
function cabbage(seed) { const r = R.make(seed); return bake(12, 9, 6, 7.5, (ctx) => { ctx.translate(6, 7.5); for (let i = 0; i < 5; i++) D.ell(ctx, r.range(-2.5, 2.5), -3 + r.range(-1, 1), 3, 2.2, i % 2 ? '#7aa04a' : '#6a9040', OUT, 0.6); D.ell(ctx, 0, -3.4, 2, 1.6, '#a8c870', OUT, 0.6); }); }
function hay() { return bake(22, 16, 11, 14, (ctx) => { ctx.translate(11, 14); D.rr(ctx, -9, -11, 18, 11, 3, '#d4b060', OUT, 1); D.rr(ctx, -9, -11, 18, 4, 2, '#e8c878', null); for (let i = 0; i < 9; i++) D.line(ctx, [[-8 + i * 2, -10], [-8.5 + i * 2, -1]], 'rgba(120,80,30,0.35)', 0.5); D.line(ctx, [[-4, -11], [-4, 0]], '#7a4a2a', 0.8); D.line(ctx, [[4, -11], [4, 0]], '#7a4a2a', 0.8); }); }
function trough() { return bake(24, 12, 12, 10, (ctx) => { ctx.translate(12, 10); D.rr(ctx, -10, -7, 20, 7, 1, PAL.woodD, OUT, 1); D.rr(ctx, -9, -7, 18, 2.6, 0.6, '#a8c060', null); D.line(ctx, [[-10, -4], [10, -4]], 'rgba(0,0,0,0.3)', 0.6); }); }
function doghouse() { return bake(26, 26, 13, 23, (ctx) => { ctx.translate(13, 23); D.rr(ctx, -9, -14, 18, 14, 0.6, '#9a6a3a', OUT, 1); for (let i = 0; i < 4; i++) D.line(ctx, [[-9, -11 + i * 3.4], [9, -11 + i * 3.4]], 'rgba(0,0,0,0.25)', 0.5); D.blob(ctx, [[-11, -13], [0, -23], [11, -13], [9, -12], [0, -20], [-9, -12]], '#8a3a2a', OUT, 1); D.blob(ctx, [[-4, 0], [-4, -6], [0, -9], [4, -6], [4, 0]], '#1a1210', null); D.rr(ctx, -3, -17, 6, 2, 0.4, '#d8c8a0', null); }); }
function crate(col = PAL.wood) { return bake(16, 16, 8, 14, (ctx) => { ctx.translate(8, 14); D.rr(ctx, -6.5, -12, 13, 12, 0.8, col, OUT, 1); D.rr(ctx, -6.5, -12, 13, 3.6, 0.6, shade(col, 0.15), null); D.line(ctx, [[-6, -8.4], [6, -8.4]], OUT, 0.7); D.line(ctx, [[-5.5, -7.5], [5.5, -1]], shade(col, -0.3), 1); D.line(ctx, [[-5.5, -1], [5.5, -7.5]], shade(col, -0.3), 1); D.line(ctx, [[-6.5, -4.5], [6.5, -4.5]], 'rgba(0,0,0,0.2)', 0.5); }); }
function barrel(col = '#4a5a6a', fire = false) { return bake(14, 18, 7, 16, (ctx) => { ctx.translate(7, 16); D.rr(ctx, -5.5, -14, 11, 14, 2, col, OUT, 1); ctx.save(); ctx.beginPath(); ctx.roundRect(-5.5, -14, 11, 14, 2); ctx.clip(); ctx.fillStyle = D.lgrad(ctx, -5.5, 0, 5.5, 0, [[0, 'rgba(255,255,255,0.18)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.4)']]); ctx.fillRect(-6, -15, 12, 16); for (let i = 0; i < 4; i++) D.ell(ctx, (i - 1.5) * 3, -6 + (i % 2) * 3, 1.4, 1, 'rgba(140,70,30,0.6)', null); ctx.restore();
  D.line(ctx, [[-5.5, -10], [5.5, -10]], 'rgba(0,0,0,0.35)', 0.8); D.line(ctx, [[-5.5, -4], [5.5, -4]], 'rgba(0,0,0,0.35)', 0.8); D.ell(ctx, 0, -14, 5.5, 1.8, fire ? '#2a1a14' : shade(col, 0.2), OUT, 0.9); if (fire) D.ell(ctx, 0, -14, 4, 1.1, '#ff8a2a', null); }); }
function lanternPost() { return bake(16, 40, 8, 37, (ctx) => { ctx.translate(8, 37); D.rr(ctx, -1.2, -32, 2.4, 32, 0.5, PAL.woodD, OUT, 0.9); D.line(ctx, [[0, -31], [5, -31]], OUT, 1.6); D.line(ctx, [[0, -31], [5, -31]], PAL.woodD, 0.8); D.line(ctx, [[5, -31], [5, -28.5]], '#2a2420', 0.5); D.rr(ctx, 3, -28.5, 4, 5.5, 0.8, '#ffd890', OUT, 0.9); D.rr(ctx, 3.8, -27.5, 2.4, 3.5, 0.4, '#fff2c0', null); D.line(ctx, [[2.6, -28.6], [7.4, -28.6]], '#2a2420', 0.9); }); }
function campfirePit() { return bake(30, 18, 15, 12, (ctx) => { ctx.translate(15, 12); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; D.ell(ctx, Math.cos(a) * 10, Math.sin(a) * 4.5 - 1, 2.6, 1.9, i % 2 ? '#8a8680' : '#6e6a64', OUT, 0.8); } D.ell(ctx, 0, -1, 7.5, 3, '#1e1612', null); D.ell(ctx, 0, -1, 5, 2, '#3a2418', null); D.ell(ctx, 0, -1.2, 3, 1.2, '#c0501c', null); D.line(ctx, [[-6, 0], [5, -3]], OUT, 2.6); D.line(ctx, [[-6, 0], [5, -3]], '#4a3020', 1.6); D.line(ctx, [[-5, -3], [6, 0]], OUT, 2.6); D.line(ctx, [[-5, -3], [6, 0]], '#5a3a24', 1.6); D.line(ctx, [[-5, -3], [6, 0]], 'rgba(255,120,40,0.5)', 0.6); }); }
function woodpile() { return bake(28, 18, 14, 15, (ctx) => { ctx.translate(14, 15); for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) { const x = -9 + i * 4.4 + row * 2.2, y = -3 - row * 3.8; D.ell(ctx, x, y, 2.2, 2, '#c49a68', OUT, 0.8); D.ell(ctx, x, y, 1, 0.9, null, '#8a6040', 0.4); } }); }
function tent(col = '#5a6a4a') { return bake(44, 32, 22, 29, (ctx) => { ctx.translate(22, 29); D.blob(ctx, [[-19, 0], [0, -24], [19, 0]], col, OUT, 1.2); ctx.save(); D.curve(ctx, [[0, 0]]); ctx.restore(); D.blob(ctx, [[0, -24], [19, 0], [6, 0]], shade(col, -0.25), null); D.blob(ctx, [[-5, 0], [0, -14], [5, 0]], '#1a140e', null); D.blob(ctx, [[-5, 0], [0, -14], [-1.5, 0]], shade(col, 0.15), OUT, 0.7); D.line(ctx, [[0, -24], [0, -27]], OUT, 1.2); D.line(ctx, [[-19, 0], [-23, 2]], '#c8b890', 0.4); D.line(ctx, [[19, 0], [23, 2]], '#c8b890', 0.4); for (let i = 0; i < 3; i++) D.line(ctx, [[-14 + i * 5, -6 - i * 3.5], [-11 + i * 5, -4 - i * 3.5]], 'rgba(0,0,0,0.25)', 0.6); D.rr(ctx, -12, -9, 4, 3, 0.5, '#8a7a50', OUT, 0.5); }); }
function reed(seed) { const r = R.make(seed); return bake(18, 30, 9, 28, (ctx) => { ctx.translate(9, 28); for (let i = 0; i < 9; i++) { const x = r.range(-5, 5), h = r.range(12, 25), b = r.range(-2, 2); D.line(ctx, [[x, 0], [x + b * 0.5, -h * 0.6], [x + b, -h]], '#3a2a1a', 1.4); D.line(ctx, [[x, 0], [x + b * 0.5, -h * 0.6], [x + b, -h]], r() < 0.5 ? '#6a7a3a' : '#7a8a44', 0.8); if (r() < 0.5) D.rr(ctx, x + b - 0.9, -h - 1, 1.8, 4.4, 0.9, '#6a4428', OUT, 0.5); } }); }
function grassTuft(seed, col = '#5a7a3a') { const r = R.make(seed); return bake(14, 12, 7, 11, (ctx) => { ctx.translate(7, 11); for (let i = 0; i < 9; i++) { const x = r.range(-4, 4), h = r.range(4, 9), b = r.range(-2.5, 2.5); D.line(ctx, [[x, 0], [x + b, -h]], '#22301a', 1.3); D.line(ctx, [[x, 0], [x + b, -h]], i % 3 ? col : shade(col, 0.2), 0.7); } }); }
function bigTuft(seed, col) { const r = R.make(seed); return bake(22, 18, 11, 17, (ctx) => { ctx.translate(11, 17); for (let i = 0; i < 16; i++) { const x = r.range(-7, 7), h = r.range(7, 14), b = r.range(-4, 4); D.line(ctx, [[x, 0], [x + b * 0.4, -h * 0.6], [x + b, -h]], '#1e2a16', 1.5); D.line(ctx, [[x, 0], [x + b * 0.4, -h * 0.6], [x + b, -h]], i % 3 ? col : shade(col, 0.25), 0.8); } }); }
function mushroomDecor(seed) { const r = R.make(seed); return bake(12, 10, 6, 9, (ctx) => { ctx.translate(6, 9); for (let i = 0; i < 3; i++) { const x = -3 + i * 3 + r.range(-0.5, 0.5), s = r.range(1.6, 2.6); D.rr(ctx, x - 0.6, -s * 1.6, 1.2, s * 1.6, 0.5, '#e8dcc0', OUT, 0.5); D.ell(ctx, x, -s * 1.6, s, s * 0.6, '#b0582a', OUT, 0.6); D.ell(ctx, x - s * 0.3, -s * 1.8, 0.4, 0.3, '#f0e0c0', null); } }); }
function lily(seed) { const r = R.make(seed); return bake(20, 12, 10, 6, (ctx) => { ctx.translate(10, 6); ctx.scale(1.5, 1.5); const n = r.int(1, 3); for (let i = 0; i < n; i++) { const x = r.range(-3, 3), y = r.range(-1, 1), s = r.range(2.2, 3.4); ctx.beginPath(); ctx.moveTo(x, y); ctx.ellipse(x, y, s, s * 0.55, 0, 0.3, TAU - 0.2); ctx.closePath(); ctx.fillStyle = '#3e6a3a'; ctx.strokeStyle = '#142014'; ctx.lineWidth = 0.6; ctx.stroke(); ctx.fill(); } if (r() < 0.5) { D.ell(ctx, 0, -0.4, 1.3, 0.9, '#f0d8e8', OUT, 0.4); D.ell(ctx, 0, -0.6, 0.5, 0.4, '#f0d050', null); } }); }
function pier(len) { return bake(20, len + 6, 10, len + 3, (ctx) => { ctx.translate(10, len + 3); for (const x of [-7, 7]) for (let y = 0; y < len; y += 14) D.rr(ctx, x - 1.2, -y - 6, 2.4, 8, 0.6, '#3a2a1e', OUT, 0.6); for (let y = 0; y < len; y += 4) { D.rr(ctx, -8.5, -y - 4, 17, 3.6, 0.4, (y / 4) % 3 === 0 ? '#8a6a48' : '#7a5c3e', OUT, 0.6); D.line(ctx, [[-8, -y - 3.2], [8, -y - 3.2]], 'rgba(255,220,170,0.15)', 0.5); } }); }
function boat() { return bake(52, 24, 26, 14, (ctx) => { ctx.translate(26, 14); ctx.rotate(-0.12);
  D.ell(ctx, 0, 3, 24, 6, 'rgba(10,20,24,0.45)', null);
  part(ctx, spoly(ctx, [[-22, 0], [-16, -7], [10, -8], [23, -2], [23, 2], [10, 7], [-16, 6]]), '#6a4a30', -22, -8, 45, 15, 1.2, 0.25, 0.4);
  D.sblob(ctx, [[-19, 0], [-14, -5], [9, -5.6], [20, -1.5], [20, 1.5], [9, 4.6], [-14, 4]], '#3a2818', null);
  for (const x of [-9, 4]) D.rr(ctx, x - 1.6, -5.4, 3.2, 10.4, 0.5, '#8a6440', OUT, 0.7);
  D.line(ctx, [[-14, 1], [-26, 8]], OUT, 1.8); D.line(ctx, [[-14, 1], [-26, 8]], '#a87c50', 1); D.ell(ctx, -27, 8.6, 2.4, 1.2, '#a87c50', OUT, 0.6, 0.5);
  D.ell(ctx, 13, 0, 3, 2, 'rgba(60,80,80,0.6)', null); }); }
function signBoard() { return bake(26, 30, 13, 28, (ctx) => { ctx.translate(13, 28); D.rr(ctx, -9, -20, 2, 20, 0.4, PAL.woodD, OUT, 0.8); D.rr(ctx, 7, -20, 2, 20, 0.4, PAL.woodD, OUT, 0.8); D.rr(ctx, -11, -24, 22, 11, 1, '#9a7448', OUT, 1); D.line(ctx, [[-8, -20.5], [7, -20.5]], '#3a2a1a', 0.9); D.line(ctx, [[-8, -17.5], [4, -17.5]], '#3a2a1a', 0.9); D.line(ctx, [[-8, -15], [6, -15]], '#3a2a1a', 0.7); }); }
function well() { return bake(26, 34, 13, 30, (ctx) => { ctx.translate(13, 30); D.rr(ctx, -9, -10, 18, 10, 2, '#7a7670', OUT, 1); for (let i = 0; i < 4; i++) D.line(ctx, [[-9, -7.5 + i * 2.5], [9, -7.5 + i * 2.5]], 'rgba(0,0,0,0.25)', 0.5); D.ell(ctx, 0, -10, 9, 3.4, '#8a8680', OUT, 1); D.ell(ctx, 0, -10, 6.5, 2.2, '#10181c', null);
  D.rr(ctx, -8.5, -26, 1.8, 16, 0.4, PAL.woodD, OUT, 0.8); D.rr(ctx, 6.7, -26, 1.8, 16, 0.4, PAL.woodD, OUT, 0.8); D.blob(ctx, [[-12, -24], [0, -31], [12, -24], [10, -22], [0, -28], [-10, -22]], '#6a4a30', OUT, 1); D.line(ctx, [[-7, -20], [7, -20]], OUT, 1.6); D.line(ctx, [[-7, -20], [7, -20]], PAL.wood, 0.9); D.line(ctx, [[0, -20], [0, -14]], '#a8946a', 0.4); D.rr(ctx, -1.6, -14.5, 3.2, 3, 0.4, '#7a5a3a', OUT, 0.6); }); }
function clothesline() { return bake(54, 30, 27, 27, (ctx) => { ctx.translate(27, 27); D.rr(ctx, -25, -24, 1.8, 24, 0.4, PAL.woodD, OUT, 0.8); D.rr(ctx, 23, -24, 1.8, 24, 0.4, PAL.woodD, OUT, 0.8); D.line(ctx, [[-24, -22], [0, -20], [24, -22]], '#d8d0c0', 0.4);
  D.blob(ctx, [[-18, -21.6], [-10, -21], [-10, -13], [-18, -13.5]], '#a84a3a', OUT, 0.7); D.blob(ctx, [[-6, -20.6], [3, -20.4], [4, -15], [1, -14], [-1.5, -16], [-4, -14], [-7, -15]], '#4a6a8a', OUT, 0.7); D.blob(ctx, [[8, -20.6], [15, -21], [15.5, -10], [12, -10], [11.5, -15], [11, -10], [7.5, -10]], '#5a5040', OUT, 0.7); }); }
// ---------- wrecked cars (3/4 top view, facing right) ----------
function car(kind, col) {
  const L = kind === 'van' ? 68 : kind === 'pickup' ? 66 : 60, Wd = 26, Hs = 9;
  const W = L + 8, H = Wd + Hs + 18;
  return bake(W, H, W / 2, H - 4, (ctx) => {
    ctx.translate(W / 2, H - 4);
    const burnt = kind === 'burnt', body = burnt ? '#3a3230' : col;
    const top = -Hs - Wd, x0 = -L / 2, x1 = L / 2;
    // wheels (far side visible under body edge)
    for (const wx of [x0 + 12, x1 - 12]) { D.ell(ctx, wx, -Hs - 1, 5.2, 3.4, '#141414', OUT, 0.8); }
    // side face (near) + body top
    part(ctx, rrP(ctx, x0, -Hs - 4, L, Hs + 3, 4), shade(body, -0.25), x0, -Hs - 4, L, Hs + 3, 1.2, 0.1, 0.3);
    part(ctx, rrP(ctx, x0 + 0.5, top, L - 1, Wd + 1, 7), body, x0, top, L, Wd, 1.2, 0.25, 0.25);
    // near wheels
    for (const [i, wx] of [[0, x0 + 12], [1, x1 - 12]].map(a => a)) { const flat = i === 1 && kind !== 'van'; D.ell(ctx, wx, -2.6, 5.2, flat ? 3 : 4, '#1c1c1e', OUT, 1); D.ell(ctx, wx, -2.6 - (flat ? 0.4 : 0), 2.6, 1.8, burnt ? '#4a3a30' : '#7a7a80', OUT, 0.6); }
    // rust & dirt
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0, top, L, Wd + Hs, 7); ctx.clip();
    const rr = R.make(L * 13 + col.length);
    for (let i = 0; i < (burnt ? 26 : 12); i++) D.ell(ctx, rr.range(x0, x1), rr.range(top, -2), rr.range(1.5, 4.5), rr.range(1, 3), rgba(burnt ? '#1a1412' : '#8a4a24', burnt ? 0.6 : 0.45), null);
    ctx.restore();
    // cabin/roof
    const cab0 = kind === 'pickup' ? x0 + 14 : x0 + 12, cab1 = kind === 'van' ? x1 - 6 : kind === 'pickup' ? x0 + 36 : x1 - 16;
    const glass = burnt ? '#1a1616' : '#2a3a48';
    D.blob(ctx, [[cab0, top + 3], [cab1, top + 3], [cab1 + 4, top + Wd / 2], [cab1, top + Wd - 3], [cab0, top + Wd - 3], [cab0 - 4, top + Wd / 2]], glass, OUT, 1);
    part(ctx, rrP(ctx, cab0 + 4, top + 5, cab1 - cab0 - 8, Wd - 10, 3), shade(body, 0.08), cab0, top, cab1 - cab0, Wd, 1, 0.3, 0.2);
    if (!burnt) { D.line(ctx, [[cab1 + 0.5, top + 5], [cab1 + 3, top + Wd / 2 - 1]], 'rgba(200,230,255,0.35)', 0.8); D.line(ctx, [[cab1 + 1, top + 8], [cab1 + 2.8, top + 13], [cab1 + 1.2, top + 18]], 'rgba(220,240,255,0.55)', 0.4); }
    if (kind === 'pickup') { D.rr(ctx, x0 + 40, top + 3, x1 - x0 - 43, Wd - 6, 2, shade(body, -0.35), OUT, 0.8); D.rr(ctx, x0 + 44, top + 6, 8, 6, 0.6, '#7a5a3a', OUT, 0.6); D.ell(ctx, x0 + 56, top + 14, 3, 3, '#3a4a5a', OUT, 0.6); }
    if (kind === 'van') { for (let i = 0; i < 3; i++) D.line(ctx, [[cab0 + 10 + i * 12, top + 5], [cab0 + 10 + i * 12, top + Wd - 5]], 'rgba(0,0,0,0.3)', 0.6); }
    // side windows on near face (doors)
    D.line(ctx, [[x0 + L * 0.42, -Hs - 3], [x0 + L * 0.42, -2]], 'rgba(0,0,0,0.45)', 0.6);
    // lights
    D.rr(ctx, x1 - 3, top + 3, 2.6, 4, 1, burnt ? '#2a2a2a' : '#d8d8c0', OUT, 0.5); D.rr(ctx, x1 - 3, top + Wd - 7, 2.6, 4, 1, '#3a3a38', OUT, 0.5);
    D.rr(ctx, x0 + 0.4, top + 3, 2.2, 4, 1, '#8a2020', OUT, 0.5); D.rr(ctx, x0 + 0.4, top + Wd - 7, 2.2, 4, 1, '#8a2020', OUT, 0.5);
    if (!burnt) { D.line(ctx, [[x0 + 5, top + 2.5], [cab0 - 3, top + 2.2]], 'rgba(255,255,255,0.25)', 0.8); }
    if (burnt) { for (let i = 0; i < 5; i++) D.ell(ctx, rr.range(x0 + 6, x1 - 6), top + rr.range(4, Wd - 4), 3, 2, 'rgba(10,8,8,0.6)', null); }
    // broken hood ajar
    if (kind === 'sedan') { D.blob(ctx, [[x1 - 15, top + 2], [x1 - 1, top + 0.5], [x1 + 1, top + Wd + 0.5], [x1 - 15, top + Wd - 1]], shade(body, 0.12), OUT, 1); D.line(ctx, [[x1 - 9, top + 3], [x1 - 7, top + Wd - 2]], 'rgba(0,0,0,0.3)', 0.6); }
  });
}
// ---------- cave entrance ----------
function caveMouth() {
  const W = 150, H = 110;
  return bake(W, H, W / 2, H - 6, (ctx) => {
    ctx.translate(W / 2, H - 6);
    const r = R.make(91);
    // big rock mass made of boulders back to front
    const boulders = [];
    for (let i = 0; i < 16; i++) { const a = Math.PI + i / 15 * Math.PI; boulders.push([Math.cos(a) * 62 * r.range(0.8, 1), -28 + Math.sin(a) * 58 * r.range(0.75, 1), r.range(16, 26)]); }
    boulders.sort((a, b) => a[1] - b[1]);
    for (const [x, y, s] of boulders) { const pts = []; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; pts.push([x + Math.cos(a) * s * r.range(0.8, 1.1), y + Math.sin(a) * s * 0.8 * r.range(0.8, 1.1)]); } part(ctx, poly(ctx, pts), mix(PAL.rock, PAL.rockD, r() * 0.5), x - s, y - s, s * 2, s * 2, 1.2, 0.3, 0.45); D.blob(ctx, [[x - s * 0.6, y - s * 0.3], [x - s * 0.1, y - s * 0.75], [x + s * 0.4, y - s * 0.5], [x, y - s * 0.1]], rgba(PAL.rockL, 0.55), null); if (r() < 0.4) D.ell(ctx, x - s * 0.2, y - s * 0.6, s * 0.35, s * 0.15, rgba(PAL.moss, 0.85), null); }
    // front face slab
    part(ctx, spoly(ctx, [[-66, 0], [-60, -40], [-30, -58], [0, -62], [30, -58], [60, -40], [66, 0]]), '#5e5a56', -66, -62, 132, 62, 1.4, 0.2, 0.5);
    for (let i = 0; i < 18; i++) { const x = r.range(-58, 58), y = r.range(-52, -4); D.line(ctx, [[x, y], [x + r.range(-6, 6), y + r.range(3, 9)]], 'rgba(20,16,16,0.45)', 0.8); }
    // mouth
    const mouth = () => D.curve(ctx, [[-24, 0], [-26, -18], [-16, -36], [0, -41], [16, -36], [26, -18], [24, 0]]);
    mouth(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = D.rgrad(ctx, 0, -6, 2, 34, [[0, '#020203'], [0.6, '#08080a'], [1, '#1c1816']]); ctx.fill();
    // rim stones
    for (let i = 0; i < 9; i++) { const a = Math.PI + 0.15 + i / 8 * (Math.PI - 0.3); const x = Math.cos(a) * 27, y = -3 + Math.sin(a) * 40; D.ell(ctx, x, y, 4.6, 3.6, mix('#8a8580', '#5a5652', r()), OUT, 1); }
    // mine beams
    D.rr(ctx, -21, -32, 4, 32, 0.6, PAL.woodD, OUT, 1); D.rr(ctx, 17, -32, 4, 32, 0.6, PAL.woodD, OUT, 1); D.rr(ctx, -24, -36, 48, 5, 0.8, PAL.wood, OUT, 1); D.line(ctx, [[-22, -34.5], [22, -34.5]], 'rgba(255,220,170,0.25)', 0.8);
    // stalactites
    for (let i = 0; i < 6; i++) { const x = -14 + i * 5.5; D.blob(ctx, [[x - 1.6, -31], [x, -24 - r() * 5], [x + 1.6, -31]], '#3a3632', null); }
    // bones & debris at entrance
    D.line(ctx, [[-12, -2], [-4, -4]], OUT, 2.2); D.line(ctx, [[-12, -2], [-4, -4]], '#e8dcc0', 1.2); D.ell(ctx, 6, -3, 2.6, 2, '#e8dcc0', OUT, 0.8); D.ell(ctx, 5.3, -3.3, 0.6, 0.6, OUT, null); D.ell(ctx, 6.8, -3.3, 0.6, 0.6, OUT, null);
  });
}
// ---------- buildings ----------
// spec: {w,h (units), fh: facade height, roof: colour, wall: colour, windows: [x...], door: x, logs: bool}
function buildingSprites(sp) {
  const { w, h } = sp, fh = sp.fh || 30, ov = 6; const r = R.make(sp.seed || 5);
  const W = w + ov * 2 + 4, Hh = h + ov + 6; // roof+facade sprite covers y-fh-ov .. y+h
  const wall = sp.wall || '#7a5634', roofC = sp.roof || '#7a5638';
  // EXTERIOR (roof + facade). Anchor = footprint bottom-left corner
  const ext = bake(W, h + fh * 0 + ov + 8 + 0, ov + 2, h + ov + 4, (ctx) => {
    ctx.translate(ov + 2, h + ov + 4);
    // facade from y=-fh to 0, roof from -h-ov... to -fh+3
    const fy = -fh;
    // facade logs
    part(ctx, rrP(ctx, 0, fy, w, fh, 1), wall, 0, fy, w, fh, 1.3, 0.1, 0.35);
    const logH = 4.2;
    for (let y = fy + 1; y < -1; y += logH) { D.line(ctx, [[1, y + logH], [w - 1, y + logH]], 'rgba(20,12,8,0.55)', 0.8); D.line(ctx, [[1, y + 1], [w - 1, y + 1]], 'rgba(255,220,170,0.16)', 0.8); for (let k = 0; k < 3; k++) { const x = r.range(4, w - 4); D.line(ctx, [[x, y + 2], [x + r.range(3, 8), y + 2.2]], 'rgba(30,18,10,0.3)', 0.4); } }
    for (const cx of [1.5, w - 1.5]) for (let y = fy + 1; y < -1; y += logH) D.ell(ctx, cx, y + logH / 2, 2.3, 2, '#b08a5a', OUT, 0.7);
    // foundation stones
    for (let x = 2; x < w - 2; x += 7) D.rr(ctx, x, -3, 6.4, 3, 1, mix('#6a6660', '#8a8680', r()), OUT, 0.6);
    // windows
    for (const wx of sp.windows || []) {
      D.rr(ctx, wx - 6.5, fy + 8, 13, 11, 1, '#3a2a1c', OUT, 1);
      const lit = sp.lit !== false;
      ctx.fillStyle = lit ? D.lgrad(ctx, 0, fy + 9, 0, fy + 18, [[0, '#ffe7a8'], [1, '#f2a24a']]) : '#1e2a34'; ctx.fillRect(wx - 5, fy + 9.5, 10, 8);
      D.line(ctx, [[wx, fy + 9.5], [wx, fy + 17.5]], '#3a2a1c', 1); D.line(ctx, [[wx - 5, fy + 13.5], [wx + 5, fy + 13.5]], '#3a2a1c', 1);
      if (lit) { D.blob(ctx, [[wx - 5, fy + 9.5], [wx - 1, fy + 9.5], [wx - 4.5, fy + 17.5], [wx - 5, fy + 17.5]], 'rgba(120,60,20,0.35)', null); }
      D.rr(ctx, wx - 8, fy + 19, 16, 2, 0.5, PAL.woodL, OUT, 0.7);
      // shutters
      D.rr(ctx, wx - 10, fy + 8, 3.4, 11, 0.5, sp.shutter || '#4a5a3a', OUT, 0.7); D.rr(ctx, wx + 6.6, fy + 8, 3.4, 11, 0.5, sp.shutter || '#4a5a3a', OUT, 0.7);
    }
    // door
    if (sp.door !== undefined) { const dx = sp.door; D.rr(ctx, dx - 7.5, fy + 5, 15, fh - 5, 1, '#3a2618', OUT, 1); if (sp.doorOpen) { ctx.fillStyle = D.lgrad(ctx, 0, fy + 6, 0, 0, [[0, '#2a1a10'], [1, '#e8a050']]); ctx.fillRect(dx - 6, fy + 6.5, 12, fh - 6.5); D.blob(ctx, [[dx - 6, fy + 6.5], [dx - 2, fy + 8], [dx - 2, 0], [dx - 6, 0]], '#5a3a24', OUT, 0.7); } else { D.rr(ctx, dx - 6, fy + 6.5, 12, fh - 6.5, 0.6, '#6a4a2e', null); for (let i = 1; i < 4; i++) D.line(ctx, [[dx - 6 + i * 3, fy + 7], [dx - 6 + i * 3, -0.5]], 'rgba(0,0,0,0.3)', 0.5); D.ell(ctx, dx + 4, fy + fh / 2 + 3, 0.8, 0.8, '#d8b060', null); } D.rr(ctx, dx - 9, -1.5, 18, 2.6, 0.5, '#8a8680', OUT, 0.6); }
    // ROOF (gable, ridge horizontal). spans y from -h-ov to fy+4
    const ry0 = -h - ov + 2, ry1 = fy + 5, ridge = lerp(ry0, ry1, 0.36);
    const back = () => { ctx.beginPath(); ctx.moveTo(-ov + 2, ridge); ctx.lineTo(-ov + 6, ry0); ctx.lineTo(w + ov - 6, ry0); ctx.lineTo(w + ov - 2, ridge); ctx.closePath(); };
    const front = () => { ctx.beginPath(); ctx.moveTo(-ov + 2, ridge); ctx.lineTo(w + ov - 2, ridge); ctx.lineTo(w + ov, ry1); ctx.lineTo(-ov, ry1); ctx.closePath(); };
    back(); ctx.lineWidth = 1.4; ctx.strokeStyle = OUT; ctx.stroke(); ctx.fillStyle = shade(roofC, -0.28); ctx.fill();
    front(); ctx.stroke(); ctx.fillStyle = roofC; ctx.fill();
    ctx.save(); front(); ctx.clip();
    // vertical roof boards running down the slope, with jittered tones, gaps and battens
    { let x = -ov; while (x < w + ov) { const pw = r.range(5, 8); const t = r();
        ctx.fillStyle = t < 0.3 ? 'rgba(255,225,180,0.10)' : t < 0.55 ? 'rgba(20,10,5,0.16)' : t < 0.62 ? 'rgba(90,110,60,0.18)' : 'rgba(0,0,0,0)'; ctx.fillRect(x, ridge, pw, ry1 - ridge);
        D.line(ctx, [[x, ridge], [x + (x - w / 2) * 0.04, ry1]], 'rgba(18,10,6,0.65)', 0.7); D.line(ctx, [[x + 0.9, ridge + 1], [x + 0.9 + (x - w / 2) * 0.04, ry1]], 'rgba(255,220,170,0.12)', 0.5);
        if (r() < 0.25) { const yy = r.range(ridge + 4, ry1 - 4); D.line(ctx, [[x + 0.5, yy], [x + pw - 0.5, yy + 0.3]], 'rgba(18,10,6,0.5)', 0.5); }
        for (let k = 0; k < 2; k++) { const gx = x + r.range(1, pw - 1), gy = r.range(ridge, ry1); D.line(ctx, [[gx, gy], [gx + 0.2, gy + r.range(3, 9)]], 'rgba(40,24,14,0.3)', 0.4); }
        x += pw; } }
    for (const by of [lerp(ridge, ry1, 0.33), lerp(ridge, ry1, 0.72)]) { D.line(ctx, [[-ov, by], [w + ov, by]], 'rgba(18,10,6,0.35)', 1.6); for (let x = 0; x < w; x += 7) D.ell(ctx, x + 2, by, 0.35, 0.35, 'rgba(200,190,170,0.5)', null); }
    ctx.fillStyle = D.lgrad(ctx, 0, ridge, 0, ry1, [[0, 'rgba(255,230,190,0.18)'], [1, 'rgba(10,6,10,0.25)']]); ctx.fillRect(-ov, ridge, w + ov * 2, ry1 - ridge);
    for (let i = 0; i < (sp.moss || 4); i++) { const x = r.range(0, w), y = r.range(ridge + 3, ry1 - 3); D.ell(ctx, x, y, r.range(3, 7), r.range(1.5, 3), rgba(PAL.moss, 0.55), null); }
    if (PXON) { const q = R.make(1234 + (sp.seed || 0)); // finer pixel levels: wood grain streaks, knots and worn board ends
      for (let i = 0; i < w * 2.2; i++) { const gx = q.range(-ov, w + ov), gy = q.range(ridge + 1, ry1 - 3), L = q.range(2, 8); D.line(ctx, [[gx, gy], [gx + (gx - w / 2) * 0.004 * L, gy + L]], q() < 0.65 ? 'rgba(24,12,6,0.5)' : 'rgba(255,222,172,0.22)', 0.62); }
      for (let i = 0; i < w * 0.12; i++) { const gx = q.range(0, w), gy = q.range(ridge + 3, ry1 - 4); D.ell(ctx, gx, gy, 0.8, 0.55, 'rgba(24,12,6,0.6)', null); D.ell(ctx, gx - 0.3, gy - 0.3, 0.3, 0.25, 'rgba(255,222,172,0.3)', null); } }
    if (sp.hole) { D.sblob(ctx, [[sp.hole[0] - 7, sp.hole[1] - 3], [sp.hole[0] + 2, sp.hole[1] - 5], [sp.hole[0] + 8, sp.hole[1]], [sp.hole[0] + 2, sp.hole[1] + 5], [sp.hole[0] - 6, sp.hole[1] + 3]], '#120c08', OUT, 1); }
    ctx.restore();
    ctx.save(); back(); ctx.clip(); for (let x = -ov; x < w + ov; x += 6) D.line(ctx, [[x, ry0], [x + 1.5, ridge]], 'rgba(20,12,8,0.45)', 0.6); ctx.restore();
    // ridge beam
    D.rr(ctx, -ov + 1, ridge - 2, w + ov * 2 - 2, 4, 1.5, shade(roofC, 0.15), OUT, 1.1);
    D.line(ctx, [[-ov + 3, ridge - 1], [w + ov - 3, ridge - 1]], 'rgba(255,230,190,0.3)', 0.6);
    D.rr(ctx, -ov, ry1 - 2.4, w + ov * 2, 3.4, 0.8, shade(roofC, -0.2), OUT, 1);
    // eave shadow on facade
    ctx.fillStyle = 'rgba(10,6,4,0.35)'; ctx.fillRect(0, ry1, w, 4);
    // chimney
    if (sp.chimney) { const cx = sp.chimney; part(ctx, rrP(ctx, cx - 4, ridge - 14, 8, 16, 0.5), '#7a5a4a', cx - 4, ridge - 14, 8, 16); for (let y = ridge - 12; y < ridge + 1; y += 3) D.line(ctx, [[cx - 4, y], [cx + 4, y]], 'rgba(0,0,0,0.35)', 0.5); D.rr(ctx, cx - 5, ridge - 15, 10, 2.4, 0.5, '#5a4a40', OUT, 0.7); }
  });
  ext.fh = fh;
  if (!sp.enter) return { ext };
  // INTERIOR pieces: floor (ground), back wall inner face, side walls (thin), front stub
  const floor = bake(w, h, 0, 0, (ctx) => {
    ctx.fillStyle = '#6a4c32'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) { ctx.fillStyle = (y / 6) % 2 ? '#70523a' : '#674a30'; ctx.fillRect(0, y, w, 6); D.line(ctx, [[0, y], [w, y]], 'rgba(20,10,6,0.5)', 0.6); let x = r.range(-20, 0); while (x < w) { x += r.range(18, 34); D.line(ctx, [[x, y], [x, y + 6]], 'rgba(20,10,6,0.45)', 0.5); } for (let k = 0; k < 3; k++) { const gx = r.range(0, w); D.line(ctx, [[gx, y + 2.5], [gx + r.range(4, 12), y + 2.8]], 'rgba(40,24,14,0.25)', 0.4); } }
    ctx.fillStyle = D.rgrad(ctx, w / 2, h / 2, 10, Math.max(w, h) * 0.75, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']]); ctx.fillRect(0, 0, w, h);
  });
  const backWall = bake(w, fh + 6, 0, fh, (ctx) => {
    ctx.translate(0, fh);
    part(ctx, rrP(ctx, 0, -fh, w, fh, 0.5), shade(wall, -0.18), 0, -fh, w, fh, 1.2, 0.08, 0.3);
    for (let y = -fh + 1; y < -1; y += 4.2) { D.line(ctx, [[1, y + 4.2], [w - 1, y + 4.2]], 'rgba(20,12,8,0.5)', 0.7); D.line(ctx, [[1, y + 1], [w - 1, y + 1]], 'rgba(255,220,170,0.1)', 0.6); }
    for (const wx of sp.backWindows || []) { D.rr(ctx, wx - 6, -fh + 7, 12, 10, 1, '#2a1e14', OUT, 1); ctx.fillStyle = '#26324a'; ctx.fillRect(wx - 4.6, -fh + 8.4, 9.2, 7.2); D.ell(ctx, wx + 2, -fh + 10.5, 1.1, 1.1, '#e8ecf4', null); D.line(ctx, [[wx, -fh + 8.4], [wx, -fh + 15.6]], '#2a1e14', 0.9); }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, -3, w, 3);
    D.rr(ctx, -2, 0, w + 4, 3.5, 0.5, '#4a3424', OUT, 0.8); // top of wall seen as ledge
  });
  const sideWall = bake(5, h + 4, 2.5, h, (ctx) => { ctx.translate(2.5, h); D.rr(ctx, -2.2, -h, 4.4, h + 2, 0.8, '#4a3424', OUT, 0.8); D.line(ctx, [[-0.8, -h + 1], [-0.8, 0]], 'rgba(255,220,170,0.15)', 0.6); });
  const stub = bake(w + 4, 10, 2, 8, (ctx) => { ctx.translate(2, 8); const dx = sp.door; const seg = (a, b) => { if (b - a < 1) return; part(ctx, rrP(ctx, a, -7, b - a, 7, 0.6), wall, a, -7, b - a, 7, 1.1, 0.12, 0.3); D.rr(ctx, a, -8, b - a, 2.4, 0.6, '#4a3424', OUT, 0.7); }; seg(-2, dx - 8); seg(dx + 8, w + 2); });
  return { ext, floor, backWall, sideWall, stub };
}
// interior furniture
function bed() { return bake(26, 38, 13, 35, (ctx) => { ctx.translate(13, 35); D.rr(ctx, -11, -34, 22, 34, 1.5, '#5a3a24', OUT, 1); D.rr(ctx, -9.5, -32, 19, 30, 1, '#d8ccb4', OUT, 0.8); D.rr(ctx, -9.5, -20, 19, 18, 1, '#6a7a9a', OUT, 0.8); for (let i = 0; i < 3; i++) D.line(ctx, [[-9, -17 + i * 5], [9, -17 + i * 5]], 'rgba(255,255,255,0.18)', 0.7); D.rr(ctx, -6, -31, 12, 6, 2, '#f0e8d8', OUT, 0.7); }); }
function table() { return bake(34, 28, 17, 24, (ctx) => { ctx.translate(17, 24); D.rr(ctx, -14, -18, 3, 18, 0.5, '#4a3020', OUT, 0.8); D.rr(ctx, 11, -18, 3, 18, 0.5, '#4a3020', OUT, 0.8); D.rr(ctx, -15, -22, 30, 14, 1.2, '#8a6440', OUT, 1); D.rr(ctx, -15, -11, 30, 3, 0.8, '#6a4a2e', OUT, 0.8); for (let i = 0; i < 3; i++) D.line(ctx, [[-14, -18 + i * 3.4], [14, -18 + i * 3.4]], 'rgba(0,0,0,0.2)', 0.5);
  D.rr(ctx, -6, -19, 5, 4, 1, '#d8d0c0', OUT, 0.6); D.ell(ctx, 6, -16, 2.6, 1.4, '#c8c0b0', OUT, 0.6); D.rr(ctx, 4, -21.5, 2.4, 5, 0.6, '#f0e0b0', OUT, 0.5); D.ell(ctx, 5.2, -22.5, 0.7, 1.2, '#ffc860', null); }); }
function shelf() { return bake(30, 34, 15, 31, (ctx) => { ctx.translate(15, 31); D.rr(ctx, -13, -30, 26, 30, 1, '#5a3e28', OUT, 1); for (let i = 0; i < 3; i++) { D.rr(ctx, -12, -28 + i * 9.5, 24, 8, 0.5, '#2e2016', null); D.line(ctx, [[-12, -20 + i * 9.5], [12, -20 + i * 9.5]], '#8a6440', 1.2); }
  const r = R.make(4); for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { if (r() < 0.3) continue; const x = -11 + k * 4, y = -21 + i * 9.5; const t = r(); if (t < 0.4) D.rr(ctx, x, y - 6, 2.6, 6, 0.3, r.pick(['#8a3a2a', '#3a5a7a', '#6a5a3a', '#4a6a3a']), OUT, 0.4); else if (t < 0.7) D.rr(ctx, x, y - 4.5, 3.2, 4.5, 0.8, '#9aa0a8', OUT, 0.4); else D.ell(ctx, x + 1.5, y - 2, 1.8, 2, '#c8a060', OUT, 0.4); } }); }
function stove() { return bake(22, 30, 11, 27, (ctx) => { ctx.translate(11, 27); D.rr(ctx, -9, -20, 18, 20, 1.5, '#3a3634', OUT, 1); D.rr(ctx, -6, -13, 12, 8, 1, '#1a1210', OUT, 0.8); ctx.fillStyle = D.rgrad(ctx, 0, -8, 0, 6, [[0, '#ffb050'], [1, '#802010']]); ctx.fillRect(-5, -12, 10, 6); D.rr(ctx, -2, -28, 4, 9, 0.4, '#2a2624', OUT, 0.8); D.rr(ctx, -9, -21, 18, 3, 0.8, '#4a4644', OUT, 0.8); }); }
function rug() { return bake(44, 26, 22, 13, (ctx) => { ctx.translate(22, 13); D.rr(ctx, -20, -11, 40, 22, 3, '#7a2e26', OUT, 0.8); D.rr(ctx, -16, -8, 32, 16, 2, null, '#d8a860', 1); D.rr(ctx, -11, -4.5, 22, 9, 1.5, '#5a2420', '#d8a860', 0.6); }); }
function chest(open = false) { return bake(20, 18, 10, 15, (ctx) => { ctx.translate(10, 15); D.rr(ctx, -8, -9, 16, 9, 1, '#6a4428', OUT, 1); D.line(ctx, [[-8, -5], [8, -5]], '#3a2418', 0.8); if (open) { D.rr(ctx, -8, -16, 16, 7, 1.5, '#7a5030', OUT, 1); D.rr(ctx, -7, -9.5, 14, 3, 0.5, '#1a1008', null); D.ell(ctx, -2, -9.6, 2, 1, '#e8c050', null); } else { D.rr(ctx, -8.5, -13, 17, 5, 2, '#7a5030', OUT, 1); } D.rr(ctx, -1.5, -10, 3, 3, 0.5, '#d8b060', OUT, 0.6); D.rr(ctx, -8, -9, 1.5, 9, 0.3, '#8a8680', null); D.rr(ctx, 6.5, -9, 1.5, 9, 0.3, '#8a8680', null); }); }
function traderStall() { return bake(70, 56, 35, 52, (ctx) => { ctx.translate(35, 52);
  // cart wheels
  D.ell(ctx, -22, -6, 6, 6, null, OUT, 2.4); D.ell(ctx, -22, -6, 6, 6, null, '#6a4a2e', 1.4); D.line(ctx, [[-28, -6], [-16, -6]], '#6a4a2e', 0.8); D.line(ctx, [[-22, -12], [-22, 0]], '#6a4a2e', 0.8);
  D.rr(ctx, -30, -22, 60, 12, 1, '#8a6440', OUT, 1); for (let i = 0; i < 6; i++) D.line(ctx, [[-30 + i * 10, -22], [-30 + i * 10, -10]], 'rgba(0,0,0,0.3)', 0.6);
  // goods
  const r = R.make(3); for (let i = 0; i < 9; i++) { const x = -27 + i * 6.3; const t = i % 4; if (t === 0) D.rr(ctx, x, -27, 5, 5, 0.6, '#7a5a3a', OUT, 0.6); else if (t === 1) D.rr(ctx, x + 1, -29, 3, 7, 0.8, '#5a7a8a', OUT, 0.6); else if (t === 2) D.ell(ctx, x + 2.5, -24.5, 2.6, 2.4, '#c84a30', OUT, 0.6); else D.rr(ctx, x, -26, 5, 4, 0.5, '#9aa4a8', OUT, 0.6); }
  // posts and canopy
  D.rr(ctx, -30, -50, 2.4, 40, 0.5, PAL.woodD, OUT, 0.8); D.rr(ctx, 27.6, -50, 2.4, 40, 0.5, PAL.woodD, OUT, 0.8);
  for (let i = 0; i < 6; i++) { const x = -33 + i * 11; D.blob(ctx, [[x, -52], [x + 11, -52], [x + 11, -40], [x + 5.5, -37], [x, -40]], i % 2 ? '#c8b890' : '#8a3a2e', OUT, 1); }
  D.rr(ctx, -34, -54, 68, 3, 1, '#6a4a2e', OUT, 0.8);
  D.line(ctx, [[22, -40], [22, -36]], '#2a2420', 0.5); D.rr(ctx, 20, -36, 4, 5, 0.8, '#ffd890', OUT, 0.8);
}); }
function bakeAllEnv() {
  ENV.pines = [pineTree(11, 64), pineTree(12, 76), pineTree(13, 88), pineTree(14, 56), pineTree(15, 70)];
  const autumn = ['#7a4a1a', '#c0782a', '#e0a040', '#f4d070']; const birchY = ['#7a6a1a', '#b8a030', '#e0c850', '#f6e890']; birchY.birch = true;
  const green = ['#2a4424', '#3e5e30', '#5a7e40', '#8aa860'];
  ENV.leafy = [leafTree(21, 70, autumn), leafTree(22, 62, birchY), leafTree(23, 74, green), leafTree(24, 58, birchY), leafTree(25, 66, autumn)];
  ENV.leafColors = [autumn, birchY, green, birchY, autumn];
  ENV.bushes = [bush(31, 22, ['#1e3220', '#34502c', '#4e6e3a']), bush(32, 18, Object.assign(['#2a3a1e', '#3e5a2a', '#5a7a3a'], { berries: '#c02838' })), bush(33, 26, ['#2a3220', '#4a5a2a', '#6a7a3a'])];
  ENV.rocks = [rock(41, 20, 12, true), rock(42, 14, 9), rock(43, 28, 16, true), rock(44, 10, 7), rock(45, 36, 20, true)];
  ENV.stump = stump(); ENV.log = logH(30); ENV.logShort = logH(20);
  ENV.fenceH = fencePieceH(30); ENV.fenceV = fencePieceV(30);
  ENV.scarecrow = scarecrow(); ENV.tomato = [tomatoPlant(1), tomatoPlant(2), tomatoPlant(3), tomatoPlant(4, 0.5)]; ENV.cabbage = [cabbage(1), cabbage(2), cabbage(3)];
  ENV.hay = hay(); ENV.trough = trough(); ENV.doghouse = doghouse(); ENV.crate = crate(); ENV.crate2 = crate('#6a5a40'); ENV.barrel = barrel(); ENV.barrelFire = barrel('#5a4a40', true); ENV.barrelRed = barrel('#8a3a2a');
  ENV.lantern = lanternPost(); ENV.firepit = campfirePit(); ENV.woodpile = woodpile(); ENV.tent = tent(); ENV.tent2 = tent('#7a5a3a');
  ENV.reeds = [reed(1), reed(2), reed(3)]; ENV.tufts = [grassTuft(1), grassTuft(2, '#6a7a3a'), grassTuft(3, '#4a6a34'), bigTuft(4, '#5a7a3a'), bigTuft(5, '#7a7a40')]; ENV.mush = [mushroomDecor(1), mushroomDecor(2)]; ENV.lilies = [lily(1), lily(2), lily(3), lily(4)];
  ENV.pier = pier(84); ENV.boat = boat(); ENV.sign = signBoard(); ENV.well = well(); ENV.clothes = clothesline();
  ENV.cars = { sedan: car('sedan', '#8a3a32'), pickup: car('pickup', '#4a6a8a'), van: car('van', '#c8c4b8'), burnt: car('burnt', '#3a3230'), hatch: car('sedan', '#5a7a5a') };
  ENV.cave = caveMouth();
  ENV.bed = bed(); ENV.table = table(); ENV.shelf = shelf(); ENV.stove = stove(); ENV.rug = rug(); ENV.chest = chest(false); ENV.chestOpen = chest(true); ENV.stall = traderStall();
}
