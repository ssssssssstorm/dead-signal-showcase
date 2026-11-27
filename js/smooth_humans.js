'use strict';
// ===== Style B humans: smooth vector characters driven by the same pose tables as the hand-pixelled humans =====
// Same directions (down / up / side, left = mirrored), same animations (idle, walk, run, per-item attacks, hurt, sit,
// fish, reel, death) and the same held-item poses, so the item in hand always matches the selection.
// Frames are baked lazily on first use (keeps memory and boot time low on phones).
const SHUM = { tip: null };
(() => {
  if (!SMOOTH) return;
  const { HOLD, ATK, FISH, REEL, toView, angView, pal } = HUM.T;
  const C = (h) => [h[0] + 0.5, h[1] + 0.5], HC = (h) => [h[0] + 1, h[1] + 1];
  const arc = (X, x, y, rx, ry, a0, a1, col, lw) => { X.beginPath(); X.ellipse(x, y, rx, ry, 0, a0, a1); X.strokeStyle = col; X.lineWidth = lw; X.lineCap = 'round'; X.stroke(); };
  const qc = (X, a, m, b, col, lw) => { X.beginPath(); X.moveTo(a[0], a[1]); X.quadraticCurveTo(m[0], m[1], b[0], b[1]); X.strokeStyle = col; X.lineWidth = lw; X.lineCap = 'round'; X.stroke(); };
  const MOOD = { player: 'determined', civilian: 'smile', trader: 'smirk', bandit: 'scowl', survivorA: 'smile', survivorB: 'soft' };
  // ---------------- faces ----------------
  function eyeFront(X, x, ey, c, p, sd, st) {
    const iris = c.iris || mix(p.eye, '#4a6a7a', 0.5);
    if (st === 'blink') { arc(X, x, ey + 0.1, 0.95, 0.55, 0.15 * Math.PI, 0.85 * Math.PI, OUT, 0.5); return; }
    if (st === 'hurt') { D.line(X, [[x - 0.9 * sd, ey - 0.7], [x + 0.6 * sd, ey], [x - 0.9 * sd, ey + 0.6]], OUT, 0.55); return; }
    D.ell(X, x, ey, 0.98, 1.08, '#f6f1e8', null);
    D.ell(X, x + 0.12 * sd * -1 + 0.05, ey + 0.12, 0.66, 0.82, iris, null);
    D.ell(X, x + 0.05, ey + 0.16, 0.34, 0.44, '#120c0c', null);
    D.ell(X, x - 0.25, ey - 0.25, 0.22, 0.22, '#ffffff', null); D.ell(X, x + 0.3, ey + 0.45, 0.1, 0.1, 'rgba(255,255,255,0.7)', null);
    arc(X, x, ey + 0.05, 1.02, 1.12, 1.05 * Math.PI, 1.95 * Math.PI, OUT, 0.5);
    X.save(); X.beginPath(); X.ellipse(x, ey, 0.98, 1.08, 0, 0, TAU); X.clip(); X.fillStyle = rgba(p.skS, 0.55); X.fillRect(x - 1.2, ey - 1.3, 2.4, 0.5); X.restore();
  }
  function browsFront(X, ey, c, p, mood, ex) {
    const col = c.hairStyle === 'bald' || !c.hair ? shade(p.sk, -0.45) : shade(c.hair, -0.25), by = ey - 1.55;
    for (const sd of [-1, 1]) { const x = sd * 1.95; let inn = 0, out = 0;
      if (ex === 'hurt' || mood === 'soft') { inn = -0.45; out = 0.15; } else if (mood === 'scowl' || mood === 'determined') { inn = 0.35; out = -0.2; } else if (mood === 'smirk' && sd > 0) { inn = -0.3; out = -0.35; }
      qc(X, [x - sd * 0.95, by + inn], [x, by - 0.35 + (inn + out) * 0.3], [x + sd * 1.1, by + out], col, 0.62); }
  }
  function mouthFront(X, my, c, p, mood, ex, open) {
    const dk = shade(p.lip, -0.45);
    if (ex === 'hurt') { D.ell(X, 0, my + 0.2, 0.85, 0.65, '#3a1414', OUT, 0.35); D.line(X, [[-0.6, my - 0.1], [0.6, my - 0.1]], '#f0e8e0', 0.3); return; }
    if (mood === 'smile' || mood === 'soft') { X.beginPath(); X.moveTo(-1.1, my - 0.15); X.quadraticCurveTo(0, my + (open ? 1.3 : 0.75), 1.1, my - 0.15); X.quadraticCurveTo(0, my + 0.2, -1.1, my - 0.15); X.fillStyle = open ? '#4a1c1c' : p.lip; X.fill(); qc(X, [-1.15, my - 0.2], [0, my + (open ? 1.35 : 0.8)], [1.15, my - 0.2], dk, 0.4); if (mood === 'smile') { D.ell(X, -1.25, my - 0.25, 0.12, 0.12, dk, null); D.ell(X, 1.25, my - 0.25, 0.12, 0.12, dk, null); } return; }
    if (mood === 'smirk') { qc(X, [-0.9, my + 0.15], [0.3, my + 0.35], [1.15, my - 0.35], dk, 0.42); return; }
    if (mood === 'scowl') { qc(X, [-1, my + 0.35], [0, my - 0.2], [1, my + 0.35], dk, 0.45); return; }
    qc(X, [-0.95, my], [0, my + 0.3], [0.95, my], dk, 0.42); D.ell(X, 0, my + 0.55, 0.45, 0.15, rgba(shade(p.sk, -0.25), 0.6), null);
  }
  function faceFront(X, hx, hy, c, p, key, ex, blink) {
    const mood = MOOD[key] || 'neutral', ey = hy + 0.75;
    for (const sd of [-1, 1]) eyeFront(X, hx + sd * 1.95, ey, c, p, sd, ex === 'hurt' ? 'hurt' : blink ? 'blink' : 'open');
    X.save(); X.translate(hx, 0); browsFront(X, ey, c, p, mood, ex); X.restore();
    if (!c.mask) {
      D.line(X, [[hx + 0.15, ey + 1.0], [hx + 0.55, ey + 2.05], [hx - 0.2, ey + 2.25]], rgba(shade(p.sk, -0.4), 0.85), 0.38); D.ell(X, hx - 0.35, ey + 1.6, 0.25, 0.35, rgba(p.skH, 0.7), null);
      if (!c.beard) for (const sd of [-1, 1]) D.ell(X, hx + sd * 2.9, hy + 2.3, 0.95, 0.5, 'rgba(225,95,85,0.24)', null);
      X.save(); X.translate(hx, 0); if (!c.beard) mouthFront(X, hy + 3.3, c, p, mood, ex, false); X.restore();
    }
  }
  function faceSide(X, hx, hy, c, p, key, ex, blink) {
    const mood = MOOD[key] || 'neutral', ex2 = hx + 2.75, ey = hy + 0.75, iris = c.iris || mix(p.eye, '#4a6a7a', 0.5);
    if (ex === 'hurt') D.line(X, [[ex2 - 0.7, ey - 0.6], [ex2 + 0.4, ey], [ex2 - 0.7, ey + 0.5]], OUT, 0.5);
    else if (blink) arc(X, ex2, ey + 0.1, 0.7, 0.5, 0.15 * Math.PI, 0.85 * Math.PI, OUT, 0.5);
    else { D.ell(X, ex2, ey, 0.72, 1.05, '#f6f1e8', null); D.ell(X, ex2 + 0.25, ey + 0.12, 0.48, 0.78, iris, null); D.ell(X, ex2 + 0.32, ey + 0.16, 0.26, 0.42, '#120c0c', null); D.ell(X, ex2 + 0.05, ey - 0.25, 0.18, 0.18, '#fff', null); arc(X, ex2, ey + 0.05, 0.78, 1.1, 1.1 * Math.PI, 1.95 * Math.PI, OUT, 0.5); }
    const bcol = c.hairStyle === 'bald' || !c.hair ? shade(p.sk, -0.45) : shade(c.hair, -0.25), tilt = mood === 'scowl' || mood === 'determined' ? 0.35 : ex === 'hurt' ? -0.4 : 0;
    qc(X, [ex2 - 0.9, ey - 1.55], [ex2 + 0.1, ey - 1.95], [ex2 + 1.0, ey - 1.45 + tilt], bcol, 0.6);
    if (!c.mask) { if (!c.beard) { D.ell(X, hx + 2.2, hy + 2.3, 0.8, 0.45, 'rgba(225,95,85,0.22)', null); const my = hy + 3.25, dk = shade(p.lip, -0.45);
        if (ex === 'hurt') D.ell(X, hx + 3.7, my, 0.45, 0.55, '#3a1414', OUT, 0.3); else if (mood === 'smile' || mood === 'soft' || mood === 'smirk') qc(X, [hx + 2.7, my - 0.15], [hx + 3.4, my + 0.45], [hx + 4.05, my - 0.05], dk, 0.42); else qc(X, [hx + 2.8, my + 0.1], [hx + 3.5, my + 0.05], [hx + 4.05, my + 0.15], dk, 0.42); } }
  }
  // ---------------- hair & hats ----------------
  function hairFront(X, c, hx, hy, hr, back) {
    const h = c.hair; if (!h || c.hood || c.hairStyle === 'bald') return; const long = c.hairStyle === 'long', hS = shade(h, -0.3), hH = shade(h, 0.25);
    X.save(); X.translate(hx, 0);
    if (back) { part(X, spoly(X, [[-hr - 0.4, hy + (long ? 6 : 1.8)], [-hr - 0.2, hy - 2.8], [0, hy - hr - 1], [hr + 0.2, hy - 2.8], [hr + 0.4, hy + (long ? 6 : 1.8)], [0, hy + (long ? 6.8 : 3.2)]]), h, -hr, hy - hr, hr * 2, hr * 2);
      for (const x of [-2.6, -0.8, 1, 2.8]) qc(X, [x * 0.8, hy - hr + 0.2], [x, hy - 1], [x * 0.9, hy + (long ? 5 : 1.6)], hS, 0.4); qc(X, [-2.5, hy - hr + 0.4], [-1, hy - hr - 0.2], [0.5, hy - hr + 0.6], hH, 0.45); X.restore(); return; }
    if (long) part(X, spoly(X, [[-hr - 0.7, hy + 5.4], [-hr - 0.5, hy - 2], [0, hy - hr - 1.1], [hr + 0.5, hy - 2], [hr + 0.7, hy + 5.4], [hr - 0.9, hy + 4], [hr - 1.2, hy - 1.4], [1.2, hy - 2.6], [-1.6, hy - 1.9], [-hr + 1.2, hy - 1.2], [-hr + 0.9, hy + 4]]), h, -hr, hy - hr, hr * 2, hr + 5);
    else part(X, spoly(X, [[-hr - 0.3, hy + 0.9], [-hr, hy - 3], [-1.8, hy - hr - 1.0], [1.8, hy - hr - 1.0], [hr, hy - 3], [hr + 0.3, hy + 0.9], [hr - 1, hy - 1.3], [2.6, hy - 2.1], [1.2, hy - 1.5], [-0.4, hy - 2.3], [-2.2, hy - 1.6], [-hr + 1, hy - 1.2]]), h, -hr, hy - hr, hr * 2, hr);
    qc(X, [-3, hy - 3.2], [-1.2, hy - hr - 0.3], [1.4, hy - 4.2], hH, 0.55); qc(X, [0.8, hy - 2.4], [1.6, hy - 3.6], [3.2, hy - 3.6], hS, 0.4); qc(X, [-2.2, hy - 1.8], [-2.2, hy - 3], [-1, hy - 3.8], hS, 0.4);
    X.restore();
  }
  function hairSideV(X, c, hx, hy, hr) {
    const h = c.hair; if (!h || c.hood || c.hairStyle === 'bald') return; const long = c.hairStyle === 'long';
    part(X, spoly(X, [[hx - hr - 0.4, hy + (long ? 5.6 : 2)], [hx - hr - 0.1, hy - 2.8], [hx - 1, hy - hr - 1.05], [hx + 2.6, hy - hr - 0.6], [hx + hr + 0.2, hy - 2.4], [hx + 2.6, hy - 2.1], [hx + 1.4, hy - 1.4], [hx + 0.3, hy - 0.4], [hx - 0.6, hy + 0.8], [hx - 1.6, hy + (long ? 5.8 : 2.6)]]), h, hx - hr, hy - hr, hr * 2, hr * 2);
    qc(X, [hx - 2.5, hy - 3.6], [hx, hy - hr - 0.3], [hx + 2.6, hy - 3.8], shade(h, 0.25), 0.5); qc(X, [hx - 3, hy - 1.5], [hx - 2.4, hy + 0.5], [hx - 3, hy + (long ? 4.5 : 1.6)], shade(h, -0.3), 0.4);
  }
  function hatV(X, c, hx, hy, hr, view) {
    const col = c.hatCol || '#5a4a32', h = c.hat, sideV = view === 'side';
    if (c.hood) { if (view === 'down') part(X, spoly(X, [[hx - hr - 1.1, hy + 4], [hx - hr - 0.9, hy - 2.6], [hx, hy - hr - 1.7], [hx + hr + 0.9, hy - 2.6], [hx + hr + 1.1, hy + 4], [hx + hr - 0.8, hy + 2.4], [hx + hr - 1.2, hy - 2.0], [hx, hy - 3.1], [hx - hr + 1.2, hy - 2.0], [hx - hr + 0.8, hy + 2.4]]), c.hood, hx - hr, hy - hr, hr * 2, hr * 2);
      else if (view === 'up') part(X, spoly(X, [[hx - hr - 1.1, hy + 4.2], [hx - hr - 0.9, hy - 2.6], [hx, hy - hr - 1.7], [hx + hr + 0.9, hy - 2.6], [hx + hr + 1.1, hy + 4.2], [hx, hy + 5]]), c.hood, hx - hr, hy - hr, hr * 2, hr * 2);
      else part(X, spoly(X, [[hx - hr - 1.1, hy + 4.4], [hx - hr - 0.9, hy - 2.6], [hx - 0.4, hy - hr - 1.7], [hx + 3, hy - hr - 1.1], [hx + hr + 0.5, hy - 2.6], [hx + 2.0, hy - 2.4], [hx + 0.9, hy + 1], [hx + 0.6, hy + 4.6]]), c.hood, hx - hr, hy - hr, hr * 2, hr * 2);
      return; }
    if (!h || h === 'none') return;
    if (h === 'cap') { part(X, spoly(X, [[hx - hr - 0.25, hy - 1.7], [hx - hr + 0.3, hy - 4.2], [hx, hy - hr - 1.3], [hx + hr - 0.3, hy - 4.2], [hx + hr + 0.25, hy - 1.7]]), col, hx - hr, hy - hr - 1, hr * 2, hr);
      D.line(X, [[hx, hy - hr - 1.2], [hx, hy - 1.9]], shade(col, -0.25), 0.35); D.ell(X, hx, hy - hr - 1.2, 0.5, 0.35, shade(col, -0.2), OUT, 0.4);
      if (view === 'down') D.sblob(X, [[hx - hr + 0.1, hy - 2.1], [hx + hr - 0.1, hy - 2.1], [hx + hr - 1.0, hy - 0.8], [hx - hr + 1.0, hy - 0.8]], shade(col, -0.22), OUT, 0.8);
      else if (sideV) D.sblob(X, [[hx + 2, hy - 2.2], [hx + hr + 3.4, hy - 2.0], [hx + hr + 3.2, hy - 1.0], [hx + 2, hy - 1.1]], shade(col, -0.22), OUT, 0.8);
      else D.line(X, [[hx - 1.6, hy - 1.9], [hx + 1.6, hy - 1.9]], shade(col, -0.3), 0.6); }
    else if (h === 'beanie') { part(X, spoly(X, [[hx - hr - 0.3, hy - 1.4], [hx - hr + 0.2, hy - 4.2], [hx, hy - hr - 1.5], [hx + hr - 0.2, hy - 4.2], [hx + hr + 0.3, hy - 1.4]]), col, hx - hr, hy - hr - 1, hr * 2, hr);
      D.rr(X, hx - hr - 0.35, hy - 2.7, hr * 2 + 0.7, 1.9, 0.9, shade(col, -0.15), OUT, 0.8); for (let i = -4; i <= 4; i++) D.line(X, [[hx + i * 1.1, hy - 2.5], [hx + i * 1.1, hy - 1.1]], shade(col, -0.32), 0.3);
      D.ell(X, hx, hy - hr - 1.7, 1.1, 0.9, shade(col, 0.12), OUT, 0.6); }
    else if (h === 'wide') { D.ell(X, hx + (sideV ? 0.6 : 0), hy - 2.4, hr + 3.4, sideV ? 1.3 : 2.2, shade(col, -0.1), OUT, 1); part(X, spoly(X, [[hx - hr + 0.7, hy - 2.3], [hx - hr + 1.2, hy - 5.8], [hx, hy - 7.0], [hx + hr - 1.2, hy - 5.8], [hx + hr - 0.7, hy - 2.3]]), col, hx - hr, hy - 7, hr * 2, 5); D.line(X, [[hx - hr + 0.8, hy - 3.1], [hx + hr - 0.8, hy - 3.1]], '#3a2418', 0.9); qc(X, [hx - 2, hy - 6.2], [hx, hy - 5.2], [hx + 2, hy - 6.2], shade(col, -0.3), 0.4); }
  }
  // ---------------- head ----------------
  function head(X, c, p, key, view, hx, hy, ex, blink) {
    const hr = 5.05;
    if (view === 'side') {
      if (!c.hood) D.ell(X, hx - 0.9, hy + 0.9, 1.05, 1.35, p.skS, OUT, 0.7);
      part(X, ellP(X, hx, hy, hr - 0.15, hr + 0.1), p.sk, hx - hr, hy - hr, hr * 2, hr * 2, 1.1, 0.25, 0.28);
      D.ell(X, hx + hr - 0.05, hy + 1.35, 0.55, 0.62, p.sk, OUT, 0.5); D.ell(X, hx + hr - 0.35, hy + 1.3, 0.55, 0.7, p.sk, null);
      if (!c.hood) arc(X, hx - 0.9, hy + 0.9, 0.5, 0.75, -0.5 * Math.PI, 0.5 * Math.PI, shade(p.skS, -0.25), 0.3);
      faceSide(X, hx, hy, c, p, key, ex, blink);
      if (c.beard) { D.sblob(X, [[hx - 0.2, hy + 1.6], [hx + 4.6, hy + 2.2], [hx + 4.0, hy + 4.6], [hx + 1.8, hy + 5.8], [hx + 0.2, hy + 4.4]], c.beard, OUT, 0.7); qc(X, [hx + 3.3, hy + 3.1], [hx + 3.8, hy + 3.4], [hx + 4.3, hy + 3.1], '#3a1c16', 0.4); for (const k of [1.2, 2.2, 3.1]) qc(X, [hx + k, hy + 2.8], [hx + k + 0.2, hy + 4], [hx + k - 0.2, hy + 5], shade(c.beard, -0.3), 0.3); }
      if (c.mask) { part(X, poly(X, [[hx - 0.6, hy + 1.6], [hx + hr + 0.6, hy + 1.2], [hx + hr, hy + 4.2], [hx + 1.2, hy + 5.0], [hx - 1.2, hy + 3.6]]), c.mask, hx - 1, hy + 1, hr, 4); D.line(X, [[hx + 0.4, hy + 3], [hx + 3.6, hy + 2.8]], shade(c.mask, -0.3), 0.35); }
      hairSideV(X, c, hx, hy, hr); hatV(X, c, hx, hy, hr, 'side'); return;
    }
    const front = view === 'down';
    if (!c.hood) for (const sd of [-1, 1]) { D.ell(X, hx + sd * (hr - 0.05), hy + 0.8, 1.15, 1.45, p.skS, OUT, 0.75); }
    part(X, ellP(X, hx, hy, hr, hr + 0.15), p.sk, hx - hr, hy - hr, hr * 2, hr * 2, 1.1, 0.25, 0.28);
    if (front) {
      faceFront(X, hx, hy, c, p, key, ex, blink);
      if (c.beard) { D.sblob(X, [[hx - 3.9, hy + 1.3], [hx - 1.6, hy + 2.5], [hx + 1.6, hy + 2.5], [hx + 3.9, hy + 1.3], [hx + 3.1, hy + 4.4], [hx, hy + 6.0], [hx - 3.1, hy + 4.4]], c.beard, OUT, 0.7);
        D.sblob(X, [[hx - 1.6, hy + 2.4], [hx + 1.6, hy + 2.4], [hx + 1.1, hy + 3.2], [hx - 1.1, hy + 3.2]], shade(c.beard, -0.12), null);
        qc(X, [hx - 1.0, hy + 3.35], [hx, hy + 3.9], [hx + 1.0, hy + 3.35], '#3a1c16', 0.5); for (const k of [-2.4, -1.2, 1.2, 2.4]) qc(X, [hx + k, hy + 3.2], [hx + k * 1.05, hy + 4.4], [hx + k * 0.8, hy + 5.3], shade(c.beard, -0.32), 0.3); qc(X, [hx - 2.8, hy + 2.6], [hx - 2, hy + 2.2], [hx - 1.2, hy + 2.8], shade(c.beard, 0.25), 0.35); }
      if (c.mask) { part(X, poly(X, [[hx - hr + 0.2, hy + 1.6], [hx + hr - 0.2, hy + 1.6], [hx + hr - 0.8, hy + 4.2], [hx, hy + 5.6], [hx - hr + 0.8, hy + 4.2]]), c.mask, hx - hr, hy + 1.4, hr * 2, 4); qc(X, [hx - 3, hy + 3], [hx, hy + 3.6], [hx + 3, hy + 3], shade(c.mask, -0.3), 0.35); qc(X, [hx - 2, hy + 4.2], [hx, hy + 4.7], [hx + 2, hy + 4.2], shade(c.mask, -0.3), 0.3); }
    }
    hairFront(X, c, hx, hy, hr, !front); hatV(X, c, hx, hy, hr, front ? 'down' : 'up');
  }
  // ---------------- torsos ----------------
  function torsoFront(X, c, p, tY, back) {
    const st = c.style || 'jacket', top = c.top, y0 = tY, y1 = tY + 9.6;
    const path = spoly(X, [[-5.1, y0 + 0.6], [-3.6, y0 - 0.4], [3.6, y0 - 0.4], [5.1, y0 + 0.6], [4.7, y1], [-4.7, y1]]);
    part(X, path, top, -5, y0, 10, 10, 1.1);
    X.save(); path(); X.clip();
    if (st === 'plaid') { for (let i = -2; i <= 2; i++) D.line(X, [[i * 2 + 0.4, y0], [i * 2 + 0.4, y1]], rgba(c.plaid || '#2a1a1a', 0.45), 0.7); for (let j = 1; j < 4; j++) D.line(X, [[-5, y0 + j * 2.4], [5, y0 + j * 2.4]], rgba(c.plaid || '#2a1a1a', 0.45), 0.7); for (let i = -2; i <= 2; i++) D.line(X, [[i * 2 + 1.4, y0], [i * 2 + 1.4, y1]], 'rgba(255,230,200,0.12)', 0.3); }
    if (st === 'sweater') { for (const k of [3.2, 6.2]) { D.line(X, [[-5, y0 + k], [5, y0 + k]], shade(top, 0.18), 0.8); D.line(X, [[-5, y0 + k + 0.8], [5, y0 + k + 0.8]], shade(top, -0.25), 0.4); } for (let i = -4; i <= 4; i += 0.8) D.line(X, [[i, y1 - 1.1], [i, y1]], shade(top, -0.2), 0.25); }
    X.restore();
    if (!back) {
      if (st === 'jacket') { D.line(X, [[0.3, y0 + 0.4], [0.3, y1 - 0.4]], shade(top, -0.38), 0.45); for (let j = 1; j < 8; j++) D.line(X, [[0, y0 + j * 1.1], [0.6, y0 + j * 1.1]], shade(top, -0.25), 0.2);
        D.line(X, [[-2.8, y0 - 0.1], [0.3, y0 + 2.2], [3.4, y0 - 0.1]], shade(top, -0.35), 0.6); D.rr(X, -3.9, y0 + 5.0, 2.6, 2.2, 0.5, shade(top, -0.1), shade(top, -0.4), 0.35); D.rr(X, 1.5, y0 + 5.0, 2.6, 2.2, 0.5, shade(top, -0.1), shade(top, -0.4), 0.35); }
      if (st === 'vest') { const v = c.vest || '#3a4a3a'; part(X, spoly(X, [[-4.8, y0 + 0.8], [-1.0, y0 + 0.2], [-1.4, y1 - 0.4], [-4.4, y1 - 0.4]]), v, -5, y0, 4, 9); part(X, spoly(X, [[4.8, y0 + 0.8], [1.0, y0 + 0.2], [1.4, y1 - 0.4], [4.4, y1 - 0.4]]), v, 1, y0, 4, 9); for (const y of [2.5, 5.2]) D.ell(X, -1.4, y0 + y, 0.32, 0.32, '#d8c8a0', OUT, 0.25); D.rr(X, 2, y0 + 4.6, 1.9, 1.6, 0.4, shade(v, -0.15), shade(v, -0.45), 0.3); }
      if (st === 'hoodie') { D.line(X, [[-1.2, y0 + 0.4], [-1.4, y0 + 3.4]], '#d8d4cc', 0.4); D.line(X, [[1.2, y0 + 0.4], [1.4, y0 + 3.4]], '#d8d4cc', 0.4); D.ell(X, -1.4, y0 + 3.5, 0.25, 0.25, '#d8d4cc', null); D.ell(X, 1.4, y0 + 3.5, 0.25, 0.25, '#d8d4cc', null); D.sblob(X, [[-3, y0 + 5.2], [3, y0 + 5.2], [3.6, y0 + 8], [-3.6, y0 + 8]], shade(top, -0.08), shade(top, -0.4), 0.4); }
      if (st === 'coat') { D.line(X, [[0.5, y0 + 0.4], [0.5, y1 - 0.2]], shade(top, -0.4), 0.45); for (const y of [2.2, 4.4, 6.6]) D.ell(X, -0.5, y0 + y, 0.36, 0.36, '#d8c890', OUT, 0.25); D.line(X, [[-3.2, y0], [-0.4, y0 + 3.2]], shade(top, 0.2), 0.6); D.line(X, [[3.4, y0], [0.9, y0 + 3.2]], shade(top, -0.2), 0.6); }
      if (st === 'sweater') { qc(X, [-1.8, y0 - 0.2], [0, y0 + 1.4], [1.8, y0 - 0.2], shade(top, -0.3), 0.5); }
      if (c.pack) { D.line(X, [[-3.6, y0 + 0.1], [-3.4, y1 - 2.6]], p.strap, 0.9); D.line(X, [[3.6, y0 + 0.1], [3.4, y1 - 2.6]], p.strap, 0.9); D.rr(X, -3.95, y0 + 3.2, 1.1, 0.8, 0.2, '#c8b080', null); D.rr(X, 3.0, y0 + 3.2, 1.1, 0.8, 0.2, '#c8b080', null); }
    } else if (c.pack) { part(X, rrP(X, -4.2, y0 + 0.2, 8.4, 8.6, 2), p.pk, -4.2, y0, 8.4, 9); D.rr(X, -3, y0 + 4.6, 6, 3, 1, shade(c.pack, -0.12), OUT, 0.7); D.line(X, [[-2.6, y0 + 2.3], [2.6, y0 + 2.3]], shade(c.pack, -0.35), 0.6); D.rr(X, -0.6, y0 + 4.2, 1.2, 0.8, 0.2, '#c8a860', null); }
    else if (st === 'hoodie') D.sblob(X, [[-3, y0 - 0.2], [3, y0 - 0.2], [2.4, y0 + 2.4], [-2.4, y0 + 2.4]], shade(c.hood || top, -0.15), OUT, 0.6);
    D.line(X, [[-4.6, y1 - 0.4], [4.6, y1 - 0.4]], p.belt, 1.1, 'butt'); if (!back) D.rr(X, -0.8, y1 - 1.0, 1.6, 1.2, 0.3, '#c8a860', OUT, 0.3);
  }
  function torsoSide(X, c, p, x, tY) {
    const st = c.style || 'jacket', y1 = tY + 9.6, top = c.top;
    const path = rrP(X, x - 0.1, tY - 0.3, 7.2, 10, 2.2); part(X, path, top, x, tY, 7, 10, 1.1);
    X.save(); path(); X.clip();
    if (st === 'plaid') { for (let i = 0; i < 4; i++) D.line(X, [[x + i * 2 + 0.6, tY], [x + i * 2 + 0.6, y1]], rgba(c.plaid || '#2a1a1a', 0.45), 0.7); for (let j = 1; j < 4; j++) D.line(X, [[x, tY + j * 2.4], [x + 7, tY + j * 2.4]], rgba(c.plaid || '#2a1a1a', 0.45), 0.7); }
    if (st === 'vest') part(X, rrP(X, x - 0.2, tY - 0.3, 4, 10, 1.6), c.vest || '#3a4a3a', x, tY, 4, 10, 0.8);
    if (st === 'sweater') for (const k of [3.2, 6.2]) D.line(X, [[x, tY + k], [x + 7, tY + k]], shade(top, 0.18), 0.8);
    if (st === 'jacket' || st === 'coat') D.line(X, [[x + 5.4, tY + 0.3], [x + 5.6, y1]], shade(top, -0.35), 0.45);
    if (st === 'hoodie') D.sblob(X, [[x + 3.6, tY + 5.2], [x + 6.6, tY + 5.2], [x + 6.6, tY + 8], [x + 3.4, tY + 8]], shade(top, -0.08), shade(top, -0.4), 0.4);
    X.restore();
    if (c.pack) D.line(X, [[x + 2.4, tY], [x + 2.0, tY + 6]], p.strap, 0.9);
    D.line(X, [[x + 0.2, y1 - 0.4], [x + 7, y1 - 0.4]], p.belt, 1.1, 'butt');
  }
  // ---------------- held items (grip g, angle a, length scale ls) ----------------
  function star(X, x, y, r, col, n = 8) { X.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, rr = i % 2 ? r * 0.42 : r; X.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } X.closePath(); X.fillStyle = col; X.fill(); }
  function item(X, kind, g, a, ls, o = {}) {
    const ca = Math.cos(a), sa = Math.sin(a), T = (d, n = 0) => [g[0] + ca * d * ls - sa * n, g[1] + sa * d * ls + ca * n];
    X.save(); X.translate(g[0], g[1]);
    let tip = null;
    if (kind === 'bat' || kind === 'spikebat' || kind === 'pistol' || kind === 'rifle' || kind === 'goldrifle') { X.rotate(a); X.scale(ls, 1); drawWeapon(X, kind, 0, 0, 0, 1); X.restore(); tip = T(kind === 'pistol' ? 5.8 : kind.endsWith('rifle') ? 13.6 : 12.4);
      if (o.flash) { const f = T(kind === 'pistol' ? 7.2 : 15.2); star(X, f[0], f[1], 3.4, 'rgba(255,170,60,0.9)'); star(X, f[0], f[1], 2.2, '#ffe890'); D.ell(X, f[0], f[1], 1.0, 1.0, '#fffdf0', null); }
      return tip; }
    if (kind === 'rod') { X.rotate(a); X.scale(ls, 1); D.line(X, [[-2.2, 0], [2.4, 0]], OUT, 1.9); D.line(X, [[-2.2, 0], [2.4, 0]], '#c89858', 1.2); D.line(X, [[2.4, 0], [22, 0]], OUT, 1.0); D.line(X, [[2.4, 0], [22, 0]], '#8a5a30', 0.55); D.ell(X, 0.6, 1.2, 1.0, 1.0, '#9aa0a6', OUT, 0.5); D.ell(X, 22, 0, 0.45, 0.45, '#e8c080', OUT, 0.3); X.restore(); return T(22); }
    if (kind === 'wateringcan') { const ta = o.tilt || 0; X.rotate(ta); part(X, rrP(X, -3.2, 0.6, 6.4, 5.8, 1.4), '#4f8a68', -3.2, 0.6, 6.4, 5.8, 0.9); X.beginPath(); X.ellipse(0, 0.8, 2.6, 2.2, 0, Math.PI, TAU); X.strokeStyle = OUT; X.lineWidth = 1.2; X.stroke(); X.strokeStyle = '#3e6a54'; X.lineWidth = 0.6; X.stroke();
      D.line(X, [[2.8, 3.4], [8.4, -0.6]], OUT, 1.6); D.line(X, [[2.8, 3.4], [8.4, -0.6]], '#3e6a54', 0.9); D.ell(X, 8.8, -0.9, 1.1, 0.8, '#8ab8a0', OUT, 0.5, -0.6); D.line(X, [[-2.2, 2.0], [-2.2, 5.6]], 'rgba(255,255,255,0.25)', 0.5);
      X.restore(); tip = [g[0] + 9 * Math.cos(ta) + 1.5 * Math.sin(ta), g[1] + 9 * Math.sin(ta) - 1.5 * Math.cos(ta)];
      if (o.drops) for (let k = 0; k < o.drops * 4; k++) D.ell(X, tip[0] + ((k * 7) % 3 - 1) * 0.7, tip[1] + 2 + k * 1.5, 0.35, 0.6, k % 2 ? '#8ad0ff' : '#d0f0ff', null);
      return tip; }
    if (kind === 'feed') { part(X, spoly(X, [[-2.6, 1.6], [2.6, 1.6], [3.0, 6.6], [-3.0, 6.6]]), '#c8b080', -3, 1, 6, 6, 0.8); D.line(X, [[-2.4, 1.6], [2.4, 1.6]], '#8a6a40', 0.8); D.line(X, [[-1.4, 3.4], [1.6, 3.4]], '#7a9a4a', 0.5); X.restore(); return null; }
    if (kind === 'medkit') { if (o.open) D.rr(X, -3.4, -2.6, 7, 1.8, 0.5, '#d0ccc4', OUT, 0.6); part(X, rrP(X, -3.4, -0.8, 7, 5, 1), '#efebe3', -3.4, -0.8, 7, 5, 0.8); D.rr(X, -0.55, 0.3, 1.3, 3, 0.2, '#d03a32', null); D.rr(X, -1.4, 1.15, 3, 1.3, 0.2, '#d03a32', null); if (!o.open) D.rr(X, -1, -1.6, 2.2, 0.9, 0.3, '#5a5a5a', OUT, 0.4); X.restore(); return null; }
    X.restore(); return null;
  }
  function fx(X, it, pose, nh, dir) {
    const conv = (x, y) => dir === 'side' ? [x, y] : toView(dir, [x, y]);
    if (pose.arc) { const a0 = pose.arc === 1 ? -2.0 : -1.4, a1 = pose.arc === 1 ? -0.7 : 0.5; X.beginPath(); for (let a = a0; a <= a1 + 1e-6; a += 0.05) { const q = conv(1 + Math.cos(a) * 15, -18 + Math.sin(a) * 15); X.lineTo(q[0] + 0.5, q[1] + 0.5); } for (let a = a1; a >= a0 - 1e-6; a -= 0.05) { const q = conv(1 + Math.cos(a) * 12.2, -18 + Math.sin(a) * 12.2); X.lineTo(q[0] + 0.5, q[1] + 0.5); } X.closePath(); X.fillStyle = 'rgba(250,246,236,0.42)'; X.fill(); }
    if (pose.hitfx) { const q = conv(11, -16); star(X, q[0] + 1, q[1], 2.8, 'rgba(255,240,190,0.95)', 6); }
    if (pose.grains) { const k = pose.grains; for (let i = 0; i < 9; i++) { const q = conv(8 + i * 1.3 * k, -17 + ((i * 7) % 5) - 2 + i * 0.6 * k); D.ell(X, q[0] + 0.5, q[1] + 0.5, 0.45, 0.35, i % 2 ? '#f0d878' : '#c8a850', null); } }
    if (pose.band) { D.line(X, [[nh[0] - 0.6, nh[1] - 0.6], [nh[0] + 1.2, nh[1] - 1.8]], '#f4f0e8', 0.9); }
    if (pose.plus) { const q = [0.5, -35.5]; D.line(X, [[q[0] - 1.6, q[1]], [q[0] + 1.6, q[1]]], OUT, 1.4); D.line(X, [[q[0], q[1] - 1.6], [q[0], q[1] + 1.6]], OUT, 1.4); D.line(X, [[q[0] - 1.5, q[1]], [q[0] + 1.5, q[1]]], '#7aff7a', 0.9); D.line(X, [[q[0], q[1] - 1.5], [q[0], q[1] + 1.5]], '#7aff7a', 0.9); D.ell(X, -5.5, -30.5, 0.4, 0.4, '#b8ffb8', null); D.ell(X, 6.5, -32.5, 0.4, 0.4, '#b8ffb8', null); }
  }
  const handE = (X, h, col) => D.ell(X, h[0], h[1], 1.3, 1.3, col, OUT, 0.75);
  // ---------------- one frame ----------------
  function frame(X, key, c, p, dir, anim, it, f, n) {
    const ph = f / n * TAU, sit = anim === 'sit', walk = anim === 'walk', run = anim === 'run';
    let pose = HOLD[it] || HOLD.fist, isAtk = false;
    if (anim === 'atk') { pose = ATK[it][f]; isAtk = true; } else if (anim === 'fish') pose = FISH[f]; else if (anim === 'reel') pose = REEL[f];
    let bob = 0, lean = pose.lean || 0, ex = null;
    if (anim === 'idle' || sit) bob = (1 - Math.cos(ph)) * 0.35;
    if (walk) bob = Math.abs(Math.cos(ph)) * -0.7 + 0.35; if (run) { bob = Math.abs(Math.cos(ph)) * -1.1 + 0.4; lean += 1; }
    if (anim === 'hurt') { ex = 'hurt'; lean = -1; bob = f; }
    const blink = anim === 'idle' && f === 3;
    const low = sit ? 5 : 0, tY = -19 + bob + low, hY = -29 + bob + low;
    const sw = walk ? 2.6 : run ? 4 : 0, sP = Math.sin(ph);
    let nh = pose.h.slice(), fh = pose.f2 ? pose.f2.slice() : null;
    if (!isAtk && anim !== 'fish' && anim !== 'reel') { nh[0] += -sP * (it === 'fist' ? sw : sw * 0.3); nh[1] += bob + low; if (fh) { fh[0] += -sP * sw * 0.3; fh[1] += bob + low; } if (sit) { nh = [5, -8]; fh = null; } }
    const farHand = fh || (sit ? [4, -7] : [1 + sP * sw + (run ? 1 : 0), -11 + bob + (run ? -2 : 0) + low]);
    if (it === 'fist' && run && !isAtk) nh = [2 - sP * 4, -13 + bob];
    const o = (pz) => ({ flash: pz.flash, tilt: pz.tilt, drops: pz.drops, open: pz.open });
    if (dir === 'side') {
      if (c.pack) { part(X, rrP(X, -7.4 + lean, tY - 0.2, 4.6, 8.8, 1.7), p.pk, -7.4, tY, 4.6, 9); D.line(X, [[-7 + lean, tY + 3], [-3.2 + lean, tY + 3]], p.pkS, 0.6); }
      if (anim !== 'die') { capsule(X, [lean + 0.8, tY + 1.6], HC(farHand), 2.5, p.sl, 0.3); handE(X, HC(farHand), p.skS); }
      if (sit) { for (const [o2, dk] of [[-1, 0.25], [0, 0]]) { capsule(X, [o2 + 0.5, -4.5], [5.5 + o2, -4.5], 3.2, p.pn, dk); capsule(X, [5.5 + o2, -4.5], [6.5 + o2, -1.2], 3, p.pn, dk); D.rr(X, 5 + o2, -2.3, 4.4, 2.5, 1.1, dk ? p.btS : p.bt, OUT, 0.9); } }
      else { const lg = (s, dk) => { const fx2 = (run ? 5 : walk ? 3.4 : 0) * s, lift = (walk || run) ? Math.max(0, (run ? 3 : 2) * Math.cos(Math.asin(clamp(s, -1, 1))) * (s > 0 ? 0 : 1)) : 0; capsule(X, [0.5, -8.6 + Math.max(0, bob)], [fx2 + 0.5, -2.6 - lift], 3.3, p.pn, dk); D.rr(X, fx2 - 1.2, -2.8 - lift, 4.6, 2.7, 1.1, dk ? p.btS : p.bt, OUT, 0.9); D.line(X, [[fx2 - 0.6, -2.3 - lift], [fx2 + 2.4, -2.3 - lift]], 'rgba(255,240,220,0.2)', 0.45); };
        if (walk || run) { lg(-sP, 0.25); lg(sP, 0); } else { lg(-0.3, 0.25); lg(0.3, 0); } }
      torsoSide(X, c, p, -3 + lean, tY);
      head(X, c, p, key, 'side', 1 + lean + (run ? 1 : 0), hY + 5, ex, blink);
      const ih = pose.item ? [pose.item[0], pose.item[1] + bob] : nh;
      if (it !== 'fist' && !pose.noItem) SHUM.tip = item(X, it, HC(ih), pose.a || 0, 1, o(pose)) || SHUM.tip;
      if (pose.item) { capsule(X, [lean + 1, tY + 1.5], HC(ih), 2.5, p.slS); handE(X, HC(ih), p.skS); }
      capsule(X, [lean + 1.5, tY + 1.5], HC(nh), 2.6, p.sl); handE(X, HC(nh), p.sk);
      fx(X, it, pose, HC(nh), 'side');
    } else {
      const down = dir === 'down', gun = it === 'pistol' || it === 'rifle' || it === 'goldrifle', upGun = !down && gun && (isAtk || it !== 'pistol');
      const ang = upGun ? [-1.45, it === 'pistol' ? 0.9 : 0.85] : angView(dir, pose.a || 0), ihS = pose.item ? [pose.item[0], pose.item[1] + bob] : nh; let ih = toView(dir, ihS); if (upGun) ih = [4, tY + 2];
      const behind = upGun ? false : down ? Math.cos(pose.a || 0) < -0.2 : Math.cos(pose.a || 0) > -0.2;
      const drawIt = () => { if (it !== 'fist' && !pose.noItem) SHUM.tip = item(X, it, HC(ih), it === 'wateringcan' || it === 'feed' || it === 'medkit' ? 0 : ang[0], ang[1], { flash: pose.flash, tilt: (pose.tilt || 0) * 0.6, drops: pose.drops, open: pose.open }) || SHUM.tip; };
      if (behind) drawIt();
      const Lf = (s) => (walk || run) ? Math.max(0, (run ? 2.4 : 1.8) * s) : 0;
      if (sit) { for (const [x0, cl] of [[-4, p.pnS], [0, p.pn]]) { part(X, rrP(X, x0, -5.2, 4, 3.4, 1.2), cl, x0, -5, 4, 3); D.rr(X, x0 - (x0 < 0 ? 1 : 0), -2.4, 5, 2.4, 1.1, p.bt, OUT, 0.9); } }
      else { for (const [x0, lift, sd] of [[-4, Lf(sP), 0], [0, Lf(-sP), 1]]) { const yT = -9.2 + Math.max(0, bob), yB = -2 - lift; part(X, rrP(X, x0 + 0.1, yT, 3.8, yB - yT + 0.4, 1.2), sd ? p.pn : shade(p.pn, -0.08), x0, yT, 4, yB - yT, 1.1, 0.15, 0.3); D.line(X, [[x0 + (sd ? 0.9 : 2.9), yT + 1], [x0 + (sd ? 0.9 : 2.9), yB - 0.6]], p.pnS, 0.5);
          D.rr(X, x0 - (sd ? 0 : 1) + 0.1, -2.6 - lift, 4.8, 2.6, 1.1, p.bt, OUT, 0.9); D.line(X, [[x0 - (sd ? 0 : 1) + 0.8, -2.1 - lift], [x0 - (sd ? 0 : 1) + 4, -2.1 - lift]], p.btH, 0.45); } }
      torsoFront(X, c, p, tY, !down);
      const sY = tY + 1, armSw = sP * (walk ? 1 : run ? 2 : 0);
      const lh = upGun && it !== 'pistol' ? [1, tY + 4] : sit ? [-6, -7] : (fh && (isAtk || it === 'rifle' || it === 'goldrifle' || anim === 'reel') ? toView(dir, fh) : [-7, -12 + bob + low + (down ? armSw : -armSw)]);
      capsule(X, [-4.6, sY + 0.6], HC(lh), 2.5, down ? p.sl : p.slS, down ? 0 : 0.1); if (down || lh[0] > -5) handE(X, HC(lh), p.sk);
      head(X, c, p, key, down ? 'down' : 'up', 0, hY + 5, ex, blink);
      if (!behind) drawIt();
      const rh = upGun ? ih : sit ? [5, -7] : (it === 'fist' && !isAtk ? [6, -12 + bob + low + (down ? -armSw : armSw)] : toView(dir, nh));
      if (pose.item) { const sk = toView(dir, ihS); capsule(X, [4.6, sY + 0.6], HC(sk), 2.5, down ? p.sl : p.slS); handE(X, HC(sk), p.sk); }
      else { capsule(X, [4.6, sY + 0.6], HC(rh), 2.5, down ? p.sl : p.slS, down ? 0 : 0.1); if (down || isAtk) handE(X, HC(rh), p.sk); }
      fx(X, it, pose, HC(toView(dir, nh)), dir);
    }
  }
  // ---------------- lazy frame sprites ----------------
  const BW = 70, BH = 62, BAX = 35, BAY = 52;
  function lazy(draw) {
    const s = { _d: draw, _px: 1, hand: 1 };
    const ensure = () => { if (s._c) return; const [cv, x] = mkCanvas(BW * SB, BH * SB); x.scale(SB, SB); x.translate(BAX, BAY); SHUM.tip = null; draw(x); const tip = SHUM.tip;
      const W = cv.width, H = cv.height, d = x.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (d[(y * W + i) * 4 + 3] > 8) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 1; } x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W - 1, x1 + 1); y1 = Math.min(H - 1, y1 + 1);
      const c2 = document.createElement('canvas'); c2.width = x1 - x0 + 1; c2.height = y1 - y0 + 1; c2.getContext('2d').drawImage(cv, -x0, -y0);
      s._c = c2; s._w = c2.width / SB; s._h = c2.height / SB; s._ax = BAX - x0 / SB; s._ay = BAY - y0 / SB; s._tip = tip ? [tip[0] + s._ax, tip[1] + s._ay] : null; s._d = null; };
    for (const k of ['c', 'w', 'h', 'ax', 'ay', 'tip']) Object.defineProperty(s, k, { get() { ensure(); return s['_' + k]; }, set(v) { ensure(); s['_' + k] = v; }, enumerable: false });
    return s;
  }
  SHUM.lazy = lazy;
  SHUM.bake = function (key) {
    const def = CHARS[key], c = def.c, p = pal(c), out = { _hand: 1 }, items = def.items || ['fist'];
    const F = (dir, anim, it, f, n) => lazy((x) => frame(x, key, c, p, dir, anim, it, f, n));
    const R = (a, n) => Array.from({ length: n }, (_, i) => a(i));
    for (const dir of ['down', 'up', 'side']) {
      const o = out[dir] = {};
      for (const it of items) { o['idle:' + it] = R(f => F(dir, 'idle', it, f, 4), 4); o['walk:' + it] = R(f => F(dir, 'walk', it, f, 8), 8); o['run:' + it] = R(f => F(dir, 'run', it, f, 8), 8);
        if (def.attacks !== false) { const A = ATK[it]; o['atk:' + it] = R(f => F(dir, 'atk', it, f, A.length), A.length); } }
      if (items.includes('rod')) { o['fish:rod'] = R(f => F(dir, 'fish', 'rod', f, 4), 4); o['reel:rod'] = R(f => F(dir, 'reel', 'rod', f, 4), 4); }
      const d0 = def.hold || items[0];
      o.hurt = R(f => F(dir, 'hurt', d0, f, 2), 2); if (def.sit) o.sit = R(f => F(dir, 'sit', 'fist', f, 4), 4);
      o.idle = o['idle:' + d0]; o.walk = o['walk:' + d0]; o.run = o['run:' + d0]; o.attack = o['atk:' + d0] || o.idle;
    }
    const lying = (pool) => lazy((x) => { if (pool) { D.ell(x, -14, 1.2, 9, 2.6, '#6a1210', null); D.ell(x, -16, 0.8, 5, 1.4, '#8a1c16', null); } x.save(); x.transform(0, -1, 1, 0, 0, -5); frame(x, key, c, p, 'side', 'hurt', 'fist', 1, 2); x.restore(); });
    const die = [F('side', 'hurt', def.hold || 'fist', 1, 2), F('side', 'sit', 'fist', 0, 4), lying(false), lying(key !== 'player')];
    for (const dir of ['down', 'up', 'side']) out[dir].die = die;
    SPR[key] = out; return out;
  };
  // monsters keep their art (zombie, mutant, boss) but get hurt/attack/death frames under the per-item frame lookup
  function monsterExtras(key, r) {
    const def = CHARS[key], big = def.c.scale || 1;
    for (const d of Object.keys(r)) { const o = r[d]; o.atk = o.attack; o.hurt = [o.idle[0]]; }
    const lying = lazy((x) => { x.save(); x.transform(0, -1, 1, 0, 0, -5 * big); x.scale(0.92, 0.92); human(x, def.c, 'side', 'idle', 0); x.restore(); D.ell(x, -12 * big, 1, 8 * big, 2.2, 'rgba(70,90,30,0.55)', null); });
    const die = [r.side.idle[0], lying, lying, lying]; for (const d of Object.keys(r)) r[d].die = die;
  }
  const base = bakeChar;
  bakeChar = function (key) { const d = CHARS[key]; if (d.type === 'h' && !d.c.kind) return SHUM.bake(key); const r = base(key); if (d.type === 'h') monsterExtras(key, r); return r; };
})();
