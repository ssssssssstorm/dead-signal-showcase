'use strict';
// ===== Camp set-dressing added in the reference pass: stone-ring firepit, workshop, picket fence + gate,
// firewood stack, flowers, tall grass, pebbles. Loaded after art_env.js; extends ENV inside bakeAllEnv.
function campfirePit() { return bake(44, 26, 22, 16, (ctx) => { ctx.translate(22, 16);
  D.ell(ctx, 0, -1, 13, 5.6, '#2a2420', null); D.ell(ctx, 0, -1, 9, 3.8, '#1a120e', null);
  for (let i = 0; i < 4; i++) D.ell(ctx, -4 + i * 2.6, -1 + (i % 2) * 0.8, 1.6, 0.9, i % 2 ? '#e86a1c' : '#ffb040', null);
  D.line(ctx, [[-8, 1], [6, -4]], OUT, 3.4); D.line(ctx, [[-8, 1], [6, -4]], '#5a3a22', 2.2); D.line(ctx, [[-6, -4.4], [8, 0.6]], OUT, 3.4); D.line(ctx, [[-6, -4.4], [8, 0.6]], '#6a4428', 2.2); D.line(ctx, [[-7, -1], [7, -2]], OUT, 3); D.line(ctx, [[-7, -1], [7, -2]], '#4a3020', 1.8);
  const n = 14; const order = []; for (let i = 0; i < n; i++) order.push(i); order.sort((a, b) => Math.sin(a / n * TAU) - Math.sin(b / n * TAU));
  for (const i of order) { const a = i / n * TAU, x = Math.cos(a) * 15.5, y = Math.sin(a) * 6.6 - 1; const tone = ['#7c7874', '#928c84', '#686460', '#86807a'][i % 4]; D.ell(ctx, x, y, 3.6, 2.7, tone, OUT, 1.2); D.ell(ctx, x - 0.9, y - 0.9, 1.6, 0.9, shade(tone, 0.3), null); }
}); }
function workshop() { return bake(84, 70, 42, 64, (ctx) => { ctx.translate(42, 64); const r = R.make(17);
  // back wall of vertical planks
  D.rr(ctx, -34, -48, 68, 36, 0.5, '#5a3c26', OUT, 1.4); for (let x = -32; x < 34; x += 4.5) { D.line(ctx, [[x, -47], [x, -13]], 'rgba(20,10,6,0.6)', 0.9); D.line(ctx, [[x + 1.2, -47], [x + 1.2, -13]], 'rgba(255,210,160,0.12)', 0.8); }
  // tools hanging on the wall
  D.blob(ctx, [[-28, -42], [-16, -42], [-16, -37], [-28, -36]], '#a8aeb4', OUT, 0.9); D.rr(ctx, -31, -43, 4, 7, 1, '#7a5030', OUT, 0.8); // saw
  for (let k = 0; k < 6; k++) D.line(ctx, [[-27 + k * 2, -36.5], [-26 + k * 2, -35.4]], '#5a6066', 0.5);
  D.line(ctx, [[-10, -44], [-10, -28]], OUT, 2.6); D.line(ctx, [[-10, -44], [-10, -28]], '#8a6440', 1.4); D.blob(ctx, [[-13, -44], [-6, -44], [-6, -40], [-12, -39]], '#9aa0a6', OUT, 0.9); // axe
  D.line(ctx, [[-1, -44], [-1, -31]], OUT, 2.4); D.line(ctx, [[-1, -44], [-1, -31]], '#9a7448', 1.2); D.rr(ctx, -4, -46, 6, 3.4, 0.5, '#6a6e74', OUT, 0.8); // hammer
  D.ell(ctx, 10, -38, 4.2, 4.2, null, OUT, 2.2); D.ell(ctx, 10, -38, 4.2, 4.2, null, '#b8a070', 1.1); // rope coil
  D.line(ctx, [[20, -44], [24, -30]], OUT, 2.4); D.line(ctx, [[20, -44], [24, -30]], '#8a8e94', 1.2); D.line(ctx, [[25, -44], [27, -30]], OUT, 2.4); D.line(ctx, [[25, -44], [27, -30]], '#7a5030', 1.2); // shovel + rake handle
  // slate-blue plank roof (lean-to)
  D.blob(ctx, [[-40, -50], [40, -50], [37, -64], [-37, -64]], '#3c4a64', OUT, 1.6);
  for (let x = -38; x < 40; x += 5) D.line(ctx, [[x, -50], [x + (x / 40) * -3, -64]], 'rgba(10,12,24,0.7)', 0.9);
  D.line(ctx, [[-37, -61.5], [37, -61.5]], 'rgba(150,170,210,0.45)', 1.2); D.rr(ctx, -41, -51.5, 82, 3.4, 0.5, '#2c3850', OUT, 1);
  // posts
  for (const x of [-36, 33]) D.rr(ctx, x, -50, 3.4, 50, 0.4, '#4a3020', OUT, 1);
  // workbench with clutter
  D.rr(ctx, -28, -24, 44, 4.6, 0.6, '#9a7044', OUT, 1.1); D.line(ctx, [[-27, -22.6], [15, -22.6]], 'rgba(255,220,170,0.35)', 0.8);
  for (const x of [-26, 11]) D.rr(ctx, x, -20, 3, 18, 0.3, '#5a3c26', OUT, 0.9); D.rr(ctx, -26, -9, 40, 2.4, 0.3, '#5a3c26', OUT, 0.8);
  D.rr(ctx, -23, -29, 7, 5, 0.6, '#6a7078', OUT, 0.8); D.rr(ctx, -21, -31, 3, 2.4, 0.3, '#4a4e54', OUT, 0.6); // vise
  D.rr(ctx, -12, -27, 8, 3, 0.4, '#d8ccb0', OUT, 0.7); D.rr(ctx, -2, -30, 4, 6, 0.6, '#8a4a30', OUT, 0.8); D.ell(ctx, 6, -26, 3, 1.6, '#4a6a8a', OUT, 0.8); // papers, can, plate
  D.rr(ctx, -20, -8, 9, 6, 0.6, '#6a4c30', OUT, 0.8); D.rr(ctx, -6, -6, 7, 5, 0.6, '#7a5a3a', OUT, 0.8); // boxes under bench
  // barrel + grinding stone at the front
  D.rr(ctx, 20, -16, 12, 16, 3, '#7a5030', OUT, 1.2); D.line(ctx, [[20.5, -12], [31.5, -12]], '#3a3a3a', 1.2); D.line(ctx, [[20.5, -4], [31.5, -4]], '#3a3a3a', 1.2); D.ell(ctx, 26, -16, 6, 2, '#5a3a22', OUT, 1);
  D.ell(ctx, -34, -6, 5, 5, '#8a8a86', OUT, 1.2); D.ell(ctx, -34, -6, 1.3, 1.3, '#4a4a48', null); D.rr(ctx, -36, -2, 4, 2.4, 0.3, '#4a3020', OUT, 0.8);
}); }
function picketH(len, col = '#6e4c32') { return bake(len + 4, 26, 2, 23, (ctx) => { ctx.translate(2, 23);
  D.rr(ctx, -1, -15, len + 2, 3, 0.5, shade(col, -0.25), OUT, 1); D.rr(ctx, -1, -7, len + 2, 3, 0.5, shade(col, -0.25), OUT, 1);
  for (let x = 0; x <= len - 3; x += 5) { D.blob(ctx, [[x, 0], [x, -17], [x + 1.8, -20], [x + 3.6, -17], [x + 3.6, 0]], col, OUT, 1.1); D.line(ctx, [[x + 1, -17], [x + 1, -1]], shade(col, 0.25), 0.8); D.line(ctx, [[x + 2.9, -16], [x + 2.9, -1]], shade(col, -0.3), 0.6); }
}); }
function gatePost() { return bake(10, 30, 5, 27, (ctx) => { ctx.translate(5, 27); D.rr(ctx, -2.6, -24, 5.2, 24, 0.5, '#5a3c26', OUT, 1.2); D.rr(ctx, -3.6, -26, 7.2, 3, 0.8, '#7a5634', OUT, 1); D.line(ctx, [[-1.4, -22], [-1.4, -1]], 'rgba(255,220,170,0.25)', 0.8); }); }
function gateLeaf(dir) { return bake(24, 34, 12, 28, (ctx) => { ctx.translate(12, 28); ctx.transform(0.55, dir * 0.42, 0, 1, 0, 0); ctx.translate(dir > 0 ? 0 : -20, 0);
  D.rr(ctx, -0.5, -14, 21, 2.6, 0.4, '#5a3c26', OUT, 1); D.rr(ctx, -0.5, -6, 21, 2.6, 0.4, '#5a3c26', OUT, 1);
  for (let x = 0; x <= 17; x += 4.5) D.blob(ctx, [[x, 0], [x, -16], [x + 1.6, -18.5], [x + 3.2, -16], [x + 3.2, 0]], '#7a5636', OUT, 1);
}); }
function woodStack() { return bake(40, 30, 20, 26, (ctx) => { ctx.translate(20, 26);
  D.rr(ctx, -17, -2, 34, 2.4, 0.3, '#4a3020', OUT, 0.8);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - (row > 2 ? 1 : 0); i++) { const x = -13.5 + i * 5.4 + (row % 2) * 2.7, y = -5 - row * 4.6; D.ell(ctx, x, y, 2.8, 2.5, '#c89a62', OUT, 1); D.ell(ctx, x - 0.3, y - 0.2, 1.4, 1.2, null, '#8a5e38', 0.6); D.ell(ctx, x, y, 0.4, 0.4, '#8a5e38', null); }
  D.line(ctx, [[14, -2], [17, -26]], OUT, 2.4); D.line(ctx, [[14, -2], [17, -26]], '#7a5030', 1.2); D.blob(ctx, [[15.5, -27], [21, -26], [20, -22], [16.5, -23]], '#a0a6ac', OUT, 0.8); // axe leaning
}); }
function flowerClump(seed, col) { const r = R.make(seed); return bake(16, 12, 8, 10, (ctx) => { ctx.translate(8, 10);
  const n = 3 + (seed % 3); for (let i = 0; i < n; i++) { const x = r.range(-5, 5), y = r.range(-3, 0), h = r.range(3, 6); D.line(ctx, [[x, y], [x + r.range(-0.6, 0.6), y - h]], '#2e5a2a', 1); D.ell(ctx, x - 1.4, y - h + 0.6, 1.2, 0.9, '#3e7a32', null); D.ell(ctx, x, y - h, 1.7, 1.5, col, OUT, 0.9); D.ell(ctx, x, y - h, 0.55, 0.55, col === '#f2d24a' ? '#c06a1a' : '#f2d24a', null); }
}); }
function tallGrass(seed, col) { const r = R.make(seed); return bake(24, 24, 12, 22, (ctx) => { ctx.translate(12, 22);
  for (let i = 0; i < 14; i++) { const x = r.range(-7, 7), h = r.range(9, 19), b = r.range(-4, 4); D.line(ctx, [[x, 0], [x + b * 0.4, -h * 0.6], [x + b, -h]], OUT, 2.2); }
  const r3 = R.make(seed);
  for (let i = 0; i < 14; i++) { const x = r3.range(-7, 7), h = r3.range(9, 19), b = r3.range(-4, 4); D.line(ctx, [[x, 0], [x + b * 0.4, -h * 0.6], [x + b, -h]], i % 3 === 0 ? shade(col, 0.3) : i % 3 === 1 ? col : shade(col, -0.25), 1.1); }
}); }
function pebbles(seed) { const r = R.make(seed); return bake(16, 9, 8, 7, (ctx) => { ctx.translate(8, 7); for (let i = 0; i < 3; i++) { const t = r.pick(['#8a8680', '#a29c92', '#6e6a64']); D.ell(ctx, r.range(-4.5, 4.5), r.range(-3, 0), r.range(1.6, 2.6), r.range(1.1, 1.8), t, OUT, 0.9); } }); }
(() => { const base = bakeAllEnv; bakeAllEnv = function () { base();
  ENV.workshop = workshop(); ENV.picket = picketH(30); ENV.gatePost = gatePost(); ENV.gateL = gateLeaf(-1); ENV.gateR = gateLeaf(1); ENV.woodStack = woodStack();
  ENV.flowers = ['#f4f0e4', '#f2d24a', '#b48ae0', '#e8644a', '#f4f0e4', '#f2d24a'].map((c, i) => flowerClump(60 + i, c));
  ENV.tallGrass = [tallGrass(71, '#5e8a3e'), tallGrass(72, '#76863c'), tallGrass(73, '#4a7a46')]; ENV.pebbles = [pebbles(81), pebbles(82), pebbles(83)];
}; })();
