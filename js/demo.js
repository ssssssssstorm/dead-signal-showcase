'use strict';
// ===== Scripted demo autopilot (used by ?demo and the deterministic ?record video capture) =====
const SCRIPT = [
  { menu: 2.6 },
  { startGame: 1 }, { wait: 2.0 }, { closePanel: 1 }, { wait: 0.3 },
  // bat on the wolves (melee: wind-up, swing arc, follow-through)
  { quick: 0 }, { fight: 'wolf', max: 5.5 }, { wait: 0.3 },
  // camp: cabin in frame, run in, feed the dog (throw animation)
  { cut: [930, 742], dir: 'up' }, { cam: [1000, 566] }, { to: [940, 700], run: 1 }, { cam: [995, 600] }, { to: [990, 668] }, { face: 'right' }, { interact: 1 }, { wait: 1.3 },
  { to: [1040, 700], run: 1 }, { cam: null },
  // garden: watering can (tilt + drops)
  { cut: [322, 676], dir: 'down' }, { to: [322, 716] }, { to: [330, 836] }, { to: [308, 832] }, { face: 'left' }, { interact: 1 }, { wait: 1.4 },
  // pier: rod (cast, idle bob, reel)
  { cut: [1396, 846], dir: 'up' }, { to: [1400, 778] }, { face: 'up' }, { interact: 1 }, { waitFish: 1 }, { wait: 0.6 },
  // road: pistol on the bandits (aim, flash, recoil, shell)
  { cut: [1130, 1072], dir: 'side' }, { quick: 1 }, { fight: 'bandit', max: 6 }, { wait: 0.3 },
  // cave: rifle bursts on the boss
  { cut: [1530, 540], dir: 'up' }, { quick: 2 }, { to: [1520, 424] }, { fight: 'any', max: 3 }, { fight: 'boss', max: 5.5 }, { wait: 0.2 },
  // medkit: select, then use
  { quick: 6 }, { wait: 0.4 }, { quick: 6 }, { wait: 1.1 },
  { panel: 'bestiary', tab: 'chars', hold: 3.0 }, { tab: 'monsters', hold: 1.8 }, { tab: 'animals', hold: 1.6 }, { closePanel: 1 },
  { end: 3.2 },
];
const Auto = { i: 0, t: 0, stuck: 0, last: null, ended: false, endT: 0, fade: 0 };
function autopilot(dt) {
  const inp = { x: 0, y: 0, run: false };
  if (Auto.ended) { Auto.endT += dt; return inp; }
  const st = SCRIPT[Auto.i]; if (!st) return inp;
  const p = G.player; const next = () => { Auto.i++; Auto.t = 0; Auto.stuck = 0; };
  Auto.t += dt;
  if (st.wait !== undefined) { if (Auto.t >= st.wait) next(); }
  else if (st.speed !== undefined) { G.speed = st.speed; G.paused = false; UI.refresh(); next(); }
  else if (st.startGame) { UI.startGame(true); UI.welcome(); next(); }
  else if (st.closePanel) { UI.closePanel(); next(); }
  else if (st.face) { if (st.face === 'left' || st.face === 'right') { p.dir = 'side'; p.flip = st.face === 'left'; } else p.dir = st.face; next(); }
  else if (st.cam !== undefined) { G.camOverride = st.cam; next(); }
  else if (st.quick !== undefined) { useQuick(st.quick); next(); }
  else if (st.panel) { if (!st._o) { st._o = 1; UI.btab = st.tab || UI.btab; UI.toggle(st.panel); } if (Auto.t >= st.hold) { if (!SCRIPT[Auto.i + 1] || !SCRIPT[Auto.i + 1].tab) UI.closePanel(); next(); } }
  else if (st.tab) { if (!st._o) { st._o = 1; UI.btab = st.tab; UI.renderBestiary(); } if (Auto.t >= st.hold) next(); }
  else if (st.cut) { const k = Auto.t / 0.35; if (k < 1) Auto.fade = k; else if (!st._done) { st._done = 1; p.x = st.cut[0]; p.y = st.cut[1]; p.dir = st.dir || 'down'; G.camSnap = 1; Auto.fade = 1; } else { G.camSnap = 0; Auto.fade = clamp(1 - (Auto.t - 0.35) / 0.35, 0, 1); if (Auto.t > 0.7) { Auto.fade = 0; next(); } } }
  else if (st.interact) {
    if (!G.dialog && Auto.t < 0.05) { if (!nearestInteract()) console.warn('nothing to interact at', p.x.toFixed(0), p.y.toFixed(0)); interact(); if (!st.hold) next(); }
    else if (G.dialog) { if (Auto.t > st.hold) { const o = G.dialog.opts[st.pick || 0]; ev('click'); o.f(); UI.closeDialog(); next(); } }
    else if (Auto.t > 0.1) next();
  }
  else if (st.waitFish) { if (!G.fishing && Auto.t > 0.9) next(); }
  else if (st.fight) {
    let tgt = null, bd = 1e9; for (const e of G.ents) { if (e.kind !== 'enemy' || e.dead) continue; if (st.fight !== 'any' && e.key !== st.fight) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; tgt = e; } }
    if (!tgt || Auto.t > st.max || bd > 260) next();
    else { const melee = G.weapon === 'bat' || G.weapon === 'spikebat'; const want = melee ? 18 : 70; const dx = tgt.x - p.x, dy = tgt.y - p.y; if (bd > want + 6) { inp.x = dx / bd; inp.y = dy / bd; } else if (bd < want - 30 && !melee) { inp.x = -dx / bd * 0.6; inp.y = -dy / bd * 0.6; } faceTo(p, dx, dy); if (bd < want + 14 && !(p.attackT > 0)) { st._cd = (st._cd || 0) - dt; if (st._cd <= 0) { playerAttack(); st._cd = melee ? 0.55 : 0.45; } } }
  }
  else if (st.end) { Auto.ended = true; Auto.endDur = st.end; }
  else if (st.menu) { if (!st._o) { st._o = 1; UI.openMenu(); } G.camOverride = [900 + Auto.t * 14, 590]; if (Auto.t >= st.menu) { G.camOverride = null; next(); } }
  else if (st.to) {
    const to = st.to; if (!st._path) { st._path = findPath(p.x, p.y, to[0], to[1]); st._k = 0; }
    let tgt = st._path[st._k] || to; let dx = tgt[0] - p.x, dy = tgt[1] - p.y, d = Math.hypot(dx, dy);
    while (d < 3 && st._k < st._path.length - 1) { st._k++; tgt = st._path[st._k]; dx = tgt[0] - p.x; dy = tgt[1] - p.y; d = Math.hypot(dx, dy); }
    if (st._k >= st._path.length - 1 && d < 1.5) next();
    else { const k = st._k >= st._path.length - 1 ? Math.min(1, Math.max(0.3, d / 4)) : 1; inp.x = dx / d * k; inp.y = dy / d * k; inp.run = !!st.run;
      if (Auto.last && Math.hypot(p.x - Auto.last[0], p.y - Auto.last[1]) < 0.05) { Auto.stuck += dt; if (Auto.stuck > 0.8) { console.warn('autopilot stuck at', p.x.toFixed(1), p.y.toFixed(1), '->', to); next(); } } else Auto.stuck = 0; }
    Auto.last = [p.x, p.y];
  }
  return inp;
}
function findPath(sx, sy, tx, ty) {
  const C = 4, gw = Math.ceil(WW / C), gh = Math.ceil(WH / C); const ok = new Int8Array(gw * gh).fill(-1);
  const free = (i) => { if (ok[i] < 0) ok[i] = boxFree((i % gw) * C + 2, Math.floor(i / gw) * C + 2) ? 1 : 0; return ok[i] === 1; };
  const s = Math.floor(sy / C) * gw + Math.floor(sx / C), t = Math.floor(ty / C) * gw + Math.floor(tx / C);
  const g = new Float32Array(gw * gh).fill(1e9), from = new Int32Array(gw * gh).fill(-1), closed = new Uint8Array(gw * gh);
  const open = [[0, s]]; g[s] = 0; const hx = t % gw, hy = Math.floor(t / gw); const h = (i) => Math.hypot(i % gw - hx, Math.floor(i / gw) - hy);
  let found = false, iter = 0;
  while (open.length && iter++ < 300000) { let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [, cur] = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (closed[cur]) continue; closed[cur] = 1; if (cur === t) { found = true; break; }
    const cx = cur % gw, cy = Math.floor(cur / gw);
    for (const [dx, dy, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue; const n = ny * gw + nx; if (closed[n] || (!free(n) && n !== t)) continue; if (dx && dy && (!free(cy * gw + nx) || !free(ny * gw + cx))) continue; const ng = g[cur] + w; if (ng < g[n]) { g[n] = ng; from[n] = cur; open.push([ng + h(n) * 1.05, n]); } } }
  if (!found) { console.warn('no path', sx, sy, tx, ty); return [[tx, ty]]; }
  const pts = []; for (let c = t; c !== -1; c = from[c]) pts.push([(c % gw) * C + 2, Math.floor(c / gw) * C + 2]); pts.reverse(); pts[pts.length - 1] = [tx, ty];
  const clear = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let u = 0; u <= d; u += 1.5) if (!boxFree(lerp(a[0], b[0], u / d), lerp(a[1], b[1], u / d))) return false; return true; };
  const out = []; let a = [sx, sy], i = 0; while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !clear(a, pts[j])) j--; out.push(pts[j]); a = pts[j]; i = j; } if (!out.length) out.push([tx, ty]); return out;
}
// overlay drawn on top of canvas for cuts and the end card
function demoOverlay() {
  const el = document.getElementById('fade'); if (!el) return;
  const endK = Auto.ended ? clamp(Auto.endT / 0.9, 0, 1) : 0;
  el.style.opacity = Math.max(Auto.fade, endK * 0.9); el.classList.toggle('card', Auto.ended);
}
function setupRecord() {
  G.started = true; G.godMode = true; document.body.classList.add('rec');
  const p = G.player; p.x = 560; p.y = 1196; p.dir = 'side'; G.ammo = 40;
  const wv = G.ents.filter(e => e.key === 'wolf'); if (wv[0]) { wv[0].x = wv[0].hx = 640; wv[0].y = wv[0].hy = 1204; }
  const fd = document.createElement('div'); fd.id = 'fade'; fd.innerHTML = `<div><div class="logo">${SVG.signal}<span>DEAD SIGNAL</span></div><div class="tagline">${LANG === 'ru' ? 'Графическое демо · HTML5' : 'Graphics showcase · HTML5'}</div></div>`; document.body.appendChild(fd);
  window.__stepN = (n) => { for (let i = 0; i < n; i++) step(1 / 60); render(); UI.frame(); demoOverlay(); return Auto.ended && Auto.endT >= Auto.endDur; };
  window.__audio = async (dur) => {
    const sr = 48000, oac = new OfflineAudioContext(2, Math.ceil(sr * dur), sr); const eng = new SoundEngine(oac, 7, true);
    const log = G.ambLog; let li = 0; const ambAt = (t) => { while (li < log.length - 1 && log[li + 1].t <= t) li++; return log[li] || G.amb; };
    for (let i = 0; i < log.length; i += 6) eng.ambience(log[i], log[i].t); li = 0; eng.scheduleAmbient(0, dur, ambAt);
    for (const e of G.events) if (e.t < dur) eng.play(e, e.t);
    const buf = await oac.startRendering(); const wav = audioBufferToWav(buf); let s = ''; const CH = 0x8000; for (let i = 0; i < wav.length; i += CH) s += String.fromCharCode.apply(null, wav.subarray(i, i + CH)); return btoa(s);
  };
  window.__view = (x, y, n = 60, time) => { if (time !== undefined) G.time = time; G.camOverride = [x, y]; G.camSnap = 1; for (let i = 0; i < n; i++) step(1 / 60); render(); UI.frame(); };
  window.__ready = true;
}
