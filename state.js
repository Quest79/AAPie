/* =====================================================================
   AI Model Strengths — state, data validation, models & saved settings
   ===================================================================== */
'use strict';
const VERSION = '2.18.1';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KNOWN_SHAPES = new Set([
  'circle', 'ring', 'ringsq', 'rect', 'tri', 'tridown', 'dia', 'hex', 'pent',
  'plus', 'star', 'x', 'ringdia', 'ringtri', 'ringtridown', 'ringhex',
  'ringpent', 'ringstar', 'dash', 'target'
]);

function showDataErrors(errs, fatal) {
  const el = $('dataerr');
  if (!el || !errs.length) return;
  el.innerHTML = (fatal ? '' : '<button class="x" type="button" aria-label="Close">×</button>') +
    `<b>${fatal ? 'Could not load chart data (data.js)' : 'Warnings in data.js'}</b>` +
    '<ul>' + errs.map(e => `<li>${esc(e)}</li>`).join('') + '</ul>';
  el.hidden = false;
  const close = el.querySelector('.x');
  if (close) close.addEventListener('click', () => { el.hidden = true; });
}

function validateData(d) {
  const fatal = [], warn = [];
  if (!d || typeof d !== 'object') {
    fatal.push('window.CHART_DATA is missing. Check data.js for syntax errors.');
    return { fatal, warn };
  }
  if (!Array.isArray(d.tests) || !d.tests.length) fatal.push('tests must be a non-empty array.');
  if (!Array.isArray(d.models) || !d.models.length) fatal.push('models must be a non-empty array.');
  if (!Array.isArray(d.groups) || !d.groups.length) fatal.push('groups must be a non-empty array.');
  if (fatal.length) return { fatal, warn };

  const nt = d.tests.length;
  const keys = new Set();
  const validColor = c => typeof c === 'string' && c.trim() !== '' && (typeof CSS === 'undefined' || !CSS.supports || CSS.supports('color', c));

  d.groups.forEach((g, gi) => {
    if (!g || !Array.isArray(g.tests)) { warn.push(`Group #${gi + 1} is missing a tests array.`); return; }
    g.tests.forEach(ti => { if (ti < 0 || ti >= nt || !Number.isInteger(ti)) warn.push(`Group "${g.name || gi}" references invalid test index ${ti}.`); });
  });

  d.models.forEach((m, mi) => {
    const label = m && (m.name || m.key) ? `"${m.name || m.key}"` : `Model #${mi + 1}`;
    if (!m || typeof m !== 'object') { warn.push(`Model #${mi + 1} is not an object.`); return; }
    if (!m.key || typeof m.key !== 'string') warn.push(`${label} is missing a string key.`);
    else if (keys.has(m.key)) warn.push(`Duplicate model key "${m.key}".`);
    else keys.add(m.key);
    if (!Array.isArray(m.scores) || m.scores.length !== nt) warn.push(`${label} has ${Array.isArray(m.scores) ? m.scores.length : 0} scores (expected ${nt}).`);
    if (m.levels && typeof m.levels === 'object') {
      for (const [ln, ls] of Object.entries(m.levels)) {
        if (!Array.isArray(ls) || ls.length !== nt) warn.push(`${label} level "${ln}" has ${Array.isArray(ls) ? ls.length : 0} scores (expected ${nt}).`);
      }
    }
    if (!validColor(m.color)) warn.push(`${label} has an invalid colour "${m.color}".`);
    if (m.shape && !KNOWN_SHAPES.has(m.shape)) warn.push(`${label} has unknown shape "${m.shape}".`);
  });

  if (Array.isArray(d.presets)) {
    d.presets.forEach(p => {
      if (Array.isArray(p.models)) {
        p.models.forEach(k => { if (!keys.has(k)) warn.push(`Preset "${p.name}" references unknown model key "${k}".`); });
      }
    });
  }
  return { fatal, warn };
}

const D = window.CHART_DATA;
const _val = validateData(D);
const DATA_OK = _val.fatal.length === 0;
if (_val.fatal.length) showDataErrors(_val.fatal, true);
else if (_val.warn.length) showDataErrors(_val.warn, false);

/* ---------------- basics ---------------- */
const TAU = Math.PI * 2, R = 200, B1 = R + 8, B2 = R + 30;   // radar radius and group band, in world units
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
// Fonts for the picker (written by update-fonts.js): this computer's in fonts.js, Google's Display ones in gfonts.js.
// Without fonts.js (web version, fresh copy) common system fonts stand in; the ones a visitor lacks drop out.
const FONT_LIST = { installed: window.CHART_FONTS || ['Arial', 'Arial Black', 'Bahnschrift', 'Calibri', 'Cambria', 'Candara', 'Comic Sans MS', 'Consolas', 'Constantia', 'Corbel', 'Courier New',
  'Franklin Gothic Medium', 'Futura', 'Georgia', 'Helvetica Neue', 'Impact', 'Menlo', 'Palatino Linotype', 'Segoe UI', 'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana'], google: window.CHART_GFONTS || [] };
const GFONTS = new Map(FONT_LIST.google); // family -> css2 suffix
const LOCAL = new Set(FONT_LIST.installed);
const fontStack = n => `"${n}",system-ui,"Segoe UI",sans-serif`;
const gfontURL = (n, extra = '') => `https://fonts.googleapis.com/css2?family=${encodeURIComponent(n).replace(/%20/g, '+')}${GFONTS.get(n) || ''}&display=swap${extra}`;
const gfontLoaded = new Set();
function loadGfont(n) { // Inter comes with the page; installed fonts need no download
  if (gfontLoaded.has(n) || LOCAL.has(n) || !GFONTS.has(n)) return;
  gfontLoaded.add(n);
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = gfontURL(n);
  l.onload = () => document.fonts.load(`16px "${n}"`).catch(() => {});
  l.onerror = () => { gfontLoaded.delete(n); l.remove(); };
  document.head.append(l);
}
// Is there a font family by this name? Yes if it draws differently from at least one of two fallbacks.
const fontProbe = document.createElement('canvas').getContext('2d');
const textWidth = f => { fontProbe.font = `40px ${f}`; return fontProbe.measureText('mmmmmmlliWQ0123@&').width; };
const canDraw = n => textWidth(`"${n}",monospace`) !== textWidth('monospace') || textWidth(`"${n}",serif`) !== textWidth('serif');
// Windows lists weights and widths ("Iosevka Extended") as families of their own; CSS only finds those as a local face.
const faces = new Map(), aliases = new Set(); // aliases: names that needed a face of their own
const FONTS_LS = 'aap.fonts.v1';
function localFace(n) {
  if (!faces.has(n)) faces.set(n, !window.FontFace || canDraw(n) ? Promise.resolve(canDraw(n))
    : new FontFace(n, `local("${n}")`).load().then(f => { document.fonts.add(f); aliases.add(n); return true; }, () => false));
  return faces.get(n);
}
let FONT = fontStack('Inter'); // set from LOOK by applyType
const T = DATA_OK ? D.tests : [], NT = T.length;
// The pie's slices: every test except the ones in the pie bin (off, kept by name so a data update can't shift them).
const off = new Set();
let GR = [], ORD = [], N = 0, STEP = 0, SEC = [];
const ANG = [], SPOKE = []; // by test index: its angle, and its place around the pie
let spin = 0; // how far the pie has been turned by hand
const a0 = () => spin - Math.PI / 2; // angle of the first slice
function layout() {
  GR = DATA_OK ? D.groups.map(g => ({ name: g.name, tests: g.tests.filter(i => !off.has(T[i].name)) })).filter(g => g.tests.length) : [];
  ORD = GR.flatMap(g => g.tests); N = ORD.length; STEP = N ? TAU / N : 0;
  ANG.length = SPOKE.length = 0; ORD.forEach((ti, j) => { ANG[ti] = a0() + j * STEP; SPOKE[ti] = j; });
  SEC = GR.map(g => [ANG[g.tests[0]] - STEP / 2, ANG[g.tests[g.tests.length - 1]] + STEP / 2]);
}
layout();
// Radius for a score (0-100 of best): the inner half is squeezed so differences near the top stand out.
const Z = v => clamp(v <= 50 ? 0.2 * v / 50 : 0.2 + 0.8 * (v - 50) / 50, 0, 1.02);
const fmt = (i, v) => v == null ? '–' : T[i].format === 'pct' ? v.toFixed(1) + '%' : T[i].format === 'netpct' ? Math.round(v) + '%' : Math.round(v).toLocaleString('en-US');
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const cv0 = document.createElement('canvas').getContext('2d');
const toRgb = c => { cv0.fillStyle = '#000'; cv0.fillStyle = c; const s = cv0.fillStyle;
  if (s[0] === '#') { const n = parseInt(s.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  const m = s.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [200, 200, 200]; };
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/* ---------------- models ---------------- */
const M = DATA_OK ? D.models.map((m, i) => {
  const lv = [...Object.entries(m.levels || {}).map(([n, s]) => ({ n, s })), { n: m.level || '', s: m.scores }];
  return { ...m, i, lv, li: lv.length - 1, cur: m.scores, rgb: toRgb(m.color), dim: 1, hl: 0,
    a: { r: new Float32Array(NT), rv: new Float32Array(NT), tr: new Float32Array(NT), has: new Uint8Array(NT),
         x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, s: 1, vs: 0, ts: 1, al: 0, val: 0, tal: 0, mk: 1, vmk: 0, tmk: 1, wait: 0, pend: null } };
}) : [];
const byK = Object.fromEntries(M.map(m => [m.key, m]));
const isDef = m => m.li === m.lv.length - 1;
const nm = m => m.name + (isDef(m) ? '' : ` (${m.lv[m.li].n})`);

let gmax = [], yMin = 0, xMax = 45;
function relTo(mx, v, i) {
  if (v == null || !isFinite(mx)) return NaN;
  if (T[i].scale === 'elo') return 200 / (1 + 10 ** ((mx - v) / 400));
  if (mx <= 0) return v === mx ? 100 : 0;
  return Math.max(0, 100 * v / mx);
}
const grel = (m, i) => relTo(gmax[i], m.cur[i], i);
const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN;
function stats() {
  if (!DATA_OK) return;
  gmax = T.map((_, i) => { let b = -Infinity; M.forEach(m => { const v = m.cur[i]; if (v != null && v > b) b = v; }); return b; });
  M.forEach(m => {
    m.lead = ORD.reduce((n, i) => n + (m.cur[i] != null && m.cur[i] === gmax[i] ? 1 : 0), 0);
    m.avg = mean(ORD.map(i => grel(m, i)).filter(x => !isNaN(x))) || 0;
    const gs = GR.map(g => mean(g.tests.map(i => grel(m, i)).filter(x => !isNaN(x))));
    const ok = gs.filter(x => !isNaN(x));
    m.best = gs.indexOf(Math.max(...ok)); m.worst = gs.indexOf(Math.min(...ok));
  });
  yMin = Math.max(0, Math.floor((Math.min(...M.map(m => m.avg)) - 4) / 10) * 10);
  xMax = Math.max(10, Math.ceil(Math.max(...M.map(m => m.minutes || 0)) / 10) * 10);
}
stats();
M.forEach(m => { m.str = m.avg; });
const MAKERS = DATA_OK ? D.makers.map(g => ({ name: g.name, ks: g.models.filter(k => byK[k]).sort((a, b) => byK[b].str - byK[a].str) }))
  .filter(g => g.ks.length).sort((a, b) => byK[b.ks[0]].str - byK[a.ks[0]].str) : [];
if (DATA_OK) { const inG = new Set(MAKERS.flatMap(g => g.ks)), rest = M.filter(m => !inG.has(m.key)).map(m => m.key); if (rest.length) MAKERS.push({ name: 'Other', ks: rest }); }
const ORDER = MAKERS.flatMap(g => g.ks).map(k => byK[k]);

/* ---------------- saved state, URL hash & look ---------------- */
const LS = 'aap.state.v1', LSL = 'aap.look.v1';
let st = {}; try { st = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { st = {}; }
function parseHash() {
  const out = {};
  const raw = (location.hash || '').replace(/^#/, '');
  if (!raw || !raw.includes('=')) return out;
  const p = new URLSearchParams(raw);
  if (p.has('v')) out.view = p.get('v');
  if (p.has('m')) out.sel = p.get('m') ? p.get('m').split(',').filter(Boolean) : [];
  if (p.has('3d')) out.mode3d = p.get('3d') === '1';
  if (p.has('n')) out.nums = p.get('n') === '1';
  if (p.has('s')) out.scaleAll = p.get('s') === '1';
  if (p.has('x')) out.xMode = p.get('x');
  if (p.has('b')) out.baseK = p.get('b') || null;
  if (p.has('p')) { out.pies = p.get('p').split(';').map(s => s.split(',').filter(Boolean)); out.act = +p.get('a') || 0; }
  return out;
}
const hst = parseHash();
let sel = new Set(DATA_OK ? (hst.sel ?? st.sel ?? D.startWith ?? []).filter(k => byK[k]) : []);
let view = ['radar', 'gallery', 'cost', 'table'].includes(hst.view ?? st.view) ? (hst.view ?? st.view) : 'radar';
let showNums = hst.nums ?? st.nums ?? true, scaleAll = !!(hst.scaleAll ?? st.scaleAll);
let xMode = (hst.xMode ?? st.xMode) === 'minutes' ? 'minutes' : 'cost';
let mode3d = !!(hst.mode3d ?? st.mode3d);
// Up to 4 radar charts, each with its own models. sel is always the active chart's set.
let pies = [sel], act = 0;
{ const from = hst.pies ?? (hst.sel ? null : st.pies);
  if (DATA_OK && from && from.length) { pies = from.slice(0, 4).map(a => new Set(a.filter(k => byK[k]))); act = clamp(+(hst.act ?? st.act) || 0, 0, pies.length - 1); sel = pies[act]; } }
// every model on any chart: they all share one outer ring, so charts compare directly
const shown = () => { pies[act] = sel; return pies.length > 1 ? new Set(pies.flatMap(s => [...s])) : sel; };
let baseK = byK[hst.baseK ?? st.baseK] ? (hst.baseK ?? st.baseK) : null;
const folded = new Set(st.fold || []); // maker sections closed in the model list
let sideOpen = st.side ?? (innerWidth > 800), cine = false, tucked = false; // tucked = model list hidden only while a right panel is open
const is3D = () => mode3d && !!gl && (view === 'radar' || view === 'cost');
if (DATA_OK && st.lv) for (const k in st.lv) { const m = byK[k], j = st.lv[k]; if (m && j >= 0 && j < m.lv.length) { m.li = j; m.cur = m.lv[j].s; } }
spin = +st.spin || 0;
(st.off || []).forEach(n => { if (T.some(t => t.name === n)) off.add(n); });
layout();
if (N < 3) { off.clear(); layout(); }
stats();
function syncHash() {
  try {
    const p = new URLSearchParams();
    p.set('v', view);
    if (mode3d) p.set('3d', '1');
    p.set('m', [...sel].join(','));
    if (pies.length > 1) { p.set('p', pies.map(s => [...s].join(',')).join(';')); p.set('a', act); }
    if (!showNums) p.set('n', '0');
    if (scaleAll) p.set('s', '1');
    if (xMode === 'minutes') p.set('x', 'minutes');
    if (baseK) p.set('b', baseK);
    history.replaceState(null, '', '#' + p.toString());
  } catch (e) { /* file:// or sandboxed iframe */ }
}
const save = () => {
  pies[act] = sel;
  try { localStorage.setItem(LS, JSON.stringify({ sel: [...sel], pies: pies.map(s => [...s]), act, view, nums: showNums, scaleAll, xMode, mode3d, baseK, off: [...off], spin, side: sideOpen || tucked, fold: [...folded],
    lv: Object.fromEntries(M.filter(m => !isDef(m)).map(m => [m.key, m.li])) })); } catch (e) { /* private mode */ }
  syncHash();
};
const LOOK0 = Object.assign({ bloom: .9, aberration: .35, motionKick: 1, grain: .05, scanlines: .1, vignette: .55, nebula: .6, grid: .5, stars: .6, sweep: .5, sparks: .7, quality: 1.5, font: 'Inter', size: 1, overlap: 'plain' }, DATA_OK ? D.look || {} : {});
let LOOK = { ...LOOK0 }; try { Object.assign(LOOK, JSON.parse(localStorage.getItem(LSL) || '{}')); } catch (e) { /* ignore */ }
const fpx = n => +(n * LOOK.size).toFixed(2) + 'px'; // a canvas label size at the chosen text size
function applyType() {
  if (typeof LOOK.font !== 'string' || !LOOK.font || /["\\<>]/.test(LOOK.font)) LOOK.font = 'Inter';
  LOOK.size = clamp(+LOOK.size || 1, .8, 1.5);
  FONT = fontStack(LOOK.font);
  loadGfont(LOOK.font);
  if (LOCAL.has(LOOK.font)) localFace(LOOK.font);
  const root = document.documentElement.style;
  root.setProperty('--font', FONT); root.setProperty('--fs', LOOK.size);
}
applyType();
const saveLook = () => { try { localStorage.setItem(LSL, JSON.stringify(LOOK)); } catch (e) { /* ignore */ } };
