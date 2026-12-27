/* =====================================================================
   AI Model Strengths — camera, springs, marker shapes, 2D chart & labels
   ===================================================================== */
'use strict';

/* ---------------- dirty tracking ---------------- */
let chartDirty = true, uiDirty = true, uiAnimating = false;
function markDirty(uiToo = true) {
  chartDirty = true;
  if (uiToo) uiDirty = true;
  if (typeof wake === 'function') wake();
}

/* ---------------- camera & viewport ---------------- */
const cam = { x: 0, y: 0, z: .5, tx: 0, ty: 0, tz: .5, vx: 0, vy: 0, fly: true };
const vp = { l: 0, r: 0, t: 0, b: 0, ok: false };
let userMoved = false, focusTest = null, mot = 0, mdx = 0, mdy = 0, kick = 1;
const panelW = () => 358 + Math.max(0, LOOK.size - 1) * 200; // right-hand card plus its margins
function vpTarget() {
  const l = sideOpen && !cine && W > 560 ? $('side').offsetWidth + 28 : 0;
  const r = (focusTest != null || !$('fx').hidden) && W > 800 && !cine ? panelW() : 0;
  return { l, r: W - r, t: cine ? 0 : 60 * Math.max(1, LOOK.size), b: cine ? H : H - (view === 'cost' ? 84 : 30) };
}
const PW = R * 6.4, LANE = -PW / 2 - R * .8; let PH = R * 3.4;
// The cost plot's height follows the screen shape so it fills the space.
function plotFit() { const b = vpTarget(); PH = clamp(PW * (b.b - b.t - 110) / Math.max(200, b.r - b.l - 200), R * 2.2, R * 6); }
let galCache = null;
// Gallery grid: picks the column count that makes the shapes biggest while leaving
// pixel room above each shape for its name and below it for the two caption lines.
const GAL_TOP = 26, GAL_CAP = 36;
function galGrid() {
  if (galCache) return galCache;
  const box = vpTarget(), n = ORDER.length, w = box.r - box.l - 24, h = box.b - box.t - 16, D2 = 2 * B2, top = GAL_TOP * LOOK.size, cap = GAL_CAP * LOOK.size; let b = null;
  for (let c = 1; c <= n; c++) {
    const rows = Math.ceil(n / c), z = Math.min((w / c - 18) / D2, (h / rows - top - cap - 8) / D2);
    if (z > 0 && (!b || z > b.z)) b = { c, rows, z };
  }
  if (!b) b = { c: 5, rows: 4, z: .1 };
  const SX = Math.min(w / b.c / b.z, D2 * 1.7), SY = Math.min(h / b.rows / b.z, D2 + (top + cap + 40) / b.z), dy = (cap - top) / 2 / b.z;
  const pos = ORDER.map((_, j) => { const row = Math.floor(j / b.c), col = j % b.c, inRow = row === b.rows - 1 ? n - row * b.c : b.c;
    return [(col - (inRow - 1) / 2) * SX, (row - (b.rows - 1) / 2) * SY - dy]; });
  return (galCache = { ...b, pos, SX, SY });
}
const fitText = (font, s, max) => { if (tw(font, s) <= max) return s; while (s.length > 2 && tw(font, s + '…') > max) s = s.slice(0, -1); return s + '…'; };
const multi = () => pies.length > 1 && (view === 'radar' || view === 'table') && !is3D();
// World centre of every chart at the default zoom z: two side by side, three or four in two rows.
function pieGrid() {
  const n = pies.length, b = vpTarget(), cols = 2, rows = n > 2 ? 2 : 1, padX = 130 * LOOK.size, padY = 40 * LOOK.size;
  const z = Math.max(.1, Math.min(((b.r - b.l) / cols - 2 * padX) / (2 * B2), ((b.b - b.t) / rows - 2 * padY) / (2 * B2)));
  const SX = 2 * B2 + 2 * padX / z, SY = 2 * B2 + 2 * padY / z;
  return { z, padX, padY, pos: pies.map((_, k) => [n === 3 && k === 2 ? 0 : (k % 2 - .5) * SX, rows > 1 ? (Math.floor(k / 2) - .5) * SY : 0]) };
}
// the chart nearest a screen point; with `inside`, only if the point is on or close to it
function pieAt(x, y, inside) {
  if (!multi()) return act;
  let best = act, bd = Infinity;
  pieGrid().pos.forEach(([ox, oy], k) => { const [sx, sy] = S(ox, oy), d = Math.hypot(x - sx, y - sy); if (d < bd) { bd = d; best = k; } });
  return inside && bd > B2 * cam.z + 40 ? act : best;
}
let dropPie = null; // chart a dragged model is over
function fitFor(v) {
  const b = vpTarget(), w = b.r - b.l, h = b.b - b.t;
  if (v === 'radar' && multi()) return { x: 0, y: 0, z: pieGrid().z };
  if (v === 'gallery') return { x: 0, y: 0, z: galGrid().z };
  if (v === 'cost') return { x: -R * .35, y: R * .12, z: Math.max(.15, Math.min((w - 170) / (PW + R * 1.3), (h - 100) / (PH + R * .3))) };
  const pad = clamp(w * .18, 40, 150) * LOOK.size; // room for the test names; shrinks on narrow screens so the chart stays big
  return { x: 0, y: 0, z: Math.max(.2, Math.min((w / 2 - pad) / B2, (h / 2 - 52 * LOOK.size) / B2)) };
}
function fitView(fly = true) {
  const f = fitFor(view === 'table' ? 'radar' : view);
  cam.tx = f.x; cam.ty = f.y; cam.tz = f.z; cam.vx = cam.vy = 0; cam.fly = fly; userMoved = false;
  if (!fly) { cam.x = f.x; cam.y = f.y; cam.z = f.z; }
}
function zoomAt(mx, my, f) {
  const fit = fitFor(view === 'table' ? 'radar' : view).z, cx = (vp.l + vp.r) / 2, cy = (vp.t + vp.b) / 2;
  const nz = clamp(cam.tz * f, fit * .35, fit * 14);
  const wx = cam.tx + (mx - cx) / cam.tz, wy = cam.ty + (my - cy) / cam.tz;
  cam.tx = wx - (mx - cx) / nz; cam.ty = wy - (my - cy) / nz; cam.tz = nz; cam.fly = false; userMoved = true;
}
function updateCam(dt) {
  const vt = vpTarget(), kv = vp.ok ? 1 - Math.exp(-dt * 7) : 1;
  for (const k of ['l', 'r', 't', 'b']) vp[k] += (vt[k] - vp[k]) * kv; vp.ok = true;
  if (!drag) { cam.tx += cam.vx * dt; cam.ty += cam.vy * dt; const d = Math.exp(-dt * 4.5); cam.vx *= d; cam.vy *= d; }
  const k = 1 - Math.exp(-dt * (cam.fly ? 3.4 : 16));
  const px = cam.x, py = cam.y, pz = cam.z;
  cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k;
  cam.z = Math.exp(lerp(Math.log(cam.z), Math.log(cam.tz), k));
  // dt can be 0 (Firefox can hand the first frame a timestamp older than the page clock); 0/0 here would stick as NaN
  const dx = (cam.x - px) * cam.z, dy = (cam.y - py) * cam.z, sp = dt > 0 ? (Math.hypot(dx, dy) + Math.abs(Math.log(cam.z / pz)) * 450) / dt : 0;
  mot = lerp(mot, clamp(sp / 1800, 0, 1), 1 - Math.exp(-dt * 8));
  if (Math.hypot(dx, dy) > .05) { const l = Math.hypot(dx, dy); mdx = lerp(mdx, dx / l, .3); mdy = lerp(mdy, dy / l, .3); }
}
let vcx = 0, vcy = 0;
const S = (wx, wy) => [vcx + (wx - cam.x) * cam.z, vcy + (wy - cam.y) * cam.z];

/* ---------------- targets (where every model wants to be) ---------------- */
const vw = { radar: 0, gallery: 0, cost: 0 }, vwv = { radar: 0, gallery: 0, cost: 0 };
function refMax() {
  const on = shown();
  if (scaleAll || on.size < 2) return gmax; // one model alone would just fill the outer ring, so compare it with all models
  const pool = M.filter(m => on.has(m.key));
  return T.map((_, i) => { let b = -Infinity; pool.forEach(m => { const v = m.cur[i]; if (v != null && v > b) b = v; }); return b; });
}
function costPos(m) {
  const v = m[xMode], y = PH / 2 - (m.avg - yMin) / (100 - yMin) * PH;
  if (v == null) return [LANE, y];
  if (xMode === 'cost') { const lo = Math.log10(.1), hi = Math.log10(30); return [-PW / 2 + (Math.log10(clamp(v, .1, 30)) - lo) / (hi - lo) * PW, y]; }
  return [-PW / 2 + clamp(v / xMax, 0, 1) * PW, y];
}
function retarget(stagger) {
  if (view === 'cost') plotFit();
  const on = shown(), ref = refMax(), g = view === 'gallery' ? galGrid() : null, global = view === 'gallery' || view === 'cost';
  ORDER.forEach((m, j) => {
    const t = { r: new Float32Array(NT), has: new Uint8Array(NT), x: 0, y: 0, s: 1, al: 0, mk: 1 };
    for (let i = 0; i < NT; i++) { const v = m.cur[i]; if (v == null) continue; t.has[i] = 1; t.r[i] = Z(global ? grel(m, i) : relTo(ref[i], v, i)); }
    if (view === 'gallery') { [t.x, t.y] = g.pos[j]; t.al = 1; }
    else if (view === 'cost') { [t.x, t.y] = costPos(m); t.s = .16; t.al = 1; t.mk = 0; }
    else t.al = on.has(m.key) ? 1 : 0;
    m.a.pend = t; m.a.wait = stagger ? j * .028 : 0;
  });
}
function spr(o, p, v, tgt, k, zt, dt) { o[v] += (k * (tgt - o[p]) - 2 * zt * Math.sqrt(k) * o[v]) * dt; o[p] += o[v] * dt; }
let hoverK = null, sideK = null, focusK = null, time = 0, introE = 0;
function update(dt) {
  time += dt;
  const prevIntro = introE;
  introE = easeOut(time / 1.3);
  const prevKick = kick;
  kick *= Math.exp(-dt * 2.6);
  if (kick < 1e-4) kick = 0;
  let moving = introE < 1 || prevIntro < 1 || kick > 0 || prevKick > 0;
  const tv = { radar: view === 'radar' || view === 'table' ? 1 : 0, gallery: view === 'gallery' ? 1 : 0, cost: view === 'cost' ? 1 : 0 };
  for (const k in vw) {
    const pv = vw[k];
    vwv[k] += (40 * (tv[k] - vw[k]) - 2 * Math.sqrt(40) * vwv[k]) * dt;
    vw[k] = clamp(vw[k] + vwv[k] * dt, 0, 1);
    if (Math.abs(vw[k] - tv[k]) < 1e-4 && Math.abs(vwv[k]) < 1e-3) { vw[k] = tv[k]; vwv[k] = 0; }
    else if (Math.abs(vw[k] - pv) > 1e-5 || Math.abs(vw[k] - tv[k]) > 1e-4) moving = true;
  }
  const hk = sideK || hoverK || focusK;
  M.forEach(m => {
    const a = m.a;
    if (a.pend) { moving = true; a.wait -= dt; if (a.wait <= 0) { const t = a.pend; a.pend = null;
      const enter = a.al < .03 && t.al > 0;
      for (let i = 0; i < NT; i++) { if (t.has[i] && (!a.has[i] || enter)) { a.r[i] = 0; a.rv[i] = 0; } a.has[i] = t.has[i]; a.tr[i] = t.r[i]; }
      if (enter && view === 'radar') { a.x = t.x; a.y = t.y; a.vx = a.vy = 0; a.s = t.s; }
      a.tx = t.x; a.ty = t.y; a.ts = t.s; a.tal = t.al; a.tmk = t.mk; } }
    for (let i = 0; i < NT; i++) if (a.has[i]) {
      a.rv[i] += (170 * (a.tr[i] - a.r[i]) - 2 * .55 * Math.sqrt(170) * a.rv[i]) * dt;
      a.r[i] += a.rv[i] * dt;
      if (Math.abs(a.tr[i] - a.r[i]) > 1e-4 || Math.abs(a.rv[i]) > 1e-3) moving = true;
    }
    spr(a, 'x', 'vx', a.tx, 48, .82, dt); spr(a, 'y', 'vy', a.ty, 48, .82, dt);
    spr(a, 's', 'vs', a.ts, 60, .78, dt); spr(a, 'al', 'val', a.tal, 70, 1, dt); spr(a, 'mk', 'vmk', a.tmk, 70, 1, dt);
    a.al = clamp(a.al, 0, 1); a.mk = clamp(a.mk, 0, 1);
    if (Math.abs(a.tx - a.x) > .05 || Math.abs(a.ty - a.y) > .05 || Math.abs(a.vx) > .1 || Math.abs(a.vy) > .1 ||
        Math.abs(a.ts - a.s) > 1e-4 || Math.abs(a.tal - a.al) > 1e-4 || Math.abs(a.tmk - a.mk) > 1e-4) moving = true;
    const thl = hk === m.key ? 1 : 0, tdim = hk && hk !== m.key ? .22 : 1;
    m.hl = lerp(m.hl, thl, 1 - Math.exp(-dt * 12));
    m.dim = lerp(m.dim, tdim, 1 - Math.exp(-dt * 10));
    if (Math.abs(m.hl - thl) > 1e-3 || Math.abs(m.dim - tdim) > 1e-3) moving = true;
    else { m.hl = thl; m.dim = tdim; }
  });
  const pcx = cam.x, pcy = cam.y, pcz = cam.z, pvl = vp.l, pvr = vp.r, pvt = vp.t, pvb = vp.b;
  updateCam(dt);
  if (Math.abs(cam.x - pcx) > 1e-4 || Math.abs(cam.y - pcy) > 1e-4 || Math.abs(cam.z - pcz) > 1e-5 ||
      Math.abs(cam.vx) > .1 || Math.abs(cam.vy) > .1 || mot > 1e-3 ||
      Math.abs(vp.l - pvl) > .05 || Math.abs(vp.r - pvr) > .05 || Math.abs(vp.t - pvt) > .05 || Math.abs(vp.b - pvb) > .05) moving = true;
  vcx = (vp.l + vp.r) / 2; vcy = (vp.t + vp.b) / 2;
  return moving;
}

/* ---------------- marker shapes ---------------- */
function regPoly(c, x, y, r, n, rot) { for (let k = 0; k < n; k++) { const a = (rot + k * 360 / n) * Math.PI / 180; k ? c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)) : c.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); } c.closePath(); }
function starPath(c, x, y, ro, ri) { for (let k = 0; k < 10; k++) { const r = k % 2 ? ri : ro, a = (-90 + k * 36) * Math.PI / 180; k ? c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)) : c.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); } c.closePath(); }
function drawMark(c, p, x, y, k, col, al) {
  if (al < .01) return;
  c.globalAlpha = al; const dark = '#07080d', hollow = p.startsWith('ring') || p === 'target';
  if (p === 'plus' || p === 'x') {
    c.beginPath(); const s = (p === 'plus' ? 4.8 : 3.9) * k;
    if (p === 'plus') { c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s); }
    else { c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); }
    c.lineCap = 'round'; c.strokeStyle = dark; c.lineWidth = 5 * k; c.stroke(); c.strokeStyle = col; c.lineWidth = 2.5 * k; c.stroke(); c.globalAlpha = 1; return;
  }
  c.beginPath();
  switch (p.replace(/^ring/, '')) {
    case 'circle': case '': case 'target': c.arc(x, y, 4.4 * k, 0, TAU); break;
    case 'rect': case 'sq': c.rect(x - 4 * k, y - 4 * k, 8 * k, 8 * k); break;
    case 'tri': regPoly(c, x, y + .7 * k, 5.4 * k, 3, -90); break;
    case 'tridown': regPoly(c, x, y - .7 * k, 5.4 * k, 3, 90); break;
    case 'dia': regPoly(c, x, y, 5.4 * k, 4, -90); break;
    case 'hex': regPoly(c, x, y, 5 * k, 6, 0); break;
    case 'pent': regPoly(c, x, y, 5.4 * k, 5, -90); break;
    case 'star': starPath(c, x, y, 6.2 * k, 2.7 * k); break;
    case 'dash': c.roundRect(x - 5.5 * k, y - 2.3 * k, 11 * k, 4.6 * k, 1.6 * k); break;
    default: c.arc(x, y, 4.4 * k, 0, TAU);
  }
  c.lineJoin = 'round';
  if (hollow) { c.fillStyle = dark; c.fill(); c.strokeStyle = col; c.lineWidth = 2 * k; c.stroke();
    if (p === 'target') { c.beginPath(); c.arc(x, y, 1.7 * k, 0, TAU); c.fillStyle = col; c.fill(); } }
  else { c.strokeStyle = dark; c.lineWidth = 2.6 * k; c.stroke(); c.fillStyle = col; c.fill(); }
  c.globalAlpha = 1;
}
const SW = { circle: c => `<circle cx="6" cy="6" r="4" fill="${c}"/>`, ring: c => `<circle cx="6" cy="6" r="3.6" fill="none" stroke="${c}" stroke-width="1.8"/>`, ringsq: c => `<rect x="2.2" y="2.2" width="7.6" height="7.6" fill="none" stroke="${c}" stroke-width="1.8"/>`, rect: c => `<rect x="2" y="2" width="8" height="8" fill="${c}"/>`, tri: c => `<polygon points="6,1 10.5,10 1.5,10" fill="${c}"/>`, tridown: c => `<polygon points="6,11 10.5,2 1.5,2" fill="${c}"/>`, dia: c => `<polygon points="6,0.5 11.5,6 6,11.5 0.5,6" fill="${c}"/>`, hex: c => `<polygon points="11,6 8.5,10.3 3.5,10.3 1,6 3.5,1.7 8.5,1.7" fill="${c}"/>`, pent: c => `<polygon points="6,0.8 10.9,4.4 9.1,10.2 2.9,10.2 1.1,4.4" fill="${c}"/>`, plus: c => `<path d="M1.5 6H10.5M6 1.5V10.5" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`, star: c => `<polygon points="6,0.5 7.4,4.1 11.2,4.3 8.2,6.7 9.2,10.5 6,8.4 2.8,10.5 3.8,6.7 0.8,4.3 4.6,4.1" fill="${c}"/>`, x: c => `<path d="M2 2L10 10M10 2L2 10" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`, ringdia: c => `<polygon points="6,1.2 10.8,6 6,10.8 1.2,6" fill="none" stroke="${c}" stroke-width="1.8"/>`, ringtri: c => `<polygon points="6,1.5 10.5,10 1.5,10" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`, ringtridown: c => `<polygon points="6,10.5 10.5,2 1.5,2" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`, ringhex: c => `<polygon points="10.6,6 8.3,10 3.7,10 1.4,6 3.7,2 8.3,2" fill="none" stroke="${c}" stroke-width="1.7"/>`, ringpent: c => `<polygon points="6,1.2 10.6,4.6 8.9,10 3.1,10 1.4,4.6" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`, ringstar: c => `<polygon points="6,0.8 7.4,4.1 11,4.3 8.2,6.6 9.2,10.6 6,8.4 2.8,10.6 3.8,6.6 1,4.3 4.6,4.1" fill="none" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/>`, dash: c => `<rect x="0.5" y="3.8" width="11" height="4.4" rx="1.5" fill="${c}"/>`, target: c => `<circle cx="6" cy="6" r="4.4" fill="none" stroke="${c}" stroke-width="1.7"/><circle cx="6" cy="6" r="1.6" fill="${c}"/>` };
const swatch = (m, s = 12) => `<svg class="sw" width="${s}" height="${s}" viewBox="0 0 12 12" aria-hidden="true">${(SW[m.shape] || SW.circle)(m.color)}</svg>`;

/* ---------------- chart layer (goes through the shaders) ---------------- */
let hitV = [], hitAx = [], hitMini = [], hitOrb = [];
const sweepAng = () => (time * .9) % TAU;
function drawFrame(wx, wy, s, al, full) {
  const [sx, sy] = S(wx, wy), Rs = R * s * cam.z * introE, k = Rs / R;
  if (Rs < 2 || sx + Rs * 1.5 < 0 || sx - Rs * 1.5 > W || sy + Rs * 1.5 < 0 || sy - Rs * 1.5 > H) return;
  SEC.forEach((sec, j) => {
    const a0 = sec[0] + .02, a1 = sec[1] - .02, hot = full && focusTest != null && D.groups[j].tests.includes(focusTest);
    ctx.beginPath(); ctx.arc(sx, sy, B2 * k, a0, a1); ctx.arc(sx, sy, B1 * k, a1, a0, true); ctx.closePath();
    ctx.fillStyle = `rgba(150,170,225,${(hot ? .17 : .075) * al})`; ctx.fill();
    ctx.beginPath(); ctx.arc(sx, sy, B2 * k, a0, a1); ctx.strokeStyle = `rgba(160,200,255,${(hot ? .6 : .24) * al})`; ctx.lineWidth = 1; ctx.stroke();
  });
  [50, 75, 90, 100].forEach(v => { ctx.beginPath(); ctx.arc(sx, sy, Z(v) * Rs, 0, TAU);
    ctx.strokeStyle = v === 100 ? `rgba(140,190,255,${.45 * al})` : `rgba(150,170,215,${.13 * al})`; ctx.lineWidth = v === 100 ? 1.3 : 1; ctx.stroke(); });
  ctx.lineWidth = 1;
  for (const ti of ORD) { const a = ANG[ti], f = full && focusTest === ti;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a) * Rs * (f ? B2 / R : 1), sy + Math.sin(a) * Rs * (f ? B2 / R : 1));
    ctx.strokeStyle = f ? `rgba(143,211,255,${.8 * al})` : `rgba(150,170,215,${.09 * al})`; ctx.lineWidth = f ? 1.6 : 1; ctx.stroke(); }
  ctx.lineWidth = 1.2; ctx.strokeStyle = `rgba(190,200,235,${.34 * al})`;
  SEC.forEach(sec => { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(sec[0]) * B1 * k, sy + Math.sin(sec[0]) * B1 * k); ctx.stroke(); });
}
function drawPlot(al) {
  const [x0, y0] = S(-PW / 2, -PH / 2), [x1, y1] = S(PW / 2, PH / 2);
  ctx.lineWidth = 1;
  xTicks().forEach(([v]) => { const x = xAt(v, x0, x1); ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.strokeStyle = `rgba(150,170,215,${.12 * al})`; ctx.stroke(); });
  for (let v = yMin; v <= 100; v += 10) { const y = lerp(y1, y0, (v - yMin) / (100 - yMin)); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.strokeStyle = `rgba(150,170,215,${(v === 100 ? .4 : .12) * al})`; ctx.stroke(); }
  ctx.strokeStyle = `rgba(170,200,255,${.45 * al})`; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();
  if (M.some(m => m[xMode] == null)) { const [lx] = S(LANE, 0), w = R * .55 * cam.z;
    ctx.fillStyle = `rgba(150,170,225,${.06 * al})`; ctx.beginPath(); ctx.roundRect(lx - w / 2, y0, w, y1 - y0, 10); ctx.fill(); }
}
function xTicks() { return xMode === 'cost' ? [[.1, '$0.10'], [.3, '$0.30'], [1, '$1'], [3, '$3'], [10, '$10'], [30, '$30']] : Array.from({ length: xMax / 10 + 1 }, (_, i) => [i * 10, i * 10 + ' min']); }
function xAt(v, x0, x1) { if (xMode === 'cost') { const lo = Math.log10(.1), hi = Math.log10(30); return lerp(x0, x1, (Math.log10(v) - lo) / (hi - lo)); } return lerp(x0, x1, v / xMax); }
// what is on screen: the models themselves, or with several charts one stand-in per model per chart
let drawn = [];
function instances() {
  if (!multi()) return M.filter(m => m.a.al > .01);
  pies[act] = sel;
  const { pos } = pieGrid();
  return pies.flatMap((s, k) => M.filter(m => s.has(m.key) && m.a.al > .01).map(m => Object.assign(Object.create(m), { base: m, pie: k, ox: pos[k][0], oy: pos[k][1] })));
}
const countOn = m => multi() ? pies[m.pie].size : sel.size;
function drawModels() {
  hitV = [];
  const fit = fitFor(view === 'table' ? 'radar' : view).z, ms = clamp(Math.sqrt(cam.z / fit), .8, 1.8) * (view === 'gallery' ? .8 : 1);
  const sa = sweepAng(), sweep = LOOK.sweep * vw.radar;
  const vis = drawn = instances();
  // with an overlap effect on, outlines wait until it is down so they stay on top of it
  const portalled = overlapOn(), later = [];
  const outline = m => {
    const a = m.a, al = a.al * m.dim;
    ctx.beginPath(); m.pts.forEach((p, j) => j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.strokeStyle = rgba(m.rgb, al); ctx.lineWidth = (1.7 + m.hl * 1.5) * (view === 'cost' ? .8 : 1); ctx.stroke();
    if (m.hl > .05) { ctx.strokeStyle = `rgba(255,255,255,${.45 * m.hl * a.al})`; ctx.lineWidth = 1; ctx.stroke(); }
    if (view === 'cost' || vw.cost > .02) { ctx.beginPath(); ctx.arc(m.sx, m.sy, R * a.s * cam.z, 0, TAU); ctx.strokeStyle = rgba(m.rgb, .35 * al * (1 - a.mk)); ctx.lineWidth = 1; ctx.stroke(); }
  };
  vis.forEach(m => {
    const a = m.a, [sx, sy] = S(a.x + (m.ox || 0), a.y + (m.oy || 0)), Rs = R * a.s * cam.z * introE, al = a.al * m.dim;
    const pts = []; for (const ti of ORD) if (a.has[ti]) { const r = Math.max(0, a.r[ti]) * Rs; pts.push([sx + Math.cos(ANG[ti]) * r, sy + Math.sin(ANG[ti]) * r, ti]); }
    m.pts = pts; m.sx = sx; m.sy = sy; m.Rs = Rs;
    if (pts.length < 2 || sx + Rs < -50 || sx - Rs > W + 50 || sy + Rs < -50 || sy - Rs > H + 50) return;
    const fa = view === 'cost' ? .32 : view === 'gallery' ? .2 : countOn(m) === 1 ? .17 : countOn(m) <= 4 ? .08 : .045;
    ctx.beginPath(); pts.forEach((p, j) => j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
    ctx.fillStyle = rgba(m.rgb, fa * al * (1 + m.hl)); ctx.fill();
    if (portalled) later.push(m); else outline(m);
  });
  if (portalled) {
    const full = later.filter(m => m.a.al > .5);
    if (multi()) pieGrid().pos.forEach(([ox, oy], k) => drawOverlap(full.filter(m => m.pie === k), vw.radar * introE, ox, oy));
    else drawOverlap(full, vw.radar * introE);
    later.forEach(outline);
  }
  markMs = ms;
  // sparks running along each outline (with WebGL they live on the small fx layer instead, see drawFx)
  if (LOOK.sparks > 0 && !gl) drawSparks(ctx, vis, ms, sel.size);
  vis.forEach(m => {
    const a = m.a, al = a.al * m.dim; if (!m.pts) return;
    if (a.mk > .01) m.pts.forEach(([x, y, ti]) => {
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) return;
      const d = ((sa - ANG[ti]) % TAU + TAU) % TAU, fl = sweep > 0 && !gl ? Math.exp(-d * 5) * sweep : 0;
      drawMark(ctx, m.shape, x, y, ms * (1 + .55 * fl + .3 * m.hl), m.color, al * a.mk);
      if (fl > .05) { ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.arc(x, y, 3 * ms, 0, TAU); ctx.fillStyle = `rgba(200,235,255,${fl * .7 * al})`; ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      if (a.al > .5 && a.mk > .5) hitV.push({ x, y, m: m.base || m, pie: m.pie ?? act, ti });
    });
    if (a.mk < .99) drawMark(ctx, m.shape, m.sx, m.sy, 1.5 * (1 + .3 * m.hl), m.color, al * (1 - a.mk));
  });
}
function drawSparks(c, vis, ms, nSel) {
  c.globalCompositeOperation = 'lighter';
  vis.forEach(m => {
    const a = m.a, pts = m.pts; if (!pts || pts.length < 3 || a.mk < .3) return;
    const cum = [0]; for (let j = 0; j < pts.length; j++) { const p = pts[j], n = pts[(j + 1) % pts.length]; cum.push(cum[j] + Math.hypot(n[0] - p[0], n[1] - p[1])); }
    const tot = cum[cum.length - 1]; if (tot < 80) return;
    const ns = nSel > 6 && view === 'radar' ? 1 : 2, col = m.rgb.map(c => Math.round(lerp(c, 255, .55)));
    for (let s = 0; s < ns; s++) {
      const head = ((time * (.045 + m.i * .0021) + s / ns + m.i * .137) % 1) * tot;
      for (let j = 0; j < 8; j++) {
        let d = head - j * 4.5; if (d < 0) d += tot;
        let i = 0; while (i < pts.length - 1 && cum[i + 1] < d) i++;
        const p = pts[i], n = pts[(i + 1) % pts.length], t = (d - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]);
        c.beginPath(); c.arc(lerp(p[0], n[0], t), lerp(p[1], n[1], t), (2.3 - j * .22) * ms, 0, TAU);
        c.fillStyle = rgba(col, LOOK.sparks * a.al * m.dim * a.mk * (1 - j / 8) * .9); c.fill();
      }
    }
  });
  c.globalCompositeOperation = 'source-over';
}
// animated fx layer (sparks, radar-sweep flares): redrawn every frame on a small canvas so the full-size chart canvas stays static
let markMs = 1;
function drawFx() {
  fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, fxc.width, fxc.height); fx.setTransform(fq, 0, 0, fq, 0, 0);
  const vis = drawn.filter(m => m.a.al > .01 && m.pts), ms = markMs;
  if (LOOK.sparks > 0 && view !== 'cost') drawSparks(fx, vis, ms, sel.size);
  const sweep = LOOK.sweep * vw.radar; if (sweep <= 0) return;
  const sa = sweepAng(); fx.globalCompositeOperation = 'lighter';
  vis.forEach(m => { const a = m.a, al = a.al * m.dim; if (a.mk <= .01) return;
    m.pts.forEach(([x, y, ti]) => { if (x < -20 || x > W + 20 || y < -20 || y > H + 20) return;
      const d = ((sa - ANG[ti]) % TAU + TAU) % TAU, fl = Math.exp(-d * 5) * sweep; if (fl < .05) return;
      drawMark(fx, m.shape, x, y, ms * (1 + .55 * fl + .3 * m.hl), m.color, al * a.mk * fl * .8);
      fx.beginPath(); fx.arc(x, y, 3 * ms, 0, TAU); fx.fillStyle = `rgba(200,235,255,${fl * .7 * al})`; fx.fill(); }); });
  fx.globalCompositeOperation = 'source-over';
}
function drawChart() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (gl) ctx.clearRect(0, 0, cc.width, cc.height);
  else { const g = ctx.createLinearGradient(0, 0, 0, cc.height); g.addColorStop(0, '#04050a'); g.addColorStop(1, '#0a0d18'); ctx.fillStyle = g; ctx.fillRect(0, 0, cc.width, cc.height); }
  ctx.setTransform(q, 0, 0, q, 0, 0);
  if (vw.radar > .01 && multi()) pieGrid().pos.forEach(([ox, oy], k) => {
    drawFrame(ox, oy, 1, vw.radar, true);
    if (k !== (dropPie ?? act)) return;
    const [sx, sy] = S(ox, oy);
    ctx.beginPath(); ctx.arc(sx, sy, B2 * cam.z * introE + 3, 0, TAU); ctx.strokeStyle = `rgba(143,211,255,${(dropPie == null ? .55 : .95) * vw.radar})`; ctx.lineWidth = dropPie == null ? 1.6 : 3; ctx.stroke();
  });
  else if (vw.radar > .01) drawFrame(0, 0, 1, vw.radar, true);
  if (vw.gallery > .01) ORDER.forEach(m => drawFrame(m.a.x, m.a.y, m.a.s, vw.gallery * m.a.al, false));
  if (vw.cost > .01) drawPlot(vw.cost);
  drawModels();
  drawLegend(ctx);
}

/* ---------------- legend (fixed on screen, drawn into the chart layer so every shader effect applies) ---------------- */
// Top left of the free area. Picks font size and column count so it stays on screen and covers as little
// of the radar (at its default framing) as it can. Shown on Radar and 3D Radar; Shapes and Cost name every model already.
const lvName = m => m.lv[m.li].n || '';
const legendAlpha = () => vw.radar * introE * (view === 'table' || multi() ? 0 : 1); // several charts each list their own models
const legendList = () => ORDER.filter(m => sel.has(m.key));
let legLayout = null, legLayoutKey = '';
function legendLayout(list) {
  // on narrow windows the top-right HUD wraps and reaches over the top left, so start below it there
  const hr = cine ? null : $('hud').getBoundingClientRect(), x0 = vp.l + (vp.l > 0 ? 2 : 14);
  const y0 = Math.max(vp.t + 4, hr && hr.height && hr.left < x0 + 260 ? hr.bottom + 10 : 0);
  const lk = list.map(m => m.key + m.li).join() + '|' + [W, H, Math.round(vp.l), Math.round(vp.r), Math.round(y0), Math.round(vp.b), is3D(), FONT, LOOK.size].join();
  if (lk === legLayoutKey) return legLayout;
  const maxW = vp.r - 14 - x0, maxH = vp.b - 10 - y0, BIG = vp.r - vp.l > 900 ? 2 : 1, PAD = 10 * BIG, GAP = 16 * BIG, n = list.length;
  // the area to keep clear: the radar ring plus its spoke labels at the default framing (fixed, so the legend never moves with the camera)
  const cx = (vp.l + vp.r) / 2, cy = (vp.t + vp.b) / 2;
  let rad, boxes = [];
  if (is3D()) rad = Math.min(vp.r - vp.l, vp.b - vp.t) * .4; // rough: the 3D radar's on-screen size depends on the orbit
  else { // ring plus the spoke-label boxes, placed as axisLabels places them at the default zoom
    const z = fitFor('radar').z, F1 = `500 ${fpx(12.5)} ${FONT}`, F2 = `400 ${fpx(11.5)} ${FONT}`, lh = 15 * LOOK.size; rad = B2 * z + 8;
    boxes = ORD.map(ti => { const a = ANG[ti], c = Math.cos(a), s = Math.sin(a), rr = B2 * z + 14, px = cx + c * rr, py = cy + s * rr;
      const lw = Math.max(tw(F1, T[ti].name), tw(F2, T[ti].bench)), ty = s < -.6 ? py - lh - 1 : s > .6 ? py + 12 : py - lh / 2 + 4;
      const xl = c > .1 ? px : c < -.1 ? px - lw : px - lw / 2; return [xl - 6, ty - 14, xl + lw + 6, ty + lh + 6]; });
  }
  const hit = (x, y) => Math.hypot(x - cx, y - cy) < rad || boxes.some(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]);
  const cover = (y, w, h) => { let k = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (hit(x0 + (i + .5) * w / 12, y + (j + .5) * h / 12)) k++; return k / 144; };
  const cands = [];
  for (const fs of [12.5, 11.5, 10.5, 9.5].map(n => n * BIG * LOOK.size)) {
    const FN = `500 ${fs}px ${FONT}`, FL = `500 ${fs * .88}px ${FONT}`, rh = Math.round(fs * 1.55), mw = Math.round(fs * 1.4);
    const ws = list.map(m => mw + tw(FN, m.name) + (lvName(m) ? 6 + tw(FL, lvName(m)) : 0));
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols); if (rows * rh + PAD * 2 > maxH || Math.ceil(n / rows) !== cols) continue;
      const colW = []; for (let c = 0; c < cols; c++) colW.push(Math.max(0, ...ws.slice(c * rows, (c + 1) * rows)));
      const w = colW.reduce((a, b) => a + b, 0) + GAP * (cols - 1) + PAD * 2, h = rows * rh + PAD * 2;
      if (w > maxW) continue;
      const L = { fs, FN, FL, rh, mw, rows, cols, colW, w, h, cut: 0 };
      cands.push({ ...L, y0, low: 0, score: Math.round(cover(y0, w, h) * 40) });
      // fallback spot for tall narrow windows (phones), where the radar leaves room below it but not above:
      // bottom left, clear of the hint line and the model-list button; only used when it covers clearly less (10% of its area)
      const yb = vp.b - 36 - h; if (yb > y0 + 40) cands.push({ ...L, y0: yb, low: 1, score: Math.round(cover(yb, w, h) * 40) + 4 });
      if (rows === 1) break;
    }
  }
  cands.sort((a, b) => (BIG > 1 ? b.fs - a.fs : 0) || a.score - b.score || a.low - b.low || b.fs - a.fs || a.cols - b.cols);
  let L = cands[0];
  if (!L) { // tiny window: smallest font, as many rows as fit, names cut to the column width
    const fs = 10.5 * LOOK.size, rh = Math.round(fs * 1.55), rows = Math.max(1, Math.floor((maxH - PAD * 2) / rh)), cols = Math.ceil(n / rows);
    const cw = Math.max(40, (maxW - PAD * 2 - GAP * (cols - 1)) / cols);
    L = { fs, FN: `500 ${fs}px ${FONT}`, FL: `500 ${fs - 1.5}px ${FONT}`, rh, mw: Math.round(fs * 1.4), rows, cols, colW: Array(cols).fill(cw), w: cw * cols + GAP * (cols - 1) + PAD * 2, h: Math.min(n, rows) * rh + PAD * 2, cut: 1 };
  }
  L.x0 = x0; L.y0 = L.y0 ?? y0; L.PAD = PAD; L.GAP = GAP;
  legLayoutKey = lk; return (legLayout = L);
}
// string that changes whenever the legend would look different (3D mode re-uploads its legend texture only then)
function legendKey() {
  const al = legendAlpha(), list = legendList();
  if (!list.length || al < .02) return '';
  return list.map(m => m.key + m.li + (m.dim * 50 | 0) + (m.hl * 50 | 0)).join() + '|' + [(al * 50) | 0, W, H, q, cc.width, cc.height, Math.round(vp.l), Math.round(vp.t), Math.round(vp.r), Math.round(vp.b)].join();
}
function drawLegend(c) {
  const al = legendAlpha(), list = legendList();
  if (!list.length || al < .02) return;
  const L = legendLayout(list), { x0, y0, PAD, GAP, rh, mw } = L;
  c.save();
  c.beginPath(); c.roundRect(x0, y0, L.w, L.h, 10);
  c.fillStyle = `rgba(8,10,20,${.55 * al})`; c.fill(); c.strokeStyle = `rgba(150,180,240,${.2 * al})`; c.lineWidth = 1; c.stroke();
  c.textBaseline = 'middle'; c.textAlign = 'left';
  let cx = x0 + PAD;
  for (let col = 0; col < L.cols; col++) {
    const cw = L.colW[col];
    list.slice(col * L.rows, (col + 1) * L.rows).forEach((m, r) => {
      const y = y0 + PAD + r * rh + rh / 2, a = al * Math.max(.4, m.dim), lv = lvName(m);
      drawMark(c, m.shape, cx + mw / 2 - 2, y, L.fs / 12.5 * (1.05 + .25 * m.hl), m.color, a);
      let name = m.name, lw = lv ? tw(L.FL, lv) + 6 : 0;
      if (L.cut) name = fitText(L.FN, name, Math.max(20, cw - mw - lw));
      c.globalAlpha = a; c.font = L.FN; c.fillStyle = m.hl > .3 ? '#ffffff' : '#e8e7e2'; c.fillText(name, cx + mw, y);
      if (lv) { c.font = L.FL; c.fillStyle = '#8fd3ff'; c.fillText(lv, cx + mw + tw(L.FN, name) + 6, y + .5); }
      c.globalAlpha = 1;
    });
    cx += cw + GAP;
  }
  c.restore();
}

/* ---------------- label layer (crisp, on top) ---------------- */
const wCache = new Map();
function tw(font, s) { const k = font + '|' + s; let w = wCache.get(k); if (w == null) { u.font = font; w = u.measureText(s).width; wCache.set(k, w); } return w; }
let split = 0;
function say(s, x, y, font, col, al, align = 'left', outline = true) {
  if (al < .02) return;
  u.font = font; u.textAlign = align; u.textBaseline = 'alphabetic';
  if (outline) { u.globalAlpha = al * .9; u.lineWidth = 3.2; u.lineJoin = 'round'; u.strokeStyle = 'rgba(5,6,11,.88)'; u.strokeText(s, x, y); }
  if (split > .35) { u.globalCompositeOperation = 'lighter'; u.globalAlpha = al * .55;
    u.fillStyle = '#ff2a4a'; u.fillText(s, x + split, y); u.fillStyle = '#22d8ff'; u.fillText(s, x - split, y); u.globalCompositeOperation = 'source-over'; }
  u.globalAlpha = al; u.fillStyle = col; u.fillText(s, x, y); u.globalAlpha = 1;
}
function arcText(s, cx, cy, r, mid, flip, al, span) {
  const font = u.font, w = tw(font, s); if (w / r > span - .06) return;
  u.textAlign = 'center'; u.textBaseline = 'middle';
  let a = flip ? mid + w / r / 2 : mid - w / r / 2;
  for (const ch of s) { const da = tw(font, ch) / r, ac = flip ? a - da / 2 : a + da / 2;
    u.save(); u.translate(cx + Math.cos(ac) * r, cy + Math.sin(ac) * r); u.rotate(flip ? ac - Math.PI / 2 : ac + Math.PI / 2);
    if (split > .35) { u.globalCompositeOperation = 'lighter'; u.globalAlpha = al * .5; u.fillStyle = '#ff2a4a'; u.fillText(ch, split, 0); u.fillStyle = '#22d8ff'; u.fillText(ch, -split, 0); u.globalCompositeOperation = 'source-over'; }
    u.globalAlpha = al; u.fillStyle = '#e8e7e2'; u.fillText(ch, 0, 0); u.restore(); a = flip ? a - da : a + da; }
  u.globalAlpha = 1;
}
function axisLabels(sx, sy, Rs, al, interactive, compact) {
  const k = Rs / R, F1 = `500 ${fpx(compact ? 10.5 : 12.5)} ${FONT}`, F2 = `400 ${fpx(11.5)} ${FONT}`;
  for (const ti of ORD) {
    const a = ANG[ti], c = Math.cos(a), s = Math.sin(a), rr = B2 * k + 14, py = sy + s * rr;
    const align = c > .1 ? 'left' : c < -.1 ? 'right' : 'center', lh = 15 * LOOK.size, y0 = s < -.6 ? py - lh - 1 : s > .6 ? py + 12 * LOOK.size : py - lh / 2 + 4;
    // keep the whole label inside the free area (phones, open side panels): slide it inward rather than cut it off
    const lw = Math.max(tw(F1, T[ti].name), compact ? 0 : tw(F2, T[ti].bench)), XL = (vp.ok ? vp.l : 0) + 8, XR = (vp.ok ? vp.r : W) - 8;
    let px = sx + c * rr;
    // (the slide is capped at one label width, so labels still leave the screen when the chart is panned away)
    if (align === 'left') px = Math.max(px - lw, Math.min(px, XR - lw));
    else if (align === 'right') px = Math.min(px + lw, Math.max(px, XL + lw));
    else px = clamp(clamp(px, XL + lw / 2, XR - lw / 2), px - lw / 2, px + lw / 2);
    const hot = interactive && ((hover && hover.type === 'axis' && hover.ti === ti) || focusTest === ti);
    say(T[ti].name, px, y0, F1, hot ? '#ffffff' : '#c9c8bf', al, align);
    if (!compact) say(T[ti].bench, px, y0 + lh, F2, hot ? '#8fd3ff' : '#a3a29c', al, align);
    if (interactive) { const w = lw, xl = align === 'left' ? px : align === 'right' ? px - w : px - w / 2;
      hitAx.push({ x0: xl - 6, y0: y0 - 14, x1: xl + w + 6, y1: y0 + lh + 6, ti }); }
  }
  const band = (B2 - B1) * k;
  if (band >= 12) { u.font = `600 ${fpx(Math.min(13.5, band * .55).toFixed(1))} ${FONT}`;
    SEC.forEach((sec, j) => { const mid = (sec[0] + sec[1]) / 2; arcText(D.groups[j].name, sx, sy, (B1 + B2) / 2 * k, mid, Math.sin(mid) > .3, al, sec[1] - sec[0]); }); }
}
let labA = new Map(), labN = new Map(), dtG = 0;
function scoreLabels(sx, sy, Rs, list, al, fid) {
  if (!showNums || Rs < 110) return;
  const fs = 11 * LOOK.size, LW = fs * 3.7, LH = fs * 1.25, Dd = 8, F = `600 ${fs}px ${FONT}`;
  for (const ti of ORD) {
    const a = ANG[ti], ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, tmin = Rs * .1, tmax = Math.abs(nx) <= .3 ? Rs - 30 : Rs - 14;
    const gap = Math.min(Math.abs(ux) > .01 ? LW / Math.abs(ux) : 1e9, Math.abs(uy) > .01 ? LH / Math.abs(uy) : 1e9) + 1;
    let items = list.filter(m => m.a.has[ti] && m.a.al > .5).map(m => ({ m, t0: Math.max(0, m.a.r[ti]) * Rs }));
    if (!items.length) continue;
    const cap = Math.max(1, Math.floor((tmax - tmin) / gap) + 1);
    if (items.length > cap) { items.sort((p, o) => o.t0 - p.t0); items = items.slice(0, cap); }
    items.sort((p, o) => p.t0 - o.t0); items.forEach(o => { o.t = clamp(o.t0, tmin, tmax); });
    for (let j = 1; j < items.length; j++) if (items[j].t < items[j - 1].t + gap) items[j].t = items[j - 1].t + gap;
    if (items[items.length - 1].t > tmax) { items[items.length - 1].t = tmax; for (let j = items.length - 2; j >= 0; j--) if (items[j].t > items[j + 1].t - gap) items[j].t = items[j + 1].t - gap; }
    items.forEach(o => {
      const key = fid + o.m.key + ti, na = Math.min(1, (labA.get(key) || 0) + dtG * 5); labN.set(key, na);
      if (na < 1) uiAnimating = true;
      const px = sx + ux * o.t0, py = sy + uy * o.t0, ax = sx + ux * o.t + nx * Dd, ay = sy + uy * o.t + ny * Dd;
      let align, x, y; if (nx > .3) { align = 'left'; x = ax + 2; y = ay + fs * .36; } else if (nx < -.3) { align = 'right'; x = ax - 2; y = ay + fs * .36; } else { align = 'center'; x = ax; y = ny > 0 ? ay + fs : ay - 3; }
      const A = al * na * o.m.dim;
      u.globalAlpha = A; u.beginPath(); u.moveTo(px, py); u.lineTo(ax, ay); u.strokeStyle = rgba(o.m.rgb, 1); u.lineWidth = 1.2; u.stroke(); u.globalAlpha = 1;
      say(fmt(ti, o.m.cur[ti]), x, y, F, o.m.color, A, align);
    });
  }
}
// each chart's number and model list, in the free corner above and left of its ring
function pieTitle(k, sx, sy, al) {
  const ro = B2 * cam.z, g = pieGrid(), x = sx - ro - g.padX + 12, lh = 16 * LOOK.size, F = `600 ${fpx(12.5)} ${FONT}`;
  let y = sy - ro - g.padY + 16 * LOOK.size;
  say('Chart ' + (k + 1), x, y, `700 ${fpx(13)} ${FONT}`, k === act ? '#8fd3ff' : '#c9c8bf', al);
  ORDER.filter(m => pies[k].has(m.key)).forEach(m => { y += lh; drawMark(u, m.shape, x + 5, y - 4.5, 1, m.color, al * m.dim); say(nm(m), x + 15, y, F, m.color, al * Math.max(.4, m.dim)); });
  if (!pies[k].size) say('Drag a model here', sx, sy - 6, F, '#c9c8bf', al, 'center');
}
function drawUI() {
  u.setTransform(dpr, 0, 0, dpr, 0, 0); u.clearRect(0, 0, W, H);
  hitAx = []; hitMini = []; hitOrb = [];
  split = clamp((mot * 5 + kick * 2.2) * LOOK.motionKick, 0, 7);
  uiAnimating = split > .35;
  if (vw.radar > .02 && multi()) {
    pies[act] = sel;
    const Rs = R * cam.z * introE, al = vw.radar * introE;
    pieGrid().pos.forEach(([ox, oy], k) => {
      const [sx, sy] = S(ox, oy);
      if (Rs > 60) axisLabels(sx, sy, Rs, al, view === 'radar', Rs < 300);
      if (k === act) scoreLabels(sx, sy, Rs, ORDER.filter(m => pies[k].has(m.key)), al, 'r' + k);
      pieTitle(k, sx, sy, al);
    });
  } else if (vw.radar > .02) {
    const [sx, sy] = S(0, 0), Rs = R * cam.z * introE, al = vw.radar * introE;
    if (Rs > 40) {
      axisLabels(sx, sy, Rs, al, view === 'radar');
      if (Rs > 130 && (!showNums || !sel.size || Rs > 380)) { const a = -Math.PI / 2 + STEP / 2; [50, 75, 90, 100].forEach(v => { const r = Z(v) * Rs;
        say(v === 100 ? 'best' : v + '%', sx + Math.cos(a) * r + 4, sy + Math.sin(a) * r - 3, `500 ${fpx(10)} ${FONT}`, '#8a91a6', al * .9); }); }
      scoreLabels(sx, sy, Rs, ORDER.filter(m => sel.has(m.key)), al, 'r');
    }
  }
  if (vw.gallery > .02) {
    const g = galGrid(), cellW = g.SX * cam.z - 10, Fc0 = `400 ${fpx(R * cam.z >= 60 ? 12 : 11)} ${FONT}`;
    const capsFit = ORDER.every(m => tw(Fc0, 'Strongest: ' + D.groups[m.best].name) <= cellW && tw(Fc0, 'Weakest: ' + D.groups[m.worst].name) <= cellW); // all or none, so the grid looks even
    let near = null, nd = Infinity; // the shape nearest the middle of the screen gets full labels once it is big enough
    ORDER.forEach(m => { const [sx, sy] = S(m.a.x, m.a.y), d = (sx - vcx) ** 2 + (sy - vcy) ** 2; if (d < nd) { nd = d; near = m; } });
    ORDER.forEach(m => {
      const a = m.a, [sx, sy] = S(a.x, a.y), Rs = R * a.s * cam.z, al = vw.gallery * a.al * Math.max(m.dim, .35), ro = B2 * Rs / R;
      if (Rs < 14 || sx + ro * 1.6 < 0 || sx - ro * 1.6 > W || sy + ro * 1.8 < 0 || sy - ro * 1.8 > H) return;
      const detail = Rs >= 150 && m === near, big = Rs >= 60, Fn = `600 ${fpx(big ? 13.5 : 11.5)} ${FONT}`, Fc = `400 ${fpx(big ? 12 : 11)} ${FONT}`;
      const name = fitText(Fn, nm(m), Math.max(40, cellW - 16)), w = tw(Fn, name), top = sy - ro - (detail ? 64 * LOOK.size : 9);
      say(name, sx + 8, top, Fn, '#f4f3ef', al, 'center');
      drawMark(u, m.shape, sx - w / 2 - 2, top - 4.5, 1, m.color, al);
      const c1 = 'Strongest: ' + D.groups[m.best].name, c2 = 'Weakest: ' + D.groups[m.worst].name;
      if (capsFit || detail) { const bot = sy + ro + (detail ? 66 : 16) * LOOK.size;
        say(c1, sx, bot, Fc, '#c9c8bf', al, 'center'); say(c2, sx, bot + (big ? 16 : 14) * LOOK.size, Fc, '#a3a29c', al, 'center'); }
      if (detail) { axisLabels(sx, sy, Rs, al, false); scoreLabels(sx, sy, Rs, [m], al, 'g'); }
      hitMini.push({ x: sx, y: sy, r: ro, m });
    });
  }
  if (vw.cost > .02) costLabels(vw.cost);
  labA = labN; labN = new Map();
}
function costLabels(al) {
  const [x0, y0] = S(-PW / 2, -PH / 2), [x1, y1] = S(PW / 2, PH / 2), F = `500 ${fpx(11.5)} ${FONT}`, FT = `600 ${fpx(12.5)} ${FONT}`;
  xTicks().forEach(([v, s]) => say(s, xAt(v, x0, x1), y1 + 18 * LOOK.size, F, '#a3a29c', al, 'center'));
  for (let v = yMin; v <= 100; v += 10) say(String(v), x0 - 10, lerp(y1, y0, (v - yMin) / (100 - yMin)) + 4, F, '#a3a29c', al, 'right');
  say(xMode === 'cost' ? 'Cost per test task (Artificial Analysis), log scale →' : 'Minutes per test task (Artificial Analysis) →', (x0 + x1) / 2, y1 + 40 * LOOK.size, FT, '#c9c8bf', al, 'center');
  const yt = M.some(m => m[xMode] == null) ? S(LANE, 0)[0] - R * .3 * cam.z - 14 : x0 - 44;
  u.save(); u.translate(yt, (y0 + y1) / 2); u.rotate(-Math.PI / 2); say('Average score across tests (best model on each test = 100) →', 0, 0, FT, '#c9c8bf', al, 'center'); u.restore();
  if (M.some(m => m[xMode] == null)) { const [lx] = S(LANE, 0); say(xMode === 'cost' ? 'No price' : 'No time', lx, y1 + 18 * LOOK.size, F, '#a3a29c', al, 'center'); }
  const placed = [], FN = `500 ${fpx(12)} ${FONT}`;
  [...M].sort((a, b) => (b.key === hoverK) - (a.key === hoverK) || b.avg - a.avg).forEach(m => {
    const a = m.a, [sx, sy] = S(a.x, a.y), r = R * a.s * cam.z + 5, name = nm(m), w = tw(FN, name);
    hitOrb.push({ x: sx, y: sy, r: Math.max(14, r), m });
    const cand = [[sx + r, sy + 4, 'left', sx + r, sy - 9, w, 16], [sx - r, sy + 4, 'right', sx - r - w, sy - 9, w, 16], [sx, sy - r - 4, 'center', sx - w / 2, sy - r - 17, w, 16], [sx, sy + r + 13, 'center', sx - w / 2, sy + r, w, 16]];
    for (const [x, y, alg, rx, ry, rw, rh] of cand) {
      if (placed.some(p => rx < p[0] + p[2] && rx + rw > p[0] && ry < p[1] + p[3] && ry + rh > p[1])) continue;
      placed.push([rx - 2, ry, rw + 4, rh]); say(name, x, y, FN, '#ecebe6', al * Math.max(.3, m.dim) * a.al, alg); break;
    }
  });
}
