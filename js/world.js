'use strict';
// ===== Handcrafted showcase map: layout, ground painting, colliders =====
const WW = 1920, WH = 1344;
const CELL = 4, GW = WW / CELL, GH = WH / CELL;
const W = { solid: new Uint8Array(GW * GH), surf: null, objs: [], lights: [], buildings: [], trees: [], inter: [], pond: null, decals: [] };
const roadY = (x) => 1110 + 16 * Math.sin(x / 260) + 6 * Math.sin(x / 97);
const PATHS = [
  // [points, width]
  [[[935, 1085], [928, 1000], [940, 900], [950, 790], [956, 690]], 24],
  [[[930, 655], [850, 630], [760, 598], [680, 560], [600, 528], [530, 502]], 20],       // to lodge door
  [[[724, 584], [726, 530], [724, 494]], 14],                                            // cabin B
  [[[600, 528], [480, 600], [400, 660], [330, 668], [250, 652], [170, 646]], 16],        // farm
  [[[1000, 650], [1120, 700], [1240, 740], [1310, 790], [1350, 840], [1394, 850]], 18],      // pond pier
  [[[1000, 600], [1150, 540], [1300, 480], [1440, 428], [1560, 384], [1612, 348]], 16],     // cave
];
const POND = (() => { const cx = 1480, cy = 700, pts = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; const r = 1 + 0.10 * Math.sin(a * 2 + 0.6) + 0.08 * Math.sin(a * 3 + 2.1) + 0.05 * Math.sin(a * 5 + 1) + 0.025 * Math.cos(a * 9); pts.push([cx + Math.cos(a) * 180 * r, cy + Math.sin(a) * 112 * r]); } return { cx, cy, pts }; })();
const LODGE = { x: 420, y: 340, w: 200, h: 160, door: 100 };
const FARM = { x: 200, y: 700, w: 280, h: 170 };
const PEN = { x: 52, y: 700, w: 130, h: 170 };
function distSeg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - ax - dx * t, py - ay - dy * t); }
function distPath(x, y) { let best = 1e9, w = 0; for (const [pts, pw] of PATHS) for (let i = 0; i < pts.length - 1; i++) { const d = distSeg(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) - pw / 2; if (d < best) { best = d; w = pw; } } return best; }
// ---------- colliders ----------
function solidRect(x, y, w, h, v = 1) { for (let gy = Math.floor(y / CELL); gy < Math.ceil((y + h) / CELL); gy++) for (let gx = Math.floor(x / CELL); gx < Math.ceil((x + w) / CELL); gx++) if (gx >= 0 && gy >= 0 && gx < GW && gy < GH) W.solid[gy * GW + gx] = v; }
function solidCircle(x, y, r) { for (let gy = Math.floor((y - r) / CELL); gy <= Math.ceil((y + r) / CELL); gy++) for (let gx = Math.floor((x - r) / CELL); gx <= Math.ceil((x + r) / CELL); gx++) { if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) continue; if (Math.hypot(gx * CELL + 2 - x, (gy * CELL + 2 - y) * 1.6) < r) W.solid[gy * GW + gx] = 1; } }
function solidAt(x, y) { if (x < 8 || y < 8 || x > WW - 8 || y > WH - 8) return true; return W.solid[Math.floor(y / CELL) * GW + Math.floor(x / CELL)] === 1; }
// ---------- object placement ----------
function addObj(o) { W.objs.push(o); return o; }
function prop(spr, x, y, opt = {}) { const o = addObj(Object.assign({ k: 'prop', spr, x, y, shadow: opt.shadow !== undefined ? opt.shadow : spr.w * 0.38 }, opt)); if (opt.r) solidCircle(x, y - 1, opt.r); if (opt.rect) solidRect(x + opt.rect[0], y + opt.rect[1], opt.rect[2], opt.rect[3]); return o; }
function tree(kind, i, x, y, sc = 1) { const spr = kind === 'pine' ? ENV.pines[i] : ENV.leafy[i]; const o = addObj({ k: 'tree', kind, spr, x, y, ph: hash2(x | 0, y | 0) * TAU, sc, leaf: kind !== 'pine' ? ENV.leafColors[i] : null }); W.trees.push(o); solidCircle(x, y - 2, 6); return o; }
function buildWorld() {
  const r = R.make(2024);
  const blockedForTree = (x, y, pad = 0) => {
    if (distPath(x, y) < 14 + pad) return true;
    if (Math.abs(y - roadY(x)) < 62 + pad) return true;
    if (ptInPoly(x, y, POND.pts) || ptInPoly(x, y + 26, POND.pts) || Math.hypot((x - POND.cx) / 215, (y - POND.cy) / 150) < 1) return true;
    const rects = [[LODGE.x - 30, LODGE.y - 70, LODGE.w + 60, LODGE.h + 100], [640, 300, 180, 210], [FARM.x - 20, FARM.y - 40, FARM.w + 40, FARM.h + 60], [PEN.x - 20, PEN.y - 40, PEN.w + 30, PEN.h + 60], [60, 500, 200, 160], [820, 520, 340, 200], [1160, 830, 220, 200], [1480, 200, 260, 230], [1040, 560, 160, 120], [960, 380, 200, 170], [790, 740, 330, 80]];
    for (const [rx, ry, rw, rh] of rects) if (x > rx - pad && x < rx + rw + pad && y > ry - pad && y < ry + rh + pad) return true;
    return false;
  };
  // ---- forest: dense pines on edges, mixed south of the road
  const placeTrees = (n, area, kindFn, minD = 26) => { const pts = []; let tries = 0; while (pts.length < n && tries++ < n * 40) { const x = r.range(area[0], area[2]), y = r.range(area[1], area[3]); if (blockedForTree(x, y)) continue; if (W.trees.some(t => Math.hypot(t.x - x, (t.y - y) * 1.3) < minD)) continue; const [k, i] = kindFn(x, y); tree(k, i, x, y); pts.push([x, y]); } };
  placeTrees(70, [10, 20, 1910, 230], () => ['pine', r.int(0, 4)], 30);
  placeTrees(26, [10, 230, 120, 1060], () => ['pine', r.int(0, 4)], 30);
  placeTrees(26, [1780, 230, 1910, 1060], () => ['pine', r.int(0, 4)], 30);
  placeTrees(60, [10, 1180, 1910, 1340], () => r() < 0.7 ? ['pine', r.int(0, 4)] : ['leaf', r.int(0, 4)], 30);
  // scattered autumn/birch trees in the clearing
  for (const [x, y, i] of [[640, 300, 0], [380, 560, 1], [820, 470, 4], [1210, 560, 2], [1250, 880, 1], [1690, 600, 0], [1700, 860, 3], [1080, 460, 4], [300, 980, 2], [560, 980, 1], [880, 960, 3], [1600, 980, 4], [180, 470, 3], [1370, 520, 1], [1180, 300, 0], [760, 260, 2]]) if (!blockedForTree(x, y, -16) || true) tree('leaf', i, x, y);
  placeTrees(64, [130, 240, 1780, 1040], () => r() < 0.55 ? ['pine', r.int(0, 4)] : ['leaf', r.int(0, 4)], 52);
  // keep the lodge porch readable: no trees right in front of the door
  for (let i = W.trees.length - 1; i >= 0; i--) { const t = W.trees[i]; if (Math.hypot(t.x - (LODGE.x + LODGE.door), (t.y - (LODGE.y + LODGE.h + 30)) * 1.2) < 52) { W.trees.splice(i, 1); W.objs.splice(W.objs.indexOf(t), 1); solidRect(t.x - 10, t.y - 12, 20, 16, 0); } }
  // ---- buildings
  W.buildings.push(Object.assign({ id: 'lodge', enter: true, roofA: 1, spr: buildingSprites({ w: LODGE.w, h: LODGE.h, fh: 32, windows: [42, 158], door: LODGE.door, enter: true, chimney: 160, backWindows: [56, 144], seed: 3, doorOpen: true }) }, LODGE));
  W.buildings.push({ id: 'cabinB', x: 656, y: 392, w: 136, h: 100, door: 68, spr: buildingSprites({ w: 136, h: 100, fh: 30, windows: [30, 106], door: 68, roof: '#6a4c36', seed: 4, chimney: 104 }) });
  W.buildings.push({ id: 'farmhouse', x: 70, y: 540, w: 150, h: 104, door: 100, spr: buildingSprites({ w: 150, h: 104, fh: 30, windows: [36], door: 100, roof: '#7a5a3a', seed: 6, shutter: '#7a3a2a' }) });
  W.buildings.push({ id: 'banditHouse', x: 1180, y: 880, w: 170, h: 120, door: 120, spr: buildingSprites({ w: 170, h: 120, fh: 32, windows: [40, 80], door: 120, roof: '#5a4a40', seed: 8, hole: [110, -92], lit: true, shutter: '#3a3a3a', moss: 8 }) });
  W.buildings.push({ id: 'cabinC', x: 1004, y: 440, w: 128, h: 86, door: 92, win: [36], spr: buildingSprites({ w: 128, h: 86, fh: 34, windows: [36], door: 92, roof: '#5a3e2c', seed: 9, chimney: 104, moss: 3 }) });
  for (const b of W.buildings) {
    if (b.enter) { // walls with door gap
      const t = 6; solidRect(b.x, b.y, b.w, t); solidRect(b.x, b.y, t, b.h); solidRect(b.x + b.w - t, b.y, t, b.h);
      solidRect(b.x, b.y + b.h - t, b.door - 10, t); solidRect(b.x + b.door + 10, b.y + b.h - t, b.w - b.door - 10, t);
    } else solidRect(b.x, b.y, b.w, b.h);
  }
  // lodge interior
  const L = LODGE;
  prop(ENV.rug, L.x + 100, L.y + 92, { k: 'decal', inside: 'lodge' });
  prop(ENV.bed, L.x + 26, L.y + 52, { inside: 'lodge', rect: [-11, -32, 22, 32] });
  prop(ENV.table, L.x + 104, L.y + 70, { inside: 'lodge', rect: [-15, -20, 30, 14] });
  prop(ENV.shelf, L.x + 160, L.y + 34, { inside: 'lodge', rect: [-13, -6, 26, 6] });
  prop(ENV.stove, L.x + 182, L.y + 120, { inside: 'lodge', rect: [-9, -10, 18, 10] });
  W.chest = prop(ENV.chest, L.x + 40, L.y + 128, { inside: 'lodge', rect: [-8, -8, 16, 8], loot: ['battery', 'book', 'matches', 'medkit', 'cash'] });
  W.inter.push({ k: 'chest', o: W.chest, x: W.chest.x, y: W.chest.y + 4, lab: 'open' });
  prop(ENV.crate, L.x + 70, L.y + 30, { inside: 'lodge', rect: [-6, -6, 12, 6] });
  W.shelfLoot = { k: 'shelf', x: L.x + 160, y: L.y + 44, lab: 'open', loot: ['clothes', 'water', 'food'], used: false }; W.inter.push(W.shelfLoot);
  // ---- campfire camp
  W.fire = { x: 960, y: 618 };
  prop(ENV.firepit, 960, 622, { k: 'decal', shadow: 0 }); solidCircle(960, 618, 12);
  prop(ENV.log, 912, 612, { r: 0, rect: [-15, -6, 30, 6] }); prop(ENV.log, 1008, 612, { rect: [-15, -6, 30, 6] }); prop(ENV.logShort, 960, 660, { rect: [-10, -6, 20, 6] });
  prop(ENV.tent, 784, 548, { rect: [-18, -12, 36, 12] }); prop(ENV.tent2, 1214, 668, { rect: [-18, -12, 36, 12] });
  prop(ENV.woodpile, 1050, 650, { rect: [-11, -8, 22, 8] });
  // reference-pass set dressing: workshop, firewood stack by the cabin, picket fence with an open gate + scarecrow
  prop(ENV.workshop, 836, 600, { rect: [-36, -16, 72, 16], shadow: 30 });
  prop(ENV.woodStack, 984, 528, { rect: [-16, -8, 32, 8] });
  for (const x of [818, 848, 878, 908]) prop(ENV.picket, x, 772, { shadow: 0 });
  for (const x of [980, 1010, 1040, 1070]) prop(ENV.picket, x, 772, { shadow: 0 });
  solidRect(816, 768, 110, 5); solidRect(978, 768, 124, 5);
  prop(ENV.gatePost, 928, 773, { shadow: 0, r: 3 }); prop(ENV.gatePost, 976, 773, { shadow: 0, r: 3 });
  prop(ENV.gateL, 920, 790, { shadow: 0 }); prop(ENV.gateR, 984, 790, { shadow: 0 });
  prop(ENV.scarecrow, 1012, 808, { r: 4, sway: 0.5 });
  { const rc = R.make(91); const campOK = (x, y) => Math.hypot(x - 960, (y - 618) * 1.4) > 40 && distPath(x, y) > 3 && !solidAt(x, y) && !solidAt(x, y - 6);
    for (let i = 0; i < 70; i++) { const x = rc.range(760, 1180), y = rc.range(530, 820); if (!campOK(x, y)) continue; const t = rc();
      if (t < 0.38) prop(ENV.flowers[rc.int(0, 5)], x, y, { shadow: 0, sway: 0.6, k: 'tuft' });
      else if (t < 0.62) prop(ENV.tallGrass[rc.int(0, 2)], x, y, { shadow: 0, sway: 1.2, k: 'tuft' });
      else if (t < 0.8) prop(ENV.pebbles[rc.int(0, 2)], x, y, { k: 'decal', shadow: 0 });
      else if (t < 0.9) prop(ENV.rocks[rc.pick([1, 3])], x, y, { r: 4 });
      else prop(ENV.stump, x, y, { r: 6 }); } } prop(ENV.crate2, 870, 650, { rect: [-6, -6, 12, 6] }); prop(ENV.barrel, 886, 662, { r: 5 });
  prop(ENV.stall, 1120, 612, { rect: [-30, -14, 60, 14] });
  W.lightsDef = [];
  // ---- farm: fenced garden + pen
  const F = FARM;
  for (let x = F.x; x < F.x + F.w; x += 30) { if (Math.abs(x - (F.x + 120)) < 20) continue; prop(ENV.fenceH, x, F.y, { shadow: 0 }); prop(ENV.fenceH, x, F.y + F.h, { shadow: 0 }); }
  for (let y = F.y + 4; y < F.y + F.h - 10; y += 30) { prop(ENV.fenceV, F.x, y + 26, { shadow: 0 }); prop(ENV.fenceV, F.x + F.w + 2, y + 26, { shadow: 0 }); }
  solidRect(F.x, F.y - 4, 100, 5); solidRect(F.x + 140, F.y - 4, F.w - 140, 5); solidRect(F.x, F.y + F.h - 4, F.w + 4, 5); solidRect(F.x - 2, F.y, 5, F.h); solidRect(F.x + F.w, F.y, 5, F.h);
  W.tomatoes = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) { const x = F.x + 24 + i * 15 + (row % 2) * 4, y = F.y + 40 + row * 30; const o = prop(ENV.tomato[(i + row) % 4], x, y, { shadow: 5, sway: 1 }); W.tomatoes.push(o); }
  for (let row = 0; row < 2; row++) for (let i = 0; i < 7; i++) prop(ENV.cabbage[(i + row) % 3], F.x + 168 + i * 14, F.y + 50 + row * 28, { shadow: 4 });
  prop(ENV.scarecrow, F.x + 214, F.y + 128, { r: 4, sway: 0.5 });
  W.gardenI = { k: 'garden', x: F.x + 80, y: F.y + 120, lab: 'waterG' }; W.inter.push(W.gardenI);
  W.tomatoI = { k: 'tomato', x: F.x + 70, y: F.y + 72, lab: 'pick' }; W.inter.push(W.tomatoI);
  const P = PEN;
  for (let x = P.x; x < P.x + P.w; x += 30) { prop(ENV.fenceH, x, P.y, { shadow: 0 }); prop(ENV.fenceH, x, P.y + P.h, { shadow: 0 }); }
  for (let y = P.y + 4; y < P.y + P.h - 10; y += 30) prop(ENV.fenceV, P.x, y + 26, { shadow: 0 });
  solidRect(P.x, P.y - 4, P.w + 4, 5); solidRect(P.x, P.y + P.h - 4, P.w + 4, 5); solidRect(P.x - 2, P.y, 5, P.h);
  prop(ENV.hay, P.x + 40, P.y + 40, { rect: [-9, -8, 18, 8] }); prop(ENV.trough, P.x + 90, P.y + 140, { rect: [-10, -6, 20, 6] });
  prop(ENV.well, 268, 640, { r: 9 }); prop(ENV.clothes, 330, 600, { shadow: 0 }); prop(ENV.doghouse, 660, 540, { rect: [-9, -10, 18, 10] });
  prop(ENV.lantern, LODGE.x + LODGE.door - 26, LODGE.y + LODGE.h + 6, { r: 3 }); prop(ENV.lantern, 480, 694, { r: 3 }); prop(ENV.lantern, 1378, 858, { r: 3 });
  prop(ENV.sign, 900, 1030, { r: 6 }); W.inter.push({ k: 'sign', x: 900, y: 1036, lab: 'open' });
  // ---- pond
  W.pond = POND;
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) { const x = gx * CELL + 2, y = gy * CELL + 2; if (Math.abs(x - POND.cx) < 240 && Math.abs(y - POND.cy) < 160 && ptInPoly(x, y, POND.pts)) W.solid[gy * GW + gx] = 1; }
  W.pier = { x: 1400, y0: 762, len: 84 };
  prop(ENV.pier, 1400, 848, { k: 'decal', shadow: 0 }); solidRect(1392, 766, 16, 84, 0);
  W.inter.push({ k: 'fish', x: 1400, y: 772, lab: 'fish' });
  prop(ENV.boat, 1452, 778, { k: 'decal', shadow: 0 });
  for (let i = 0; i < 60; i++) { const a = r() * TAU, p = POND.pts[Math.floor(r() * POND.pts.length)]; const x = lerp(p[0], POND.cx, 0.04) + r.range(-6, 6), y = lerp(p[1], POND.cy, 0.04) + r.range(-3, 3); if (Math.abs(x - 1400) < 22 && y > 770) continue; if (Math.abs(x - 1452) < 30 && Math.abs(y - 778) < 14) continue; prop(ENV.reeds[i % 3], x, y + 4, { shadow: 0, sway: 1 }); }
  W.lilies = []; for (let i = 0; i < 22; i++) { const a = r() * TAU, d = r.range(0.35, 0.8); W.lilies.push({ x: POND.cx + Math.cos(a) * 170 * d, y: POND.cy + Math.sin(a) * 100 * d, i: i % 4, ph: r() * TAU }); }
  // ---- cave
  W.cave = { x: 1620, y: 330 };
  prop(ENV.cave, 1620, 330, { shadow: 0 }); solidRect(1550, 230, 140, 92); solidRect(1556, 280, 44, 50); solidRect(1640, 280, 50, 50);
  W.inter.push({ k: 'cave', x: 1620, y: 340, lab: 'enter' });
  for (const [x, y, i] of [[1520, 330, 2], [1720, 340, 0], [1500, 400, 1], [1750, 410, 4], [1560, 440, 3], [1690, 460, 1]]) prop(ENV.rocks[i], x, y, { r: ENV.rocks[i].w * 0.4 });
  // ---- road & wrecks
  for (const [k, x, rot, flip] of [['sedan', 520, 0.05, false], ['pickup', 800, -0.12, true], ['van', 1130, 0.03, false], ['burnt', 1480, 0.18, true], ['hatch', 290, 0.42, false]]) { const y = roadY(x) + (k === 'hatch' ? 46 : 8); prop(ENV.cars[k], x, y, { rot, flip, shadow: 34, car: 1 }); solidRect(x - 30, y - 22, 60, 22); }
  prop(ENV.barrelFire, 1268, 1030, { r: 6 }); W.barrelFire = { x: 1268, y: 1016 };
  prop(ENV.crate, 1300, 1034, { rect: [-6, -6, 12, 6] }); prop(ENV.barrelRed, 1220, 1030, { r: 5 });
  // ---- scattered rocks, stumps, bushes, tufts, mushrooms
  const scatter = (n, fn, pad = 4) => { let k = 0, tries = 0; while (k < n && tries++ < n * 30) { const x = r.range(40, WW - 40), y = r.range(60, WH - 30); if (blockedForTree(x, y, pad)) continue; if (solidAt(x, y)) continue; fn(x, y); k++; } };
  scatter(55, (x, y) => { const i = r.int(0, 4); prop(ENV.rocks[i], x, y, { r: ENV.rocks[i].w * 0.38 }); });
  scatter(34, (x, y) => prop(ENV.stump, x, y, { r: 6 }));
  scatter(130, (x, y) => prop(ENV.bushes[r.int(0, 2)], x, y, { r: 6, sway: 0.4 }));
  scatter(420, (x, y) => prop(ENV.tufts[r.int(0, 4)], x, y, { shadow: 0, sway: 1.4, k: 'tuft' }), -10);
  scatter(260, (x, y) => prop(ENV.flowers[r.int(0, 5)], x, y, { shadow: 0, sway: 0.6, k: 'tuft' }), -10);
  scatter(220, (x, y) => prop(ENV.tallGrass[r.int(0, 2)], x, y, { shadow: 0, sway: 1.2, k: 'tuft' }), -10);
  scatter(120, (x, y) => prop(ENV.pebbles[r.int(0, 2)], x, y, { k: 'decal', shadow: 0 }), -6);
  W.mushrooms = []; for (let i = 0; i < 14; i++) { const x = r.range(150, 1750), y = r.range(1190, 1320); if (solidAt(x, y)) continue; const o = prop(ENV.mush[i % 2], x, y, { shadow: 0 }); W.mushrooms.push(o); }
  for (const [x, y] of [[380, 1240], [430, 1280], [700, 1210], [1100, 1230]]) { const o = prop(ENV.mush[0], x, y, { shadow: 0 }); W.mushrooms.push(o); W.inter.push({ k: 'mush', o, x, y, lab: 'pick' }); }
}
// ---------- ground painting (one big canvas at S px/unit) ----------
function paintGround() {
  const [g, ctx] = mkCanvas(WW * S, WH * S);
  // 1) low-res painterly base via per-pixel noise (0.5 px/unit), upscaled with smoothing
  const LW = WW / 2, LH = WH / 2, [lc, lx] = mkCanvas(LW, LH), id = lx.createImageData(LW, LH), d = id.data;
  const gA = hex2rgb('#3f5a2e'), gB = hex2rgb('#5a6e34'), gC = hex2rgb('#34502e'), gD = hex2rgb('#6b7038'), fF = hex2rgb('#3a3a26');
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    const wx = x * 2, wy = y * 2;
    const n1 = fbm(wx / 160, wy / 160, 1, 3), n2 = fbm(wx / 40, wy / 40, 7, 2), n3 = vnoise(wx / 12, wy / 12, 3);
    let c0 = [lerp(gA[0], gB[0], n1), lerp(gA[1], gB[1], n1), lerp(gA[2], gB[2], n1)];
    const dry = clamp((n2 - 0.55) * 3, 0, 1); c0 = [lerp(c0[0], gD[0], dry * 0.6), lerp(c0[1], gD[1], dry * 0.6), lerp(c0[2], gD[2], dry * 0.6)];
    const dk = clamp((0.45 - n2) * 3, 0, 1); c0 = [lerp(c0[0], gC[0], dk * 0.7), lerp(c0[1], gC[1], dk * 0.7), lerp(c0[2], gC[2], dk * 0.7)];
    // forest floor near edges & south
    const forest = clamp(Math.max((230 - wy) / 120, (wy - 1190) / 60, (120 - wx) / 80, (wx - 1790) / 80), 0, 1) * (0.7 + 0.3 * n1);
    c0 = [lerp(c0[0], fF[0], forest * 0.75), lerp(c0[1], fF[1], forest * 0.75), lerp(c0[2], fF[2], forest * 0.75)];
    const j = (n3 - 0.5) * 10;
    const i4 = (y * LW + x) * 4; d[i4] = c0[0] + j; d[i4 + 1] = c0[1] + j; d[i4 + 2] = c0[2] + j * 0.6; d[i4 + 3] = 255;
  }
  lx.putImageData(id, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(lc, 0, 0, WW * S, WH * S);
  ctx.save(); ctx.scale(S, S);
  const r = R.make(77);
  // 2) soft painterly blotches
  for (let i = 0; i < 900; i++) { const x = r() * WW, y = r() * WH, rad = r.range(8, 40); ctx.fillStyle = D.rgrad(ctx, x, y, 0, rad, [[0, r() < 0.5 ? 'rgba(110,130,60,0.10)' : 'rgba(20,40,20,0.12)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  // 3) pond shore: mud & damp rings
  const pondPath = (grow) => { ctx.beginPath(); POND.pts.forEach(([x, y], i) => { const dx = x - POND.cx, dy = y - POND.cy, l = Math.hypot(dx, dy); const px = x + dx / l * grow, py = y + dy / l * grow; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); };
  for (const [g2, col] of [[22, 'rgba(60,70,36,0.35)'], [15, 'rgba(70,58,38,0.55)'], [9, 'rgba(88,70,46,0.85)'], [4, 'rgba(60,48,34,1)']]) { pondPath(g2); ctx.fillStyle = col; ctx.fill(); }
  for (let i = 0; i < 140; i++) { const p = POND.pts[Math.floor(r() * POND.pts.length)]; const dx = p[0] - POND.cx, dy = p[1] - POND.cy, l = Math.hypot(dx, dy), k = r.range(2, 14); const x = p[0] + dx / l * k + r.range(-6, 6), y = p[1] + dy / l * k + r.range(-4, 4); D.ell(ctx, x, y, r.range(1, 3), r.range(0.8, 2), r() < 0.5 ? '#7a746a' : '#5e5a52', 'rgba(20,16,12,0.8)', 0.5); }
  // 4) garden soil + pen mud
  { const F = FARM; ctx.fillStyle = '#4a3624'; ctx.beginPath(); ctx.roundRect(F.x + 8, F.y + 14, F.w - 16, F.h - 22, 6); ctx.fill(); for (let row = 0; row < 3; row++) { D.rr(ctx, F.x + 16, F.y + 30 + row * 30, 132, 14, 5, '#5e4430', null); D.line(ctx, [[F.x + 18, F.y + 40 + row * 30], [F.x + 146, F.y + 40 + row * 30]], 'rgba(30,20,12,0.6)', 1.2); } for (let row = 0; row < 2; row++) D.rr(ctx, F.x + 160, F.y + 40 + row * 28, 106, 14, 5, '#5e4430', null); for (let i = 0; i < 300; i++) D.ell(ctx, F.x + 10 + r() * (F.w - 20), F.y + 16 + r() * (F.h - 26), 0.6, 0.5, 'rgba(140,110,80,0.5)', null); }
  { const P = PEN; ctx.fillStyle = D.rgrad(ctx, P.x + P.w / 2, P.y + P.h / 2, 10, 110, [[0, 'rgba(90,70,44,0.85)'], [1, 'rgba(90,70,44,0)']]); ctx.fillRect(P.x - 20, P.y - 20, P.w + 40, P.h + 40); for (let i = 0; i < 60; i++) D.ell(ctx, P.x + r() * P.w, P.y + r() * P.h, r.range(1, 3), 0.8, 'rgba(210,180,90,0.5)', null); }
  // 5) dirt paths, layered soft strokes + edge breakup
  const strokePaths = (wAdd, col) => { for (const [pts, pw] of PATHS) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.lineWidth = pw + wAdd; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = col; ctx.stroke(); } };
  strokePaths(14, 'rgba(62,66,40,0.35)'); strokePaths(7, 'rgba(84,74,52,0.55)'); strokePaths(0, '#6c5c46'); strokePaths(-8, 'rgba(126,108,82,0.5)');
  for (const [pts, pw] of PATHS) for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len; for (let u = 0; u < len; u += 3) { const t = u / len, x = lerp(ax, bx, t), y = lerp(ay, by, t);
    for (const sd of [-1, 1]) if (r() < 0.8) { const off = pw / 2 + r.range(-4, 3); D.ell(ctx, x + nx * off * sd + r.range(-2, 2), y + ny * off * sd + r.range(-2, 2), r.range(2, 5), r.range(1.5, 3), r() < 0.5 ? 'rgba(66,86,40,0.75)' : 'rgba(84,98,46,0.6)', null); }
    if (r() < 0.35) D.ell(ctx, x + nx * r.range(-pw / 2.5, pw / 2.5), y + ny * r.range(-pw / 2.5, pw / 2.5), r.range(0.6, 1.4), r.range(0.5, 1), r() < 0.5 ? '#9a8a74' : '#5a4a3a', 'rgba(30,20,14,0.6)', 0.4);
    if (r() < 0.12) D.ell(ctx, x + nx * r.range(-4, 4), y + ny * r.range(-4, 4), r.range(2, 4), 1, 'rgba(60,44,30,0.5)', null); } }
  // 6) asphalt road with crumbling edges, cracks, faded markings
  const roadPath = (hw) => { ctx.beginPath(); for (let x = -10; x <= WW + 10; x += 8) ctx.lineTo(x, roadY(x) - hw); for (let x = WW + 10; x >= -10; x -= 8) ctx.lineTo(x, roadY(x) + hw); ctx.closePath(); };
  roadPath(50); ctx.fillStyle = 'rgba(80,74,52,0.5)'; ctx.fill(); roadPath(44); ctx.fillStyle = '#5a5648'; ctx.fill(); roadPath(40); ctx.fillStyle = '#3c3d40'; ctx.fill();
  ctx.save(); roadPath(40); ctx.clip();
  for (let i = 0; i < 1400; i++) { const x = r() * WW, y = roadY(x) + r.range(-40, 40); D.ell(ctx, x, y, r.range(1, 6), r.range(0.5, 2.5), r() < 0.5 ? 'rgba(80,80,84,0.35)' : 'rgba(20,20,24,0.3)', null); }
  for (let x = 20; x < WW; x += 70) { const y = roadY(x + 16); if (r() < 0.25) continue; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(roadY(x + 33) - roadY(x), 33)); ctx.fillStyle = `rgba(210,180,80,${r.range(0.35, 0.6)})`; ctx.fillRect(0, -1.3, 32, 2.6); ctx.restore(); }
  for (const sd of [-1, 1]) for (let x = 0; x < WW; x += 6) if (r() < 0.8) { ctx.fillStyle = 'rgba(200,196,180,0.25)'; ctx.fillRect(x, roadY(x) + sd * 34 - 0.6, 5, 1.2); }
  for (let i = 0; i < 70; i++) { let x = r() * WW, y = roadY(x) + r.range(-38, 38); ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 8; k++) { x += r.range(-6, 6); y += r.range(-4, 4); ctx.lineTo(x, y); } ctx.strokeStyle = 'rgba(14,14,16,0.7)'; ctx.lineWidth = r.range(0.4, 0.9); ctx.stroke(); }
  for (let i = 0; i < 14; i++) { const x = r() * WW, y = roadY(x) + r.range(-28, 28); D.sblob(ctx, [[x - 8, y], [x - 2, y - 4], [x + 7, y - 2], [x + 6, y + 3], [x - 4, y + 4]], '#2a2a2c', 'rgba(70,70,72,0.8)', 0.8); }
  for (let i = 0; i < 90; i++) { const x = r() * WW, y = roadY(x) + r.range(-36, 36); for (let k = 0; k < 4; k++) D.line(ctx, [[x + k, y], [x + k + r.range(-1, 1), y - r.range(2, 4)]], 'rgba(80,110,50,0.8)', 0.6); }
  ctx.restore();
  for (const sd of [-1, 1]) for (let x = 0; x < WW; x += 2.5) { if (r() < 0.55) { const y = roadY(x) + sd * r.range(38, 46); D.ell(ctx, x, y, r.range(1, 3.5), r.range(0.8, 2), r() < 0.5 ? 'rgba(50,50,52,0.9)' : 'rgba(70,90,40,0.8)', null); } }
  // 7) grass blades, batched by colour
  const blades = [['rgba(110,140,64,0.55)', []], ['rgba(28,44,22,0.5)', []], ['rgba(140,150,80,0.45)', []], ['rgba(60,90,40,0.6)', []]];
  for (let i = 0; i < 52000; i++) { const x = r() * WW, y = r() * WH; if (Math.abs(y - roadY(x)) < 44 || distPath(x, y) < -2) continue; if (ptInPoly(x, y, POND.pts)) continue; if (x > FARM.x && x < FARM.x + FARM.w && y > FARM.y && y < FARM.y + FARM.h) continue; const n = vnoise(x / 30, y / 30, 9); if (r() > 0.35 + n * 0.8) continue; const b = blades[r() < 0.5 ? (n > 0.5 ? 0 : 3) : (r() < 0.6 ? 1 : 2)][1]; const h = r.range(2, 4.5), lean = r.range(-1.5, 1.5); b.push(x, y, x + lean, y - h); }
  for (const [col, arr] of blades) { ctx.beginPath(); for (let i = 0; i < arr.length; i += 4) { ctx.moveTo(arr[i], arr[i + 1]); ctx.lineTo(arr[i + 2], arr[i + 3]); } ctx.strokeStyle = col; ctx.lineWidth = 0.7; ctx.lineCap = 'round'; ctx.stroke(); }
  // flowers in clusters
  for (let c = 0; c < 46; c++) { const cx = r() * WW, cy = r() * WH; if (Math.abs(cy - roadY(cx)) < 60 || distPath(cx, cy) < 6 || ptInPoly(cx, cy, POND.pts)) continue; const col = r.pick(['#e8e0d0', '#e8c84a', '#b88ad8', '#e87a6a']); for (let i = 0; i < 9; i++) { const x = cx + r.range(-12, 12), y = cy + r.range(-8, 8); D.line(ctx, [[x, y + 2], [x, y]], 'rgba(40,70,30,0.8)', 0.5); D.ell(ctx, x, y, 0.9, 0.8, col, null); } }
  // fallen leaves under leafy trees; needles under pines
  for (const t of W.trees) { if (t.kind === 'pine') { for (let i = 0; i < 18; i++) D.ell(ctx, t.x + r.range(-22, 22), t.y + r.range(-8, 10), r.range(1, 2.5), 0.6, 'rgba(90,60,30,0.35)', null); continue; } for (let i = 0; i < 40; i++) { const a = r() * TAU, dd = Math.sqrt(r()) * 34; D.ell(ctx, t.x + Math.cos(a) * dd, t.y + Math.sin(a) * dd * 0.6, 1.2, 0.8, rgba(r.pick(t.leaf.slice(1)), 0.85), null, 0, r() * 3); } }
  // building ground: shadow aprons and interior floor
  for (const b of W.buildings) { ctx.fillStyle = 'rgba(10,14,8,0.35)'; ctx.beginPath(); ctx.roundRect(b.x - 6, b.y - 4, b.w + 12, b.h + 10, 8); ctx.fill(); if (b.spr.floor) ctx.drawImage(b.spr.floor.c, b.x, b.y, b.w, b.h); }
  // cave apron: rocky ground
  ctx.fillStyle = D.rgrad(ctx, 1620, 340, 10, 120, [[0, 'rgba(60,56,50,0.85)'], [1, 'rgba(60,56,50,0)']]); ctx.fillRect(1490, 220, 260, 240);
  for (let i = 0; i < 120; i++) { const a = r() * TAU, dd = r() * 100; D.ell(ctx, 1620 + Math.cos(a) * dd, 360 + Math.sin(a) * dd * 0.6, r.range(0.8, 2.4), r.range(0.6, 1.6), r() < 0.5 ? '#6a6660' : '#4a4642', 'rgba(20,16,14,0.6)', 0.4); }
  // trampled dirt clearing around the campfire (warm ground for the fire light)
  { const rc = R.make(33); for (let i = 0; i < 900; i++) { const a = rc() * TAU, d = Math.pow(rc(), 0.6); const x = 960 + Math.cos(a) * d * 104, y = 624 + Math.sin(a) * d * 66; if (rc() > 1.15 - d) D.ell(ctx, x, y, rc.range(3, 9), rc.range(2, 5), rc.pick(['#6e5a3c', '#7a6644', '#5e4e34', '#84704a', '#6a6040']), null); } }
  // burn mark around campfire + bandit barrel
  for (const [x, y, rad] of [[960, 620, 40], [1268, 1030, 24]]) { ctx.fillStyle = D.rgrad(ctx, x, y, 2, rad, [[0, 'rgba(30,22,16,0.7)'], [0.6, 'rgba(60,46,30,0.4)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  ctx.restore();
  return g;
}
// pond bed (static) at S px/unit
function paintPondBed() {
  const xs = POND.pts.map(p => p[0]), ys = POND.pts.map(p => p[1]); const x0 = Math.min(...xs) - 4, y0 = Math.min(...ys) - 4, x1 = Math.max(...xs) + 4, y1 = Math.max(...ys) + 4;
  const [c, ctx] = mkCanvas((x1 - x0) * S, (y1 - y0) * S); ctx.scale(S, S); ctx.translate(-x0, -y0);
  ctx.beginPath(); POND.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.save(); ctx.clip();
  ctx.fillStyle = D.rgrad(ctx, POND.cx, POND.cy - 10, 10, 200, [[0, '#0c1a3a'], [0.6, '#10224a'], [0.9, '#183460'], [1, '#22406a']]); ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  const r = R.make(5); for (let i = 0; i < 120; i++) { const x = r.range(x0, x1), y = r.range(y0, y1); D.ell(ctx, x, y, r.range(4, 14), r.range(2, 5), r() < 0.5 ? 'rgba(40,70,120,0.25)' : 'rgba(4,10,30,0.3)', null); }
  // inner shore shadow
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(10,20,20,0.5)'; ctx.beginPath(); POND.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.stroke();
  ctx.lineWidth = 3.2; ctx.strokeStyle = '#3a5e86'; ctx.stroke(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#7aa0c4'; ctx.stroke();
  ctx.restore();
  return { c, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
