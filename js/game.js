'use strict';
// ===== Game state, entities, AI, combat, interactions =====
const G = { t: 0, frame: 0, time: 20 * 60 + 50, day: 1, speed: 1, ents: [], parts: [], floats: [], events: [], keys: {}, coins: 35, hp: 100, maxHp: 100, hurtT: 9, quests: [], inv: [], quick: ['bat', 'pistol', 'rifle', 'rod', 'wateringcan', 'feed', 'medkit'], weapon: 'bat', ammo: 12, kills: 0, shake: 0, flash: 0, paused: false, uiOpen: null, started: false, fishing: null, mush: 0 };
const RECORD = /[?&]record/.test(location.search), DEMO = /[?&]demo/.test(location.search) || RECORD;
function ev(name, x, y, o) { // sound event (with pan/volume from position)
  const c = G.cam; let pan = 0, vol = 1; if (x !== undefined && c) { const dx = x - (c.x + c.w / 2), dy = y - (c.y + c.h / 2); pan = clamp(dx / (c.w * 0.6), -1, 1); vol = clamp(1 - Math.hypot(dx, dy) / 520, 0, 1); }
  const e = { name, t: G.t, pan, vol, o: o || {} }; G.events.push(e); if (window.SND && !RECORD) SND.event(e);
}
const ENEMY = {
  bandit: { hp: 50, sp: 34, dmg: 8, range: 70, ranged: 1, aggro: 150, coin: 6 }, zombie: { hp: 40, sp: 16, dmg: 6, range: 15, aggro: 110, coin: 3 },
  mutant: { hp: 80, sp: 26, dmg: 12, range: 20, aggro: 120, coin: 10 }, mutdog: { hp: 50, sp: 52, dmg: 8, range: 18, aggro: 130, coin: 7 },
  boss: { hp: 300, sp: 18, dmg: 20, range: 34, aggro: 120, coin: 60, boss: 1 }, wolf: { hp: 35, sp: 56, dmg: 7, range: 18, aggro: 130, coin: 4, animal: 1 },
  bear: { hp: 90, sp: 38, dmg: 14, range: 24, aggro: 110, coin: 9, animal: 1 }, tiger: { hp: 70, sp: 54, dmg: 12, range: 22, aggro: 130, coin: 9, animal: 1 }, boar: { hp: 45, sp: 46, dmg: 9, range: 18, aggro: 100, coin: 5, animal: 1 },
};
function spawn(key, x, y, o = {}) { const e = Object.assign({ key, x, y, hx: x, hy: y, dir: 'down', flip: false, anim: 'idle', at: Math.random() * 4, vx: 0, vy: 0, wt: 0, tx: x, ty: y, alpha: 1, hit: 0, kind: 'npc' }, o); const d = ENEMY[key]; if (o.kind === 'enemy' && d) { e.hp = e.maxHp = d.hp; e.def = d; e.cd = 0; } G.ents.push(e); return e; }
function initGame() {
  G.player = spawn('player', 940, 960, { kind: 'player', dir: 'up', attackT: 0 });
  G.civ = spawn('civilian', 918, 652, { kind: 'npc', name: 'npcCiv', talk: 'civ' });
  spawn('survivorA', 908, 607, { kind: 'npc', anim: 'sit', dir: 'side' });
  spawn('survivorB', 1012, 607, { kind: 'npc', anim: 'sit', dir: 'side', flip: true });
  G.trader = spawn('trader', 1098, 640, { kind: 'npc', name: 'npcTrader', talk: 'trader' });
  G.cow = spawn('cow', 116, 790, { kind: 'pet', wander: 34, sp: 8, sound: 'moo' });
  G.dog = spawn('dog', 1012, 654, { kind: 'pet', anim: 'sit', flip: true, sound: 'bark' });
  G.cat = spawn('cat', 592, 520, { kind: 'pet', anim: 'sit', flip: true, sound: 'meow' });
  for (const [k, x, y] of [['bandit', 1238, 1058], ['bandit', 1320, 1050], ['zombie', 690, 1052], ['zombie', 1600, 1070], ['mutant', 1500, 432], ['mutdog', 1708, 440], ['boss', 1622, 392], ['wolf', 420, 1232], ['wolf', 470, 1262], ['bear', 1290, 1246], ['tiger', 1760, 880], ['boar', 250, 1000]]) spawn(k, x, y, { kind: 'enemy', wander: k === 'boss' ? 20 : 60 });
  G.inv = [{ id: 'bat', n: 1 }, { id: 'pistol', n: 1 }, { id: 'rifle', n: 1 }, { id: 'medkit', n: 2 }, { id: 'rod', n: 1 }, { id: 'wateringcan', n: 1 }, { id: 'feed', n: 1 }, { id: 'water', n: 1 }, { id: 'can', n: 2 }, { id: 'scrap', n: 3 }, { id: 'tape', n: 1 }, { id: 'phone', n: 1 }];
  G.quests = [{ id: 2, done: false }, { id: 13, done: false, prog: 0 }, { id: 1, done: false }];
  G.traderStock = ['pistol', 'rifle', 'ammo', 'rod', 'armor', 'medkit', 'food', 'water', 'flashlight', 'bat'];
  G.traderBudget = 240;
}
// ---------- inventory ----------
function invAdd(id, n = 1) { const s = G.inv.find(s => s.id === id); if (s) s.n += n; else { if (G.inv.length >= 20) return false; G.inv.push({ id, n }); } return true; }
function invHas(id) { const s = G.inv.find(s => s.id === id); return s ? s.n : 0; }
function invTake(id, n = 1) { const i = G.inv.findIndex(s => s.id === id); if (i < 0) return false; G.inv[i].n -= n; if (G.inv[i].n <= 0) G.inv.splice(i, 1); return true; }
function questDone(id) { const q = G.quests.find(q => q.id === id && !q.done); if (!q) return; q.done = true; const Q = QUESTS.find(x => x.id === id); G.coins += Q.reward; ev('quest'); UI.toast('✔ ' + NM(Q) + '  +' + Q.reward, 'gold'); UI.refresh(); }
// ---------- movement / collision ----------
function boxFree(x, y) { for (const [dx, dy] of [[-4, -2], [4, -2], [-4, 2], [4, 2], [0, -2], [0, 2]]) if (solidAt(x + dx, y + dy)) return false; return true; }
function moveEnt(e, dx, dy) { let m = 0; if (boxFree(e.x + dx, e.y)) { e.x += dx; m += Math.abs(dx); } if (boxFree(e.x, e.y + dy)) { e.y += dy; m += Math.abs(dy); } return m; }
function faceTo(e, dx, dy) { if (Math.abs(dx) > Math.abs(dy) * 0.9) { e.dir = 'side'; e.flip = dx < 0; } else e.dir = dy > 0 ? 'down' : 'up'; if (CHARS[e.key].type !== 'h' && Math.abs(dx) > 0.01) e.flip = dx < 0; }
function surfaceAt(x, y) { const L = LODGE; if (x > L.x && x < L.x + L.w && y > L.y && y < L.y + L.h) return 'wood'; if (Math.abs(x - W.pier.x) < 9 && y > W.pier.y0 - 4 && y < W.pier.y0 + W.pier.len + 4) return 'wood'; if (Math.abs(y - roadY(x)) < 40) return 'road'; if (distPath(x, y) < 0) return 'dirt'; return 'grass'; }
function insideBuilding(x, y) { for (const b of W.buildings) if (b.enter && x > b.x + 4 && x < b.x + b.w - 4 && y > b.y + 4 && y < b.y + b.h + 2) return b; return null; }
// ---------- player ----------
function updatePlayer(dt, inp) {
  const p = G.player;
  if (G.dialog || G.uiOpen) { inp = { x: 0, y: 0 }; }
  let ix = inp.x, iy = inp.y; const len = Math.hypot(ix, iy);
  if (p.attackT > 0) { p.attackT -= dt; }
  if (G.fishing) { updateFishing(dt); if (len > 0.3) G.fishing = null; else { p.anim = 'idle'; return; } }
  if (G.weapon !== 'fist' && !invHas(G.weapon)) { G.weapon = 'fist'; UI.refresh(); }
  const sp = inp.run ? 92 : 56;
  if (len > 0.15) {
    ix /= Math.max(1, len); iy /= Math.max(1, len); const k = Math.min(1, len);
    const m = moveEnt(p, ix * sp * k * dt, iy * sp * k * dt);
    if (p.attackT <= 0) faceTo(p, ix, iy);
    p.anim = p.attackT > 0 ? 'attack' : 'walk'; p.at += dt * (inp.run ? 14 : 11) * k; p.run = !!inp.run && k > 0.6;
    p.stepAcc = (p.stepAcc || 0) + m; if (p.stepAcc > (inp.run ? 15 : 12)) { p.stepAcc = 0; ev('step', p.x, p.y, { surf: surfaceAt(p.x, p.y), run: inp.run }); if (inp.run && surfaceAt(p.x, p.y) !== 'wood') dust(p.x, p.y); }
  } else { p.anim = p.attackT > 0 ? 'attack' : 'idle'; p.at += dt * 2.5; p.run = false; }
  if (p.attackT > 0) p.atkP = 1 - p.attackT / p.atkDur;
  // regen
  G.hurtT += dt; if (G.hurtT > 4 && G.hp < G.maxHp) G.hp = Math.min(G.maxHp, G.hp + dt * 6);
}
// held item actions: every quick-bar item has its own animation (see pixel_humans.js ATK poses)
const ATKDUR = { fist: 0.36, bat: 0.5, spikebat: 0.5, pistol: 0.36, rifle: 0.6, goldrifle: 0.6, rod: 0.5, wateringcan: 0.8, feed: 0.6, medkit: 0.8 };
function heldItem() { const w = G.weapon; return w && w !== 'fist' && invHas(w) ? w : 'fist'; }
function startAction(w) { const p = G.player; p.atkItem = w; p.atkDur = ATKDUR[w] || 0.4; p.attackT = p.atkDur; p.atkP = 0; p.anim = 'attack'; }
function muzzlePos(p) { const fx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0; if (p.dir === 'side') return [p.x + fx * 16, p.y - 16]; if (p.dir === 'down') return [p.x + 7, p.y - 6]; return [p.x + 4, p.y - 26]; }
function fireShot(dmg, aim) {
  const p = G.player; if (G.ammo <= 0) { ev('click'); return; } G.ammo--; ev('shot', p.x, p.y); G.flash = 0.06;
  const [mx, my] = muzzlePos(p); const fx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0, fy = p.dir === 'down' ? 1 : p.dir === 'up' ? -1 : 0;
  let tx = mx + fx * 190, ty = my + fy * 190; const tgt = aim && !aim.dead ? aim : null; if (tgt) { tx = tgt.x + (Math.random() - 0.5) * 4; ty = tgt.y - 10 + (Math.random() - 0.5) * 4; }
  G.parts.push({ k: 'tracer', x: mx, y: my, x2: tx, y2: ty, life: 0.07, max: 0.07 }); G.parts.push({ k: 'muzzle', x: mx, y: my, life: 0.06, max: 0.06 });
  G.parts.push({ k: 'shell', x: p.x + (p.flip ? 3 : -3), y: p.y - 15, vx: (p.flip ? 1 : -1) * (20 + Math.random() * 16), vy: -50 - Math.random() * 20, gy: p.y + 2 + Math.random() * 3, life: 1.2, max: 1.2 });
  if (tgt) hurtEnemy(tgt, dmg, p); UI.refresh();
}
function playerAttack() {
  const p = G.player; if (p.attackT > 0 || G.dialog || G.uiOpen || G.fishing) return;
  const w = heldItem();
  if ((w === 'pistol' || w === 'rifle' || w === 'goldrifle') && G.ammo <= 0) { UI.toast(NM(ITEMS.ammo) + ': 0', 'red'); ev('click'); return; }
  // tools used on their target go through the interaction (fishing spot / garden / pets)
  const it = nearestInteract();
  if (it && ((w === 'rod' && it.k === 'fish') || (w === 'wateringcan' && it.k === 'garden') || (w === 'feed' && it.k === 'pet'))) { interact(); return; }
  startAction(w);
  const fx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0, fy = p.dir === 'down' ? 1 : p.dir === 'up' ? -1 : 0;
  const melee = w === 'fist' || w === 'bat' || w === 'spikebat', ranged = w === 'pistol' || w === 'rifle' || w === 'goldrifle';
  let best = null, bd = 1e9; const range = melee ? 32 : 190;
  if (melee || ranged) for (const e of G.ents) { if (e.kind !== 'enemy' || e.dead) continue; const dx = e.x - p.x, dy = (e.y - 4) - (p.y - 4), d = Math.hypot(dx, dy); if (d > range) continue; const dot = (dx * fx + dy * fy) / (d || 1); if (dot < (range > 40 ? 0.55 : 0.1) && d > 14) continue; if (d < bd) { bd = d; best = e; } }
  if (best && ranged) faceTo(p, best.x - p.x, best.y - p.y);
  if (w === 'fist') { ev('swing', p.x, p.y); setTimeout0(0.16, () => { if (best && Math.hypot(best.x - p.x, best.y - p.y) < 26) hurtEnemy(best, 6, p); }); }
  else if (w === 'bat' || w === 'spikebat') { setTimeout0(0.12, () => ev('swing', p.x, p.y)); setTimeout0(0.26, () => { if (best && Math.hypot(best.x - p.x, best.y - p.y) < 34) hurtEnemy(best, w === 'spikebat' ? 30 : 15, p); }); }
  else if (w === 'pistol') setTimeout0(0.09, () => fireShot(25, best));
  else if (w === 'rifle' || w === 'goldrifle') for (const t of [0.1, 0.3, 0.5]) setTimeout0(t, () => fireShot(w === 'goldrifle' ? 28 : 14, best));
  else if (w === 'medkit') { ev('equip'); setTimeout0(0.55, () => { if (invTake('medkit')) { G.hp = Math.min(G.maxHp, G.hp + 60); ev('heal'); UI.toast('+60 HP', 'green'); UI.refresh(); } }); }
  else if (w === 'rod') ev('cast', p.x, p.y);
  else if (w === 'wateringcan') setTimeout0(0.3, () => { ev('water', p.x, p.y); const [mx, my] = muzzlePos(p); for (let i = 0; i < 10; i++) G.parts.push({ k: 'splash', x: mx + (Math.random() - 0.5) * 8, y: my + 10, vx: (Math.random() - 0.5) * 10, vy: 10, life: 0.4, max: 0.4 }); });
  else if (w === 'feed') ev('pickup', p.x, p.y);
}
const timers = []; function setTimeout0(d, fn) { timers.push({ t: G.t + d, fn }); }
function hurtEnemy(e, dmg, src) {
  if (e.dead) return; e.hp -= dmg; e.hit = 0.18; const dx = e.x - src.x, dy = e.y - src.y, d = Math.hypot(dx, dy) || 1; moveEnt(e, dx / d * 6, dy / d * 6);
  e.aggroed = true; G.floats.push({ x: e.x, y: e.y - 30 * (e.key === 'boss' ? 2 : 1), txt: '-' + dmg, col: '#ffd060', life: 0.9 }); ev(e.def.animal ? 'hitAnimal' : 'hit', e.x, e.y); G.shake = Math.max(G.shake, 0.12);
  for (let i = 0; i < 6; i++) G.parts.push({ k: 'blood', x: e.x, y: e.y - 10, vx: (Math.random() - 0.5) * 60 + dx / d * 30, vy: -Math.random() * 50, life: 0.6, max: 0.6, col: e.key === 'mutant' || e.key === 'boss' || e.key === 'mutdog' ? '#8ac040' : '#8a1a14' });
  if (e.hp <= 0) { e.dead = true; e.deadT = 0; G.kills++; ev('die', e.x, e.y, { key: e.key }); dropLoot(e); const d2 = e.def; if (e.key === 'bandit') questDone(1); if (d2.animal) questDone(7); if (!d2.animal && e.key !== 'bandit') questDone(8); }
}
function dropLoot(e) { const n = e.def.coin; G.parts.push({ k: 'coin', x: e.x, y: e.y - 6, vy: -40, life: 1.4, max: 1.4, val: n }); setTimeout0(0.6, () => { G.coins += n; ev('coin'); UI.refresh(); });
  if (e.def.boss) { invAdd('goldrifle'); UI.toast(T('looted') + ': ' + NM(ITEMS.goldrifle), 'r3'); } else if (Math.random() < 0.35) { const pool = ['can', 'scrap', 'battery', 'matches', 'ammo', 'medkit']; const id = pool[Math.floor(Math.random() * pool.length)]; invAdd(id); UI.toast(T('looted') + ': ' + NM(ITEMS[id]), 'r' + ITEMS[id].r); } }
// ---------- AI ----------
function updateEnt(e, dt) {
  if (e.kind === 'player') return;
  if (G.uiOpen && G.uiOpen !== 'menu' && e.def && !e.dead) { e.at += dt * 2.2; if (e.anim === 'attack') e.anim = 'idle'; return; }
  const def = CHARS[e.key];
  if (e.hit > 0) e.hit -= dt;
  if (e.dead) { e.deadT += dt; e.alpha = clamp(1 - (e.deadT - (def.type === 'h' ? 2.2 : 1.4)) / 0.8, 0, 1); if (e.deadT > 22) { e.dead = false; e.hp = e.maxHp; e.x = e.hx; e.y = e.hy; e.alpha = 1; e.aggroed = false; } return; }
  const p = G.player;
  if (e.kind === 'enemy') {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy), d0 = e.def;
    const homeD = Math.hypot(e.x - e.hx, e.y - e.hy);
    const playerSafe = insideBuilding(p.x, p.y) || G.noAggro;
    if (e.atk > 0) { e.atk -= dt; e.anim = 'attack'; e.at = (1 - e.atk / 0.6) * 4; e.atkP = 1 - e.atk / 0.6; if (!e.dealt && e.atk < 0.32) { e.dealt = true; if (d < d0.range + 10 || (d0.ranged && d < d0.range + 30)) hurtPlayer(d0.dmg, e); } if (d0.ranged && !e.shot && e.atk < 0.35) { e.shot = true; ev('shot', e.x, e.y); G.parts.push({ k: 'tracer', x: e.x + (e.flip ? -14 : 14), y: e.y - 16, x2: p.x + (Math.random() - 0.5) * 10, y2: p.y - 12, life: 0.08, max: 0.08 }); G.parts.push({ k: 'muzzle', x: e.x + (e.flip ? -14 : 14), y: e.y - 16, life: 0.06, max: 0.06 }); G.parts.push({ k: 'shell', x: e.x + (e.flip ? 3 : -3), y: e.y - 15, vx: (e.flip ? 1 : -1) * 24, vy: -55, gy: e.y + 3, life: 1.2, max: 1.2 }); } return; }
    e.cd -= dt;
    if (!playerSafe && (d < d0.aggro || (e.aggroed && d < d0.aggro * 1.8)) && homeD < 300) {
      faceTo(e, dx, dy);
      if (d < d0.range) { if (e.cd <= 0) { e.atk = 0.6; e.cd = d0.ranged ? 1.6 : 1.1; e.dealt = false; e.shot = false; if (!d0.ranged) ev(d0.animal ? 'roar' : 'growl', e.x, e.y, { key: e.key }); } else { e.anim = 'idle'; e.at += dt * 3; } }
      else { const k = d0.sp * dt; moveEnt(e, dx / d * k, dy / d * k); e.anim = 'walk'; e.at += dt * (6 + d0.sp * 0.12); if (!e.growled) { e.growled = true; ev(d0.animal ? 'roar' : 'growl', e.x, e.y, { key: e.key }); } }
      return;
    }
    e.growled = false; if (homeD > 300) e.aggroed = false;
  }
  if (e.anim === 'sit' || !e.wander) { if (e.anim !== 'sit') e.anim = 'idle'; e.at += dt * 2.2; if (e.kind === 'npc' && e.talk) { const dx = p.x - e.x, dy = p.y - e.y; if (Math.hypot(dx, dy) < 60) faceTo(e, dx, dy); } return; }
  // wander
  e.wt -= dt;
  if (e.wt <= 0) { e.wt = 2 + Math.random() * 4; if (Math.random() < 0.55) { const a = Math.random() * TAU, rr = Math.random() * e.wander; e.tx = e.hx + Math.cos(a) * rr; e.ty = e.hy + Math.sin(a) * rr * 0.7; } else { e.tx = e.x; e.ty = e.y; } }
  const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy);
  if (d > 2) { const sp = (e.sp || (e.def ? e.def.sp * 0.4 : 14)) * dt; const m = moveEnt(e, dx / d * sp, dy / d * sp); if (m < sp * 0.2) { e.tx = e.x; e.ty = e.y; } faceTo(e, dx, dy); e.anim = 'walk'; e.at += dt * 6; }
  else { e.anim = 'idle'; e.at += dt * 2.2; }
}
function hurtPlayer(dmg, src) { if (G.godMode) dmg = Math.min(dmg, Math.max(0, G.hp - 30)); G.hp = Math.max(1, G.hp - dmg); G.hurtT = 0; G.redT = 0.35; G.shake = 0.2; ev('hurt'); G.floats.push({ x: G.player.x, y: G.player.y - 34, txt: '-' + dmg, col: '#ff5a4a', life: 0.9 }); }
// ---------- interactions ----------
function nearestInteract() {
  const p = G.player; let best = null, bd = 30;
  const cand = [...W.inter.filter(i => !i.used), ...G.ents.filter(e => (e.talk || e.kind === 'pet') && !e.dead).map(e => ({ k: e.talk || 'pet', e, x: e.x, y: e.y, lab: e.talk ? (e.talk === 'trader' ? 'tradeA' : 'talk') : 'feed' }))];
  for (const c of cand) { const d = Math.hypot(c.x - p.x, (c.y - p.y) * 1.2); const lim = c.k === 'cave' ? 46 : c.k === 'garden' || c.k === 'tomato' ? 60 : c.k === 'pet' && c.e.key === 'cow' ? 40 : c.k === 'civ' || c.k === 'trader' ? 38 : 30; if (d < lim && d < bd + (lim - 30)) { bd = d; best = c; } }
  return best;
}
function interact() {
  if (G.dialog) { UI.closeDialog(); return; }
  const it = nearestInteract(); if (!it) return; const p = G.player; faceTo(p, it.x - p.x, it.y - p.y);
  switch (it.k) {
    case 'civ': ev('talk'); UI.dialog(T('npcCiv'), T('npcCivLine'), [{ t: T('take'), f: () => { if (!G.quests.find(q => q.id === 4)) { G.quests.unshift({ id: 4, done: false }); invAdd('feed', 1); UI.toast(T('questTaken') + ': ' + NM(QUESTS[3]), 'gold'); ev('quest'); UI.refresh(); } } }, { t: T('later'), f: () => {} }], 'civilian'); break;
    case 'trader': ev('talk'); UI.openTrader(); break;
    case 'chest': if (!it.o.opened) { it.o.opened = true; it.o.spr = ENV.chestOpen; it.used = true; ev('chest', it.x, it.y); lootList(it.o.loot, it.x, it.y); } break;
    case 'shelf': it.used = true; ev('chest', it.x, it.y); lootList(it.loot, it.x, it.y); break;
    case 'fish': if (!invHas('rod')) { UI.toast(NM(ITEMS.rod) + '?', 'red'); break; } G.weapon = 'rod'; UI.refresh(); p.dir = 'up'; startAction('rod'); ev('cast', p.x, p.y); setTimeout0(0.46, () => { G.fishing = { t: 0, bite: 2.4 + Math.random() * 1.2, bx: p.x + 2, by: p.y - 46 }; }); break;
    case 'pet': { const e = it.e; if (invHas('feed')) { G.weapon = 'feed'; UI.refresh(); startAction('feed'); } ev(e.sound, e.x, e.y); for (let i = 0; i < 3; i++) G.parts.push({ k: 'heart', x: e.x + (Math.random() - 0.5) * 10, y: e.y - 16 - i * 4, vy: -14, life: 1.4, max: 1.4, d: i * 0.2 }); if (invHas('feed')) { invTake('feed'); UI.toast(T('fed'), 'green'); if (e.key === 'cow') questDone(4); if (e.key === 'dog') questDone(5); if (e.key === 'cat') questDone(6); UI.refresh(); } break; }
    case 'garden': if (!invHas('wateringcan')) invAdd('wateringcan'); G.weapon = 'wateringcan'; UI.refresh(); startAction('wateringcan'); G.watered = 1; ev('water', it.x, it.y); for (let i = 0; i < 26; i++) G.parts.push({ k: 'splash', x: it.x + (Math.random() - 0.5) * 120, y: it.y - 50 + (Math.random() - 0.5) * 50, vx: 0, vy: -20, life: 0.6 + Math.random() * 0.4, max: 1 }); UI.toast(T('watered'), 'green'); questDone(3); break;
    case 'tomato': { const left = W.tomatoes.filter(t => !t.picked); for (let i = 0; i < Math.min(2, left.length); i++) { left[i].picked = true; left[i].spr = ENV.tomato[3]; } invAdd('tomato', 2); ev('pick', it.x, it.y); UI.toast('+2 ' + NM(ITEMS.tomato), 'green'); if (!W.tomatoes.some(t => !t.picked)) it.used = true; UI.refresh(); break; }
    case 'mush': it.used = true; it.o.hidden = true; invAdd('mushrooms'); ev('pick', it.x, it.y); { const q = G.quests.find(q => q.id === 13); if (q && !q.done) { q.prog = (q.prog || 0) + 1; if (q.prog >= 5) questDone(13); } } UI.toast('+1 ' + NM(ITEMS.mushrooms), 'green'); UI.refresh(); break;
    case 'sign': UI.welcome(); break;
    case 'cave': UI.toast(T('cave') + ' — ' + (LANG === 'ru' ? 'вход откроется в полной версии' : 'opens in the full version'), 'gold'); ev('cavewind', it.x, it.y); break;
  }
}
function lootList(list, x, y) { list.forEach((id, i) => setTimeout0(i * 0.35, () => { invAdd(id); ev('pickup', x, y); UI.toast(T('looted') + ': ' + NM(ITEMS[id]), 'r' + ITEMS[id].r); G.parts.push({ k: 'icon', id, x: x + (i - 2) * 6, y: y - 20, vy: -26, life: 1.3, max: 1.3 }); UI.refresh(); })); }
function updateFishing(dt) { const f = G.fishing; f.t += dt; if (!f.bit && f.t > f.bite) { f.bit = true; ev('splash', f.bx, f.by); for (let i = 0; i < 10; i++) G.parts.push({ k: 'splash', x: f.bx, y: f.by, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 30, life: 0.6, max: 0.6 }); }
  if (f.bit && f.t > f.bite + 0.7) { G.fishing = null; invAdd('fish'); ev('reel', f.bx, f.by); UI.toast(T('caught'), 'r1'); G.parts.push({ k: 'icon', id: 'fish', x: G.player.x, y: G.player.y - 30, vy: -24, life: 1.4, max: 1.4 }); questDone(2); UI.refresh(); } }
function useQuick(i) { const id = G.quick[i]; if (!id || !invHas(id)) return; if (G.weapon === id && id === 'medkit') { playerAttack(); return; } G.weapon = id; if ((id === 'pistol' || id === 'rifle') && G.ammo <= 0) G.ammo = 12; ev('equip'); UI.refresh(); }
// ---------- particles ----------
function dust(x, y) { for (let i = 0; i < 3; i++) G.parts.push({ k: 'dust', x: x + (Math.random() - 0.5) * 6, y: y - 1, vx: (Math.random() - 0.5) * 12, vy: -6 - Math.random() * 6, life: 0.5, max: 0.5 }); }
function updateParticles(dt) {
  const f = W.fire, fl = 0.5 + 0.5 * Math.sin(G.t * 9) * Math.sin(G.t * 5.3);
  // campfire embers + smoke
  if (Math.random() < dt * 22) G.parts.push({ k: 'ember', x: f.x + (Math.random() - 0.5) * 10, y: f.y - 6, vx: (Math.random() - 0.5) * 14, vy: -26 - Math.random() * 30, life: 1 + Math.random() * 1.2, max: 2.2, ph: Math.random() * 6 });
  if (Math.random() < dt * 6) G.parts.push({ k: 'smoke', x: f.x + (Math.random() - 0.5) * 6, y: f.y - 18, vx: 4 + Math.random() * 4, vy: -10 - Math.random() * 6, life: 3.2, max: 3.2, s: 4 + Math.random() * 3 });
  const b = W.barrelFire; if (Math.random() < dt * 9) G.parts.push({ k: 'ember', x: b.x + (Math.random() - 0.5) * 6, y: b.y - 2, vx: (Math.random() - 0.5) * 10, vy: -20 - Math.random() * 20, life: 0.8 + Math.random(), max: 1.8, ph: Math.random() * 6 });
  if (Math.random() < dt * 3) G.parts.push({ k: 'smoke', x: b.x, y: b.y - 10, vx: 4, vy: -9, life: 2.6, max: 2.6, s: 3 });
  // chimney smoke from the lodge
  if (Math.random() < dt * 2.5) G.parts.push({ k: 'smoke', x: LODGE.x + 160, y: LODGE.y - 70, vx: 5, vy: -8, life: 3.5, max: 3.5, s: 3, roof: 1 });
  // falling leaves from leafy trees near camera
  const c = G.cam;
  for (const t of W.trees) { if (!t.leaf || t.x < c.x - 60 || t.x > c.x + c.w + 60 || t.y < c.y - 20 || t.y > c.y + c.h + 120) continue; if (Math.random() < dt * 0.55) G.parts.push({ k: 'leaf', x: t.x + (Math.random() - 0.5) * 40, y: t.y - 40 - Math.random() * 20, gy: t.y + (Math.random() - 0.2) * 24, vx: 6 + Math.random() * 6, vy: 9 + Math.random() * 5, life: 9, max: 9, ph: Math.random() * 6, col: t.leaf[1 + Math.floor(Math.random() * 3)] }); }
  // fireflies around the pond & meadow at night
  if (G.fireflies === undefined) { G.fireflies = []; for (let i = 0; i < 26; i++) G.fireflies.push({ x: POND.cx + (Math.random() - 0.5) * 460, y: POND.cy + (Math.random() - 0.5) * 300, ph: Math.random() * 10 }); for (let i = 0; i < 14; i++) G.fireflies.push({ x: 300 + Math.random() * 400, y: 900 + Math.random() * 200, ph: Math.random() * 10 }); }
  for (const ff of G.fireflies) { ff.ph += dt; ff.x += Math.sin(ff.ph * 0.7) * 6 * dt; ff.y += Math.cos(ff.ph * 0.9) * 4 * dt; }
  for (let i = G.parts.length - 1; i >= 0; i--) {
    const p = G.parts[i]; p.life -= dt; if (p.life <= 0) { G.parts.splice(i, 1); continue; }
    if (p.k === 'ember') { p.x += (p.vx + Math.sin(G.t * 3 + p.ph) * 8) * dt; p.y += p.vy * dt; p.vy *= 0.99; }
    else if (p.k === 'smoke') { p.x += p.vx * dt; p.y += p.vy * dt; p.s += dt * 4; }
    else if (p.k === 'leaf') { if (p.y < p.gy) { p.x += (p.vx + Math.sin(G.t * 1.7 + p.ph) * 12) * dt; p.y += p.vy * dt; } else { p.landed = true; if (p.life > 3) p.life = 3; } }
    else if (p.k === 'blood' || p.k === 'splash' || p.k === 'dust') { p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; p.vy = (p.vy || 0) + (p.k === 'dust' ? 0 : 160) * dt; }
    else if (p.k === 'shell') { if (p.y < p.gy || p.vy < 0) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; } else { p.y = p.gy; p.vx = 0; } }
    else if (p.k === 'heart' || p.k === 'icon' || p.k === 'coin') { p.y += (p.vy || 0) * dt; if (p.k === 'coin') p.vy += 50 * dt; }
  }
  for (let i = G.floats.length - 1; i >= 0; i--) { const fl2 = G.floats[i]; fl2.life -= dt; fl2.y -= 20 * dt; if (fl2.life <= 0) G.floats.splice(i, 1); }
}
// ---------- main update ----------
function update(dt, inp) {
  G.t += dt; G.frame++;
  for (let i = timers.length - 1; i >= 0; i--) if (G.t >= timers[i].t) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  if (!G.paused) { G.time += dt * G.speed * (G.uiOpen ? 0 : 1); if (G.time >= 1440) { G.time -= 1440; G.day++; } }
  updatePlayer(dt, inp);
  for (const e of G.ents) updateEnt(e, dt);
  updateParticles(dt);
  for (const b of W.buildings) if (b.enter) { const inside = insideBuilding(G.player.x, G.player.y) === b; b.roofA = clamp(b.roofA + (inside ? -dt * 3 : dt * 3), 0, 1); }
  if (G.shake > 0) G.shake -= dt; if (G.flash > 0) G.flash -= dt; if (G.redT > 0) G.redT -= dt;
  // ambient audio parameters
  const p = G.player; const df = Math.hypot(p.x - W.fire.x, p.y - W.fire.y), dw = Math.max(0, Math.hypot((p.x - POND.cx) / 1.4, p.y - POND.cy) - 90);
  G.amb = { fire: clamp(1 - df / 340, 0, 1), firePan: clamp((W.fire.x - p.x) / 300, -1, 1), water: clamp(1 - dw / 260, 0, 1), waterPan: clamp((POND.cx - p.x) / 400, -1, 1), night: nightK(), inside: insideBuilding(p.x, p.y) ? 1 : 0, barrel: clamp(1 - Math.hypot(p.x - W.barrelFire.x, p.y - W.barrelFire.y) / 240, 0, 1) };
  // occasional ambient events
  if (Math.random() < dt / 14) ev(Math.random() < 0.5 ? 'owl' : 'howl', p.x + (Math.random() - 0.5) * 900, p.y - 300);
}
function nightK() { const h = G.time / 60; if (h >= 18 && h < 22) return (h - 18) / 4; if (h >= 22 || h < 4.5) return 1; if (h >= 4.5 && h < 7) return 1 - (h - 4.5) / 2.5; return 0; }
