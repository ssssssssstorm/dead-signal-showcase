'use strict';
// ===== Characters: humanoids (survivors, bandit, zombie, mutants, boss) and quadrupeds (animals) =====
// All drawn with vector paths at S px/unit, baked into frame caches. Origin = feet centre.
const DIRS = ['down', 'up', 'side'];
const ANIMS = { idle: 4, walk: 8, attack: 4 };
// shaded part: outline + fill + soft gradient
function part(ctx, pathFn, col, bx, by, bw, bh, lw = 1.1, li = 0.2, dk = 0.35) {
  pathFn(); ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = col; ctx.fill(); D.shadeIn(ctx, pathFn, bx, by, bw, bh, li, dk);
}
function capsule(ctx, a, b, w, col, dark = 0) {
  const c = dark ? shade(col, -dark) : col;
  D.line(ctx, [a, b], OUT, w + 1.1); D.line(ctx, [a, b], c, w);
  // highlight stripe
  D.line(ctx, [[a[0] - w * 0.18, a[1]], [b[0] - w * 0.18, b[1]]], rgba('#fff4dc', dark ? 0.05 : 0.14), w * 0.35);
}
function poly(ctx, pts) { return () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }; }
function spoly(ctx, pts) { return () => D.curve(ctx, pts); }
function ellP(ctx, x, y, rx, ry, rot = 0) { return () => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); }; }
function rrP(ctx, x, y, w, h, r) { return () => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }; }

// ---------- weapons held in hand (drawn in local hand space, pointing +x) ----------
function drawWeapon(ctx, kind, x, y, ang, sc = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
  if (kind === 'bat') { D.blob(ctx, [[-1.5, -0.9], [2, -1.1], [11, -1.9], [12.2, -1.2], [12.2, 1.2], [11, 1.9], [2, 1.1], [-1.5, 0.9]], '#b5824a', OUT, 1); D.line(ctx, [[2, -0.4], [11, -0.9]], 'rgba(255,230,180,0.45)', 0.6); D.rr(ctx, -2, -1.1, 3, 2.2, 0.6, '#3a2a22', null); }
  else if (kind === 'spikebat') { D.blob(ctx, [[-1.5, -0.9], [2, -1.1], [11, -1.9], [12.2, -1.2], [12.2, 1.2], [11, 1.9], [2, 1.1], [-1.5, 0.9]], '#7a5a3a', OUT, 1); for (let i = 0; i < 4; i++) { D.line(ctx, [[6 + i * 1.7, -1.4], [6.6 + i * 1.7, -3.2]], '#c8ccd0', 0.6); D.line(ctx, [[6.5 + i * 1.7, 1.4], [7 + i * 1.7, 3.2]], '#c8ccd0', 0.6); } }
  else if (kind === 'pistol') { D.blob(ctx, [[-1, -1.4], [5.5, -1.4], [5.5, 0.4], [1.6, 0.4], [1.2, 2.6], [-0.8, 2.6], [-0.4, 0.4], [-1, 0.2]], '#2c2f34', OUT, 1); D.line(ctx, [[-0.6, -0.9], [5, -0.9]], 'rgba(200,210,220,0.5)', 0.5); }
  else if (kind === 'rifle' || kind === 'goldrifle') { const m = kind === 'goldrifle' ? '#c9a23a' : '#2a2c30', w2 = kind === 'goldrifle' ? '#7a4a20' : '#5a3a24';
    D.blob(ctx, [[-5, -1.2], [-1, -1.6], [10, -1.4], [13.5, -0.9], [13.5, 0.2], [3, 0.4], [2.4, 3.2], [0.8, 3.2], [0.6, 0.6], [-1.5, 0.6], [-5, 2]], m, OUT, 1);
    D.blob(ctx, [[-5.5, -1.2], [-1.6, -1.4], [-1.6, 0.8], [-5.5, 2.4]], w2, OUT, 0.8); D.blob(ctx, [[4, 0.3], [6, 0.3], [5.4, 3.6], [4, 3.6]], m, OUT, 0.8);
    D.line(ctx, [[-1, -1], [12.5, -0.8]], 'rgba(255,255,255,0.35)', 0.5); }
  else if (kind === 'claw') { for (let i = -1; i <= 1; i++) D.line(ctx, [[0, i * 1.2], [3.5, i * 1.8 - 0.5], [5, i * 2.2 + 0.6]], '#e8dcc0', 0.8); }
  else if (kind === 'knife') { D.blob(ctx, [[0, -0.6], [2, -0.6], [6.5, -0.2], [2, 0.8], [0, 0.6]], '#c8ccd2', OUT, 0.8); D.rr(ctx, -2, -0.8, 2.4, 1.6, 0.5, '#3a2a22', null); }
  ctx.restore();
}

// ---------- humanoid ----------
// cfg: skin, hair, hairStyle, top, top2, pants, boots, hat, hatCol, mask, pack, beard, scale, kind ('human'|'zombie'|'mutant'|'boss'), weapon
function human(ctx, c, dir, anim, f) {
  const p = f * TAU, k = c.kind || 'human';
  const walking = anim === 'walk', att = anim === 'attack' ? f : -1, sit = anim === 'sit';
  let bob = walking ? -Math.abs(Math.sin(p)) * 0.9 + 0.3 : (anim === 'idle' || sit ? Math.sin(p) * 0.35 : 0);
  if (k === 'zombie' && walking) bob = -Math.abs(Math.sin(p)) * 0.5;
  const sc = c.scale || 1;
  ctx.save(); ctx.scale(sc, sc);
  const skin = c.skin, top = c.top, pants = c.pants, boots = c.boots || '#2e2620';
  const hipY = sit ? -5 : -9, shY = (sit ? -14 : -18) + bob, headY = (sit ? -19.5 : -23.6) + bob;
  const lean = k === 'zombie' ? 1.2 : 0;
  const hunch = (k === 'mutant' || k === 'boss') ? 1 : 0;
  // --- side view ---
  if (dir === 'side') {
    const sw = walking ? Math.sin(p) : 0;
    const legA = sw * (k === 'zombie' ? 2.2 : 3.4), lift = (s) => walking ? Math.max(0, s) * 1.4 : 0;
    const farArmSw = walking ? -sw * 3 : 0;
    // far arm
    if (k !== 'boss') {
      let hand = [-farArmSw * 0.9 + 0.5 + lean * 3, shY + 7.2];
      if (k === 'zombie') hand = [6.5 + Math.sin(p * 0.5) * 0.6, shY + 2.5];
      capsule(ctx, [0.5, shY + 1], hand, 2.6, c.sleeve || top, 0.3); D.ell(ctx, hand[0], hand[1], 1.3, 1.3, shade(skin, -0.25), OUT, 0.8);
    }
    // legs
    if (sit) {
      capsule(ctx, [0, hipY], [5.5, hipY - 0.3], 3.4, pants, 0.25); capsule(ctx, [5.5, hipY], [5.8, -1], 3, pants, 0.25); D.rr(ctx, 4.3, -2.2, 4, 2.4, 1, shade(boots, -0.2), OUT, 0.9);
      capsule(ctx, [0.5, hipY + 0.6], [6.5, hipY + 0.3], 3.4, pants); capsule(ctx, [6.5, hipY + 0.5], [6.8, -0.6], 3, pants); D.rr(ctx, 5.4, -1.8, 4.2, 2.4, 1, boots, OUT, 0.9);
    } else {
      const legs = [[-legA, 0.25], [legA, 0]];
      for (const [fx, dk] of legs) { const ly = -lift(fx === legA ? Math.cos(p) : -Math.cos(p)); capsule(ctx, [0, hipY + bob * 0.5], [fx * 0.9, ly - 1.4], 3.3, pants, dk); D.rr(ctx, fx * 0.9 - 1.6, ly - 2.4, 4.2, 2.6, 1.1, dk ? shade(boots, -0.25) : boots, OUT, 0.9); }
    }
    // backpack
    if (c.pack) part(ctx, rrP(ctx, -6.4, shY + 0.5, 4, 8, 1.6), c.pack, -6.4, shY, 4, 8);
    // torso
    const tw = hunch ? 4.6 : 3.6;
    const torso = hunch ? [[-tw, shY + 1], [tw - 0.5, shY - 0.6], [tw + 1, shY + 4], [3.2, hipY + 0.5], [-3.6, hipY + 0.5]] : [[-tw + lean, shY], [tw + lean, shY], [3.2, hipY + 0.8], [-3.4, hipY + 0.8]];
    part(ctx, spoly(ctx, torso), top, -tw, shY, tw * 2, hipY - shY + 1, 1.1);
    if (c.top2) { D.line(ctx, [[2.2 + lean, shY + 1], [2.4, hipY]], c.top2, 0.8); }
    D.line(ctx, [[-3.2, hipY], [3.2, hipY]], c.belt || shade(pants, -0.4), 1.1, 'butt');
    if (k === 'mutant' || k === 'boss') for (let i = 0; i < 4; i++) D.ell(ctx, -tw + 0.4 + i * 0.3, shY + 1 + i * 2.2, 1, 0.8, shade(top, -0.15), OUT, 0.6);
    // head
    const hx = 0.8 + lean * 2 + (hunch ? 2.6 : 0), hy = headY + (hunch ? 4.2 : 0) + (k === 'zombie' ? 0.8 : 0);
    const hr = c.headR || 5;
    if (!c.hood) D.ell(ctx, hx - 1.5, hy + 0.3, 1.2, 1.5, shade(skin, -0.15), OUT, 0.8);
    part(ctx, ellP(ctx, hx, hy, hr - 0.3, hr), skin, hx - hr, hy - hr, hr * 2, hr * 2, 1.1, 0.25, 0.3);
    D.ell(ctx, hx + hr - 0.4, hy + 0.6, 1, 1.1, skin, OUT, 0.7); D.ell(ctx, hx + hr - 0.5, hy + 0.6, 0.9, 1, skin, null);
    hairSide(ctx, c, hx, hy, hr);
    const eyeC = c.eye || '#1a1210';
    D.ell(ctx, hx + 2.4, hy - 0.4, 0.55, 0.8, eyeC, null);
    if (c.glowEye) D.ell(ctx, hx + 2.4, hy - 0.4, 0.8, 0.8, c.glowEye, null);
    if (c.mask) { part(ctx, poly(ctx, [[hx - 1, hy + 0.9], [hx + hr + 0.4, hy + 0.6], [hx + hr - 0.2, hy + 3.6], [hx + 1, hy + 4.4], [hx - 1.4, hy + 3]]), c.mask, hx - 1, hy, hr, 4); }
    if (c.beard) D.sblob(ctx, [[hx - 0.5, hy + 1.6], [hx + 4, hy + 1.6], [hx + 3.4, hy + 4.2], [hx + 0.8, hy + 4.8]], c.beard, OUT, 0.7);
    if (k === 'zombie') { D.line(ctx, [[hx + 1.5, hy + 2.6], [hx + 3.6, hy + 2.4]], '#3a1a18', 0.7); D.ell(ctx, hx - 1, hy - 2, 0.9, 0.7, '#8a3a30', null); }
    hatSide(ctx, c, hx, hy, hr);
    // near arm (+ weapon)
    if (k !== 'boss') {
      let sh = [0.6 + lean * 1.5 + (hunch ? 1.5 : 0), shY + 1.2], hand = [farArmSw * 0.9 + 0.5 + lean * 3, shY + 7.4], wAng = 1.3;
      if (k === 'zombie') hand = [7.5 + Math.sin(p * 0.5 + 1) * 0.6, shY + 3.2];
      if (k === 'mutant') hand = [farArmSw * 0.6 + 3, shY + 10];
      if (att >= 0) { const ph = [[-3, shY - 4, -2.2], [1, shY - 6, -1.4], [9, shY + 3, 0.3], [6, shY + 6, 0.9]][Math.floor(att * 4) % 4]; hand = [ph[0], ph[1]]; wAng = ph[2];
        if (c.weapon === 'pistol' || c.weapon === 'rifle') { hand = [8, shY + 3.2 + (att > 0.5 && att < 0.75 ? -0.8 : 0)]; wAng = 0; }
        if (k === 'zombie' || k === 'mutant') { const z = [[3, shY + 1], [6, shY - 2], [10, shY + 4], [8, shY + 6]][Math.floor(att * 4) % 4]; hand = z; } }
      else if (c.weapon === 'pistol') { wAng = 1.2; } else if (c.weapon === 'rifle') { hand = [4, shY + 4.5]; wAng = -0.25; }
      const big = k === 'mutant' ? 4.2 : 2.7;
      capsule(ctx, sh, hand, big, c.sleeve || top);
      if (c.weapon && k === 'human') drawWeapon(ctx, c.weapon, hand[0], hand[1], wAng, 1);
      D.ell(ctx, hand[0], hand[1], big * 0.5 + 0.1, big * 0.5 + 0.1, skin, OUT, 0.8);
      if (k === 'mutant') drawWeapon(ctx, 'claw', hand[0] + 1, hand[1] + 0.5, att >= 0 ? 0.2 : 1.1, 1.2);
    } else bossSide(ctx, c, p, att, shY, hipY);
    ctx.restore(); return;
  }
  // --- front / back views ---
  const front = dir === 'down';
  const s1 = walking ? Math.sin(p) : 0;
  const liftL = walking ? Math.max(0, s1) * 1.7 : 0, liftR = walking ? Math.max(0, -s1) * 1.7 : 0;
  const zl = k === 'zombie' ? 0.6 : 1;
  const armsBehind = !front;
  const drawArms = (behind) => {
    if (k === 'boss') return;
    for (const sd of [-1, 1]) {
      const swing = walking ? s1 * sd * 1.3 : 0;
      let sh = [sd * (hunch ? 6 : 4.8), shY + 1.2], hand = [sd * (hunch ? 7.2 : 5.9), shY + 7.6 + swing * (front ? 1 : -1)];
      if (k === 'zombie') hand = [sd * 3.2, shY + (front ? 6 : 3)];
      if (k === 'mutant') hand = [sd * 7.8 + (sd > 0 ? 1 : 0), shY + 10 + swing];
      let wAng = front ? 1.9 : -1.9;
      if (att >= 0 && sd === 1) {
        const ph = front ? [[7, shY - 6], [5, shY - 7], [2.5, shY + 9], [5, shY + 7]] : [[6, shY - 2], [4, shY - 7], [2, shY - 4], [5, shY + 2]];
        hand = ph[Math.floor(att * 4) % 4]; wAng = front ? [-1.2, -1.6, 1.8, 1.4][Math.floor(att * 4) % 4] : [-1.4, -1.8, -2.4, -1.6][Math.floor(att * 4) % 4];
        if (c.weapon === 'pistol' || c.weapon === 'rifle') { hand = [2.2, shY + (front ? 7.5 : 1)]; wAng = front ? Math.PI / 2 : -Math.PI / 2; }
        if (k !== 'human') hand = front ? [[4, shY + 2], [5, shY - 3], [2.5, shY + 8], [4, shY + 6]][Math.floor(att * 4) % 4] : [[4, shY], [4, shY - 6], [2, shY - 4], [4, shY]][Math.floor(att * 4) % 4];
      } else if (sd === 1 && c.weapon === 'rifle' && k === 'human') { hand = [3, shY + 6]; wAng = front ? 2.6 : -2.6; }
      const big = k === 'mutant' ? (sd > 0 ? 4.6 : 3.4) : 2.7;
      const isBehind = (k === 'zombie' && !front) ? true : false;
      if (behind !== isBehind) continue;
      capsule(ctx, sh, hand, big, c.sleeve || top, front ? 0 : 0.1);
      if (sd === 1 && c.weapon && k === 'human' && (att >= 0 || c.weapon !== 'none')) drawWeapon(ctx, c.weapon, hand[0], hand[1], wAng, 1);
      D.ell(ctx, hand[0], hand[1], big * 0.5 + 0.1, big * 0.5 + 0.1, skin, OUT, 0.8);
      if (k === 'mutant' && sd > 0) drawWeapon(ctx, 'claw', hand[0], hand[1] + 1, 1.6, 1.3);
    }
  };
  if (sit) {
    if (front) { for (const sd of [-1, 1]) { capsule(ctx, [sd * 2.3, hipY], [sd * 2.8, hipY + 2.5], 3.5, pants); capsule(ctx, [sd * 2.8, hipY + 2.5], [sd * 2.8, -0.6], 3.1, pants); D.rr(ctx, sd * 2.8 - 2, -2, 4, 2.6, 1.1, boots, OUT, 0.9); } }
    else { for (const sd of [-1, 1]) capsule(ctx, [sd * 2.3, hipY - 1], [sd * 2.6, hipY + 1], 3.5, pants, 0.15); }
  } else {
    for (const [sd, lift] of [[-1, liftL], [1, liftR]]) {
      const lx = sd * (hunch ? 2.8 : 2.2) * zl + (k === 'zombie' ? sd * 0.4 : 0);
      capsule(ctx, [lx, hipY + bob * 0.4], [lx, -lift - 1.4], 3.4, pants, front ? 0 : 0.12);
      D.rr(ctx, lx - 2, -2.8 - lift, 4, 3, 1.2, boots, OUT, 0.9);
      D.line(ctx, [[lx - 1.2, -2.2 - lift], [lx + 1, -2.2 - lift]], 'rgba(255,240,220,0.18)', 0.5);
    }
  }
  if (armsBehind) drawArms(true);
  if (!front && c.pack) { /* drawn after torso */ }
  if (front && c.pack) { D.rr(ctx, -5.6, shY + 0.6, 1.2, 6, 0.5, shade(c.pack, -0.2), OUT, 0.6); D.rr(ctx, 4.4, shY + 0.6, 1.2, 6, 0.5, shade(c.pack, -0.2), OUT, 0.6); }
  // torso
  const tw = hunch ? 6.4 : 5;
  const torso = hunch ? [[-tw, shY + 0.5], [-2, shY - 1.5], [2, shY - 1.5], [tw, shY + 0.5], [4.8, hipY + 0.8], [-4.8, hipY + 0.8]] : [[-tw, shY + 0.2], [-3.4, shY - 0.6], [3.4, shY - 0.6], [tw, shY + 0.2], [4.4, hipY + 0.9], [-4.4, hipY + 0.9]];
  part(ctx, spoly(ctx, torso), top, -tw, shY - 1, tw * 2, hipY - shY + 2, 1.1);
  if (front) {
    if (c.top2) { D.line(ctx, [[0, shY + 0.5], [0, hipY]], c.top2, 0.9); D.line(ctx, [[-2.6, shY - 0.2], [0, shY + 2.2], [2.6, shY - 0.2]], shade(top, -0.3), 0.8); }
    if (c.vest) { part(ctx, spoly(ctx, [[-4.6, shY + 1], [-1.2, shY + 0.3], [-1.6, hipY - 0.4], [-4.2, hipY - 0.4]]), c.vest, -5, shY, 4, 9); part(ctx, spoly(ctx, [[4.6, shY + 1], [1.2, shY + 0.3], [1.6, hipY - 0.4], [4.2, hipY - 0.4]]), c.vest, 1, shY, 4, 9); }
    if (c.plaid) { for (let i = -2; i <= 2; i++) D.line(ctx, [[i * 2, shY], [i * 2, hipY]], rgba(c.plaid, 0.5), 0.5); for (let j = 1; j < 4; j++) D.line(ctx, [[-4.6, shY + j * 2.4], [4.6, shY + j * 2.4]], rgba(c.plaid, 0.5), 0.5); }
    if (c.strap) D.line(ctx, [[-4, shY + 0.4], [3.6, hipY - 0.6]], c.strap, 1);
    if (k === 'zombie') { D.line(ctx, [[-2, hipY - 1], [-1, hipY - 3], [0.5, hipY - 1.2]], '#2a2420', 0.6); D.ell(ctx, 2.2, shY + 3, 1.2, 0.9, '#6a2a26', null); }
    if (k === 'mutant' || k === 'boss') { D.ell(ctx, -2, shY + 3, 1.3, 1, shade(top, 0.15), OUT, 0.6); D.ell(ctx, 2.5, shY + 5.5, 1, 0.8, c.glowSpot || shade(top, 0.15), OUT, 0.6); D.line(ctx, [[-3, shY + 6.5], [-1, shY + 7], [1, shY + 6.5]], shade(top, -0.35), 0.6); }
  } else if (c.pack) { part(ctx, rrP(ctx, -4.2, shY + 0.4, 8.4, 8.6, 2), c.pack, -4.2, shY, 8.4, 9); D.rr(ctx, -3, shY + 4.8, 6, 3, 1, shade(c.pack, -0.12), OUT, 0.7); D.line(ctx, [[-2.6, shY + 2.4], [2.6, shY + 2.4]], shade(c.pack, -0.35), 0.6); }
  D.line(ctx, [[-4.3, hipY], [4.3, hipY]], c.belt || shade(pants, -0.4), 1.1, 'butt');
  if (front && !armsBehind) drawArms(true);
  // head
  const hy = headY + (hunch ? 4.4 : 0) + (k === 'zombie' ? 0.6 : 0), hx = 0, hr = c.headR || 5;
  if (!c.hood) { D.ell(ctx, -hr + 0.1, hy + 0.4, 1.2, 1.5, shade(skin, -0.12), OUT, 0.8); D.ell(ctx, hr - 0.1, hy + 0.4, 1.2, 1.5, shade(skin, -0.12), OUT, 0.8); }
  part(ctx, ellP(ctx, hx, hy, hr, hr + 0.1), skin, -hr, hy - hr, hr * 2, hr * 2, 1.1, 0.25, 0.28);
  if (front) {
    const eyeC = c.eye || '#1a1210', ey = hy + 0.4;
    for (const sd of [-1, 1]) { D.ell(ctx, sd * 1.9, ey, 0.6, 0.85, eyeC, null); if (!c.glowEye) D.ell(ctx, sd * 1.9 - 0.2, ey - 0.35, 0.22, 0.22, 'rgba(255,255,255,0.7)', null); else D.ell(ctx, sd * 1.9, ey, 0.85, 0.85, c.glowEye, null); }
    if (k === 'human' && !c.mask && !c.beard) D.ell(ctx, 0, hy + 2.7, 0.7, 0.3, shade(skin, -0.35), null);
    if (k === 'human') for (const sd of [-1, 1]) D.ell(ctx, sd * 3, hy + 1.8, 0.9, 0.5, 'rgba(220,90,80,0.18)', null);
    if (k === 'zombie') { D.line(ctx, [[-1.6, hy + 3], [1.6, hy + 2.8]], '#3a1a18', 0.8); D.ell(ctx, -2.6, hy - 2.2, 1, 0.8, '#7a3530', null); }
    if (c.mask) part(ctx, poly(ctx, [[-hr + 0.2, hy + 1.2], [hr - 0.2, hy + 1.2], [hr - 0.8, hy + 3.8], [0, hy + 5.2], [-hr + 0.8, hy + 3.8]]), c.mask, -hr, hy + 1, hr * 2, 4);
    if (c.beard) D.sblob(ctx, [[-3.6, hy + 1.6], [3.6, hy + 1.6], [2.6, hy + 4.6], [0, hy + 5.6], [-2.6, hy + 4.6]], c.beard, OUT, 0.7);
  }
  hairFB(ctx, c, front, hy, hr);
  hatFB(ctx, c, front, hy, hr);
  if (!armsBehind) drawArms(false); else drawArms(false);
  if (k === 'boss') bossFront(ctx, c, front, p, att, shY, hipY);
  ctx.restore();
}
function hairFB(ctx, c, front, hy, hr) {
  const h = c.hair; if (!h || c.hood || c.hairStyle === 'bald') return;
  if (front) {
    if (c.hairStyle === 'long') { part(ctx, spoly(ctx, [[-hr - 0.5, hy + 4.5], [-hr - 0.3, hy - 2], [0, hy - hr - 1], [hr + 0.3, hy - 2], [hr + 0.5, hy + 4.5], [hr - 1.2, hy + 1], [hr - 2, hy - 2.6], [-1, hy - 2.2], [-hr + 1.4, hy - 1.6], [-hr + 1.2, hy + 1]]), h, -hr, hy - hr, hr * 2, hr + 4); }
    else part(ctx, spoly(ctx, [[-hr - 0.2, hy + 0.5], [-hr + 0.2, hy - 3.2], [0, hy - hr - 0.9], [hr - 0.2, hy - 3.2], [hr + 0.2, hy + 0.5], [hr - 1.3, hy - 1.6], [1, hy - 2.4], [-1.6, hy - 1.8], [-hr + 1.3, hy - 1.2]]), h, -hr, hy - hr, hr * 2, hr);
  } else {
    part(ctx, spoly(ctx, [[-hr - 0.3, hy + (c.hairStyle === 'long' ? 5 : 1.6)], [-hr - 0.2, hy - 2.6], [0, hy - hr - 0.9], [hr + 0.2, hy - 2.6], [hr + 0.3, hy + (c.hairStyle === 'long' ? 5 : 1.6)], [0, hy + (c.hairStyle === 'long' ? 6 : 3)]]), h, -hr, hy - hr, hr * 2, hr * 2);
    D.line(ctx, [[-1.5, hy - 3], [-0.6, hy + 1.5]], shade(h, -0.3), 0.5); D.line(ctx, [[1.5, hy - 3], [1, hy + 1]], shade(h, -0.3), 0.5);
  }
}
function hatFB(ctx, c, front, hy, hr) {
  const col = c.hatCol;
  if (c.hood) { part(ctx, spoly(ctx, front ? [[-hr - 1, hy + 3.5], [-hr - 0.8, hy - 2.6], [0, hy - hr - 1.6], [hr + 0.8, hy - 2.6], [hr + 1, hy + 3.5], [hr - 1, hy + 1.2], [hr - 1.4, hy - 2.4], [0, hy - 3.4], [-hr + 1.4, hy - 2.4], [-hr + 1, hy + 1.2]] : [[-hr - 1, hy + 3.8], [-hr - 0.8, hy - 2.6], [0, hy - hr - 1.6], [hr + 0.8, hy - 2.6], [hr + 1, hy + 3.8], [0, hy + 4.6]]), c.hood, -hr, hy - hr, hr * 2, hr * 2); return; }
  if (c.hat === 'cap') { part(ctx, spoly(ctx, [[-hr - 0.2, hy - 0.8], [-hr + 0.4, hy - 3.8], [0, hy - hr - 1], [hr - 0.4, hy - 3.8], [hr + 0.2, hy - 0.8]]), col, -hr, hy - hr - 1, hr * 2, hr); if (front) D.sblob(ctx, [[-hr + 0.4, hy - 1.3], [hr - 0.4, hy - 1.3], [hr - 1.2, hy + 0.4], [-hr + 1.2, hy + 0.4]], shade(col, -0.25), OUT, 0.8); }
  if (c.hat === 'beanie') { part(ctx, spoly(ctx, [[-hr - 0.3, hy - 0.6], [-hr + 0.2, hy - 4], [0, hy - hr - 1.4], [hr - 0.2, hy - 4], [hr + 0.3, hy - 0.6]]), col, -hr, hy - hr - 1, hr * 2, hr); D.rr(ctx, -hr - 0.3, hy - 1.8, hr * 2 + 0.6, 1.8, 0.8, shade(col, -0.15), OUT, 0.8); }
  if (c.hat === 'wide') { D.ell(ctx, 0, hy - 2.2, hr + 3.2, 2.6, shade(col, -0.1), OUT, 1); part(ctx, spoly(ctx, [[-hr + 0.6, hy - 2], [-hr + 1.2, hy - 5.6], [0, hy - 6.8], [hr - 1.2, hy - 5.6], [hr - 0.6, hy - 2]]), col, -hr, hy - 7, hr * 2, 5); D.line(ctx, [[-hr + 0.8, hy - 2.8], [hr - 0.8, hy - 2.8]], '#6a3a20', 0.9); }
  if (c.hat === 'bandana') { part(ctx, spoly(ctx, [[-hr - 0.2, hy - 1], [-hr + 0.4, hy - 3.8], [0, hy - hr - 0.8], [hr - 0.4, hy - 3.8], [hr + 0.2, hy - 1]]), col, -hr, hy - hr, hr * 2, hr); if (!front) D.line(ctx, [[0.5, hy - 1], [1.6, hy + 2.5]], col, 1); }
}
function hairSide(ctx, c, hx, hy, hr) {
  if (c.hood || c.hairStyle === 'bald' || !c.hair) return;
  const long = c.hairStyle === 'long';
  part(ctx, spoly(ctx, [[hx - hr - 0.3, hy + (long ? 5 : 1.5)], [hx - hr, hy - 2.6], [hx - 1, hy - hr - 0.9], [hx + 2.6, hy - hr - 0.4], [hx + hr + 0.2, hy - 2], [hx + 2.2, hy - 2.4], [hx + 0.4, hy - 1.2], [hx - 1.4, hy + 0.4], [hx - 2.2, hy + (long ? 5.4 : 2.4)]]), c.hair, hx - hr, hy - hr, hr * 2, hr * 2);
}
function hatSide(ctx, c, hx, hy, hr) {
  const col = c.hatCol;
  if (c.hood) { part(ctx, spoly(ctx, [[hx - hr - 1, hy + 4], [hx - hr - 0.8, hy - 2.6], [hx - 0.5, hy - hr - 1.6], [hx + 3, hy - hr - 1], [hx + hr + 0.4, hy - 2.4], [hx + 2.2, hy - 2.6], [hx + 1, hy + 1], [hx + 0.6, hy + 4.4]]), c.hood, hx - hr, hy - hr, hr * 2, hr * 2); return; }
  if (c.hat === 'cap') { part(ctx, spoly(ctx, [[hx - hr - 0.2, hy - 0.6], [hx - hr + 0.4, hy - 3.8], [hx, hy - hr - 1], [hx + hr - 0.6, hy - 3.6], [hx + hr, hy - 1.2]]), col, hx - hr, hy - hr, hr * 2, hr); D.sblob(ctx, [[hx + 2, hy - 1.6], [hx + hr + 3.2, hy - 1.4], [hx + hr + 3, hy - 0.4], [hx + 2, hy - 0.4]], shade(col, -0.25), OUT, 0.8); }
  if (c.hat === 'beanie') { part(ctx, spoly(ctx, [[hx - hr - 0.3, hy - 0.4], [hx - hr + 0.2, hy - 4], [hx, hy - hr - 1.4], [hx + hr - 0.2, hy - 4], [hx + hr + 0.3, hy - 0.6]]), col, hx - hr, hy - hr - 1, hr * 2, hr); D.rr(ctx, hx - hr - 0.3, hy - 1.8, hr * 2 + 0.6, 1.8, 0.8, shade(col, -0.15), OUT, 0.8); }
  if (c.hat === 'wide') { D.ell(ctx, hx, hy - 2.2, hr + 3.4, 1.6, shade(col, -0.1), OUT, 1); part(ctx, spoly(ctx, [[hx - hr + 0.6, hy - 2], [hx - hr + 1.2, hy - 5.6], [hx, hy - 6.8], [hx + hr - 1.2, hy - 5.6], [hx + hr - 0.6, hy - 2]]), col, hx - hr, hy - 7, hr * 2, 5); D.line(ctx, [[hx - hr + 0.8, hy - 2.8], [hx + hr - 0.8, hy - 2.8]], '#6a3a20', 0.9); }
  if (c.hat === 'bandana') { part(ctx, spoly(ctx, [[hx - hr - 0.2, hy - 0.8], [hx - hr + 0.4, hy - 3.8], [hx, hy - hr - 0.8], [hx + hr - 0.4, hy - 3.6], [hx + hr, hy - 1]]), col, hx - hr, hy - hr, hr * 2, hr); D.line(ctx, [[hx - hr, hy - 1.4], [hx - hr - 2.4, hy + 1.6]], col, 1.2); }
}
// boss: huge club-arm + bone spikes, drawn on top of humanoid body
function bossFront(ctx, c, front, p, att, shY, hipY) {
  if (front) for (let i = -2; i <= 2; i++) { D.blob(ctx, [[i * 2.6 - 1, shY - 0.5], [i * 3.2, shY - 4.5 - Math.abs(i) * -0.4 - (2 - Math.abs(i))], [i * 2.6 + 1, shY - 0.5]], '#e8dcc0', OUT, 0.7); }
  else for (let i = -2; i <= 2; i++) D.blob(ctx, [[i * 2.6 - 1.2, shY + 1], [i * 3.3, shY - 4 - (2 - Math.abs(i))], [i * 2.6 + 1.2, shY + 1]], '#e8dcc0', OUT, 0.7);
  const a = att >= 0 ? Math.floor(att * 4) % 4 : -1, sw = Math.sin(p) * 1.2;
  const club = a < 0 ? [9.5, shY + 11 + sw] : [[11, shY - 4], [9, shY - 9], [6, shY + 13], [9, shY + 10]][a];
  capsule(ctx, [6.6, shY + 1.5], club, 5.4, c.top);
  part(ctx, ellP(ctx, club[0], club[1] + 1.5, 4.2, 4.6), shade(c.top, -0.05), club[0] - 4, club[1] - 3, 8, 9);
  for (let i = 0; i < 3; i++) D.ell(ctx, club[0] - 1.5 + i * 1.6, club[1] + 2 + (i % 2), 0.9, 0.9, c.glowSpot, null);
  capsule(ctx, [-6.4, shY + 1.5], [-7.6, shY + 9 - sw], 3.2, c.top);
  for (let i = 0; i < 3; i++) D.line(ctx, [[-7.6 - 1 + i, shY + 10 - sw], [-7.9 - 1.5 + i * 1.6, shY + 12.4 - sw]], '#e8dcc0', 0.7);
}
function bossSide(ctx, c, p, att, shY, hipY) {
  for (let i = 0; i < 5; i++) D.blob(ctx, [[-5 + i * 1.6, shY + 1.5 - i * 0.6], [-7.5 + i * 1.6, shY - 3 - i * 0.6], [-3.6 + i * 1.6, shY + 0.6 - i * 0.6]], '#e8dcc0', OUT, 0.7);
  const a = att >= 0 ? Math.floor(att * 4) % 4 : -1, sw = Math.sin(p) * 1.5;
  const club = a < 0 ? [4 + sw, shY + 12] : [[-4, shY - 6], [2, shY - 9], [13, shY + 9], [10, shY + 11]][a];
  capsule(ctx, [2, shY + 2], club, 5.4, c.top);
  part(ctx, ellP(ctx, club[0], club[1] + 1.5, 4.4, 4.6), shade(c.top, -0.05), club[0] - 4, club[1] - 3, 8, 9);
  for (let i = 0; i < 3; i++) D.ell(ctx, club[0] - 1.5 + i * 1.6, club[1] + 2 + (i % 2), 0.9, 0.9, c.glowSpot, null);
}

// ---------- quadruped (side view, facing right) ----------
// q: L body length, H body height, leg, head, snout, col, belly, dark, ear ('pointy'|'round'|'cow'|'none'), tail ('bushy'|'thin'|'stub'|'tiger'|'cow'), stripes, tusks, horns, patches, mane, ribs, spikes, eyes, glowEye
function quad(ctx, q, anim, f) {
  const p = f * TAU, walk = anim === 'walk', att = anim === 'attack' ? Math.floor(f * 4) % 4 : -1, idle = anim === 'idle', sit = anim === 'sit';
  const L = q.L, H = q.H, leg = q.leg;
  let bob = walk ? Math.abs(Math.sin(p)) * -0.7 : idle ? Math.sin(p) * 0.3 : 0;
  let lunge = att < 0 ? 0 : [-1.5, -2.5, 3.5, 1.5][att];
  let rear = q.rears && att >= 0 ? [0.15, 0.45, 0.35, 0.1][att] : 0;
  ctx.save(); ctx.scale(q.scale || 1, q.scale || 1);
  const by = -leg - H / 2 + bob; // body centre y
  ctx.translate(lunge, 0);
  if (rear) { ctx.translate(-L * 0.42, -1); ctx.rotate(-rear); ctx.translate(L * 0.42, 1); }
  const hipX = -L * 0.36, shX = L * 0.34;
  // legs: phases (far-front, far-back, near-front, near-back)
  const legAng = (ph) => walk ? Math.sin(p + ph) * 0.55 : (att >= 0 ? [0.3, 0.5, -0.6, -0.2][att] * (ph < 1 ? 1 : 0.4) : 0);
  const drawLeg = (x, ph, far, front) => {
    const a = sit && !front ? 1.3 : legAng(ph);
    const col = far ? shade(q.leg2 || q.col, -0.32) : (q.leg2 || q.col);
    const top = [x + (far ? 0.6 : 0), by + H * 0.12], len = (-top[1] - 0.6) / 0.97;
    const kb = (front ? -0.32 : 0.4) * (walk ? 1 + Math.cos(p + ph) * 0.6 : 0.8);
    const knee = [top[0] + Math.sin(a) * len * 0.52, top[1] + Math.cos(a) * len * 0.52];
    const lift = walk ? Math.max(0, Math.cos(p + ph)) * 1.4 : 0;
    const foot = [knee[0] + Math.sin(a + kb) * len * 0.5, Math.min(-0.6 - lift, knee[1] + Math.cos(a + kb) * len * 0.5)];
    const w = q.legW || 2.6;
    // single outline pass, then fills -> joint reads as one continuous limb
    D.line(ctx, [top, knee, foot], OUT, w + 1.3); D.line(ctx, [top, knee], OUT, w * 1.7 + 1.2);
    D.line(ctx, [top, knee], col, w * 1.7); D.line(ctx, [knee, foot], col, w);
    D.line(ctx, [[top[0] - w * 0.4, top[1]], [knee[0] - w * 0.3, knee[1]]], rgba('#fff4dc', far ? 0.04 : 0.12), w * 0.5);
    D.ell(ctx, foot[0] + 0.5, foot[1], w * 0.62, w * 0.42, q.hoof || shade(col, -0.45), OUT, 0.7);
  };
  drawLeg(shX, 0, true, true); drawLeg(hipX, Math.PI, true, false);
  drawLeg(shX - 0.5, Math.PI, false, true); drawLeg(hipX - 0.5, 0, false, false);
  // tail
  const tw = Math.sin(p * (walk ? 1 : 0.5)) * 0.25;
  ctx.save(); ctx.translate(-L / 2 + 0.5, by - H * 0.2); ctx.rotate(tw + (q.tailRaise || 0));
  if (q.tail === 'bushy') part(ctx, spoly(ctx, [[0, -1], [-4, 0], [-8.5, 3], [-9.5, 5.5], [-7, 5.4], [-3, 3], [0, 1.5]]), q.col, -9, -1, 9, 7);
  else if (q.tail === 'tiger') { capsule(ctx, [0, 0], [-6, 3], 1.8, q.col); capsule(ctx, [-6, 3], [-9, 0.5], 1.6, q.col); D.line(ctx, [[-3, 0.6], [-3.4, 2.6]], '#1a1210', 0.7); D.line(ctx, [[-6.5, 1.8], [-7, 3.6]], '#1a1210', 0.7); D.ell(ctx, -9, 0.4, 1, 1, '#1a1210', null); }
  else if (q.tail === 'cow') { D.line(ctx, [[0, 0], [-2, 5], [-2.2, 8]], OUT, 1.5); D.line(ctx, [[0, 0], [-2, 5], [-2.2, 8]], q.col, 0.8); D.ell(ctx, -2.2, 8.5, 0.9, 1.3, '#2a2420', OUT, 0.5); }
  else if (q.tail === 'thin') { D.line(ctx, [[0, 0], [-4, -1.5], [-7, -4]], OUT, 2.4); D.line(ctx, [[0, 0], [-4, -1.5], [-7, -4]], q.col, 1.4); }
  else if (q.tail === 'stub') { D.line(ctx, [[0, 0], [-2, 1.5], [-2.5, 3.5]], OUT, 1.6); D.line(ctx, [[0, 0], [-2, 1.5], [-2.5, 3.5]], q.col, 0.8); D.ell(ctx, -2.6, 3.8, 0.8, 0.8, shade(q.col, -0.4), null); }
  else if (q.tail === 'spike') { D.blob(ctx, [[0, -1], [-7, 1], [-11, 0], [-7, 2.5], [0, 1.6]], q.col, OUT, 1); }
  ctx.restore();
  // body
  const bodyPts = q.bodyPts ? q.bodyPts(L, H, by) : [[-L / 2, by - H * 0.15], [-L * 0.35, by - H / 2], [L * 0.2, by - H / 2 - 0.4], [L / 2, by - H * 0.3], [L / 2 + 0.5, by + H * 0.2], [L * 0.25, by + H / 2], [-L * 0.3, by + H / 2], [-L / 2 - 0.4, by + H * 0.2]];
  part(ctx, spoly(ctx, bodyPts), q.col, -L / 2, by - H / 2, L, H, 1.2, 0.22, 0.4);
  if (q.belly) { ctx.save(); spoly(ctx, bodyPts)(); ctx.clip(); D.ell(ctx, 0, by + H * 0.5, L * 0.42, H * 0.3, q.belly, null); ctx.restore(); }
  if (q.patches) { ctx.save(); spoly(ctx, bodyPts)(); ctx.clip(); for (const [px, py, r] of q.patches) D.sblob(ctx, [[px - r, py + by], [px, py + by - r * 0.8], [px + r * 1.2, py + by - r * 0.2], [px + r * 0.5, py + by + r * 0.9], [px - r * 0.6, py + by + r * 0.6]], '#221c1c', null); ctx.restore(); }
  if (q.stripes) { ctx.save(); spoly(ctx, bodyPts)(); ctx.clip(); for (let i = 0; i < 7; i++) { const sx = -L / 2 + 2 + i * L / 7.5; D.line(ctx, [[sx, by - H / 2], [sx + 1.2, by - H * 0.1], [sx - 0.3, by + H * 0.15]], '#1c1410', 1); } ctx.restore(); }
  if (q.ribs) { for (let i = 0; i < 4; i++) D.line(ctx, [[-1 + i * 2, by - H * 0.25], [-0.2 + i * 2, by + H * 0.3]], 'rgba(30,10,10,0.55)', 0.7); D.line(ctx, [[-2, by - H * 0.2], [6, by - H * 0.2]], 'rgba(255,220,210,0.25)', 0.6); }
  if (q.mane) part(ctx, spoly(ctx, [[-L * 0.3, by - H / 2 - 0.2], [-L * 0.1, by - H / 2 - 2], [L * 0.2, by - H / 2 - 2.6], [L * 0.38, by - H / 2 - 1], [L * 0.38, by - H * 0.15], [L * 0.1, by - H / 2 + 1]]), q.mane, -L * 0.3, by - H / 2 - 3, L * 0.7, 4);
  if (q.spikes) for (let i = 0; i < 6; i++) { const sx = -L * 0.35 + i * L * 0.13; D.blob(ctx, [[sx - 0.8, by - H / 2 + 0.6], [sx + 0.6, by - H / 2 - 3 - (i % 2) * 1.2], [sx + 1.2, by - H / 2 + 0.6]], q.spikes, OUT, 0.6); }
  if (q.bristle) for (let i = 0; i < 9; i++) { const sx = -L * 0.3 + i * L * 0.08; D.line(ctx, [[sx, by - H / 2 + 0.3], [sx - 0.5, by - H / 2 - 1.6]], q.bristle, 0.7); }
  if (q.pustules) for (const [px, py] of q.pustules) { D.ell(ctx, px, by + py, 1, 1, q.glowSpot, OUT, 0.5); }
  // head
  const hd = q.head, hxBase = L / 2 + hd * 0.35, hyBase = by - H * 0.35 + (q.headDrop || 0);
  const nod = walk ? Math.sin(p * 2) * 0.4 : idle ? Math.sin(p) * 0.3 : 0;
  const ha = att >= 0 ? [0.1, -0.15, 0.25, 0.1][att] : 0;
  ctx.save(); ctx.translate(hxBase, hyBase + nod); ctx.rotate(ha);
  if (q.ear === 'pointy' || q.ear === 'round' || q.ear === 'cow') {
    const ep = q.ear === 'pointy' ? [[-hd * 0.5, -hd * 0.5], [-hd * 0.25, -hd * 1.25], [0.2, -hd * 0.55]] : null;
    if (ep) { D.blob(ctx, ep.map(([x, y]) => [x - 1.3, y + 0.2]), shade(q.col, -0.3), OUT, 0.8); D.blob(ctx, ep, q.col, OUT, 0.8); D.blob(ctx, [[ep[0][0] + 0.5, ep[0][1] - 0.2], [ep[1][0] + 0.1, ep[1][1] + 1], [ep[2][0] - 0.5, ep[2][1] - 0.2]], '#3a2a2a', null); }
    else if (q.ear === 'round') { D.ell(ctx, -hd * 0.45, -hd * 0.62, hd * 0.26, hd * 0.26, shade(q.col, -0.1), OUT, 0.8); D.ell(ctx, -hd * 0.45, -hd * 0.62, hd * 0.12, hd * 0.12, '#3a2420', null); }
    else { D.ell(ctx, -hd * 0.62, -hd * 0.2, hd * 0.4, hd * 0.18, q.col, OUT, 0.8, -0.4); }
  }
  if (q.horns) { D.line(ctx, [[-hd * 0.3, -hd * 0.45], [-hd * 0.1, -hd * 0.95], [hd * 0.2, -hd * 1.05]], OUT, 1.8); D.line(ctx, [[-hd * 0.3, -hd * 0.45], [-hd * 0.1, -hd * 0.95], [hd * 0.2, -hd * 1.05]], '#e8dcb8', 1); }
  const sn = q.snout, jawOpen = att === 2 || att === 1 ? 1 : 0;
  // jaw
  if (jawOpen) { part(ctx, spoly(ctx, [[-hd * 0.2, hd * 0.15], [sn * 0.9, hd * 0.35], [sn * 0.85, hd * 0.65], [-hd * 0.2, hd * 0.5]]), shade(q.col, -0.1), -hd * 0.2, 0, sn, hd * 0.7); D.ell(ctx, sn * 0.45, hd * 0.25, sn * 0.4, hd * 0.12, '#6a1a1a', null); for (let i = 0; i < 3; i++) D.blob(ctx, [[sn * 0.2 + i * sn * 0.22, hd * 0.1], [sn * 0.3 + i * sn * 0.22, hd * 0.32], [sn * 0.38 + i * sn * 0.22, hd * 0.1]], '#f0e8d8', null); }
  const headPts = q.headPts ? q.headPts(hd, sn) : [[-hd * 0.55, 0], [-hd * 0.35, -hd * 0.55], [hd * 0.2, -hd * 0.55], [sn * 0.6, -hd * 0.25], [sn, -hd * 0.05], [sn, hd * 0.2], [sn * 0.5, hd * 0.3 - jawOpen * 1], [-hd * 0.2, hd * 0.5], [-hd * 0.55, hd * 0.35]];
  part(ctx, spoly(ctx, headPts), q.headCol || q.col, -hd * 0.55, -hd * 0.6, hd + sn, hd * 1.1, 1.1, 0.25, 0.35);
  if (q.muzzle) D.sblob(ctx, [[sn * 0.45, -hd * 0.2], [sn * 1.02, -hd * 0.05], [sn * 1.02, hd * 0.22], [sn * 0.45, hd * 0.28]], q.muzzle, null);
  D.ell(ctx, sn - 0.2, -hd * 0.03, 0.9, 0.7, '#1a1210', null);
  if (q.tusks) { D.blob(ctx, [[sn * 0.7, hd * 0.15], [sn * 0.95, -hd * 0.35], [sn * 0.85, hd * 0.2]], '#f0e8d0', OUT, 0.6); }
  if (q.stripes) { D.line(ctx, [[-hd * 0.3, -hd * 0.5], [-hd * 0.1, -hd * 0.15]], '#1c1410', 0.8); D.line(ctx, [[0.2, -hd * 0.55], [0.4, -hd * 0.3]], '#1c1410', 0.7); }
  const eyes = q.eyes || 1;
  for (let i = 0; i < eyes; i++) { const ex = hd * 0.05 + i * 1.6, ey = -hd * 0.22 - (i % 2) * 0.9; if (q.glowEye) { D.ell(ctx, ex, ey, 0.8, 0.7, q.glowEye, null); } else { D.ell(ctx, ex, ey, 0.7, 0.75, '#120c0a', null); D.ell(ctx, ex - 0.2, ey - 0.3, 0.22, 0.22, 'rgba(255,255,255,0.7)', null); } }
  ctx.restore();
  ctx.restore();
}

// ---------- character catalogue ----------
const CHARS = {
  player:   { type: 'h', name: ['Выживший (игрок)', 'Survivor (player)'], c: { skin: '#e8b48c', hair: '#4a3020', top: '#4f6a3a', top2: '#2a3a20', sleeve: '#4f6a3a', pants: '#3b3f4a', boots: '#3a2a20', pack: '#7a5a34', hat: 'cap', hatCol: '#5a4a32', strap: '#7a5a34', weapon: 'bat' } },
  civilian: { type: 'h', name: ['Гражданский (задания)', 'Civilian (quests)'], c: { skin: '#f0c4a0', hair: '#a86a3a', hairStyle: 'long', top: '#8a3a32', plaid: '#2a1a1a', sleeve: '#8a3a32', pants: '#4a5a70', boots: '#5a3a26', hat: 'none' } },
  trader:   { type: 'h', name: ['Торговец', 'Trader'], c: { skin: '#d8a07a', hair: '#7a7470', beard: '#8a847e', top: '#6a5038', vest: '#3a4a3a', sleeve: '#6a5038', pants: '#3a3430', boots: '#2a2220', hat: 'wide', hatCol: '#5a4028', pack: '#8a6a40' } },
  bandit:   { type: 'h', name: ['Бандит', 'Bandit'], c: { skin: '#d8a888', hair: '#1a1410', top: '#2e3034', hood: '#2a2c30', sleeve: '#2e3034', pants: '#2a2a2e', boots: '#1a1614', mask: '#9a2a24', weapon: 'pistol', eye: '#1a1210' } },
  survivorA:{ type: 'h', hidden: true, name: ['Выживший', 'Survivor'], c: { skin: '#c48a64', hair: '#2a1a12', top: '#3a5a7a', top2: '#26384a', sleeve: '#3a5a7a', pants: '#4a4036', hat: 'beanie', hatCol: '#a8743a' } },
  survivorB:{ type: 'h', hidden: true, name: ['Выжившая', 'Survivor'], c: { skin: '#f0caa8', hair: '#d8b070', hairStyle: 'long', top: '#7a6a4a', sleeve: '#7a6a4a', pants: '#3a3a44', hat: 'none' } },
  zombie:   { type: 'h', name: ['Зомби', 'Zombie'], c: { kind: 'zombie', skin: '#8fa07a', hair: '#3a3a2a', top: '#5a5a6a', sleeve: '#5a5a6a', pants: '#3a3a40', boots: '#2a2622', eye: '#f0f0c0', glowEye: '#e8f0a0' } },
  mutant:   { type: 'h', name: ['Мутант двуногий', 'Mutant (biped)'], c: { kind: 'mutant', skin: '#b07a8a', hairStyle: 'bald', top: '#a06a7a', sleeve: '#a87080', pants: '#5a3a3a', boots: '#4a2a2a', headR: 4.2, glowEye: '#ff6a3a', glowSpot: '#c0f060', scale: 1.15 } },
  boss:     { type: 'h', name: ['Босс: Гнилой Колосс', 'Boss: Rotten Colossus'], c: { kind: 'boss', skin: '#7a8a6a', hairStyle: 'bald', top: '#6a7a5a', pants: '#4a3a34', boots: '#3a2a26', headR: 4.4, glowEye: '#ff3a2a', glowSpot: '#b8ff50', scale: 2.1 } },
  wolf:     { type: 'q', name: ['Волк', 'Wolf'], q: { L: 17, H: 7.5, leg: 8, head: 6, snout: 6, col: '#7c7a7e', belly: '#bab4ae', muzzle: '#c8c0b8', ear: 'pointy', tail: 'bushy', mane: '#5e5c62', legW: 2.2 } },
  bear:     { type: 'q', name: ['Медведь', 'Bear'], q: { L: 24, H: 13, leg: 8, head: 9, snout: 5, col: '#5a3a26', belly: '#4a2e1e', muzzle: '#9a7454', ear: 'round', tail: 'stub', legW: 4, rears: true, scale: 1.05 } },
  tiger:    { type: 'q', name: ['Тигр', 'Tiger'], q: { L: 22, H: 8.5, leg: 8.5, head: 7.5, snout: 4, col: '#d88a34', belly: '#f2e2c8', muzzle: '#f2e8d8', ear: 'round', tail: 'tiger', stripes: true, legW: 3, scale: 1.05 } },
  boar:     { type: 'q', name: ['Кабан', 'Boar'], q: { L: 17, H: 10, leg: 5, head: 7.5, snout: 6, col: '#4e3a2e', belly: '#3e2e24', muzzle: '#8a6a5a', ear: 'pointy', tail: 'stub', tusks: true, bristle: '#2a1e18', legW: 2.6, headDrop: 2 } },
  cow:      { type: 'q', name: ['Корова', 'Cow'], q: { L: 22, H: 11, leg: 8, head: 7, snout: 4, col: '#ece4d8', belly: '#e0d4c4', muzzle: '#e8a8a0', ear: 'cow', tail: 'cow', horns: true, patches: [[-4, -1, 3.4], [5, 1, 2.6], [-8, 3, 2]], legW: 3, hoof: '#3a2a22', headDrop: 1 } },
  dog:      { type: 'q', name: ['Собака', 'Dog'], q: { L: 13, H: 6, leg: 6, head: 5.5, snout: 4, col: '#b07a44', belly: '#e8d0a8', muzzle: '#e8d0a8', ear: 'pointy', tail: 'thin', legW: 2, tailRaise: -0.6 } },
  cat:      { type: 'q', name: ['Кошка', 'Cat'], q: { L: 9, H: 4.2, leg: 4.4, head: 4.4, snout: 1.6, col: '#d8843a', belly: '#f0d8b0', ear: 'pointy', tail: 'thin', patches: [[2, -1.5, 1.6]], legW: 1.4, tailRaise: -1.2 } },
  mutdog:   { type: 'q', name: ['Мутант четырёхногий', 'Mutant (quadruped)'], q: { L: 20, H: 8, leg: 9, head: 7, snout: 7, col: '#a87a7a', belly: '#7a4a4a', ear: 'none', tail: 'spike', ribs: true, spikes: '#e8dcc0', eyes: 3, glowEye: '#ff6030', legW: 2.4, glowSpot: '#c0f060', pustules: [[-5, -1], [2, 2]] } },
};
// frame cache: SPR[key][dir][anim][i]
const SPR = {};
function bakeChar(key) {
  const def = CHARS[key]; const out = {};
  const big = def.c && def.c.scale ? def.c.scale : (def.q && def.q.scale ? def.q.scale : 1);
  const W = Math.ceil((def.type === 'h' ? 36 : 48) * big), Hh = Math.ceil((def.type === 'h' ? 40 : 34) * big);
  const dirs = def.type === 'h' ? DIRS : ['side'];
  const anims = Object.assign({}, ANIMS, (key === 'survivorA' || key === 'survivorB' || key === 'civilian' || key === 'player' || key === 'trader' || key === 'dog' || key === 'cat') ? { sit: 4 } : {});
  for (const d of dirs) { out[d] = {}; for (const [a, n] of Object.entries(anims)) { out[d][a] = []; for (let i = 0; i < n; i++) out[d][a].push(bake(W, Hh, W / 2, Hh - 2, (ctx) => { ctx.translate(W / 2, Hh - 2); if (def.type === 'h') human(ctx, def.c, d, a, i / n); else quad(ctx, def.q, a, i / n); })); } }
  SPR[key] = out; return out;
}
function bakeAllChars() { for (const k of Object.keys(CHARS)) bakeChar(k); }
function charFrame(key, dir, anim, t) {
  const s = SPR[key]; const d = s[dir] || s.side; const fr = d[anim] || d.idle; return fr[Math.floor(t) % fr.length];
}
