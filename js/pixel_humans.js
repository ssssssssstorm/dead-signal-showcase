'use strict';
// ===== Hand-pixelled humans =====
// Every human frame is painted pixel by pixel at 1 art px = 1 world unit (no vector art, no resampling):
// hand-tuned 10x10 heads with eyes / brows / mouth / beard / hair per view, clothing details, chunky limbs with
// 1px outlines, and held items drawn from per-frame hand poses. Directions: down, up, side (left = mirrored side).
// Animations per held item: idle(4) walk(8) run(8) atk(N); plus hurt(2), die(4), sit(4), fish(4), reel(4).
const HUM = { OUT: '#1a1216', COLORS: new Set(), ITEMS: ['fist', 'bat', 'spikebat', 'pistol', 'rifle', 'goldrifle', 'rod', 'wateringcan', 'feed', 'medkit'] };
(() => {
  const CW = 72, CH = 64, OX = 36, OY = 54; HUM.GRID = { CW, CH, OX, OY };
  let grid = null, fxm = null;
  const px = (x, y, c, fx) => { x = Math.round(x); y = Math.round(y); const X = x + OX, Y = y + OY; if (!c || X < 0 || Y < 0 || X >= CW || Y >= CH) return; grid[Y * CW + X] = c; fxm[Y * CW + X] = fx ? 1 : 0; HUM.COLORS.add(c); };
  const rect = (x, y, w, h, c, fx) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c, fx); };
  const line = (x0, y0, x1, y1, c, w = 1, fx) => {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; const o = Math.floor((w - 1) / 2);
    for (let n = 0; n < 200; n++) { rect(x0 - o, y0 - o, w, w, c, fx); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  };
  const limb = (a, b, w, c) => { line(a[0], a[1], b[0], b[1], HUM.OUT, w + 2); line(a[0], a[1], b[0], b[1], c, w); };
  const rows = (X, Y, spans, c) => spans.forEach((s, j) => { if (s) for (let i = s[0]; i <= s[1]; i++) px(X + i, Y + j, c); });
  // ---------- palette from a character config ----------
  function pal(c) {
    const boots = c.boots || '#2e2620', hair = c.hair || '#3a2a20';
    return { sk: c.skin, skH: shade(c.skin, 0.14), skS: shade(c.skin, -0.16), skD: shade(c.skin, -0.32), lip: mix(c.skin, '#8a2a24', 0.45), blush: mix(c.skin, '#e0605a', 0.3),
      eye: '#1c1418', wh: '#f2ece2', hr: hair, hrH: shade(hair, 0.28), hrS: shade(hair, -0.35),
      tp: c.top, tpH: shade(c.top, 0.2), tpS: shade(c.top, -0.3), sl: c.sleeve || c.top, slS: shade(c.sleeve || c.top, -0.3),
      pn: c.pants, pnH: shade(c.pants, 0.16), pnS: shade(c.pants, -0.32), bt: boots, btH: shade(boots, 0.3), btS: shade(boots, -0.3),
      belt: c.belt || shade(c.pants, -0.45), hat: c.hatCol || '#5a4a32', hatH: shade(c.hatCol || '#5a4a32', 0.22), hatS: shade(c.hatCol || '#5a4a32', -0.32),
      pk: c.pack || '#7a5a34', pkH: shade(c.pack || '#7a5a34', 0.22), pkS: shade(c.pack || '#7a5a34', -0.32), strap: c.strap || shade(c.pack || '#7a5a34', -0.2),
      bd: c.beard || hair, bdH: shade(c.beard || hair, 0.25), bdS: shade(c.beard || hair, -0.3), mk: c.mask || '#9a2a24', mkS: shade(c.mask || '#9a2a24', -0.3),
      hd: c.hood || c.top, hdS: shade(c.hood || c.top, -0.35), hdH: shade(c.hood || c.top, 0.18), vest: c.vest || '#3a4a3a', vestS: shade(c.vest || '#3a4a3a', -0.3), plaid: c.plaid || '#2a1a1a' };
  }
  const HEAD = [[2, 7], [1, 8], [0, 9], [0, 9], [0, 9], [0, 9], [0, 9], [0, 9], [1, 8], [2, 7]];
  const HEADS = [[2, 7], [1, 8], [0, 9], [0, 9], [0, 9], [0, 9], [0, 9], [0, 9], [1, 9], [2, 8]];
  const inHead = (i, j) => j >= 0 && j < 10 && i >= HEAD[j][0] && i <= HEAD[j][1];
  // ---------- heads ----------
  function headDown(c, X, Y, p, ex) {
    px(X - 1, Y + 5, p.skS); px(X - 1, Y + 6, p.skD); px(X + 10, Y + 5, p.skS); px(X + 10, Y + 6, p.skD);
    rows(X, Y, HEAD, p.sk);
    for (let j = 2; j <= 7; j++) px(X + 9, Y + j, p.skS); px(X + 8, Y + 8, p.skS); for (let i = 2; i <= 7; i++) px(X + i, Y + 9, p.skS); px(X + 1, Y + 4, p.skH); px(X + 2, Y + 3, p.skH);
    const hs = c.hairStyle || 'short';
    if (hs !== 'bald' && !c.hood) {
      rows(X, Y, [[2, 7], [1, 8], [0, 9]], p.hr); [0, 1, 8, 9].forEach(i => px(X + i, Y + 3, p.hr)); px(X + 3, Y + 3, p.hr); px(X + 6, Y + 3, p.hr); px(X, Y + 4, p.hr); px(X + 9, Y + 4, p.hr);
      px(X + 3, Y, p.hrH); px(X + 4, Y, p.hrH); px(X + 2, Y + 1, p.hrH); px(X + 3, Y + 1, p.hrH); px(X + 8, Y + 2, p.hrS); px(X + 9, Y + 2, p.hrS); px(X + 9, Y + 3, p.hrS); px(X + 9, Y + 4, p.hrS);
      if (hs === 'long') { for (let j = 3; j <= 13; j++) { px(X - 1, Y + j, j > 9 ? p.hrS : p.hr); px(X, Y + j, p.hr); px(X + 9, Y + j, p.hrS); px(X + 10, Y + j, j > 9 ? p.hrS : p.hr); } px(X + 1, Y + 4, p.hr); px(X + 8, Y + 4, p.hr); for (let j = 3; j <= 9; j++) px(X - 1, Y + j, p.hr); }
    }
    FR.head = { dir: 'down', X, Y, ex, c, p };
    // face (finer pixel levels redraw it at their own density: HUM.hiFace)
    if (HUM.hiFace) {} else if (ex === 'hurt') { px(X + 2, Y + 6, p.eye); px(X + 3, Y + 5, p.eye); px(X + 6, Y + 5, p.eye); px(X + 7, Y + 6, p.eye); px(X + 4, Y + 8, p.eye); px(X + 5, Y + 8, p.eye); }
    else { px(X + 2, Y + 5, p.wh); px(X + 3, Y + 5, p.eye); px(X + 3, Y + 6, p.eye); px(X + 7, Y + 5, p.wh); px(X + 6, Y + 5, p.eye); px(X + 6, Y + 6, p.eye);
      px(X + 2, Y + 4, p.hrS); px(X + 3, Y + 4, p.hrS); px(X + 6, Y + 4, p.hrS); px(X + 7, Y + 4, p.hrS); px(X + 4, Y + 8, p.lip); px(X + 5, Y + 8, p.lip); }
    if (!HUM.hiFace) { px(X + 5, Y + 7, p.skS); px(X + 2, Y + 7, p.blush); px(X + 7, Y + 7, p.blush); }
    if (c.beard) { rows(X, Y + 7, [[1, 8], [1, 8], [1, 8], [3, 6]], p.bd); for (let i = 3; i <= 6; i++) px(X + i, Y + 7, p.bdS); if (!HUM.hiFace) { px(X + 4, Y + 8, '#4a2420'); px(X + 5, Y + 8, '#4a2420'); } px(X + 2, Y + 8, p.bdH); px(X + 1, Y + 9, p.bdH); px(X + 8, Y + 9, p.bdS); px(X + 6, Y + 10, p.bdS); }
    if (c.mask) { rows(X, Y + 7, [[0, 9], [0, 9], [1, 8], [2, 7]], p.mk); px(X + 2, Y + 8, p.mkS); px(X + 6, Y + 9, p.mkS); px(X + 9, Y + 7, p.mkS); px(X + 4, Y + 7, shade(c.mask, 0.2)); }
    if (c.hood) { for (let j = -1; j <= 10; j++) for (let i = -1; i <= 10; i++) { const open = i >= 1 && i <= 8 && j >= 3 && j <= 10 && !((i === 1 || i === 8) && j === 3); const edge = j === -1 ? i >= 1 && i <= 8 : j === 0 ? i >= 0 && i <= 9 : true; if (!open && edge) px(X + i, Y + j, i >= 9 || j >= 9 ? p.hdS : p.hd); }
      for (let i = 2; i <= 7; i++) px(X + i, Y + 3, p.skD); px(X + 1, Y + 4, p.hdS); px(X + 8, Y + 4, p.hdS); px(X + 2, Y - 1, p.hdH); px(X + 3, Y - 1, p.hdH); px(X + 1, Y, p.hdH); }
    hatDown(c, X, Y, p, false);
  }
  function hatDown(c, X, Y, p, back) {
    const h = c.hat; if (!h || h === 'none') return;
    if (h === 'cap') { rows(X, Y - 2, [[2, 7], [1, 8], [0, 9], [0, 9], [0, 9]], p.hat); px(X + 2, Y - 1, p.hatH); px(X + 3, Y - 1, p.hatH); px(X + 1, Y, p.hatH); px(X + 9, Y + 1, p.hatS); px(X + 9, Y + 2, p.hatS); if (!back) { for (let i = -1; i <= 10; i++) px(X + i, Y + 3, p.hatS); px(X + 4, Y, p.hatH); } else for (let i = 3; i <= 6; i++) px(X + i, Y + 3, p.hatS); }
    else if (h === 'beanie') { rows(X, Y - 2, [[2, 7], [1, 8], [0, 9], [0, 9], [0, 9], [0, 9]], p.hat); for (let i = 0; i <= 9; i++) px(X + i, Y + 3, i % 2 ? p.hatS : shade(c.hatCol, -0.15)); px(X + 3, Y - 2, p.hatH); px(X + 2, Y - 1, p.hatH); px(X + 1, Y, p.hatH); px(X + 4, Y - 3, p.hatH); px(X + 5, Y - 3, p.hat); }
    else if (h === 'wide') { rows(X, Y - 4, [[3, 6], [2, 7], [2, 7], [2, 7]], p.hat); for (let i = 2; i <= 7; i++) px(X + i, Y, p.hatS); for (let i = -3; i <= 12; i++) { px(X + i, Y + 1, p.hat); px(X + i, Y + 2, p.hatS); } px(X + 3, Y - 3, p.hatH); px(X + 2, Y - 2, p.hatH); px(X - 2, Y + 1, p.hatH); px(X - 1, Y + 1, p.hatH); if (!back) for (let i = 0; i <= 9; i++) if (inHead(i, 3)) px(X + i, Y + 3, p.skS); }
  }
  function headUp(c, X, Y, p) {
    FR.head = { dir: 'up', X, Y, c, p };
    px(X - 1, Y + 5, p.skS); px(X - 1, Y + 6, p.skD); px(X + 10, Y + 5, p.skS); px(X + 10, Y + 6, p.skD);
    const hs = c.hairStyle || 'short';
    rows(X, Y, HEAD, hs === 'bald' ? p.sk : p.hr);
    if (hs !== 'bald') { px(X + 3, Y, p.hrH); px(X + 4, Y, p.hrH); px(X + 2, Y + 1, p.hrH); px(X + 3, Y + 1, p.hrH); px(X + 1, Y + 2, p.hrH); for (let j = 2; j <= 8; j++) px(X + 9, Y + j, p.hrS); for (let i = 3; i <= 6; i++) { px(X + i, Y + 9, p.skS); } for (let j = 3; j <= 7; j += 2) px(X + 3 + (j & 2 ? 1 : 0), Y + j, p.hrH); px(X + 6, Y + 4, p.hrS); px(X + 6, Y + 6, p.hrS); for (let i = 1; i <= 8; i++) px(X + i, Y + 8, p.hrS);
      if (hs === 'long') for (let j = 8; j <= 13; j++) for (let i = -1; i <= 10; i++) px(X + i, Y + j, i > 7 || j > 11 ? p.hrS : p.hr); }
    if (c.mask) { px(X + 4, Y + 8, p.mk); px(X + 5, Y + 8, p.mk); px(X + 4, Y + 9, p.mkS); px(X + 6, Y + 9, p.mkS); }
    if (c.hood) for (let j = -1; j <= 11; j++) for (let i = -1; i <= 10; i++) { const edge = j === -1 ? i >= 1 && i <= 8 : j === 0 ? i >= 0 && i <= 9 : true; if (edge) px(X + i, Y + j, i >= 8 || j >= 9 ? p.hdS : (j < 2 && i < 4 ? p.hdH : p.hd)); }
    hatDown(c, X, Y, p, true);
  }
  function headSide(c, X, Y, p, ex) {
    rows(X, Y, HEADS, p.sk);
    px(X + 10, Y + 6, p.sk); px(X + 10, Y + 7, p.skS); // nose
    px(X + 8, Y + 9, p.skS); px(X + 7, Y + 9, p.skS); px(X + 2, Y + 8, p.skS); px(X + 9, Y + 3, p.skH);
    const hs = c.hairStyle || 'short';
    if (hs !== 'bald' && !c.hood) {
      rows(X, Y, [[2, 7], [1, 8], [0, 8], [0, 5], [0, 3], [0, 3], [0, 3], [0, 2], [1, 2]], p.hr); px(X + 7, Y + 3, p.hr);
      px(X + 3, Y, p.hrH); px(X + 4, Y, p.hrH); px(X + 2, Y + 1, p.hrH); px(X + 5, Y + 1, p.hrH); px(X + 0, Y + 5, p.hrS); px(X + 0, Y + 6, p.hrS); px(X + 1, Y + 7, p.hrS);
      if (hs === 'long') for (let j = 3; j <= 13; j++) for (let i = -1; i <= 3; i++) if (!(j > 11 && i > 1)) px(X + i, Y + j, i === -1 || j > 10 ? p.hrS : p.hr);
    }
    px(X + 4, Y + 5, p.skS); px(X + 4, Y + 6, p.skD); px(X + 5, Y + 5, p.skS); // ear
    FR.head = { dir: 'side', X, Y, ex, c, p };
    if (HUM.hiFace) {} else if (ex === 'hurt') { px(X + 6, Y + 6, p.eye); px(X + 7, Y + 6, p.eye); px(X + 8, Y + 8, p.eye); }
    else { px(X + 6, Y + 5, p.wh); px(X + 7, Y + 5, p.eye); px(X + 7, Y + 6, p.eye); px(X + 6, Y + 4, p.hrS); px(X + 7, Y + 4, p.hrS); px(X + 8, Y + 4, p.hrS); px(X + 9, Y + 8, p.lip); }
    if (c.beard) { rows(X, Y + 7, [[5, 9], [5, 9], [5, 9], [6, 8]], p.bd); px(X + 9, Y + 7, p.bdS); if (!HUM.hiFace) px(X + 9, Y + 8, '#4a2420'); px(X + 5, Y + 7, p.bdH); px(X + 5, Y + 9, p.bdS); }
    if (c.mask) { rows(X, Y + 7, [[4, 10], [4, 10], [4, 9]], p.mk); px(X + 3, Y + 7, p.mkS); px(X + 2, Y + 8, p.mk); px(X + 1, Y + 9, p.mkS); px(X + 2, Y + 9, p.mk); px(X + 7, Y + 8, p.mkS); }
    if (c.hood) { for (let j = -1; j <= 10; j++) for (let i = -1; i <= 9; i++) { const open = i >= 6 && j >= 3 && j <= 10; const edge = j === -1 ? i >= 1 && i <= 7 : j === 0 ? i >= 0 && i <= 8 : true; if (!open && edge) px(X + i, Y + j, i <= 0 || j >= 9 ? p.hdS : (j < 2 && i < 4 ? p.hdH : p.hd)); } px(X + 6, Y + 3, p.hd); for (let j = 4; j <= 9; j++) px(X + 6, Y + j, p.hdS); }
    const h = c.hat;
    if (h === 'cap') { rows(X, Y - 2, [[2, 6], [1, 7], [0, 8], [0, 8], [0, 8]], p.hat); for (let i = 5; i <= 12; i++) px(X + i, Y + 3, p.hatS); px(X + 2, Y - 1, p.hatH); px(X + 3, Y - 2, p.hatH); px(X + 1, Y, p.hatH); px(X + 0, Y + 2, p.hatS); }
    else if (h === 'beanie') { rows(X, Y - 2, [[2, 7], [1, 8], [0, 9], [0, 9], [0, 9], [0, 9]], p.hat); for (let i = 0; i <= 9; i++) px(X + i, Y + 3, i % 2 ? p.hatS : shade(c.hatCol, -0.15)); px(X + 3, Y - 2, p.hatH); px(X + 2, Y - 1, p.hatH); px(X + 4, Y - 3, p.hatH); }
    else if (h === 'wide') { rows(X, Y - 4, [[3, 6], [2, 7], [2, 7], [2, 7]], p.hat); for (let i = 2; i <= 7; i++) px(X + i, Y, p.hatS); for (let i = -3; i <= 12; i++) { px(X + i, Y + 1, p.hat); px(X + i, Y + 2, p.hatS); } px(X + 3, Y - 3, p.hatH); px(X + 2, Y - 2, p.hatH); for (let i = 5; i <= 9; i++) px(X + i, Y + 3, p.skS); }
  }
  // ---------- torsos ----------
  function torsoFront(c, X, Y, p, back) {
    rows(X, Y, [[1, 8], [0, 9], [0, 9], [0, 9], [0, 9], [0, 9], [0, 9], [0, 9], [0, 9]], p.tp);
    for (let j = 1; j <= 8; j++) { px(X + 9, Y + j, p.tpS); px(X, Y + j, p.tpH); } for (let i = 0; i <= 9; i++) px(X + i, Y + 8, p.tpS);
    const st = c.style || 'jacket';
    if (st === 'plaid') for (let j = 1; j <= 7; j++) for (let i = 1; i <= 8; i++) { if (i % 3 === 1 && j % 3 === 1) px(X + i, Y + j, p.plaid); else if (i % 3 === 1 || j % 3 === 1) px(X + i, Y + j, mix(c.top, c.plaid || '#2a1a1a', 0.35)); }
    if (!back) {
      if (st === 'jacket') { for (let j = 1; j <= 8; j++) px(X + 5, Y + j, p.tpS); px(X + 4, Y, p.tpH); px(X + 5, Y, p.tpH); px(X + 2, Y + 5, p.tpS); px(X + 3, Y + 5, p.tpS); px(X + 7, Y + 5, p.tpS); }
      if (st === 'vest') { for (let j = 0; j <= 8; j++) for (let i = 0; i <= 9; i++) if ((i <= 3 || i >= 6) && !(j === 0 && (i === 0 || i === 9))) px(X + i, Y + j, i === 3 || i === 6 ? p.vestS : (i === 9 ? p.vestS : p.vest)); px(X + 4, Y + 2, '#d8c8a0'); px(X + 4, Y + 5, '#d8c8a0'); px(X + 1, Y + 4, shade(c.vest, 0.2)); }
      if (st === 'hoodie') { px(X + 3, Y + 1, '#c8c4bc'); px(X + 3, Y + 2, '#c8c4bc'); px(X + 6, Y + 1, '#c8c4bc'); px(X + 6, Y + 2, '#c8c4bc'); for (let i = 2; i <= 7; i++) px(X + i, Y + 5, p.tpS); px(X + 2, Y + 6, p.tpS); px(X + 7, Y + 6, p.tpS); for (let i = 1; i <= 8; i++) px(X + i, Y, p.hdS); }
      if (st === 'coat') { for (let j = 1; j <= 8; j++) px(X + 5, Y + j, p.tpS); [2, 4, 6].forEach(j => px(X + 4, Y + j, '#d8c890')); px(X + 3, Y, p.tpH); px(X + 6, Y, p.tpH); px(X + 2, Y + 1, p.tpH); }
      if (st === 'sweater') { for (let i = 0; i <= 9; i++) { px(X + i, Y + 3, p.tpH); px(X + i, Y + 6, p.tpS); } px(X + 4, Y, p.tpS); px(X + 5, Y, p.tpS); }
      if (c.pack) { for (let j = 0; j <= 6; j++) { px(X + 1, Y + j, p.strap); px(X + 8, Y + j, p.strap); } px(X + 1, Y + 3, '#b8a070'); px(X + 8, Y + 3, '#b8a070'); }
    } else if (c.pack) { rect(X + 1, Y, 8, 8, p.pk); for (let j = 0; j < 8; j++) px(X + 8, Y + j, p.pkS); for (let i = 1; i <= 8; i++) { px(X + i, Y + 7, p.pkS); px(X + i, Y + 2, p.pkS); } px(X + 2, Y, p.pkH); px(X + 3, Y, p.pkH); px(X + 2, Y + 1, p.pkH); px(X + 4, Y + 3, '#c8a860'); px(X + 5, Y + 3, '#c8a860'); rect(X + 3, Y + 4, 4, 2, p.pkH); }
    else if (st === 'hoodie') { rect(X + 2, Y, 6, 3, p.hdS); }
    for (let i = 0; i <= 9; i++) px(X + i, Y + 9, p.belt); if (!back) { px(X + 4, Y + 9, '#c8a860'); px(X + 5, Y + 9, '#c8a860'); }
  }
  function torsoSide(c, X, Y, p) {
    rows(X, Y, [[1, 5], [0, 6], [0, 6], [0, 6], [0, 6], [0, 6], [0, 6], [0, 6], [0, 6]], p.tp);
    for (let j = 1; j <= 8; j++) { px(X + 6, Y + j, p.tpS); px(X, Y + j, p.tpH); } for (let i = 0; i <= 6; i++) px(X + i, Y + 8, p.tpS);
    const st = c.style || 'jacket';
    if (st === 'plaid') for (let j = 1; j <= 7; j++) for (let i = 1; i <= 5; i++) { if (i % 3 === 1 && j % 3 === 1) px(X + i, Y + j, p.plaid); else if (i % 3 === 1 || j % 3 === 1) px(X + i, Y + j, mix(c.top, c.plaid || '#2a1a1a', 0.35)); }
    if (st === 'jacket' || st === 'coat') { for (let j = 1; j <= 8; j++) px(X + 5, Y + j, p.tpS); px(X + 4, Y, p.tpH); }
    if (st === 'vest') for (let j = 0; j <= 8; j++) for (let i = 0; i <= 3; i++) if (!(j === 0 && i === 0)) px(X + i, Y + j, i === 3 ? p.vestS : p.vest);
    if (st === 'hoodie') { for (let j = 5; j <= 7; j++) px(X + 6, Y + j, p.tpS); px(X + 5, Y + 1, '#c8c4bc'); px(X + 5, Y + 2, '#c8c4bc'); }
    if (st === 'sweater') for (let i = 0; i <= 6; i++) { px(X + i, Y + 3, p.tpH); px(X + i, Y + 6, p.tpS); }
    if (c.pack) { for (let j = 0; j <= 5; j++) px(X + 2, Y + j, p.strap); }
    for (let i = 0; i <= 6; i++) px(X + i, Y + 9, p.belt);
  }
  // ---------- held items (hand position h, angle a; ls = length scale for foreshortened views) ----------
  const dirv = (a) => [Math.cos(a), Math.sin(a)];
  const at = (h, v, d) => [h[0] + v[0] * d, h[1] + v[1] * d];
  function flash(t, v) { const c = [t[0] + v[0] * 2, t[1] + v[1] * 2]; px(c[0], c[1], '#fffbe0', 1); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(c[0] + dx, c[1] + dy, '#ffd860', 1); px(c[0] + v[0] * 2, c[1] + v[1] * 2, '#ffd860', 1); px(c[0] + v[0] * 3, c[1] + v[1] * 3, '#ff8a20', 1); for (const [dx, dy] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) px(c[0] + dx * 2, c[1] + dy * 2, '#ff8a20', 1); }
  function rotPts(h, a, pts, c) { const ca = Math.cos(a), sa = Math.sin(a); for (const [u, v] of pts) px(h[0] + u * ca - v * sa, h[1] + u * sa + v * ca, c); }
  function fillRot(h, a, u0, u1, v0, v1, colFn) { const ca = Math.cos(a), sa = Math.sin(a); for (let v = v0; v <= v1; v += 0.5) for (let u = u0; u <= u1; u += 0.5) px(h[0] + u * ca - v * sa, h[1] + u * sa + v * ca, colFn(u, v)); }
  function drawItem(kind, h, a, ls, o = {}) {
    const v = dirv(a); let tip = null;
    if (kind === 'bat' || kind === 'spikebat') { const g = at(h, v, 3 * ls), t = at(h, v, 12 * ls), col = kind === 'bat' ? '#c48c52' : '#8a643e';
      limb(h, g, 1, '#3a2a22'); limb(g, t, 2, col); line(at(h, v, 4 * ls)[0], at(h, v, 4 * ls)[1], at(h, v, 11 * ls)[0], at(h, v, 11 * ls)[1], shade(col, 0.3), 1);
      if (kind === 'spikebat') for (let d = 7; d <= 11; d += 2) { const q = at(h, v, d * ls); px(q[0] - v[1] * 2, q[1] + v[0] * 2, '#dfe3e6'); px(q[0] + v[1] * 2 + 1, q[1] - v[0] * 2, '#dfe3e6'); }
      tip = t; }
    else if (kind === 'pistol') { const t = at(h, v, 5 * ls); limb(h, t, 2, '#2c2f34'); const gp = [h[0] - v[1] * 2 * (v[0] >= 0 ? -1 : 1) * 0 + 0, h[1] + 2]; limb(h, gp, 1, '#3a3026'); px(at(h, v, 1)[0], at(h, v, 1)[1], '#7a8088'); px(at(h, v, 3 * ls)[0], at(h, v, 3 * ls)[1], '#5a6068'); tip = t; if (o.flash) flash(t, v); }
    else if (kind === 'rifle' || kind === 'goldrifle') { const m = kind === 'rifle' ? '#2a2c30' : '#c9a23a', w = kind === 'rifle' ? '#6a4428' : '#7a4a20';
      const s0 = at(h, v, -5 * ls), b0 = at(h, v, 7 * ls), t = at(h, v, 13 * ls);
      limb(s0, h, 2, w); limb(h, b0, 2, m); limb(b0, t, 1, m); const mg = at(h, v, 3 * ls); limb(mg, [mg[0] + 0.5, mg[1] + 3], 1, m); const fg = at(h, v, 5 * ls); px(fg[0], fg[1] + 1, w); px(at(h, v, 2)[0], at(h, v, 2)[1], shade(m, 0.4)); px(at(h, v, 5)[0], at(h, v, 5)[1], shade(m, 0.4));
      tip = t; if (o.flash) flash(t, v); }
    else if (kind === 'rod') { const g = at(h, v, 2), t = at(h, v, 22 * ls); limb(at(h, v, -2), g, 1, '#b88a50'); line(g[0], g[1], t[0], t[1], '#7a4a28', 1); px(t[0], t[1], '#d8b080'); rect(h[0] - 1, h[1], 2, 2, '#9aa0a6'); tip = t; }
    else if (kind === 'wateringcan') { const ta = o.tilt || 0; fillRot(h, ta, -3, 3, 1, 6, (u, w) => w >= 5.5 ? '#2e5a44' : u >= 2.5 ? '#3e6a54' : u <= -2.5 ? '#6aa080' : '#4f8a68');
      rotPts(h, ta, [[-2, 0], [-2, -1], [-1, -2], [0, -2], [1, -2], [2, -1], [2, 0]], '#2e4a3c'); const s0 = [3, 3], sp = []; for (let k = 1; k <= 5; k++) sp.push([3 + k, 3 - k * 0.8]); rotPts(h, ta, sp, '#3e6a54'); rotPts(h, ta, [[9, -1], [9, -2], [8, -2]], '#8ab8a0');
      const ca = Math.cos(ta), sa = Math.sin(ta); tip = [h[0] + 9 * ca + 1.5 * sa, h[1] + 9 * sa - 1.5 * ca];
      if (o.drops) { const n = o.drops * 4; for (let k = 0; k < n; k++) px(tip[0] + (k % 3) - 1 + (k > 3 ? 1 : 0), tip[1] + 2 + k * 1.6, k % 2 ? '#8ad0ff' : '#c8ecff', 1); } }
    else if (kind === 'feed') { const b = [h[0], h[1] + 1]; rows(b[0] - 3, b[1], [[1, 4], [0, 5], [0, 5], [0, 5], [0, 5], [1, 4]], '#c8b080'); for (let j = 1; j <= 4; j++) px(b[0] + 2, b[1] + j, '#a8905a'); px(b[0] - 2, b[1] + 1, '#e0d0a0'); px(b[0] - 1, b[1] - 1, '#8a6a40'); px(b[0], b[1] - 1, '#8a6a40'); px(b[0] - 1, b[1] + 3, '#7a9a4a'); px(b[0], b[1] + 3, '#7a9a4a'); }
    else if (kind === 'medkit') { const b = [h[0] - 3, h[1] - 1]; if (o.open) { rect(b[0], b[1] - 2, 7, 2, '#c8c4bc'); } rect(b[0], b[1], 7, 5, '#ece8e0'); for (let i = 0; i < 7; i++) px(b[0] + i, b[1] + 4, '#b8b4ac'); px(b[0] + 3, b[1] + 1, '#d03a32'); px(b[0] + 2, b[1] + 2, '#d03a32'); px(b[0] + 3, b[1] + 2, '#d03a32'); px(b[0] + 4, b[1] + 2, '#d03a32'); px(b[0] + 3, b[1] + 3, '#d03a32'); if (!o.open) { px(b[0] + 2, b[1] - 1, '#5a5a5a'); px(b[0] + 3, b[1] - 1, '#5a5a5a'); px(b[0] + 4, b[1] - 1, '#5a5a5a'); } }
    return tip;
  }
  // ---------- poses (authored for the side view, facing right; converted for down/up) ----------
  const HOLD = { fist: { h: [1, -11] }, bat: { h: [4, -12], a: -0.95 }, spikebat: { h: [4, -12], a: -0.95 }, pistol: { h: [4, -12], a: 0.75 }, rifle: { h: [2, -12], a: -0.35, f2: [6, -14] }, goldrifle: { h: [2, -12], a: -0.35, f2: [6, -14] },
    rod: { h: [3, -12], a: -1.15 }, wateringcan: { h: [2, -11], a: 0 }, feed: { h: [2, -12], a: 0 }, medkit: { h: [2, -11], a: 0 } };
  const RIF = (fl, rc) => ({ h: [2 - rc, -15 - rc * 0], a: -0.1 - rc * 0.22, f2: [7 - rc, -16 - rc], flash: fl, lean: rc ? -1 : 0 });
  const ATK = {
    fist: [{ h: [-1, -15], lean: -1, f2: [3, -16] }, { h: [5, -16], f2: [2, -15] }, { h: [8, -16], lean: 1, f2: [1, -14], hitfx: 1 }, { h: [3, -13] }],
    bat: [{ h: [-2, -19], a: -2.7, lean: -1 }, { h: [1, -22], a: -1.75, lean: -1 }, { h: [6, -18], a: -0.6, arc: 1 }, { h: [7, -14], a: 0.35, arc: 2, lean: 1 }, { h: [5, -11], a: 1.25, lean: 1 }, { h: [3, -12], a: 2.2 }],
    pistol: [{ h: [7, -16], a: 0, f2: [6, -15] }, { h: [7, -16], a: 0, f2: [6, -15], flash: 1 }, { h: [6, -17], a: -0.45, f2: [5, -16], lean: -1 }, { h: [7, -16], a: -0.1, f2: [6, -15] }],
    rifle: [RIF(0, 0), RIF(1, 0), RIF(0, 1), RIF(1, 0), RIF(0, 1), RIF(1, 0)],
    rod: [{ h: [-1, -20], a: -2.5, lean: -1 }, { h: [2, -22], a: -1.6 }, { h: [6, -18], a: -0.6, lean: 1 }, { h: [6, -15], a: -0.35 }],
    wateringcan: [{ h: [4, -14], tilt: 0 }, { h: [5, -15], tilt: 0.45 }, { h: [5, -15], tilt: 0.9, drops: 1 }, { h: [5, -15], tilt: 0.9, drops: 2 }],
    feed: [{ h: [3, -13], item: [3, -12] }, { h: [-1, -16], item: [3, -12], noItem: 1 }, { h: [7, -17], item: [3, -12], grains: 1, lean: 1 }, { h: [6, -14], item: [3, -12], grains: 2 }],
    medkit: [{ h: [4, -14] }, { h: [4, -15], open: 1 }, { h: [1, -15], open: 1, band: 1 }, { h: [2, -13], plus: 1 }],
  };
  ATK.spikebat = ATK.bat; ATK.goldrifle = ATK.rifle;
  const FISH = [0, 0.06, 0.12, 0.06].map(d => ({ h: [5, -15], a: -0.55 + d }));
  const REEL = [[3, -14], [4, -13], [3, -12], [2, -13]].map(f => ({ h: [4, -17], a: -1.0, f2: f }));
  // side -> front/back conversion
  const toView = (dir, h) => dir === 'down' ? [5 + Math.round(h[0] * 0.3), h[1] + Math.round(Math.max(0, h[0]) * 0.45)] : [5 - Math.round(h[0] * 0.3), h[1] - Math.round(Math.max(0, h[0]) * 0.35)];
  const angView = (dir, a) => { const c = Math.cos(a), s = Math.sin(a); const vx = dir === 'down' ? 0.35 * c + 0.12 : -0.35 * c + 0.12, vy = dir === 'down' ? s + 0.55 * c : s - 0.55 * c; return [Math.atan2(vy, vx), clamp(Math.hypot(vx, vy), 0.35, 1)]; };
  // ---------- one frame ----------
  HUM.T = { HOLD, ATK, FISH, REEL, toView, angView, pal };
  function frame(c, dir, anim, item, f, n) {
    grid = new Array(CW * CH).fill(null); fxm = new Uint8Array(CW * CH);
    const p = pal(c), ph = f / n * TAU, sit = anim === 'sit', walk = anim === 'walk', run = anim === 'run';
    let pose = HOLD[item] || HOLD.fist, isAtk = false;
    if (anim === 'atk') { pose = ATK[item][f]; isAtk = true; } else if (anim === 'fish') pose = FISH[f]; else if (anim === 'reel') pose = REEL[f];
    let bob = 0, lean = pose.lean || 0, ex = null;
    if (anim === 'idle' || sit) bob = f >= 2 ? 1 : 0;
    if (walk) bob = f % 4 === 2 ? 1 : 0; if (run) { bob = f % 4 === 0 ? -1 : f % 4 === 2 ? 1 : 0; lean += 1; }
    if (anim === 'hurt') { ex = 'hurt'; lean = -1; bob = f; }
    const low = sit ? 5 : 0, tY = -19 + bob + low, hY = -29 + bob + low;
    const sw = walk ? 2.6 : run ? 4 : 0, sP = Math.sin(ph);
    // arm hands (side coords); item hand follows pose with a little sway while moving
    let nh = pose.h.slice(), fh = pose.f2 ? pose.f2.slice() : null;
    if (!isAtk && anim !== 'fish' && anim !== 'reel') { nh[0] += Math.round(-sP * (item === 'fist' ? sw : sw * 0.3)); nh[1] += bob + low; if (fh) { fh[0] += Math.round(-sP * sw * 0.3); fh[1] += bob + low; } if (sit) { nh = [5, -8]; fh = null; } }
    else { nh[1] += 0; }
    const farHand = fh || (sit ? [4, -7] : [1 + Math.round(sP * sw) + (run ? 1 : 0), -11 + bob + (run ? -2 : 0) + low]);
    if (item === 'fist' && run && !isAtk) { nh = [1 - Math.round(sP * 4) + 1, -13 + bob]; }
    if (dir === 'side') {
      const sh = [lean, tY + 1], hip = [0, -9 + low];
      if (c.pack) { rect(-7 + lean, tY, 4, 8, p.pk); for (let j = 0; j < 8; j++) px(-7 + lean, tY + j, p.pkH); rect(-6 + lean, tY + 2, 2, 1, p.pkS); }
      // far arm
      if (anim !== 'die') { limb(sh, [farHand[0] + lean * 0, farHand[1]], 2, p.slS); rect(farHand[0], farHand[1], 2, 2, p.skS); }
      // legs
      if (sit) { for (const [o, cl, cs, bt] of [[-1, p.pnS, p.pnS, p.btS], [0, p.pn, p.pnS, p.bt]]) { limb([o, -5], [5 + o, -5], 3, cl); limb([5 + o, -5], [6 + o, -1], 3, cl); rect(5 + o, -1, 4, 2, bt); } }
      else { const lg = (s, cl, bt) => { const fx = Math.round((run ? 5 : walk ? 3.4 : 0) * s), lift = (walk || run) ? Math.max(0, Math.round((run ? 3 : 2) * Math.cos(Math.asin(clamp(s, -1, 1))) * (s > 0 ? 0 : 1))) : 0; limb([0, -9 + Math.max(0, bob)], [fx, -3 - lift], 3, cl); rect(fx - 1, -2 - lift, 4, 2, bt); px(fx + 2, -1 - lift, bt); };
        if (walk || run) { lg(-sP, p.pnS, p.btS); lg(sP, p.pn, p.bt); } else { lg(-0.3, p.pnS, p.btS); lg(0.3, p.pn, p.bt); } }
      torsoSide(c, -3 + lean, tY, p);
      headSide(c, -4 + lean + (run ? 1 : 0), hY, p, ex);
      // near arm + item
      const ih = pose.item ? [pose.item[0], pose.item[1] + bob] : nh;
      if (item !== 'fist' && !pose.noItem) { const tip = drawItem(item, ih, pose.a || 0, 1, { flash: pose.flash, tilt: pose.tilt, drops: pose.drops, open: pose.open }); FR.tip = tip; }
      if (pose.item) { limb([lean, tY + 1], ih, 2, p.slS); rect(ih[0], ih[1], 2, 2, p.skS); }
      limb([lean + 1, tY + 1], nh, 2, p.sl); rect(nh[0], nh[1], 2, 2, p.sk);
      fx(item, pose, nh, 'side');
    } else {
      const down = dir === 'down';
      // item behind body?
      const gun = item === 'pistol' || item === 'rifle' || item === 'goldrifle', upGun = !down && gun && (isAtk || item !== 'pistol');
      const ang = upGun ? [-1.45, item === 'pistol' ? 0.9 : 0.85] : angView(dir, pose.a || 0), ihS = pose.item ? [pose.item[0], pose.item[1] + bob] : nh; let ih = toView(dir, ihS); if (upGun) ih = [4, tY + 2];
      const behind = upGun ? false : down ? Math.cos(pose.a || 0) < -0.2 : Math.cos(pose.a || 0) > -0.2;
      const drawIt = () => { if (item !== 'fist' && !pose.noItem) { const tip = drawItem(item, ih, item === 'wateringcan' || item === 'feed' || item === 'medkit' ? 0 : ang[0], ang[1], { flash: pose.flash, tilt: (pose.tilt || 0) * 0.6, drops: pose.drops, open: pose.open }); FR.tip = tip; } };
      if (!down && behind) drawIt(); else if (down && behind) drawIt();
      // legs
      const L = (s) => (walk || run) ? Math.max(0, Math.round((run ? 2.4 : 1.8) * s)) : 0;
      if (sit) { rect(-4, -5, 4, 3, p.pnS); rect(0, -5, 4, 3, p.pn); rect(-5, -2, 4, 2, p.bt); rect(1, -2, 4, 2, p.bt); }
      else { const lL = L(sP), lR = L(-sP); for (const [x0, lift, sd] of [[-4, lL, 0], [0, lR, 1]]) { rect(x0, -9 + Math.max(0, bob), 4, 7 - lift - Math.max(0, bob), p.pn); for (let j = -9; j <= -3 - lift; j++) px(x0 + (sd ? 0 : 3), j, p.pnS); rect(x0 - (sd ? 0 : 1), -2 - lift, 5, 2, p.bt); for (let i = 0; i < 5; i++) px(x0 - (sd ? 0 : 1) + i, -2 - lift, p.btH); } }
      torsoFront(c, -5, tY, p, !down);
      // arms: free arm on screen-left, item arm on screen-right
      const sY = tY + 1, armSw = Math.round(sP * (walk ? 1 : run ? 2 : 0));
      const lh = upGun && item !== 'pistol' ? [1, tY + 4] : sit ? [-6, -7] : (fh && (isAtk || item === 'rifle' || item === 'goldrifle' || anim === 'reel') ? toView(dir, fh) : [-7, -12 + bob + low + (down ? armSw : -armSw)]);
      limb([-6, sY], lh, 2, down ? p.sl : p.slS); if (down || lh[0] > -5) rect(lh[0], lh[1], 2, 2, p.sk);
      headUpDown(c, dir, hY, p, ex);
      if (!behind) drawIt();
      const rh = upGun ? ih : sit ? [5, -7] : (item === 'fist' && !isAtk ? [6, -12 + bob + low + (down ? -armSw : armSw)] : toView(dir, nh));
      if (pose.item) { const sk = toView(dir, ihS); limb([5, sY], sk, 2, down ? p.sl : p.slS); rect(sk[0], sk[1], 2, 2, p.sk); }
      else { limb([5, sY], rh, 2, down ? p.sl : p.slS); if (down || isAtk) rect(rh[0], rh[1], 2, 2, p.sk); }
      fx(item, pose, toView(dir, nh), dir);
    }
  }
  function headUpDown(c, dir, hY, p, ex) { if (dir === 'down') headDown(c, -5, hY, p, ex); else headUp(c, -5, hY, p); }
  // effect pixels: bat arc, punch impact, grains, bandage, plus
  function fx(item, pose, nh, dir) {
    const conv = (x, y) => dir === 'side' ? [x, y] : toView(dir, [x, y]);
    if (pose.arc) { const a0 = pose.arc === 1 ? -2.0 : -1.4, a1 = pose.arc === 1 ? -0.7 : 0.5; for (let a = a0; a <= a1; a += 0.07) { const q = conv(1 + Math.cos(a) * 15, -18 + Math.sin(a) * 15), q2 = conv(1 + Math.cos(a) * 13.6, -18 + Math.sin(a) * 13.6); px(q[0], q[1], '#f4f0e6', 1); if (a > a0 + 0.3) px(q2[0], q2[1], '#9aa8b8', 1); } }
    if (pose.hitfx) { const q = conv(11, -16); for (const [dx, dy] of [[0, 0], [1, -1], [1, 1], [2, -2], [2, 2], [2, 0]]) px(q[0] + dx, q[1] + dy, '#fff0c0', 1); }
    if (pose.grains) { const k = pose.grains; for (let i = 0; i < 9; i++) { const q = conv(8 + i * 1.3 * k, -17 + ((i * 7) % 5) - 2 + i * 0.6 * k); px(q[0], q[1], i % 2 ? '#f0d878' : '#c8a850', 1); } }
    if (pose.band) { px(nh[0] - 1, nh[1] - 1, '#f4f0e8', 1); px(nh[0], nh[1] - 2, '#f4f0e8', 1); }
    if (pose.plus) { const q = [0, -36]; for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) px(q[0] + dx, q[1] + dy, '#7aff7a', 1); px(-6, -31, '#b8ffb8', 1); px(6, -33, '#b8ffb8', 1); }
  }
  const FR = { tip: null };
  // finish: outer outline + crop to a canvas sprite with its anchor (feet)
  function finish() {
    const out = grid.slice();
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const i = y * CW + x; if (grid[i]) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= CW || Y >= CH) continue; const j = Y * CW + X; if (grid[j] && !fxm[j]) { out[i] = HUM.OUT; break; } } }
    return out;
  }
  function toSprite(g, extra) {
    let x0 = CW, y0 = CH, x1 = -1, y1 = -1; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (g[y * CW + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) { x0 = OX; y0 = OY; x1 = OX; y1 = OY; }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const im = x.createImageData(w, h), d = im.data;
    const cache = {}; for (let y = y0; y <= y1; y++) for (let xx = x0; xx <= x1; xx++) { const col = g[y * CW + xx]; if (!col) continue; const rgb = cache[col] || (cache[col] = hex2rgb(col)); const o = ((y - y0) * w + xx - x0) * 4; d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = 255; }
    x.putImageData(im, 0, 0);
    const s = { c, w, h, ax: OX - x0, ay: OY - y0, _px: 1, hand: 1 }; if (extra) Object.assign(s, extra); return s;
  }
  // lying body for the death animation: rotate a grid 90deg so the head points backwards (left for a right-facing body)
  function lying(g, pool) {
    const r = new Array(CW * CH).fill(null);
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const col = g[y * CW + x]; if (!col) continue; const lx = x - OX, ly = y - OY; const nx = ly + OX, ny = -lx + OY - 5; if (nx >= 0 && ny >= 0 && nx < CW && ny < CH) r[ny * CW + nx] = col; }
    if (pool) { grid = r; fxm = new Uint8Array(CW * CH); const rows2 = [[-14, -2], [-17, 1], [-15, 0]]; rows2.forEach(([a, b], j) => { for (let i = a; i <= b; i++) { const k = (j + 1 + OY - 2) * CW + i + OX; if (!r[k]) r[k] = j === 1 ? '#5a1010' : '#7a1a14'; } }); HUM.COLORS.add('#5a1010'); HUM.COLORS.add('#7a1a14'); }
    return r;
  }
  const spr = (g, extra, head) => HUM.hi ? HUM.hi(g, head || null, extra || null) : toSprite(g, extra);
  function make(c, dir, anim, item, f, n) { FR.tip = null; FR.head = null; frame(c, dir, anim, item, f, n); const g = finish(); const tip = FR.tip ? [FR.tip[0], FR.tip[1]] : null; return spr(g, tip ? { tip } : null, FR.head); }
  HUM.bake = function (key) {
    const def = CHARS[key], c = def.c, out = { _hand: 1 };
    const items = def.items || ['fist'];
    for (const dir of ['down', 'up', 'side']) {
      const o = out[dir] = {};
      for (const it of items) {
        o['idle:' + it] = [0, 1, 2, 3].map(f => make(c, dir, 'idle', it, f, 4));
        o['walk:' + it] = [0, 1, 2, 3, 4, 5, 6, 7].map(f => make(c, dir, 'walk', it, f, 8));
        o['run:' + it] = [0, 1, 2, 3, 4, 5, 6, 7].map(f => make(c, dir, 'run', it, f, 8));
        if (def.attacks !== false) { const A = ATK[it]; o['atk:' + it] = A.map((_, f) => make(c, dir, 'atk', it, f, A.length)); }
      }
      if (items.includes('rod')) { o['fish:rod'] = [0, 1, 2, 3].map(f => make(c, dir, 'fish', 'rod', f, 4)); o['reel:rod'] = [0, 1, 2, 3].map(f => make(c, dir, 'reel', 'rod', f, 4)); }
      const d0 = def.hold || items[0];
      o.hurt = [0, 1].map(f => make(c, dir, 'hurt', d0, f, 2));
      if (def.sit) o.sit = [0, 1, 2, 3].map(f => make(c, dir, 'sit', 'fist', f, 4));
      o.idle = o['idle:' + d0]; o.walk = o['walk:' + d0]; o.run = o['run:' + d0]; o.attack = o['atk:' + d0] || o.idle;
    }
    // death: hurt pose, kneel, lying, lying + pool (side view; also used for down/up)
    const die = [];
    FR.tip = null; FR.head = null; frame(c, 'side', 'hurt', def.hold || 'fist', 1, 2); die.push(spr(finish(), null, FR.head));
    FR.head = null; frame(c, 'side', 'sit', 'fist', 0, 4); die.push(spr(finish(), null, FR.head));
    frame(c, 'side', 'idle', 'fist', 0, 4); const g = finish(); die.push(spr(lying(g, false))); die.push(spr(lying(g, key !== 'player')));
    for (const dir of ['down', 'up', 'side']) out[dir].die = die;
    SPR[key] = out; return out;
  };
})();
// characters drawn by hand now: richer configs (style, held items) on top of the old catalogue
Object.assign(CHARS.player.c, { style: 'jacket', hair: '#6a3a1e', skin: '#eab08a', top: '#4f6a3a', hat: 'cap', hatCol: '#5a4a32' }); CHARS.player.items = HUM.ITEMS; CHARS.player.hold = 'bat';
Object.assign(CHARS.civilian.c, { style: 'plaid' });
Object.assign(CHARS.trader.c, { style: 'vest', hairStyle: 'short' });
Object.assign(CHARS.bandit.c, { style: 'hoodie', top: '#4a4a54', hood: '#40424c', sleeve: '#4a4a54', pants: '#384858', boots: '#2a2420' }); CHARS.bandit.items = ['pistol']; CHARS.bandit.hold = 'pistol';
Object.assign(CHARS.survivorA.c, { style: 'coat', beard: '#3a2418' }); CHARS.survivorA.sit = true; CHARS.survivorA.attacks = false;
Object.assign(CHARS.survivorB.c, { style: 'sweater' }); CHARS.survivorB.sit = true; CHARS.survivorB.attacks = false;
for (const k of ['civilian', 'trader']) CHARS[k].attacks = false;
if (!SMOOTH) (() => { const base = bakeChar; bakeChar = function (key) { if (CHARS[key].type === 'h') { const r = HUM.bake(key); if (STYLE === 'hd') HUM.upscale(r); return r; } return base(key); }; })();
// frame lookup with held-item variants: anim 'walk' + item 'pistol' -> 'walk:pistol'
charFrame = function (key, dir, anim, t, item) {
  const s = SPR[key]; const d = s[dir] || s.side; let fr = (item && d[anim + ':' + item]) || d[anim] || d.idle; if (!fr || !fr.length) fr = d.idle;
  return fr[Math.max(0, Math.floor(t)) % fr.length];
};
