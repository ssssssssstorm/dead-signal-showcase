'use strict';
// ===== Boot, loop, input, responsive sizing, touch controls, record hooks =====
const Joy = { x: 0, y: 0, run: false };
function keyInput() { const k = G.keys; const inp = { x: Joy.x, y: Joy.y, run: !!(k.ShiftLeft || k.ShiftRight || Joy.run) }; if (k.ArrowLeft || k.KeyA) inp.x -= 1; if (k.ArrowRight || k.KeyD) inp.x += 1; if (k.ArrowUp || k.KeyW) inp.y -= 1; if (k.ArrowDown || k.KeyS) inp.y += 1; return inp; }
function step(dt) { const inp = DEMO ? autopilot(dt) : (G.started ? keyInput() : { x: 0, y: 0 }); update(dt, inp); if (RECORD && G.frame % 2 === 0) G.ambLog.push(Object.assign({ t: G.t }, G.amb)); }
// ?fps=1 : on-screen frame meter (FPS, frame time, JS work per frame, internal render resolution)
const FPS = /[?&]fps=1/.test(location.search) ? (() => { const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:4px;z-index:99999;pointer-events:none;font:600 12px/1.3 ui-monospace,Menlo,Consolas,monospace;color:#cfe;background:rgba(0,0,0,.62);padding:3px 8px;border-radius:6px;white-space:pre;text-align:center';
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(el)); if (document.body) document.body.appendChild(el);
  let n = 0, t = 0, mx = 0, work = 0;
  return { tick(dt, w) { n++; t += dt; work += w; mx = Math.max(mx, dt); if (t < 0.5) return; const fps = n / t;
    el.style.color = fps >= 55 ? '#8f8' : fps >= 40 ? '#fd6' : '#f77';
    el.textContent = `${fps.toFixed(0)} FPS  ${(t / n * 1000).toFixed(1)} ms (max ${(mx * 1000).toFixed(0)})  JS ${(work / n).toFixed(1)} ms\n${STYLE}${STYLE === 'pixel' && PXL > 1 ? ' px' + PXL : ''} · ${LOW.width}×${LOW.height}${SMOOTH ? ' · res ' + Math.round(RES.k * 100) + '%' : ''} · dpr ${(window.devicePixelRatio || 1).toFixed(2)}`;
    n = 0; t = 0; mx = 0; work = 0; } }; })() : null;
function computeView() {
  const cssW = Math.max(1, window.innerWidth), cssH = Math.max(1, window.innerHeight);
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  const maxPx = 3300000; if (cssW * cssH * dpr * dpr > maxPx) dpr = Math.sqrt(maxPx / (cssW * cssH));
  const pw = Math.round(cssW * dpr), ph = Math.round(cssH * dpr);
  const short = Math.min(pw, ph), portrait = ph > pw;
  // integer pixel scale: low-res buffer ~300-360 art px on the short side (landscape) / ~290 wide (portrait)
  let P = portrait ? Math.round(pw / 230) : Math.round(short / 262); P = Math.max(1, P);
  return { cssW, cssH, pw, ph, z: P, P };
}
function boot() {
  const t0 = performance.now();
  bakeAllChars(); bakeAllEnv(); bakeIcons(); buildWorld(); GROUND = paintGround(); PONDBED = paintPondBed(); pixelizeWorld(); initGame();
  setupRender(document.getElementById('screen'));
  console.log('boot ms', Math.round(performance.now() - t0));
  G.ambLog = [];
  const v = computeView(); resizeRender(v.pw, v.ph, v.z);
  window.addEventListener('resize', () => { const v = computeView(); resizeRender(v.pw, v.ph, v.z); UI.resize(v); });
  UI.init(v);
  if (RECORD) { setupRecord(); return; }
  setupInput();
  let last = performance.now(), acc = 0;
  let lastAmb = 0;
  const loop = (now) => { const raw = (now - last) / 1000; let dt = Math.min(0.05, raw); last = now; const w0 = performance.now(); if (raw < 0.25) resTick(raw); if (G.uiOpen === 'menu' && !DEMO) G.camOverride = [930 + Math.sin(G.t * 0.06) * 120, 590 + Math.sin(G.t * 0.045) * 20]; step(dt); render(); UI.frame(); if (DEMO) demoOverlay(); if (FPS) FPS.tick(raw, performance.now() - w0); if (window.SND && G.amb && G.t - lastAmb > 0.4) { lastAmb = G.t; SND.ambience(G.amb, G.t); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  window.__ready = true;
}
function setupInput() {
  addEventListener('keydown', (e) => {
    if (e.repeat && !['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) { G.keys[e.code] = true; return; }
    G.keys[e.code] = true; if (window.SND) SND.resume && SND.resume(); unlockAudio();
    if (!G.started) return;
    if (e.code === 'Escape') { if (G.dialog) UI.closeDialog(); else if (G.uiOpen) UI.closePanel(); else UI.openMenu(); }
    if (G.uiOpen === 'menu' || G.uiOpen === 'welcome') return;
    if (e.code === 'KeyE' || e.code === 'Enter') interact();
    if (e.code === 'Space') { e.preventDefault(); if (G.dialog) UI.closeDialog(); else playerAttack(); }
    if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); UI.toggle('inv'); }
    if (e.code === 'KeyJ') UI.toggle('journal'); if (e.code === 'KeyB') UI.toggle('bestiary');
    if (e.code === 'KeyM') UI.setMute(!UI.muted);
    if (e.code === 'KeyH') document.body.classList.toggle('hud-off');
    if (/^Digit[1-7]$/.test(e.code)) useQuick(+e.code.slice(5) - 1);
  });
  addEventListener('keyup', (e) => { G.keys[e.code] = false; });
  addEventListener('blur', () => { G.keys = {}; });
  document.getElementById('screen').addEventListener('pointerdown', (e) => { unlockAudio(); if (G.started && !G.uiOpen && e.pointerType === 'mouse' && e.button === 0) playerAttack(); });
  // touch joystick
  const zone = document.getElementById('joy-zone'), knob = document.getElementById('joy-knob'); let jid = null, jc = null;
  const jmove = (e) => { const r = 46; let dx = e.clientX - jc[0], dy = e.clientY - jc[1]; const d = Math.hypot(dx, dy); if (d > r) { dx *= r / d; dy *= r / d; } knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; Joy.x = dx / r; Joy.y = dy / r; Joy.run = d > r * 0.95; zone.classList.toggle('running', Joy.run); };
  zone.addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); jid = e.pointerId; zone.setPointerCapture(jid); const b = zone.getBoundingClientRect(); jc = [b.left + b.width / 2, b.top + b.height / 2]; jmove(e); });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === jid) jmove(e); });
  const jend = (e) => { if (e.pointerId !== jid) return; jid = null; Joy.x = Joy.y = 0; Joy.run = false; knob.style.transform = 'translate(-50%,-50%)'; zone.classList.remove('running'); };
  zone.addEventListener('pointerup', jend); zone.addEventListener('pointercancel', jend);
  document.getElementById('btn-act').addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); interact(); });
  document.getElementById('btn-atk').addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); if (G.dialog) UI.closeDialog(); else playerAttack(); });
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
}
function unlockAudio() { if (RECORD) return; try { if (!window.SND) { const ac = new (window.AudioContext || window.webkitAudioContext)(); window.SND = new SoundEngine(ac, 7, false); if (UI.muted) ac.suspend(); } else if (!UI.muted && SND.ac.state === 'suspended') SND.ac.resume().catch(() => {}); } catch (e) { console.warn(e); } }
addEventListener('load', boot);
