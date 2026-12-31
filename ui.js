/* =====================================================================
   AI Model Strengths — hover, input, sidebar, panels, table & hotkeys
   ===================================================================== */
'use strict';

/* ---------------- hover, tooltip, clicks ---------------- */
const mouse = { x: -1, y: -1, in: false };
let hover = null, tipKey = '', drag = false, moved = 0;
const tip = $('tip');
function resolveHover() {
  let h = null;
  if (mouse.in && !(drag && moved > 4)) {
    let bd = 17 * 17;
    for (const p of hitV) { const d = (p.x - mouse.x) ** 2 + (p.y - mouse.y) ** 2; if (d < bd) { bd = d; h = { type: 'v', m: p.m, ti: p.ti }; } }
    if (!h) for (const r of hitAx) if (mouse.x >= r.x0 && mouse.x <= r.x1 && mouse.y >= r.y0 && mouse.y <= r.y1) { h = { type: 'axis', ti: r.ti }; break; }
    if (!h && view === 'gallery') for (const c of hitMini) if ((c.x - mouse.x) ** 2 + (c.y - mouse.y) ** 2 < c.r * c.r) { h = { type: 'mini', m: c.m }; break; }
    if (!h && view === 'cost') { let bc = Infinity; for (const c of hitOrb) { const d = (c.x - mouse.x) ** 2 + (c.y - mouse.y) ** 2; if (d < c.r * c.r && d < bc) { bc = d; h = { type: 'orb', m: c.m }; } } }
  }
  hover = h; hoverK = h && h.m ? h.m.key : null;
  stage.classList.toggle('hot', !!h);
  const key = h ? h.type + (h.m ? h.m.key + h.m.li : '') + (h.ti ?? '') + (h.pie ?? '') + view + sel.size : '';
  if (key !== tipKey) { tipKey = key; markDirty(true); if (h) { tip.innerHTML = tipHTML(h); tip.hidden = false; } else tip.hidden = true; }
  if (h) { const r = tip.getBoundingClientRect(); let x = mouse.x + 18, y = mouse.y + 18;
    if (x + r.width > W - 8) x = mouse.x - r.width - 14; if (y + r.height > H - 8) y = mouse.y - r.height - 14;
    tip.style.transform = `translate(${Math.max(8, x)}px,${Math.max(8, y)}px)`; }
}
const money = v => v == null ? null : '$' + v.toFixed(2);
function costLine(m) { return m.cost == null ? esc(m.costNote || 'No price') : `${money(m.cost)} per test task · ${m.minutes == null ? 'no time' : m.minutes + ' min'}`; }
function diffSpan(i, v, bv) {
  if (v == null || bv == null) return '';
  const d = v - bv;
  if (Math.abs(d) < 1e-4) return '<span class="mut">0</span>';
  const sign = d > 0 ? '+' : '−', a = Math.abs(d);
  const txt = T[i].format === 'pct' ? a.toFixed(1) + '%' : T[i].format === 'netpct' ? Math.round(a) + '%' : Math.round(a).toLocaleString('en-US');
  return `<span class="${d > 0 ? 'dpos' : 'dneg'}">${sign}${txt}</span>`;
}
function tipHTML(h) {
  const m = h.m, base = baseK && byK[baseK] && (!m || m.key !== baseK) ? byK[baseK] : null;
  if (h.type === 'v') {
    const i = h.ti, v = m.cur[i], all = M.filter(x => x.cur[i] != null).sort((a, b) => b.cur[i] - a.cur[i]);
    const shown = view === 'radar' ? all.filter(x => (pies[h.pie ?? act] || sel).has(x.key)) : [];
    let s = `<div class="tt">${swatch(m, 13)}${esc(nm(m))}</div><p>${esc(T[i].name)} <span class="mut">(${esc(T[i].bench)})</span></p><div class="tv">${fmt(i, v)}</div>`;
    if (T[i].about) s += `<p class="mut">${esc(T[i].about)}</p>`;
    if (base && base.cur[i] != null) s += `<p>${diffSpan(i, v, base.cur[i])} <span class="mut">vs ${esc(nm(base))} (${fmt(i, base.cur[i])})</span></p>`;
    s += `<p>${ordinal(all.indexOf(m) + 1)} of ${all.length} models with a score</p>`;
    if (shown.length > 1) s += `<p class="mut">${ordinal(shown.indexOf(m) + 1)} of the ${shown.length} on the chart</p>`;
    if (T[i].scale === 'elo') { const top = (shown.length ? shown : all)[0]; if (top && top !== m) s += `<p class="mut">Picked over ${esc(nm(top))} about ${Math.round(100 / (1 + 10 ** ((top.cur[i] - v) / 400)))}% of the time</p>`; }
    if (view === 'gallery') s += '<p class="mut">Click to show it alone on the radar</p>';
    return s;
  }
  if (h.type === 'axis') return `<div class="tt">${esc(T[h.ti].name)}</div><p class="mut">${esc(T[h.ti].bench)}</p>${T[h.ti].about ? `<p>${esc(T[h.ti].about)}</p>` : ''}<p class="mut">Click to rank all ${M.length} models on this test</p>`;
  const lead = m.lead ? `<p>Top score on ${m.lead} test${m.lead > 1 ? 's' : ''}</p>` : '';
  const bAvg = base ? `<p><span class="${m.avg >= base.avg ? 'dpos' : 'dneg'}">${m.avg >= base.avg ? '+' : '−'}${Math.abs(m.avg - base.avg).toFixed(1)}</span> <span class="mut">avg vs ${esc(nm(base))}</span></p>` : '';
  if (h.type === 'mini') return `<div class="tt">${swatch(m, 13)}${esc(nm(m))}</div><p>Strongest: ${esc(GR[m.best].name)}</p><p>Weakest: ${esc(GR[m.worst].name)}</p>${bAvg}${lead}<p class="mut">${costLine(m)}</p><p class="mut">Click to show it alone on the radar</p>`;
  return `<div class="tt">${swatch(m, 13)}${esc(nm(m))}</div><div class="tv">${m.avg.toFixed(0)}</div><p class="mut">average score (best model on each test = 100)</p>${bAvg}<p>${costLine(m)}</p>${lead}<p class="mut">Click to show it alone on the radar</p>`;
}
function onClick() {
  const h = hover;
  if (multi()) { const k = h && h.pie != null ? h.pie : pieAt(mouse.x, mouse.y, true); if (k !== act) setAct(k); }
  if (!h) { if (focusK) { focusK = null; markDirty(true); } return; }
  if (h.type === 'axis') return openFocus(h.ti);
  if (h.type === 'v' && view === 'radar') { focusK = focusK === h.m.key ? null : h.m.key; markDirty(true); return; }
  sel = new Set([h.m.key]); setView('radar'); syncSide(); retarget(true); kick = 1; save(); markDirty(true);
}
const ptrs = new Map(); let pinch = null, lastMove = 0, dragBtn = 0, dragShift = false;

/* ---------------- sidebar: "On chart" tray and model list ---------------- */
const PRE = DATA_OK ? D.presets.map(p => ({ name: p.name, ks: () => p.models === 'ALL' ? M.map(m => m.key) : p.models === 'LEADERS' ? M.filter(m => m.lead > 0).map(m => m.key) : p.models.filter(k => byK[k]) })) : [];
const AB = { Minimal: 'Min', Medium: 'Med', Xhigh: 'XH' };
const ab = n => AB[n] || n;
const cnt = s => s.filter(x => x != null).length;
const EVERY = [['Low', 'Low'], ['Medium', 'Med'], ['High', 'High'], ['top', 'Highest']];
const everyIdx = (m, l) => l === 'top' ? m.lv.length - 1 : m.lv.findIndex(x => x.n === l);
const picked = () => ORDER.filter(m => sel.has(m.key));
let openK = null, query = ''; // tray row showing its settings, search text

const starHTML = m => { if (!m.lead) return ''; const t = `Leads ${m.lead} test${m.lead > 1 ? 's' : ''}`;
  return `<span class="star" title="${t}" aria-label="${t}">★${m.lead}</span>`; };
const nameHTML = m => `<span class="nm" title="${esc(m.name)}">${esc(m.name)}${m.note ? ` <small title="${esc(m.note)}">${m.note === 'older' ? 'older' : 'limited'}</small>` : ''}</span>`;

function pickHTML(m) {
  const k = m.key, open = openK === k && m.lv.length > 1, lvl = m.lv[m.li].n;
  const settings = !open ? '' : `<div class="popen lvs"><span class="seg" role="radiogroup" aria-label="Setting for ${esc(m.name)}">${m.lv.map((l, j) => `<button type="button" class="lv" role="radio" id="lv-${k}-${j}" data-j="${j}" aria-checked="${j === m.li}" tabindex="${j === m.li ? 0 : -1}" title="${esc((D.levelNames || {})[l.n] || l.n)}: scores on ${cnt(l.s)} of ${NT} tests">${esc(ab(l.n))}</button>`).join('')}</span>${isDef(m) ? '' : `<span class="lvn">${cnt(m.cur)} of ${NT} tests at this setting</span>`}</div>`;
  return `<div class="pick${open ? ' open' : ''}${baseK === k ? ' base' : ''}" data-k="${k}" style="--mc:${m.color}"><div class="prow">
    <button type="button" class="pname" id="p-${k}" draggable="true" data-open${m.lv.length > 1 ? ` aria-expanded="${open}"` : ''} title="${m.lv.length > 1 ? 'Change setting' : esc(m.name)}">${swatch(m)}${nameHTML(m)}</button>
    ${starHTML(m)}${lvl ? `<span class="ltag${isDef(m) ? '' : ' low'}" title="${esc((D.levelNames || {})[lvl] || lvl)}">${esc(ab(lvl))}</span>` : ''}
    <button type="button" class="bpin" id="b-${k}" data-pin="${k}" aria-pressed="${baseK === k}" title="Use as baseline for ± differences" aria-label="Use ${esc(m.name)} as baseline">◎</button>
    <button type="button" class="rm" data-rm aria-label="Remove ${esc(m.name)} from the chart" title="Remove">✕</button></div>${settings}</div>`;
}

function renderTray() {
  const ms = picked(), active = PRE.findIndex(p => { const ks = p.ks(); return ks.length && ks.length === sel.size && ks.every(k => sel.has(k)); });
  const top = $('picks') ? $('picks').scrollTop : 0;
  const many = pies.length > 1, seg = (label, n, cur, attr) => `<div class="allfx piebar lvs"><span>${label}</span><span class="seg">${Array.from({ length: n }, (_, i) => `<button type="button" class="lv" id="${attr}-${i + 1}" data-${attr}="${i + 1}" aria-pressed="${i + 1 === cur}">${i + 1}</button>`).join('')}</span></div>`;
  const bin = off.size ? `<div class="piebin"><div class="trayhead"><span>Pie bin · ${off.size}</span><button type="button" data-back="all">All back</button></div>${T.map((t, i) => off.has(t.name) ? `<button type="button" class="lv" id="back-${i}" data-back="${i}" title="Put back on the pie">${esc(t.name)} ↩</button>` : '').join('')}</div>` : '';
  $('tray').innerHTML = `${seg('Charts', 4, pies.length, 'pies')}${many ? seg('Editing', pies.length, act + 1, 'act') : ''}${bin}<div class="trayhead"><span>On chart${many ? ' ' + (act + 1) : ''} · ${ms.length}</span>
      <select id="quick" aria-label="Quick picks"><option value="" hidden>Quick picks</option>${PRE.map((p, i) => p.ks().length ? `<option value="${i}"${i === active ? ' selected' : ''}>${esc(p.name)}</option>` : '').join('')}</select>
      <button type="button" id="clearsel">Clear</button></div>
    <div class="picks" id="picks">${ms.map(pickHTML).join('') || '<p class="none">Nothing picked. Add models from the list below.</p>'}</div>
    <div class="allfx lvs"><span>All effort</span><span class="seg">${EVERY.map(([l, label]) => {
      const has = ms.filter(m => everyIdx(m, l) >= 0), on = has.length > 0 && has.every(m => m.li === everyIdx(m, l));
      return `<button type="button" class="lv" id="every-${l}" data-every="${l}" aria-pressed="${on}" title="${l === 'top' ? 'Every model on the chart at its highest setting' : `Every model on the chart at ${label}; models without it stay as they are`}">${label}</button>`; }).join('')}</span></div>`;
  $('picks').scrollTop = top;
}

function renderList() {
  const q = query.trim().toLowerCase();
  const html = MAKERS.map((g, i) => {
    const on = g.ks.filter(k => sel.has(k)).length, shut = !q && folded.has(g.name);
    const ks = g.ks.filter(k => q ? (byK[k].name + ' ' + g.name).toLowerCase().includes(q) : !sel.has(k));
    if (q && !ks.length) return '';
    return `<section><div class="mkh"><button type="button" class="fold" id="fold-${i}" data-fold="${i}" aria-expanded="${!shut}">${shut ? '▸' : '▾'} ${esc(g.name)}</button><em>${on ? `${on} of ${g.ks.length} on` : g.ks.length}</em><button type="button" class="mall" id="all-${i}" data-all="${i}" title="${on === g.ks.length ? 'Remove' : 'Add'} all ${esc(g.name)} models">${on === g.ks.length ? 'none' : 'all'}</button></div>${shut ? '' : ks.map(k => { const m = byK[k], s = sel.has(k);
      return `<button type="button" draggable="true" class="li${s ? ' on' : ''}" id="m-${k}" data-k="${k}" data-add aria-pressed="${s}" style="--mc:${m.color}">${swatch(m)}${nameHTML(m)}${starHTML(m)}<span class="plus" aria-hidden="true">${s ? '✓' : '+'}</span></button>`; }).join('')}</section>`;
  }).join('');
  $('groups').innerHTML = html || '<p class="none">No model matches.</p>';
}

function syncSide() {
  const id = document.activeElement && document.activeElement.id;
  renderTray(); renderList();
  if (id && document.activeElement.id !== id && $(id)) $(id).focus({ preventScroll: true });
  hud();
}
function renderSide() {
  syncSide();
  const when = new Date(D.updatedAt), date = isNaN(when) ? '' : ` · ${when.toLocaleString('en-US', { month: 'short', year: 'numeric' })}`;
  $('sub').textContent = `${M.length} models · ${NT} independent tests${date}`;
}

// after the set of ticked models or their settings changed
function selChanged(all) {
  if (view === 'gallery' || view === 'cost') setView('radar');
  syncSide(); retarget(all); kick = Math.max(kick, all ? 1 : .55); save(); renderTable(); if (focusTest != null) renderFocus(); markDirty(true);
}
function applyLevels(pairs) {
  const changed = pairs.filter(([m, j]) => j >= 0 && m.li !== j);
  if (!changed.length) return;
  changed.forEach(([m, j]) => { m.li = j; m.cur = m.lv[j].s; });
  stats(); renderSide(); retarget(false); renderTable(); if (focusTest != null) renderFocus(); kick = Math.max(kick, .8); save(); markDirty(true);
}
function setLv(m, j) {
  applyLevels([[m, j]]);
  const b = $(`lv-${m.key}-${j}`); if (b) b.focus();
}

function initSide() {
  const side = $('side');
  side.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset, row = b.closest('[data-k]'), k = row && row.dataset.k;
    if (d.back != null) return setSections(T.map((t, i) => i).filter(i => d.back === 'all' ? off.has(T[i].name) : i === +d.back), false);
    if (d.pies) return setPies(+d.pies);
    if (d.act) return setAct(+d.act - 1);
    if (d.pin) return setBase(d.pin);
    if (d.j != null) return setLv(byK[k], +d.j);
    if (d.every) return applyLevels(picked().map(m => [m, everyIdx(m, d.every)]));
    if (d.open != null) { openK = openK === k ? null : k; return syncSide(); }
    if (d.rm != null) { sel.delete(k); return selChanged(false); }
    if (d.add != null) return toggleModel(k);
    if (b.id === 'clearsel') { sel.clear(); return selChanged(true); }
    if (d.fold != null) { const n = MAKERS[+d.fold].name; folded.has(n) ? folded.delete(n) : folded.add(n); renderList(); $(b.id).focus({ preventScroll: true }); return save(); }
    if (d.all != null) { const ks = MAKERS[+d.all].ks, full = ks.every(x => sel.has(x)); ks.forEach(x => full ? sel.delete(x) : sel.add(x)); return selChanged(true); }
  });
  side.addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest('[data-k]'); if (!r) return; e.dataTransfer.setData('text/x-model', r.dataset.k); e.dataTransfer.effectAllowed = 'copy'; });
  const over = k => { if (dropPie !== k) { dropPie = k; markDirty(true); } };
  stage.addEventListener('dragover', e => { if (!e.dataTransfer.types.includes('text/x-model')) return; e.preventDefault(); over(pieAt(e.clientX, e.clientY)); });
  stage.addEventListener('dragleave', e => { if (!stage.contains(e.relatedTarget)) over(null); });
  side.addEventListener('dragend', () => over(null));
  stage.addEventListener('drop', e => { const k = e.dataTransfer.getData('text/x-model'); if (!byK[k]) return; e.preventDefault(); const p = pieAt(e.clientX, e.clientY); over(null); if (p !== act) setAct(p); if (!sel.has(k)) { sel.add(k); selChanged(false); } });
  side.addEventListener('change', e => { if (e.target.id !== 'quick' || e.target.value === '') return; sel = new Set(PRE[+e.target.value].ks()); selChanged(true); });
  side.addEventListener('keydown', e => {
    const v = e.target.closest('[data-j]'); if (!v) return;
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); e.stopPropagation();
    const m = byK[v.closest('[data-k]').dataset.k]; setLv(m, clamp(+v.dataset.j + d, 0, m.lv.length - 1));
  });
  side.addEventListener('mouseover', e => { const r = e.target.closest('[data-k]'), k = r ? r.dataset.k : null; if (k !== sideK) { sideK = k; markDirty(true); } });
  side.addEventListener('mouseleave', () => { sideK = null; markDirty(true); });
  $('search').addEventListener('input', e => { query = e.target.value; renderList(); $('groups').scrollTop = 0; });
  $('search').addEventListener('keydown', e => { if (e.key === 'Escape') { e.target.value = query = ''; e.target.blur(); renderList(); } });
  // the two footer panels: one open at a time
  const panels = [['btn-display', 'display'], ['btn-sources', 'sources']];
  panels.forEach(([btn, id]) => $(btn).addEventListener('click', () => {
    const show = $(id).hidden;
    panels.forEach(([b, p]) => { const on = show && p === id; $(p).hidden = !on; $(b).setAttribute('aria-expanded', String(on)); });
  }));
}


/* ---------------- pie sections: right-click to bin them ---------------- */
function setSections(ids, gone) {
  if (gone && ORD.filter(i => !ids.includes(i)).length < 3) return; // a pie needs three slices
  ids.forEach(i => gone ? off.add(T[i].name) : off.delete(T[i].name));
  layout(); stats(); tipKey = '';
  if (focusTest != null && off.has(T[focusTest].name)) closeFocus();
  syncSide(); retarget(false); renderTable(); save(); kick = Math.max(kick, .6); markDirty(true);
}
// the test under the pointer: its name label, or its slice of a flat pie
function sectionAt(x, y) {
  for (const r of hitAx) if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return r.ti;
  if (view !== 'radar' || is3D()) return null;
  for (const [ox, oy] of multi() ? pieGrid().pos : [[0, 0]]) {
    const [sx, sy] = S(ox, oy), dx = x - sx, dy = y - sy;
    if (Math.hypot(dx, dy) <= B2 * cam.z) return ORD[((Math.round((Math.atan2(dy, dx) - a0()) / STEP) % N) + N) % N];
  }
  return null;
}
const closeMenu = () => { $('secmenu').hidden = true; };
function openMenu(x, y, ti) {
  const g = GR.find(q => q.tests.includes(ti)), el = $('secmenu'), can = k => N - k >= 3;
  const item = (label, ids) => `<button type="button" data-off="${ids.join(',')}"${can(ids.length) ? '' : ' disabled title="A pie needs at least three sections"'}>${esc(label)}</button>`;
  el.innerHTML = item(`Remove ${T[ti].name}`, [ti]) + (g.tests.length > 1 ? item(`Remove all of ${g.name}`, g.tests) : '');
  el.hidden = false; tip.hidden = true;
  el.style.left = Math.max(8, Math.min(x, W - el.offsetWidth - 8)) + 'px'; el.style.top = Math.max(8, Math.min(y, H - el.offsetHeight - 8)) + 'px';
}

// which chart the list, Quick picks and Clear work on
function setAct(k) {
  pies[act] = sel; act = k; sel = pies[k]; openK = null;
  syncSide(); renderTable(); if (focusTest != null) renderFocus(); save(); markDirty(true);
}
function setPies(n) {
  pies[act] = sel; while (pies.length < n) pies.push(new Set()); pies.length = n;
  act = Math.min(act, n - 1); sel = pies[act];
  if (view === 'gallery' || view === 'cost') setView('radar');
  syncSide(); retarget(false); fitView(true); renderTable(); save(); kick = Math.max(kick, .6); markDirty(true);
}
function setBase(k) {
  baseK = baseK === k ? null : (byK[k] ? k : null);
  tipKey = '';
  syncSide(); renderTable(); save(); markDirty(true);
}
function toggleModel(k) {
  sel.has(k) ? sel.delete(k) : sel.add(k);
  if (view === 'gallery' || view === 'cost') setView('radar');
  syncSide(); retarget(false); kick = Math.max(kick, .55); save(); if (focusTest != null) renderFocus(); renderTable(); markDirty(true);
}
function setSwitch(id, on) { $(id).setAttribute('aria-pressed', String(on)); }

/* ---------------- views, HUD, panels ---------------- */
function updateHint() {
  $('hint').textContent = is3D()
    ? 'Drag to orbit · Right-drag to pan · Scroll to zoom · V for 2D · R to reset'
    : 'Drag to move · Scroll or pinch to zoom · Click a test name to rank it · Right-click a section to remove it';
}
function set3D(on) {
  if (!gl) on = false;
  mode3d = !!on;
  const b = $('btn-3d'); if (b) b.setAttribute('aria-pressed', String(mode3d));
  $('costbar').hidden = view !== 'cost' || is3D();
  if (is3D()) GL3D.reset(view, false);
  updateHint(); hud(); save(); kick = Math.max(kick, .6); markDirty(true);
}
function setView(v) {
  if (view === v) return; view = v; kick = 1;
  document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === v)));
  $('table').hidden = v !== 'table'; $('costbar').hidden = v !== 'cost' || is3D(); if (v === 'table') renderTable();
  if (v !== 'radar') closeFocus(false);
  if (is3D()) GL3D.reset(v, false);
  galCache = null; retarget(true); fitView(true); updateHint(); hud(); save(); markDirty(true);
}
function hud() {
  const n = sel.size, all = M.length;
  let [a, b] = view === 'gallery' ? [`All ${all} models, one shape each`, `Outer ring = best score of all ${all} models`]
    : view === 'cost' && is3D() ? ['Cost × Time × Average score (3D)', 'Drag to rotate · Right-drag to pan · Higher = better']
    : view === 'cost' ? [`Average score against ${xMode === 'cost' ? 'cost' : 'time'} per task`, 'Higher = better results, further left = cheaper or faster']
    : view === 'table' ? ['All scores', 'Click column headers to sort · Click a row to toggle']
    : is3D() ? [`${n} model${n === 1 ? '' : 's'} stacked in 3D`, 'Higher layer = higher average score · Drag to rotate']
    : [`${n} model${n === 1 ? '' : 's'} on the chart`, scaleAll || n < 2 ? `Outer ring = best score of all ${all} models` : 'Outer ring = best score among the models shown'];
  if (view === 'radar' && !is3D()) b += ' · Drag the pie to rotate';
  if (pies.length > 1 && view === 'radar') [a, b] = is3D() ? [`Chart ${act + 1} in 3D`, 'Pick another under Editing'] : [`${pies.length} charts`, 'Drag a model onto a chart · Click a chart to edit it'];
  if (baseK && byK[baseK]) b += ` · Baseline: ${nm(byK[baseK])}`;
  $('count').textContent = a; $('ringnote').textContent = b;
}
function openFocus(ti) {
  focusTest = ti; $('fx').hidden = true; $('btn-fx').setAttribute('aria-pressed', 'false'); $('focus').hidden = false; tuckSide(true); renderFocus(); kick = Math.max(kick, .6); markDirty(true);
  requestAnimationFrame(() => { const f = fitFor('radar'), a = ANG[ti], [ox, oy] = multi() ? pieGrid().pos[act] : [0, 0]; cam.tx = ox + Math.cos(a) * R * .42; cam.ty = oy + Math.sin(a) * R * .42; cam.tz = f.z * 1.45; cam.fly = true; userMoved = true; markDirty(true); });
}
function closeFocus(refit = true) { if (focusTest == null) return; focusTest = null; $('focus').hidden = true; tuckSide(false); markDirty(true); if (refit) requestAnimationFrame(() => { fitView(true); markDirty(true); }); }
// On windows too narrow for the model list, the chart and a right panel together, the model list slides away
// while the panel is open and comes back when it closes (the saved preference is not changed).
function tuckSide(on) {
  if (on) { if (!sideOpen || cine || W <= 800 || W - $('side').offsetWidth - 28 - panelW() >= 520) return; tucked = true; sideOpen = false; }
  else { if (!tucked) return; tucked = false; sideOpen = true; }
  document.body.classList.toggle('noside', !sideOpen); galCache = null; if (view === 'gallery' || view === 'cost') retarget(false);
}
function renderFocus() {
  const i = focusTest; if (i == null) return; const g = D.groups.find(x => x.tests.includes(i));
  const rows = [...M].sort((a, b) => (b.cur[i] ?? -1e9) - (a.cur[i] ?? -1e9));
  $('focus').innerHTML = `<button class="x" type="button" aria-label="Close" data-close>×</button><h2>${esc(T[i].name)}</h2><p class="b">${esc(T[i].bench)} · ${esc(g ? g.name : '')}</p>${T[i].about ? `<p class="about">${esc(T[i].about)}</p>` : ''}` +
    rows.map((m, j) => { const v = m.cur[i], pct = v == null ? 0 : clamp(grel(m, i), 0, 100);
      return `<button type="button" class="rk${sel.has(m.key) ? ' sel' : ''}${v == null ? ' none' : ''}" data-k="${m.key}" title="${sel.has(m.key) ? 'Remove from' : 'Add to'} the chart">${swatch(m)}<span>${v == null ? '' : ordinal(j + 1) + ' · '}${esc(nm(m))}</span><span class="n">${v == null ? 'no score' : fmt(i, v)}</span><span class="bar"><i style="width:${pct.toFixed(1)}%;background:${m.color};animation-delay:${j * 18}ms"></i></span></button>`; }).join('');
}
const FX = [['bloom', 'Glow', 2], ['aberration', 'Colour fringing', 2], ['motionKick', 'Fringing while moving', 2], ['grain', 'Film grain', 1], ['scanlines', 'Scanlines', 1], ['vignette', 'Dark corners', 1], ['nebula', 'Nebula clouds', 1], ['grid', 'Holographic grid', 1], ['stars', 'Stars', 1], ['sweep', 'Radar sweep', 1], ['sparks', 'Sparks on outlines', 1]];
const CALM = { bloom: .45, aberration: 0, motionKick: .3, grain: 0, scanlines: 0, vignette: .35, nebula: .3, grid: .3, stars: .3, sweep: 0, sparks: 0 };
const WILD = { bloom: 1.7, aberration: 1.3, motionKick: 2, grain: .14, scanlines: .35, vignette: .8, nebula: 1, grid: .9, stars: 1, sweep: 1, sparks: 1 };
/* ---------------- font picker ---------------- */
const FONT_SRC = [['all', 'All'], ['local', 'My PC'], ['google', 'Google display']];
let fontQ = '', fontSrc = 'all', drawable = null, previews = null;
// installed names the browser can draw, directly or as a local face (icon fonts and names Windows cut short drop out)
const drawableFonts = () => drawable || [];
// lets clicks and frames through; unlike a timer it isn't slowed to 1 s in a background tab
const yieldNow = () => new Promise(done => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); done(); }; c.port2.postMessage(0); });
// Probing opens every font file (seconds in all), so the list shows at once and is pruned a few fonts at a time.
async function findFonts() {
  if (drawable) return;
  // the result is kept until the installed list changes
  const key = FONT_LIST.installed.join('|');
  let saved = null; try { saved = JSON.parse(localStorage.getItem(FONTS_LS)); } catch (e) { /* probe again */ }
  if (saved && saved.key === key) {
    saved.alias.forEach(n => { if (faces.has(n)) return; document.fonts.add(new FontFace(n, `local("${n}")`)); faces.set(n, Promise.resolve(true)); aliases.add(n); }); // loads when first drawn
    drawable = saved.ok; return;
  }
  drawable = FONT_LIST.installed;
  const ok = [];
  for (const n of FONT_LIST.installed) {
    await yieldNow();
    if (await localFace(n)) ok.push(n);
  }
  drawable = ok;
  try { localStorage.setItem(FONTS_LS, JSON.stringify({ key, ok, alias: [...aliases] })); } catch (e) { /* private mode */ }
  if (!$('fx').hidden) renderFonts();
}
function fontNames() {
  const mine = drawableFonts(), have = new Set(mine);
  const web = ['Inter', ...GFONTS.keys()].filter(n => !have.has(n));
  const all = fontSrc === 'local' ? mine : fontSrc === 'google' ? web.filter(n => GFONTS.has(n)) : [...mine, ...web].sort((a, b) => a.localeCompare(b));
  const q = fontQ.trim().toLowerCase();
  return q ? all.filter(n => n.toLowerCase().includes(q)) : all;
}
function renderFonts(reveal) {
  findFonts();
  const box = $('flist'), names = fontNames(), have = new Set(drawableFonts());
  if (previews) previews.disconnect();
  // a Google font not in use is previewed with just the letters of its own name (a tiny download), once it scrolls into view
  previews = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    previews.unobserve(e.target);
    const n = e.target.dataset.font;
    if (gfontLoaded.has(n) || document.querySelector(`link[data-preview="${n}"]`)) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.dataset.preview = n; l.href = gfontURL(n, `&text=${encodeURIComponent(n)}`);
    document.head.append(l);
  }), { root: box, rootMargin: '60px' });
  box.innerHTML = names.map(n => `<button type="button" role="option" data-font="${esc(n)}" aria-selected="${n === LOOK.font}" tabindex="${n === LOOK.font ? 0 : -1}" style="font-family:'${esc(n).replace(/'/g, "\\'")}',sans-serif">${esc(n)}</button>`).join('') || '<p class="none">No font matches.</p>';
  $('font-q').placeholder = `Search ${names.length} fonts…`;
  box.querySelectorAll('[data-font]').forEach(b => { const n = b.dataset.font; if (GFONTS.has(n) && !have.has(n)) previews.observe(b); });
  const cur = reveal && box.querySelector('[aria-selected=true]');
  if (cur) box.scrollTop = cur.offsetTop - box.offsetTop - box.clientHeight / 2;
}
function pickFont(n) {
  // the letters-only preview would override the full font, so it goes first
  document.querySelectorAll('link[data-preview]').forEach(l => { if (l.dataset.preview === n) l.remove(); });
  LOOK.font = n; retype(); saveLook(); $('font-now').textContent = n;
  $('flist').querySelectorAll('[data-font]').forEach(b => { const on = b.dataset.font === n; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
}
function renderFx() {
  $('fx').innerHTML = `<button class="x" type="button" aria-label="Close" data-close>×</button><h2>Settings</h2>` +
    `<div class="fxr"><label for="font-q">Font</label><output id="font-now">${esc(LOOK.font)}</output><input type="search" id="font-q" autocomplete="off" value="${esc(fontQ)}"></div>` +
    `<div class="fsrc">${FONT_SRC.map(([k, l]) => `<button type="button" data-src="${k}" aria-pressed="${k === fontSrc}">${l}</button>`).join('')}</div><div class="flist" id="flist" role="listbox" aria-label="Font"></div>` +
    `<div class="fxr"><label for="fx-size">Font size</label><output id="fo-size">${Math.round(LOOK.size * 100)}%</output><input type="range" id="fx-size" data-k="size" min="0.8" max="1.5" step="0.05" value="${LOOK.size}"></div>` +
    (gl && !softGL ? `<div class="fxr"><label>Overlap</label></div><div class="fsrc ovs">${OVERLAPS.map(([k, l]) => `<button type="button" data-ov="${k}" aria-pressed="${k === LOOK.overlap}">${l}</button>`).join('')}</div>` : '') +
    FX.map(([k, l, mx]) => `<div class="fxr"><label for="fx-${k}">${l}</label><output id="fo-${k}">${Math.round(LOOK[k] * 100)}%</output><input type="range" id="fx-${k}" data-k="${k}" min="0" max="${mx}" step="0.01" value="${LOOK[k]}"></div>`).join('') +
    `<div class="fxr"><label for="fx-quality">Sharpness (lower = faster)</label><output id="fo-quality">${LOOK.quality}×</output><input type="range" id="fx-quality" data-k="quality" min="1" max="2" step="0.25" value="${LOOK.quality}"></div>` +
    `<div class="fxb"><button type="button" data-p="calm">Calm</button><button type="button" data-p="wild">Wild</button><button type="button" data-p="reset">Reset look</button></div>`;
  renderFonts(true);
}
function toggleFx(on = $('fx').hidden) { if (on) closeFocus(false); $('fx').hidden = !on; if (on) renderFx(); $('btn-fx').setAttribute('aria-pressed', String(on)); tuckSide(on);
  if (view === 'gallery' || view === 'cost') { galCache = null; retarget(false); } if (!userMoved) requestAnimationFrame(() => { fitView(true); markDirty(true); }); markDirty(true); }
function setSide(on) { tucked = false; sideOpen = on; document.body.classList.toggle('noside', !on); galCache = null; if (view === 'gallery' || view === 'cost') retarget(false); if (!userMoved) requestAnimationFrame(() => { fitView(true); markDirty(true); }); save(); markDirty(true); }
const tableSort = { col: null, dir: -1 };
function renderTable() {
  if ($('table').hidden) return; // drawn when the Table view opens
  const base = baseK ? byK[baseK] : null;
  const rows = [...ORDER];
  if (tableSort.col) {
    const c = tableSort.col, d = tableSort.dir;
    rows.sort((a, b) => {
      if (c === 'name') return d * nm(a).localeCompare(nm(b));
      let va, vb;
      if (c === 'avg') { va = a.avg; vb = b.avg; }
      else if (c === 'cost') { va = a.cost; vb = b.cost; }
      else if (c === 'minutes') { va = a.minutes; vb = b.minutes; }
      else { const ti = +c.slice(2); va = a.cur[ti]; vb = b.cur[ti]; }
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      return d * (va - vb);
    });
  }
  const sCls = c => tableSort.col === c ? ' class="sorted"' : '';
  const sArr = c => tableSort.col === c ? (tableSort.dir > 0 ? ' ▲' : ' ▼') : '';
  const head1 = GR.map(g => `<th colspan="${g.tests.length}">${esc(g.name)}</th>`).join('');
  const head2 = ORD.map(i => `<th data-sort="t:${i}"${sCls('t:' + i)}>${esc(T[i].name)}${sArr('t:' + i)}<small>${esc(T[i].bench)}</small></th>`).join('');
  $('table').innerHTML = `<table><thead><tr><th></th><th></th>${head1}<th colspan="2">Per test task</th></tr><tr><th data-sort="name"${sCls('name')}>Model${sArr('name')}</th><th data-sort="avg"${sCls('avg')}>Avg${sArr('avg')}</th>${head2}<th data-sort="cost"${sCls('cost')}>Cost${sArr('cost')}</th><th data-sort="minutes"${sCls('minutes')}>Time${sArr('minutes')}</th></tr></thead><tbody>` +
    rows.map(m => {
      const isB = base && m.key === base.key;
      const cls = isB ? ' class="base"' : '';
      const avgDiff = base && !isB ? ` <span class="${m.avg >= base.avg ? 'dpos' : 'dneg'}">${m.avg >= base.avg ? '+' : '−'}${Math.abs(m.avg - base.avg).toFixed(1)}</span>` : '';
      return `<tr data-k="${m.key}"${cls}${sel.has(m.key) && !isB ? ' style="background:rgba(255,255,255,.04)"' : ''}><td><span class="mn">${swatch(m)}${esc(nm(m))}${isB ? ' <span class="pill">Base</span>' : ''}</span></td><td>${m.avg.toFixed(1)}${avgDiff}</td>${ORD.map(i => {
        const v = m.cur[i];
        if (v == null) return '<td class="na">–</td>';
        const dd = base && !isB && base.cur[i] != null ? ' ' + diffSpan(i, v, base.cur[i]) : '';
        return `<td${v === gmax[i] ? ' class="best"' : ''}>${fmt(i, v)}${dd}</td>`;
      }).join('')}<td>${m.cost == null ? '<span class="na">–</span>' : money(m.cost)}</td><td>${m.minutes == null ? '–' : m.minutes + ' min'}</td></tr>`;
    }).join('') + '</tbody></table>';
}

// font or text size changed: restyle the page, then lay the labels out again
function retype() {
  applyType(); wCache.clear(); legLayoutKey = ''; galCache = null; tipKey = '';
  resize(); if (view === 'gallery' || view === 'cost') retarget(false); if (!userMoved) fitView(true);
  markDirty(true);
  if (document.fonts) document.fonts.load(`16px ${FONT}`).then(() => { wCache.clear(); legLayoutKey = ''; markDirty(true); }, () => {});
}
function initUI() {
  stage.addEventListener('contextmenu', e => {
    e.preventDefault(); closeMenu();
    if (moved > 4 || (view !== 'radar' && view !== 'gallery')) return; // a right-drag pans
    const ti = sectionAt(e.clientX, e.clientY); if (ti != null) openMenu(e.clientX, e.clientY, ti);
  });
  $('secmenu').addEventListener('click', e => { const b = e.target.closest('[data-off]'); if (!b) return; closeMenu(); setSections(b.dataset.off.split(',').map(Number), true); });
  addEventListener('pointerdown', e => { if (!e.target.closest('#secmenu')) closeMenu(); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  stage.addEventListener('wheel', closeMenu, { passive: true });
  let turn = null; // screen centre of the pie being rotated
  stage.addEventListener('pointerdown', e => {
    markDirty(true);
    stage.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      drag = true; moved = 0; dragBtn = e.button; dragShift = e.shiftKey;
      cam.vx = cam.vy = 0; cam.fly = false;
      GL3D.cam.vyaw = GL3D.cam.vpitch = 0;
      stage.classList.add('drag');
      // a left-drag that starts on a pie turns it; anywhere else (or right or Shift) pans
      turn = null;
      if (view === 'radar' && !is3D() && e.button === 0 && !e.shiftKey) {
        const [ox, oy] = multi() ? pieGrid().pos[pieAt(e.clientX, e.clientY, false)] : [0, 0], c = S(ox, oy);
        if (Math.hypot(e.clientX - c[0], e.clientY - c[1]) <= B2 * cam.z) turn = c;
      }
    }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  });
  stage.addEventListener('pointermove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true;
    if (typeof wake === 'function') wake();
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 1 && drag) {
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 4) {
        document.body.classList.add('used'); markDirty(true);
        const now = performance.now(), dt = Math.max(.008, (now - lastMove) / 1000); lastMove = now;
        if (is3D()) {
          if (dragBtn === 2 || dragShift) { GL3D.pan(dx, dy); }
          else {
            GL3D.cam.tyaw -= dx * .0075;
            GL3D.cam.tpitch = clamp(GL3D.cam.tpitch + dy * .0075, -1.42, 1.42);
            GL3D.cam.vyaw = lerp(GL3D.cam.vyaw, (-dx * .0075) / dt, .35);
            GL3D.cam.vpitch = lerp(GL3D.cam.vpitch, (dy * .0075) / dt, .35);
          }
        } else if (turn) {
          const d = Math.atan2(p.y - turn[1], p.x - turn[0]) - Math.atan2(p.y - dy - turn[1], p.x - dx - turn[0]);
          spin = Math.atan2(Math.sin(spin + d), Math.cos(spin + d)); layout();
        } else {
          cam.tx -= dx / cam.tz; cam.ty -= dy / cam.tz; userMoved = true;
          cam.vx = lerp(cam.vx, -dx / cam.tz / dt, .35); cam.vy = lerp(cam.vy, -dy / cam.tz / dt, .35);
        }
      }
    } else if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (is3D()) { GL3D.cam.tdist = clamp(GL3D.cam.tdist * (pinch.d / Math.max(1, d)), 220, 1800); GL3D.pan(mx - pinch.x, my - pinch.y); }
      else { zoomAt(mx, my, d / pinch.d); cam.tx -= (mx - pinch.x) / cam.tz; cam.ty -= (my - pinch.y) / cam.tz; }
      pinch = { d, x: mx, y: my }; moved = 99; markDirty(true);
    }
  });
  const endPtr = e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
    // hit-test at the release point first: a tap (or a click with no mouse movement before it) has no hover from earlier frames
    if (ptrs.size === 0) { if (drag && moved <= 4 && e.type === 'pointerup' && dragBtn === 0) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; resolveHover(); onClick(); } if (turn) { turn = null; save(); } drag = false; pinch = null; stage.classList.remove('drag');
      if (performance.now() - lastMove > 80) { cam.vx = cam.vy = 0; GL3D.cam.vyaw = GL3D.cam.vpitch = 0; } markDirty(true); }
    if (ptrs.size === 1) pinch = null;
  };
  stage.addEventListener('pointerup', endPtr); stage.addEventListener('pointercancel', endPtr);
  stage.addEventListener('pointerleave', () => { if (!ptrs.size) { mouse.in = false; if (typeof wake === 'function') wake(); } });
  stage.addEventListener('wheel', e => {
    e.preventDefault(); document.body.classList.add('used'); const d = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    if (is3D()) GL3D.cam.tdist = clamp(GL3D.cam.tdist * Math.exp(d * .0012), 220, 1800);
    else zoomAt(e.clientX, e.clientY, Math.exp(-d * .0016));
    markDirty(true);
  }, { passive: false });
  stage.addEventListener('dblclick', e => {
    if (is3D()) GL3D.reset(view, false);
    else zoomAt(e.clientX, e.clientY, 2);
    kick = Math.max(kick, .4); markDirty(true);
  });

  initSide();
  $('table').addEventListener('click', e => {
    const th = e.target.closest('th[data-sort]');
    if (th) {
      const c = th.dataset.sort;
      if (tableSort.col === c) tableSort.dir = -tableSort.dir;
      else { tableSort.col = c; tableSort.dir = (c === 'name' || c === 'cost' || c === 'minutes') ? 1 : -1; }
      renderTable(); return;
    }
    const tr = e.target.closest('tbody tr[data-k]');
    if (tr) toggleModel(tr.dataset.k);
  });
  $('nums').addEventListener('click', () => { showNums = !showNums; setSwitch('nums', showNums); save(); markDirty(true); });
  $('scale').addEventListener('click', () => { scaleAll = !scaleAll; setSwitch('scale', scaleAll); retarget(false); kick = .7; hud(); save(); markDirty(true); });
  $('sources').innerHTML = (D.sources || []).map(([t, h]) => `<li><a href="${esc(h)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('');

  $('views').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setView(b.dataset.v); });
  $('costbar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; xMode = b.dataset.x;
    $('costbar').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.x === xMode))); retarget(true); kick = .8; hud(); save(); markDirty(true); });
  $('focus').addEventListener('click', e => { if (e.target.closest('[data-close]')) return closeFocus(); const b = e.target.closest('.rk'); if (b) toggleModel(b.dataset.k); });
  // the size applies on release: resizing the panel under a dragging pointer would make the value jump
  $('fx').addEventListener('change', e => { if (e.target.dataset.k !== 'size') return; LOOK.size = +e.target.value; retype(); saveLook(); });
  $('fx').addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return;
    if (k === 'size') { $('fo-size').textContent = Math.round(e.target.value * 100) + '%'; return; }
    LOOK[k] = +e.target.value;
    $('fo-' + k).textContent = k === 'quality' ? LOOK[k] + '×' : Math.round(LOOK[k] * 100) + '%'; if (k === 'quality') resize(); saveLook(); markDirty(true); });
  $('fx').addEventListener('input', e => { if (e.target.id !== 'font-q') return; fontQ = e.target.value; $('flist').scrollTop = 0; renderFonts(); });
  $('fx').addEventListener('keydown', e => {
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], inList = e.target.closest('#flist');
    if (!d || !(inList || e.target.id === 'font-q')) return;
    e.preventDefault(); e.stopPropagation();
    const items = [...$('flist').querySelectorAll('[data-font]')]; if (!items.length) return;
    const b = items[inList ? clamp(items.indexOf(e.target) + d, 0, items.length - 1) : 0];
    b.focus(); pickFont(b.dataset.font);
  });
  // any font that finishes downloading changes the label widths
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => { wCache.clear(); legLayoutKey = ''; galCache = null; markDirty(true); });
  $('fx').addEventListener('click', e => { if (e.target.closest('[data-close]')) return toggleFx(false);
    const f = e.target.closest('[data-font]'); if (f) return pickFont(f.dataset.font);
    const o = e.target.closest('[data-ov]'); if (o) { LOOK.overlap = o.dataset.ov; $('fx').querySelectorAll('[data-ov]').forEach(b => b.setAttribute('aria-pressed', String(b === o))); saveLook(); return markDirty(true); }
    const s = e.target.closest('[data-src]'); if (s) { fontSrc = s.dataset.src; $('fx').querySelectorAll('[data-src]').forEach(b => b.setAttribute('aria-pressed', String(b === s))); return renderFonts(true); } const p = e.target.closest('[data-p]'); if (!p) return;
    Object.assign(LOOK, p.dataset.p === 'calm' ? CALM : p.dataset.p === 'wild' ? WILD : LOOK0); saveLook(); renderFx(); retype(); kick = 1; markDirty(true); });
  $('btn-3d').addEventListener('click', () => set3D(!mode3d));
  if (!gl) $('btn-3d').hidden = true;
  $('btn-fx').addEventListener('click', () => toggleFx());
  $('btn-png').addEventListener('click', () => { if (typeof exportPNG === 'function') exportPNG(); });
  $('btn-reset').addEventListener('click', () => { focusK = null; if (is3D()) GL3D.reset(view, false); else fitView(true); kick = Math.max(kick, .5); markDirty(true); });
  $('btn-full').addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); });
  $('help').innerHTML = `<button class="x" type="button" aria-label="Close" data-close>×</button><h2>Keys and controls</h2><dl>
<dt>Drag</dt><dd>Move around (2D) or orbit (3D)</dd><dt>Right-drag</dt><dd>Pan in 3D mode (or Shift + drag)</dd><dt>Scroll / pinch</dt><dd>Zoom in and out (more numbers appear as you zoom in)</dd>
<dt>Double-click</dt><dd>Zoom in (2D) or reset orbit (3D)</dd><dt>Click a point</dt><dd>Highlight that model (click again to clear)</dd>
<dt>Click a test name</dt><dd>Rank all ${M.length} models on that test</dd><dt>Right-click a section</dt><dd>Move it to the pie bin, above the chart list</dd>
<dt><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd></dt><dd>Radar · Shapes · Cost · Table</dd>
<dt><kbd>V</kbd></dt><dd>Toggle 2D / 3D mode (Radar &amp; Cost)</dd>
<dt><kbd>R</kbd></dt><dd>Reset the view</dd><dt><kbd>N</kbd></dt><dd>Numbers on or off</dd><dt><kbd>E</kbd></dt><dd>Settings panel</dd>
<dt><kbd>M</kbd></dt><dd>Show or hide the model list</dd><dt><kbd>H</kbd></dt><dd>Hide everything but the chart</dd>
<dt><kbd>F</kbd></dt><dd>Full screen</dd><dt>Arrow keys, <kbd>+</kbd> <kbd>−</kbd></dt><dd>Move / orbit and zoom</dd><dt><kbd>Esc</kbd></dt><dd>Close panels</dd></dl>
<div class="fxb"><button type="button" data-forget>Start over (forget my choices)</button></div>`;
  $('help').addEventListener('click', e => { if (e.target.closest('[data-close]')) $('help').hidden = true;
    if (e.target.closest('[data-forget]')) { try { localStorage.removeItem(LS); localStorage.removeItem(LSL); } catch (x) { /* ignore */ } location.reload(); } });
  $('btn-help').addEventListener('click', () => { $('help').hidden = !$('help').hidden; });
  $('sidetoggle').addEventListener('click', () => setSide(true));

  /* ---------------- keyboard ---------------- */
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key, cx = (vp.l + vp.r) / 2, cy = (vp.t + vp.b) / 2;
    if (k >= '1' && k <= '4') setView(['radar', 'gallery', 'cost', 'table'][+k - 1]);
    else if (k === 'v' || k === 'V') set3D(!mode3d);
    else if (k === 'r' || k === 'R' || k === '0') { focusK = null; if (is3D()) GL3D.reset(view, false); else fitView(true); }
    else if (k === 'n' || k === 'N') $('nums').click();
    else if (k === 'e' || k === 'E') toggleFx();
    else if (k === 'f' || k === 'F') $('btn-full').click();
    else if (k === 'm' || k === 'M') setSide(!sideOpen);
    else if (k === 'h' || k === 'H') { cine = !cine; document.body.classList.toggle('cine', cine); galCache = null; if (view === 'gallery' || view === 'cost') retarget(false); if (!userMoved) requestAnimationFrame(() => fitView(true)); }
    else if (k === '?' || k === '/') $('help').hidden = !$('help').hidden;
    else if (k === 'Escape') { if (!$('help').hidden) $('help').hidden = true; else if (!$('fx').hidden) toggleFx(false); else if (focusTest != null) closeFocus(); else if (cine) { cine = false; document.body.classList.remove('cine'); } else focusK = null; }
    else if (k === '+' || k === '=') { if (is3D()) GL3D.cam.tdist = clamp(GL3D.cam.tdist / 1.25, 220, 1800); else zoomAt(cx, cy, 1.3); }
    else if (k === '-' || k === '_') { if (is3D()) GL3D.cam.tdist = clamp(GL3D.cam.tdist * 1.25, 220, 1800); else zoomAt(cx, cy, 1 / 1.3); }
    else if (k.startsWith('Arrow') && !(e.target.closest && e.target.closest('.lvs'))) {
      if (is3D()) { GL3D.cam.tyaw += k === 'ArrowLeft' ? -.18 : k === 'ArrowRight' ? .18 : 0; GL3D.cam.tpitch = clamp(GL3D.cam.tpitch + (k === 'ArrowUp' ? .14 : k === 'ArrowDown' ? -.14 : 0), -1.42, 1.42); }
      else { const s = 80 / cam.tz; cam.tx += k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0; cam.ty += k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0; cam.fly = false; userMoved = true; }
      e.preventDefault();
    }
    else return;
    markDirty(true);
  });
}
