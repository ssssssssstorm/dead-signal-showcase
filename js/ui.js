'use strict';
// ===== DOM UI: HUD, objectives, clock, quick slots, inventory, journal, trader, bestiary, menu, welcome, settings =====
const SVG = {
  bag: '<svg viewBox="0 0 24 24"><path d="M9 4h6l1 3h3a1 1 0 0 1 1 1l-1 12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2L3 8a1 1 0 0 1 1-1h3l2-3zm1.2 2-.6 1h4.8l-.4-1h-3.8zM8 11v2h8v-2H8z"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M5 3h11a3 3 0 0 1 3 3v15H7a2 2 0 0 1-2-2V3zm2 2v12h10V6a1 1 0 0 0-1-1H7zm2 2h6v2H9V7zm0 4h6v2H9v-2zM7 19h10v-1H7v1z"/></svg>',
  skull: '<svg viewBox="0 0 24 24"><path d="M12 2c5 0 8 3.4 8 8 0 2.6-1.2 4.4-3 5.4V19a1 1 0 0 1-1 1h-1v-2h-2v2h-2v-2H9v2H8a1 1 0 0 1-1-1v-3.6C5.2 14.4 4 12.6 4 10c0-4.6 3-8 8-8zm-3.5 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 13l-1.2 2.4h2.4L12 13z"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M10.3 2h3.4l.5 2.6c.7.2 1.3.5 1.9.9l2.4-1.2 2.4 2.4-1.2 2.4c.4.6.7 1.2.9 1.9l2.6.5v3.4l-2.6.5c-.2.7-.5 1.3-.9 1.9l1.2 2.4-2.4 2.4-2.4-1.2c-.6.4-1.2.7-1.9.9l-.5 2.6h-3.4l-.5-2.6c-.7-.2-1.3-.5-1.9-.9l-2.4 1.2-2.4-2.4 1.2-2.4c-.4-.6-.7-1.2-.9-1.9L1 13.7v-3.4l2.6-.5c.2-.7.5-1.3.9-1.9L3.3 5.5l2.4-2.4 2.4 1.2c.6-.4 1.2-.7 1.9-.9l.3-2.6zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>',
  sndOn: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3V9zm13.5-1.5a6 6 0 0 1 0 9l-1.4-1.4a4 4 0 0 0 0-6.2l1.4-1.4zm2.8-2.8a10 10 0 0 1 0 14.6l-1.4-1.4a8 8 0 0 0 0-11.8l1.4-1.4z"/></svg>',
  sndOff: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3V9zm12.3.7 1.4-1.4L19 10.6l2.3-2.3 1.4 1.4-2.3 2.3 2.3 2.3-1.4 1.4-2.3-2.3-2.3 2.3-1.4-1.4 2.3-2.3-2.3-2.3z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',
  fast: '<svg viewBox="0 0 24 24"><path d="M2 5l10 7-10 7zM12 5l10 7-10 7z"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path fill="#e8503c" d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/><path fill="#ffb0a0" d="M7.5 7.5a2 2 0 0 1 2-1v1.4a1 1 0 0 0-1 .6z"/></svg>',
  coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#e8b040" stroke="#7a5010" stroke-width="1.6"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#fff0a0" stroke-width="1.4"/><path d="M8 7a6 6 0 0 1 4-1.6" stroke="#fff6c8" stroke-width="1.2" fill="none"/></svg>',
  ammo: '<svg viewBox="0 0 24 24"><path fill="#d8a840" d="M5 9a2 2 0 0 1 4 0v11H5zM10 9a2 2 0 0 1 4 0v11h-4zM15 9a2 2 0 0 1 4 0v11h-4z"/><path fill="#8a5a20" d="M5 17h4v3H5zM10 17h4v3h-4zM15 17h4v3h-4z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M9 3h6l1 2h4v2H4V5h4l1-2zM6 8h12l-1 13H7L6 8zm4 2v9h1.6v-9H10zm3.4 0v9H15v-9h-1.6z"/></svg>',
  signal: '<svg viewBox="0 0 24 24"><path d="M3 18h3v3H3zM8 14h3v7H8zM13 10h3v11h-3zM18 6h3v15h-3z" opacity=".45"/><path d="M2.5 3.9 3.9 2.5l17.6 17.6-1.4 1.4z"/></svg>',
  sword: '<svg viewBox="0 0 24 24"><path d="M19 2h3v3L10.5 16.5l1.5 1.5-1.4 1.4-2-2-3.2 3.2a1.5 1.5 0 0 1-2.1-2.1l3.2-3.2-2-2L5.9 12l1.5 1.5L19 2z"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#1a2440" stroke="#4a5a80" stroke-width="1"/><path fill="#e8e4d0" d="M14.5 5.5a7 7 0 1 0 4 11.2 6 6 0 0 1-4-11.2z"/><circle cx="6" cy="7" r=".7" fill="#fff"/><circle cx="18" cy="9" r=".5" fill="#fff"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#5a3a20" stroke="#a06a30" stroke-width="1"/><circle cx="12" cy="13" r="5" fill="#ffb040"/><path d="M4 16h16v6H4z" fill="#3a2414"/></svg>',
};
const QICON = { kill: '🎯', fish: '🎣', water: '💧', feed: '🥣', bring: '📦', harvest: '🍅', gather: '🍄', clear: '⚔️' };
const UI = {
  muted: false, el: {},
  init(v) {
    try { UI.muted = localStorage.getItem('ds_mute') === '1'; } catch (e) {}
    const root = document.getElementById('ui');
    root.innerHTML = `
    <div id="hud">
      <div id="obj" class="panel"><div class="loc" data-t="locName"></div><div class="ph" data-t="objectives"></div><ul></ul></div>
      <div id="bossbar"><div class="nm"></div><div class="bb"><i></i></div></div>
      <div id="clock"><div class="cpanel"><div class="tm"><span class="moon"></span><span class="tt"><b>20:50</b><small></small></span></div><div class="sp"><button class="ibtn" data-sp="0" title="Pause">${SVG.pause}</button><button class="ibtn" data-sp="1" title="Play">${SVG.play}</button><button class="ibtn" data-sp="4" title="x4">${SVG.fast}</button></div></div>
        <div class="tools"><button class="ibtn" data-open="inv" title="I">${SVG.bag}</button><button class="ibtn" data-open="journal" title="J">${SVG.book}</button><button class="ibtn" data-open="bestiary" title="B">${SVG.skull}</button><button class="ibtn" id="b-snd">${SVG.sndOn}</button><button class="ibtn" data-open="settings">${SVG.gear}</button></div></div>
      <div id="toasts" class="pe-none"></div>
      <div id="bottom"><div id="stats" class="panel"><div class="hp">${SVG.heart}<div class="bar"><i></i></div><span class="num"></span></div><div class="stat">${SVG.coin}<b id="s-coins"></b></div><div class="stat">${SVG.ammo}<b id="s-ammo"></b></div></div><div id="slots"></div></div>
      <div id="touch"><div id="joy-zone"><div id="joy-base"><div id="joy-knob"></div></div></div><div id="tbtns"><button class="tb" id="btn-act">E</button><button class="tb" id="btn-atk">${SVG.sword}</button></div></div>
      <div id="dialog" class="panel"><div class="por"><canvas width="96" height="96"></canvas></div><div style="flex:1"><div class="dn"></div><div class="dt"></div><div class="db"></div></div></div>
    </div>
    <div class="modal" id="m-inv"><div class="panel" id="inv"><div class="ph"><span data-t="inventory"></span><span class="x" data-close>×</span></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-journal"><div class="panel" id="journal" style="width:min(34em,96vw)"><div class="ph"><span data-t="journal"></span><span class="x" data-close>×</span></div><div class="tabs"><div class="tab on" data-jt="a" data-t="active"></div><div class="tab" data-jt="all" data-t="allq"></div></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-trader"><div class="panel" id="trade"><div class="ph"><span data-t="trader"></span>&nbsp;<span style="color:var(--txt);letter-spacing:.04em;text-transform:none" data-t="npcTrader"></span><span class="x" data-close>×</span></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-bestiary"><div class="panel" id="best"><div class="ph"><span data-t="bestiary"></span><span class="x" data-close>×</span></div><div class="tabs"><div class="tab on" data-bt="chars" data-t="chars"></div><div class="tab" data-bt="animals" data-t="animals"></div><div class="tab" data-bt="monsters" data-t="monsters"></div><div class="tab" data-bt="items" data-t="items"></div></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-settings"><div class="panel" id="settings"><div class="ph"><span data-t="settings"></span><span class="x" data-close>×</span></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-welcome"><div class="panel" id="welcome"><div class="nails"><i></i><i></i></div><div class="wb"><h2 data-t="welcomeTitle"></h2><p data-t="welcome"></p><button class="btn pri" id="w-go" data-t="go"></button></div><div class="nails" style="padding:0 .6em .5em"><i></i><i></i></div></div></div>
    <div id="menu"><div class="gear"><button class="ibtn langtg" id="mn-lang">EN</button><button class="ibtn" id="mn-snd">${SVG.sndOn}</button><button class="ibtn" id="mn-gear">${SVG.gear}</button></div>
      <div class="center"><div class="logo">${SVG.signal}<span data-t="title"></span></div><div class="tagline" data-t="tagline"></div><div class="mb"><button class="btn pri" id="mn-start"></button><button class="btn" id="mn-best" data-t="bestiary"></button></div></div>
      <div class="author" data-t="author"></div><div class="ver">v0.1 · <span data-t="showcase"></span></div></div>`;
    const $ = (s) => root.querySelector(s); UI.$ = $; UI.root = root;
    root.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { const v = +b.dataset.sp; if (v === 0) G.paused = !G.paused; else { G.paused = false; G.speed = v; } ev('click'); UI.refresh(); });
    root.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { ev('click'); UI.toggle(b.dataset.open); });
    root.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { ev('click'); UI.closePanel(); });
    root.querySelectorAll('.modal').forEach(m => m.addEventListener('pointerdown', (e) => { if (e.target === m) UI.closePanel(); }));
    root.querySelectorAll('[data-jt]').forEach(t => t.onclick = () => { UI.jtab = t.dataset.jt; UI.renderJournal(); });
    root.querySelectorAll('[data-bt]').forEach(t => t.onclick = () => { UI.btab = t.dataset.bt; UI.renderBestiary(); });
    $('#b-snd').onclick = () => UI.setMute(!UI.muted); $('#mn-snd').onclick = () => UI.setMute(!UI.muted);
    $('#mn-lang').onclick = () => UI.setLang(LANG === 'ru' ? 'en' : 'ru');
    $('#mn-gear').onclick = () => { ev('click'); UI.toggle('settings'); };
    $('#mn-start').onclick = () => UI.startGame();
    $('#mn-best').onclick = () => { ev('click'); UI.toggle('bestiary'); };
    $('#w-go').onclick = () => { ev('click'); UI.closePanel(); };
    UI.jtab = 'a'; UI.btab = 'chars'; UI.sel = 0;
    UI.resize(v); UI.applyLang(); UI.refresh();
    const touch = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0) || /[?&]touch/.test(location.search);
    G.touchMode = touch; document.body.classList.toggle('touch', touch);
    document.getElementById('loading').classList.add('hide');
    if (!RECORD && !/[?&]play/.test(location.search)) UI.openMenu(); else if (!RECORD) UI.startGame(true);
  },
  resize(v) { const s = Math.min(v.cssW, v.cssH); const dpr = v.pw / v.cssW; let u = clamp(9 + s * 0.009, 13, 22); if (dpr < 1.5) u = s >= 860 ? 20 : s >= 620 ? 16 : 14; document.documentElement.style.setProperty('--u', u + 'px');
    const px = Math.max(1, (v.P || 3) / (STYLE === 'hd' ? 2 : Math.min(2, PXD)) / dpr); document.documentElement.style.setProperty('--px', (Math.round(px * 4) / 4) + 'px'); document.body.classList.toggle('narrow', v.cssW < 560); UI.pixelFrames(); },
  // 9-slice pixel frames for every panel / button / slot, generated in code
  pixelFrames() { if (UI._pf) return; UI._pf = 1; const mk = (n, outer, hi, lo, fill, inner) => { const c = document.createElement('canvas'); c.width = c.height = n * 2 + 1; const x = c.getContext('2d'); const W = c.width; x.fillStyle = fill; x.fillRect(1, 1, W - 2, W - 2);
      x.fillStyle = outer; x.fillRect(1, 0, W - 2, 1); x.fillRect(1, W - 1, W - 2, 1); x.fillRect(0, 1, 1, W - 2); x.fillRect(W - 1, 1, 1, W - 2);
      x.fillStyle = hi; x.fillRect(1, 1, W - 2, 1); x.fillRect(1, 1, 1, W - 2); x.fillStyle = lo; x.fillRect(1, W - 2, W - 2, 1); x.fillRect(W - 2, 2, 1, W - 3);
      if (n >= 3 && inner) { x.fillStyle = inner; x.fillRect(2, 2, W - 4, 1); x.fillRect(2, 2, 1, W - 4); x.fillRect(2, W - 3, W - 4, 1); x.fillRect(W - 3, 2, 1, W - 4); x.fillStyle = fill; x.fillRect(3, 3, W - 6, W - 6); }
      return `url(${c.toDataURL()})`; };
    const st = document.documentElement.style;
    st.setProperty('--pf', mk(3, '#0b0807', '#8a6a44', '#2e2016', 'rgba(24,19,15,0.95)', '#4a3828'));
    st.setProperty('--pfs', mk(3, '#0b0807', '#4a3a2a', '#1a120c', 'rgba(14,11,9,0.88)', '#2a2018'));
    st.setProperty('--pfr', mk(3, '#0b0807', '#c05030', '#4a120c', 'rgba(38,14,12,0.92)', '#7a2818'));
    st.setProperty('--pfb', mk(2, '#0b0807', '#7a6040', '#241a12', '#3a2e22'));
    st.setProperty('--pfo', mk(2, '#0b0807', '#ffd27a', '#8a4a14', '#c8822c'));
    st.setProperty('--pfd', mk(2, '#0b0807', '#e07a6a', '#4a120c', '#8a2e24'));
    st.setProperty('--pfs2', mk(2, '#0b0807', '#3a3026', '#120e0a', 'rgba(10,8,7,0.85)'));
    st.setProperty('--pf1', mk(2, '#0b0807', '#6cc04a', '#24481a', 'rgba(14,22,10,0.88)'));
    st.setProperty('--pf2', mk(2, '#0b0807', '#4aa2f0', '#16385a', 'rgba(10,16,26,0.88)'));
    st.setProperty('--pfn', mk(3, '#04060b', '#5a6c8e', '#121826', 'rgba(16,22,38,0.84)', '#283450'));
    st.setProperty('--pfnb', mk(2, '#04060b', '#b8c0cc', '#353c4a', '#232a38'));
    st.setProperty('--pfno', mk(2, '#04060b', '#ffe2a0', '#7a5418', '#34301f'));
    st.setProperty('--pf3', mk(2, '#0b0807', '#f2a83a', '#5a3410', 'rgba(28,18,8,0.88)')); },
  applyLang() { UI.root.querySelectorAll('[data-t]').forEach(e => e.textContent = T(e.dataset.t)); document.documentElement.lang = LANG; UI.$('#mn-lang').textContent = LANG === 'ru' ? 'EN' : 'RU'; UI.$('#mn-start').textContent = G.everStarted ? T('cont') : T('start'); UI.refresh(); if (G.uiOpen) UI.renderPanel(G.uiOpen); },
  setLang(l) { LANG = l; try { localStorage.setItem('ds_lang', l); } catch (e) {} ev('click'); UI.applyLang(); },
  setMute(m) { UI.muted = m; try { localStorage.setItem('ds_mute', m ? '1' : '0'); } catch (e) {} if (window.SND) { if (m) SND.ac.suspend(); else SND.ac.resume(); } const ic = m ? SVG.sndOff : SVG.sndOn; UI.$('#b-snd').innerHTML = ic; UI.$('#mn-snd').innerHTML = ic; if (G.uiOpen === 'settings') UI.renderSettings(); },
  openMenu() { G.uiOpen = 'menu'; UI.$('#menu').classList.add('open'); document.body.classList.add('hud-off'); UI.$('#mn-start').textContent = G.everStarted ? T('cont') : T('start'); },
  startGame(skipWelcome) { unlockAudio(); ev('click'); UI.$('#menu').classList.remove('open'); document.body.classList.remove('hud-off'); G.uiOpen = null; G.camOverride = null; G.camSnap = 1; const first = !G.everStarted; G.everStarted = true; G.started = true; if (first && !skipWelcome) setTimeout0(0.4, () => UI.welcome()); },
  welcome() { UI.openModal('welcome'); ev('paper'); },
  openModal(name) { UI.root.querySelectorAll('.modal').forEach(m => m.classList.remove('open')); const m = UI.$('#m-' + name); if (!m) return; m.classList.add('open'); G.uiOpen = name; UI.renderPanel(name); },
  toggle(name) { if (G.uiOpen === name) { UI.closePanel(); return; } if (G.uiOpen === 'menu' && name !== 'settings' && name !== 'bestiary') return; UI.prevMenu = G.uiOpen === 'menu'; if (UI.prevMenu) UI.$('#menu').classList.remove('open'); UI.openModal(name); ev('open'); },
  closePanel() { UI.root.querySelectorAll('.modal').forEach(m => m.classList.remove('open')); G.uiOpen = null; if (UI.prevMenu) { UI.prevMenu = false; UI.openMenu(); } },
  renderPanel(n) { if (n === 'inv') UI.renderInv(); if (n === 'journal') UI.renderJournal(); if (n === 'trader') UI.renderTrader(); if (n === 'bestiary') UI.renderBestiary(); if (n === 'settings') UI.renderSettings(); },
  slotHTML(id, n, extra = '') { if (!id) return `<div class="slot empty ${extra}"></div>`; const it = ITEMS[id]; return `<div class="slot r${it.r} ${extra}" title="${NM(it)}"><img src="${ICON_URL[id]}" alt="">${n > 1 ? `<span class="n">${n}</span>` : ''}</div>`; },
  toast(txt, cls = '') { const box = UI.$('#toasts'); const d = document.createElement('div'); d.className = 'toast ' + cls; d.textContent = txt; d._exp = G.t + 2.4; box.appendChild(d); while (box.children.length > 4) box.firstChild.remove(); },
  refresh() {
    if (!UI.$) return; const $ = UI.$;
    // objectives
    const ul = $('#obj ul'); ul.innerHTML = G.quests.slice(0, 5).map(q => { const Q = QUESTS.find(x => x.id === q.id); const pr = Q.n ? `${Math.min(q.prog || 0, Q.n)}/${Q.n}` : (q.done ? '' : '+' + Q.reward); return `<li class="${q.done ? 'done' : ''}"><span class="cb">${q.done ? '✔' : ''}</span><span>${NM(Q)}</span><span class="pr">${pr}</span></li>`; }).join('') || `<li style="color:var(--dim)">${T('empty')}</li>`;
    $('#s-coins').textContent = G.coins; $('#s-ammo').textContent = (G.weapon === 'pistol' || G.weapon === 'rifle' || G.weapon === 'goldrifle') ? G.ammo : '—';
    $('#slots').innerHTML = G.quick.map((id, i) => { const have = id && invHas(id); return UI.slotHTML(have ? id : null, have, (G.weapon === id ? 'act' : '')).replace('<div class="slot', `<div data-q="${i}" class="slot`).replace(/<\/div>$/, `<span class="k">${i + 1}</span></div>`); }).join('');
    $('#slots').querySelectorAll('[data-q]').forEach(s => s.onclick = () => useQuick(+s.dataset.q));
    UI.root.querySelectorAll('[data-sp]').forEach(b => { const v = +b.dataset.sp; b.classList.toggle('on', v === 0 ? G.paused : (!G.paused && G.speed === v)); });
    if (G.uiOpen === 'inv') UI.renderInv(); if (G.uiOpen === 'trader') UI.renderTrader(); if (G.uiOpen === 'journal') UI.renderJournal();
  },
  frame() {
    if (!UI.$) return; const $ = UI.$;
    const h = Math.floor(G.time / 60) % 24, m = Math.floor(G.time % 60); const ts = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    if (UI._ts !== ts) { UI._ts = ts; $('#clock .tm b').textContent = ts; $('#clock .tm small').textContent = T('day') + ' ' + G.day + (G.paused ? ' · ' + T('paused') : ''); const night = nightK() > 0.5; if (UI._night !== night) { UI._night = night; $('#clock .moon').innerHTML = night ? SVG.moon : SVG.sun; } }
    const hp = Math.round(G.hp); if (UI._hp !== hp) { UI._hp = hp; $('.hp .bar i').style.width = (G.hp / G.maxHp * 100) + '%'; $('.hp .num').textContent = hp; }
    // boss bar
    const boss = G.ents.find(e => e.key === 'boss'); const show = boss && !boss.dead && Math.hypot(boss.x - G.player.x, boss.y - G.player.y) < 230; const bb = $('#bossbar'); if (show !== UI._bs) { UI._bs = show; bb.style.display = show ? 'block' : 'none'; $('#bossbar .nm').textContent = T('boss') + ' · ' + NM({ ru: CHARS.boss.name[0], en: CHARS.boss.name[1] }).replace(/^Босс: |^Boss: /, ''); } if (show) $('#bossbar .bb i').style.width = (boss.hp / boss.maxHp * 100) + '%';
    for (const d of [...$('#toasts').children]) { if (G.t > d._exp) d.classList.add('out'); if (G.t > d._exp + 0.45) d.remove(); }
    $('#btn-act') && $('#btn-act').classList.toggle('ready', !!G.prompt);
    if (G.uiOpen === 'bestiary') UI.animBestiary();
    if (UI.dlgPortrait) UI.drawPortrait();
  },
  // ---------- dialog ----------
  dialog(name, text, opts, key) { const d = UI.$('#dialog'); d.classList.add('open'); G.dialog = { opts }; d.querySelector('.dn').textContent = name; d.querySelector('.db').innerHTML = ''; UI.dlgPortrait = key; UI.typeText(d.querySelector('.dt'), text);
    opts.forEach((o, i) => { const b = document.createElement('button'); b.className = 'btn sm' + (i === 0 ? ' pri' : ''); b.textContent = o.t; b.onclick = () => { ev('click'); o.f(); UI.closeDialog(); }; d.querySelector('.db').appendChild(b); }); },
  typeText(el, text) { clearInterval(UI._tt); let i = 0; el.textContent = ''; UI._tt = setInterval(() => { i += 2; el.textContent = text.slice(0, i); if (i % 6 === 0) ev('blip'); if (i >= text.length) clearInterval(UI._tt); }, RECORD ? 1 : 22); if (RECORD) { el.textContent = text; clearInterval(UI._tt); } },
  closeDialog() { UI.$('#dialog').classList.remove('open'); G.dialog = null; UI.dlgPortrait = null; },
  drawPortrait() { const cv = UI.$('#dialog canvas'), x = cv.getContext('2d'); x.clearRect(0, 0, 96, 96); const fr = charFrame(UI.dlgPortrait, 'down', 'idle', G.t * 2.5); x.imageSmoothingEnabled = SMOOTH; x.imageSmoothingQuality = "high"; const s = CHARS[UI.dlgPortrait].type === 'h' ? 4 : 2, rows = Math.min(fr.h, CHARS[UI.dlgPortrait].type === 'h' ? 22 : 40); x.drawImage(fr.c, 0, 0, fr.c.width, rows * fr.c.height / fr.h, Math.round(48 - fr.ax * s), 92 - rows * s, fr.w * s, rows * s); },
  // ---------- inventory ----------
  renderInv() { const b = UI.$('#inv .pbody'); const slots = []; for (let i = 0; i < 20; i++) { const s = G.inv[i]; slots.push(s ? UI.slotHTML(s.id, s.n, i === UI.sel ? 'sel' : '').replace('<div class="slot', `<div data-i="${i}" class="slot`) : `<div class="slot empty"></div>`); }
    const s = G.inv[UI.sel] || G.inv[0]; let det = ''; if (s) { const it = ITEMS[s.id]; const R2 = RARITY[it.r]; det = `<div class="big" style="border-color:${R2.col}">${`<img src="${ICON_URL[s.id]}">`}</div><h3 style="color:${R2.col}">${NM(it)}</h3><div class="rar" style="color:${R2.col}">${NM(R2)}</div><p>${LANG === 'ru' ? it.dru : it.den}</p><div class="row"><span>${T('price')}</span><span class="coinline">${SVG.coin}${it.p}</span></div>${it.w ? `<button class="btn sm pri" id="inv-eq">${LANG === 'ru' ? 'Экипировать' : 'Equip'}</button>` : s.id === 'medkit' || s.id === 'food' || s.id === 'water' ? `<button class="btn sm pri" id="inv-use">${LANG === 'ru' ? 'Использовать' : 'Use'}</button>` : ''}`; }
    b.innerHTML = `<div><div class="grid">${slots.join('')}</div><div class="legend">${RARITY.map(r => `<span><i style="border-color:${r.col};background:${rgba(r.col, 0.25)}"></i>${NM(r)}</span>`).join('')}</div></div><div class="det">${det}</div>`;
    b.querySelectorAll('[data-i]').forEach(e => e.onclick = () => { UI.sel = +e.dataset.i; ev('click'); UI.renderInv(); });
    const eq = b.querySelector('#inv-eq'); if (eq) eq.onclick = () => { G.weapon = s.id; if (!G.ammo && s.id !== 'bat' && s.id !== 'spikebat') G.ammo = 30; ev('equip'); UI.refresh(); };
    const us = b.querySelector('#inv-use'); if (us) us.onclick = () => { invTake(s.id); G.hp = Math.min(G.maxHp, G.hp + (s.id === 'medkit' ? 60 : s.id === 'food' ? 20 : 10)); ev('heal'); UI.refresh(); };
  },
  // ---------- journal ----------
  renderJournal() { const b = UI.$('#journal .pbody'); UI.root.querySelectorAll('[data-jt]').forEach(t => t.classList.toggle('on', t.dataset.jt === UI.jtab));
    if (UI.jtab === 'a') { b.innerHTML = G.quests.length ? G.quests.map((q, i) => { const Q = QUESTS.find(x => x.id === q.id); return `<div class="q ${q.done ? 'done' : ''}"><div class="qi">${QICON[Q.t]}</div><div class="qt"><b>${NM(Q)}</b><small>${q.done ? '✔ ' + (LANG === 'ru' ? 'Выполнено' : 'Completed') : (Q.n ? `${q.prog || 0}/${Q.n}` : (LANG === 'ru' ? 'Выдал: ' : 'From: ') + (q.id === 4 ? T('npcCiv') : (LANG === 'ru' ? 'Записка у костра' : 'Note at the campfire')))}</small></div><div class="rw coinline">${SVG.coin}${Q.reward}</div><button class="ibtn del" data-del="${i}" title="${T('del')}">${SVG.trash}</button></div>`; }).join('') : `<div style="color:var(--dim);padding:1em">${T('empty')}</div>`;
      b.querySelectorAll('[data-del]').forEach(e => e.onclick = () => { G.quests.splice(+e.dataset.del, 1); ev('trash'); UI.refresh(); UI.renderJournal(); }); }
    else b.innerHTML = QUESTS.map(Q => `<div class="q"><span class="num">${Q.id}.</span><div class="qi">${QICON[Q.t]}</div><div class="qt"><b>${NM(Q)}</b><small>${Q.t}${Q.give ? ' · ' + NM(ITEMS[Q.give]) : ''}</small></div><div class="rw coinline">${SVG.coin}${Q.reward}</div></div>`).join(''); },
  // ---------- trader ----------
  openTrader() { UI.openModal('trader'); },
  renderTrader() { const b = UI.$('#trade .pbody'); const sellP = (id) => Math.max(1, Math.round(ITEMS[id].p * 0.4));
    b.innerHTML = `<div class="tcol"><h4><span>${T('goods')}</span><span class="coinline">${T('coins')}: ${SVG.coin}${G.coins}</span></h4>${G.traderStock.map(id => `<div class="trow">${UI.slotHTML(id, 1)}<div class="nm">${NM(ITEMS[id])}<small style="color:${RARITY[ITEMS[id].r].col}">${NM(RARITY[ITEMS[id].r])}</small></div><span class="pr coinline">${SVG.coin}${ITEMS[id].p}</span><button class="btn sm pri" data-buy="${id}">${T('buy')}</button></div>`).join('')}</div>
    <div class="tcol"><h4><span>${T('yourItems')}</span><span class="coinline">${T('budget')}: ${SVG.coin}${G.traderBudget}</span></h4>${G.inv.map((s, i) => `<div class="trow">${UI.slotHTML(s.id, s.n)}<div class="nm">${NM(ITEMS[s.id])}<small style="color:${RARITY[ITEMS[s.id].r].col}">${NM(RARITY[ITEMS[s.id].r])}</small></div><span class="pr coinline">${SVG.coin}${sellP(s.id)}</span><button class="btn sm" data-sell="${s.id}">${T('sell')}</button></div>`).join('')}</div>`;
    b.querySelectorAll('[data-buy]').forEach(e => e.onclick = () => { const id = e.dataset.buy, p = ITEMS[id].p; if (G.coins < p) { UI.toast(T('noMoney'), 'red'); ev('deny'); return; } G.coins -= p; G.traderBudget += p; invAdd(id); if (id === 'pistol') G.ammo += 12; if (id === 'rifle') G.ammo += 30; if (id === 'ammo') G.ammo += 20; ev('coin'); UI.toast(T('bought') + ': ' + NM(ITEMS[id]), 'r' + ITEMS[id].r); UI.refresh(); });
    b.querySelectorAll('[data-sell]').forEach(e => e.onclick = () => { const id = e.dataset.sell, p = sellP(id); if (G.traderBudget < p) { UI.toast(T('noBudget'), 'red'); ev('deny'); return; } invTake(id); G.coins += p; G.traderBudget -= p; ev('coin'); UI.toast(T('sold') + ': ' + NM(ITEMS[id]) + ' +' + p, 'gold'); UI.refresh(); }); },
  // ---------- settings ----------
  renderSettings() { const b = UI.$('#settings .pbody');
    b.innerHTML = `<div class="srow"><span>${T('sound')}</span><div class="seg"><button class="btn sm ${!UI.muted ? 'on' : ''}" data-snd="1">${T('on')}</button><button class="btn sm ${UI.muted ? 'on' : ''}" data-snd="0">${T('off')}</button></div></div>
    <div class="srow"><span>${T('lang')}</span><div class="seg"><button class="btn sm ${LANG === 'ru' ? 'on' : ''}" data-lg="ru">RU</button><button class="btn sm ${LANG === 'en' ? 'on' : ''}" data-lg="en">EN</button></div></div>
    <div class="srow" style="border:none"><span></span><button class="btn sm danger" id="st-reset">${T('reset')}</button></div><div id="st-confirm"></div>`;
    b.querySelectorAll('[data-snd]').forEach(e => e.onclick = () => { UI.setMute(e.dataset.snd === '0'); UI.renderSettings(); });
    b.querySelectorAll('[data-lg]').forEach(e => e.onclick = () => UI.setLang(e.dataset.lg));
    b.querySelector('#st-reset').onclick = () => { b.querySelector('#st-confirm').innerHTML = `<p style="font-size:.85em;color:#ffb0a0;margin:.4em 0">${T('resetQ')}</p><div style="display:flex;gap:.5em"><button class="btn sm danger" id="st-y">${T('yes')}</button><button class="btn sm" id="st-n">${T('no')}</button></div>`; b.querySelector('#st-y').onclick = () => { try { localStorage.removeItem('ds_save'); } catch (e) {} location.reload(); }; b.querySelector('#st-n').onclick = () => UI.renderSettings(); }; },
  // ---------- bestiary ----------
  renderBestiary() { const b = UI.$('#best .pbody'); UI.root.querySelectorAll('[data-bt]').forEach(t => t.classList.toggle('on', t.dataset.bt === UI.btab));
    const groups = { chars: ['player', 'civilian', 'trader', 'bandit', 'survivorA', 'survivorB'], animals: ['wolf', 'bear', 'tiger', 'boar', 'cow', 'dog', 'cat'], monsters: ['boss', 'zombie', 'mutant', 'mutdog'] };
    if (UI.btab === 'items') { b.innerHTML = [3, 2, 1, 0].map(r => `<div class="rsec"><h4 style="color:${RARITY[r].col}">${NM(RARITY[r])}<i></i></h4><div class="icons">${Object.keys(ITEMS).filter(id => ITEMS[id].r === r).map(id => `<div class="it">${UI.slotHTML(id, 1)}<span>${NM(ITEMS[id])}</span><em>${ITEMS[id].p} ¢</em></div>`).join('')}</div></div>`).join(''); UI.bcards = []; return; }
    const keys = groups[UI.btab]; const sub = (k) => { const d = ENEMY[k]; if (k === 'cow' || k === 'dog' || k === 'cat') return LANG === 'ru' ? 'ферма · питомец' : 'farm · pet'; if (!d) return LANG === 'ru' ? 'нейтральный' : 'neutral'; return `HP ${d.hp} · ${T('dmg')} ${d.dmg}`; };
    b.innerHTML = `<div class="cards">${keys.map(k => `<div class="card ${k === 'boss' ? 'boss' : ''}"><canvas width="${k === 'boss' ? 480 : 240}" height="${k === 'boss' ? 480 : 240}" data-k="${k}"></canvas><b>${LANG === 'ru' ? CHARS[k].name[0] : CHARS[k].name[1]}</b><small>${sub(k)}</small></div>`).join('')}</div>`;
    UI.bcards = [...b.querySelectorAll('canvas')]; },
  animBestiary() { if (!UI.bcards || !UI.bcards.length) return; const t = G.t;
    for (const cv of UI.bcards) { const k = cv.dataset.k, x = cv.getContext('2d'), CW = cv.width; x.clearRect(0, 0, CW, CW); const def = CHARS[k]; const cyc = (t * 0.5) % 3; const anim = cyc < 1 ? 'idle' : cyc < 2 ? 'walk' : 'attack'; const ft = anim === 'idle' ? t * 3 : anim === 'walk' ? t * 10 : t * 7; const dirs = def.type === 'h' ? ['down', 'side'] : ['side']; const dir = dirs[Math.floor(t * 0.5 / 3) % dirs.length];
      const S = SPR[k] && SPR[k][dir]; const an = def.type === 'h' && S && S.attack === S.idle && anim === 'attack' ? 'run' : anim; const fr = charFrame(k, dir, an, an === 'run' ? t * 12 : ft); const ref = charFrame(k, dir, 'idle', 0);
      const sc = Math.max(1, Math.floor(Math.min((CW - 16) / (ref.w * (def.type === 'h' ? 1.9 : 1.15)), (CW - 30) / (ref.h * (def.type === 'h' ? 1.3 : 1.1))))); const w = fr.w * sc, h = fr.h * sc;
      const X = Math.round(CW / 2 - fr.ax * sc), Y = Math.round(CW - 18 - fr.ay * sc);
      x.fillStyle = 'rgba(0,0,0,0.4)'; const sw = Math.round(charShadow(k) * PD * sc); if (SMOOTH) { x.beginPath(); x.ellipse(CW / 2, CW - 18, sw, sw * 0.32, 0, 0, 7); x.fill(); } else for (let i = 0; i < 3; i++) { const ww = sw * (1 - i * 0.22); x.fillRect(Math.round(CW / 2 - ww), CW - 18 - sc * (2 - i) + sc, Math.round(ww * 2), sc); }
      x.imageSmoothingEnabled = SMOOTH; x.imageSmoothingQuality = "high"; x.drawImage(fr.c, X, Y, w, h);
      x.fillStyle = 'rgba(230,210,170,0.55)'; x.font = SMOOTH ? `600 ${CW > 300 ? 26 : 13}px ${WFONT}, sans-serif` : `${CW > 300 ? 32 : 16}px Tiny5, monospace`; x.textAlign = 'right'; x.fillText(an.toUpperCase(), CW - 8, CW > 300 ? 34 : 20); }
  },
};
