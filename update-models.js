#!/usr/bin/env node
/* =====================================================================
   AI Model Strengths — Automatic Model & Benchmark Updater
   ---------------------------------------------------------------------
   Fetches the latest model scores, costs, times, and newly released
   frontier models from Artificial Analysis and Vals AI, then updates
   data.js atomically while preserving all curated settings, colours,
   shapes, presets, and visual look values.

   Usage:
     node update-models.js               Force an update now
     node update-models.js --auto        Update only if older than 6 hours
     node update-models.js --dry-run     Preview changes without writing
     node update-models.js --existing-only  Update existing models only
     node update-models.js --min-ii=35   Min Intelligence Index for new models
     node update-models.js --schedule    Install a daily Windows scheduled task
     node update-models.js --unschedule  Remove the daily Windows scheduled task
   ===================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const DATA_PATH = path.join(ROOT, 'data.js');
const TMP_PATH = path.join(ROOT, 'data.js.tmp');
const TASK_NAME = 'AAPie Auto-Update Models';

const URLS = {
  aaModels: 'https://artificialanalysis.ai/leaderboards/models',
  aa3d:     'https://artificialanalysis.ai/evaluations/aa-3d',
  valsFin:  'https://www.vals.ai/benchmarks/finance_index',
  valsTax:  'https://www.vals.ai/benchmarks/tax_agent_bench',
  valsLeg:  'https://www.vals.ai/benchmarks/legal_index',
};

const LEVEL_ORDER = ['Off', 'Minimal', 'Low', 'Medium', 'High', 'Xhigh', 'Max'];

const KNOWN_SHAPES = [
  'circle', 'ring', 'ringsq', 'rect', 'tri', 'tridown', 'dia', 'hex', 'pent',
  'plus', 'star', 'x', 'ringdia', 'ringtri', 'ringtridown', 'ringhex',
  'ringpent', 'ringstar', 'dash', 'target',
];

// High-contrast palette for auto-added models
const AUTO_PALETTE = [
  '#e06c1f', '#e63950', '#18a8f0', '#8b5cf6', '#10b981', '#eab308',
  '#ec4899', '#06b6d4', '#f97316', '#84cc16', '#3b82f6', '#d946ef',
  '#14b8a6', '#f43f5e', '#a855f7', '#22c55e', '#f59e0b', '#6366f1',
];

// Explicit Vals AI ID aliases when AA slug differs slightly from Vals slug
const VALS_ALIASES = {
  'step-5': ['step5preview'],
};
// Explicit slug overrides for existing models whose display name differs slightly from AA's slug
const SLUG_OVERRIDES = {
  deepseek: 'deepseek-v4-1-flash-1017',
};

// Map AA modelCreatorName -> existing maker group name in data.js
const CREATOR_TO_MAKER = {
  'Anthropic':    'Anthropic',
  'OpenAI':       'OpenAI',
  'Google':       'Google',
  'Meta':         'Meta',
  'Kimi':         'Moonshot (Kimi) and Alibaba',
  'Moonshot':     'Moonshot (Kimi) and Alibaba',
  'Moonshot AI':  'Moonshot (Kimi) and Alibaba',
  'Alibaba':      'Moonshot (Kimi) and Alibaba',
  'Qwen':         'Moonshot (Kimi) and Alibaba',
  'Z.ai':         'Z.ai, SpaceXAI and DeepSeek',
  'Zhipu':        'Z.ai, SpaceXAI and DeepSeek',
  'xAI':          'Z.ai, SpaceXAI and DeepSeek',
  'SpaceXAI':     'Z.ai, SpaceXAI and DeepSeek',
  'DeepSeek':     'Z.ai, SpaceXAI and DeepSeek',
};

function parseArgs(argv) {
  const opts = {
    auto: false,
    dryRun: false,
    existingOnly: false,
    minII: 35,
    maxAgeHours: 6,
    quiet: false,
    json: false,
    schedule: false,
    unschedule: false,
  };
  for (const a of argv) {
    if (a === '--auto') opts.auto = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a.startsWith('--add=')) opts.add = a.slice(6); // add this AA slug even below the cutoffs
    else if (a === '--existing-only') opts.existingOnly = true;
    else if (a === '--quiet') opts.quiet = true;
    else if (a === '--json') opts.json = opts.quiet = true; // one JSON result line, for server.js
    else if (a === '--schedule') opts.schedule = true;
    else if (a === '--unschedule') opts.unschedule = true;
    else if (a.startsWith('--min-ii=')) opts.minII = Number(a.split('=')[1]) || 35;
    else if (a.startsWith('--max-age=')) opts.maxAgeHours = Number(a.split('=')[1]) || 6;
  }
  return opts;
}

/* ---------------- Windows Task Scheduler helper ---------------- */
function manageSchedule(install) {
  if (process.platform !== 'win32') {
    console.error('Scheduled task setup is only supported on Windows.');
    process.exit(1);
  }
  try {
    if (install) {
      const nodeExe = process.execPath;
      const scriptPath = path.join(ROOT, 'update-models.js');
      const tr = `"${nodeExe}" "${scriptPath}" --auto --quiet`;
      execFileSync('schtasks', [
        '/Create', '/F',
        '/SC', 'DAILY',
        '/ST', '09:00',
        '/TN', TASK_NAME,
        '/TR', tr,
      ], { stdio: 'inherit' });
      console.log(`Installed daily scheduled task "${TASK_NAME}" (09:00 daily).`);
    } else {
      execFileSync('schtasks', ['/Delete', '/F', '/TN', TASK_NAME], { stdio: 'inherit' });
      console.log(`Removed scheduled task "${TASK_NAME}".`);
    }
  } catch (err) {
    console.error('Task Scheduler command failed:', err.message);
    process.exit(1);
  }
}

/* ---------------- Load existing data.js ---------------- */
function loadExistingData() {
  const src = fs.readFileSync(DATA_PATH, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(src, sandbox, { filename: 'data.js' });
  if (!sandbox.window.CHART_DATA) {
    throw new Error('window.CHART_DATA not found in data.js');
  }
  return sandbox.window.CHART_DATA;
}

/* ---------------- Fetch helpers ---------------- */
async function fetchText(url, timeoutMs = 15000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AAPie-Updater/1.0' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function extractRscPayload(html) {
  const chunks = [];
  const re = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    chunks.push(JSON.parse('"' + m[1] + '"'));
  }
  return chunks.join('');
}

function parseAAModels(html) {
  const rsc = extractRscPayload(html);
  const marker = '"intelligenceIndexCostPerTask"';
  const pos = rsc.indexOf(marker);
  if (pos < 0) throw new Error('Could not locate Artificial Analysis models array in page.');

  let arrStart = -1;
  for (let i = pos; i >= 0; i--) {
    if (rsc[i] === '[' && rsc[i + 1] === '{' && rsc.slice(Math.max(0, i - 25), i).includes(':')) {
      arrStart = i;
      break;
    }
  }
  if (arrStart < 0) throw new Error('Could not locate start of AA models JSON array.');

  let depth = 0, inStr = false, esc = false, arrEnd = -1;
  for (let i = arrStart; i < rsc.length; i++) {
    const c = rsc[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
    } else {
      if (c === '"') inStr = true;
      else if (c === '[') depth++;
      else if (c === ']') {
        depth--;
        if (depth === 0) { arrEnd = i + 1; break; }
      }
    }
  }
  if (arrEnd < 0) throw new Error('Could not locate end of AA models JSON array.');

  const entries = JSON.parse(rsc.slice(arrStart, arrEnd));
  const bySlug = new Map();
  for (const e of entries) {
    if (!e || typeof e !== 'object') continue;
    const slug = e.release?.slug || e.id;
    if (!slug) continue;
    if (!bySlug.has(slug)) bySlug.set(slug, []);
    bySlug.get(slug).push(e);
  }
  return bySlug;
}

function parseAA3D(html) {
  const rsc = extractRscPayload(html);
  const bySlug = new Map();
  const re = /\{"id":"[^"]+","slug":"([^"]+)","name":"([^"]+)".*?"score":([0-9.]+)/g;
  let m;
  while ((m = re.exec(rsc)) !== null) {
    const slug = m[1];
    const score = round0(parseFloat(m[3]));
    if (score == null) continue;
    if (!bySlug.has(slug) || score > bySlug.get(slug)) {
      bySlug.set(slug, score);
    }
  }
  return bySlug;
}

function parseValsTable(html) {
  const rows = [];
  const re = /<a href="\/models\/([^"]+)">([^<]+)<\/a>\s*<\/th>\s*<td>([0-9.]+)%/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    rows.push({
      id: m[1].trim(),
      name: m[2].trim(),
      score: round1(parseFloat(m[3])),
    });
  }
  return rows;
}

/* ---------------- Normalization & mapping ---------------- */
const round1 = v => (v == null || !Number.isFinite(v)) ? null : Math.round(v * 10) / 10;
const round2 = v => (v == null || !Number.isFinite(v)) ? null : Math.round(v * 100) / 100;
const round0 = v => (v == null || !Number.isFinite(v)) ? null : Math.round(v);
const pct = v => (v == null || !Number.isFinite(v)) ? null : round1(v * 100);

function normStr(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function normalizeLevel(suffix) {
  if (!suffix) return '';
  const s = String(suffix).trim();
  if (!s) return '';
  const low = s.toLowerCase();
  if (low.includes('persistent')) return null; // not listed as a separate model
  if (low.startsWith('max')) return 'Max';
  if (low.startsWith('xhigh') || low.startsWith('extra high')) return 'Xhigh';
  if (low.startsWith('high')) return 'High';
  if (low.startsWith('medium')) return 'Medium';
  if (low.startsWith('low')) return 'Low';
  if (low.startsWith('minimal')) return 'Minimal';
  if (low.includes('non-reasoning') || low === 'off') return 'Off';
  return '';
}

function extractAAScores(entry) {
  const s = entry.scores || {};
  return [
    /* 0  HLE-Diamond */            pct(s['hle-diamond']),
    /* 1  CritPt v2 */              pct(s['critpt-v2-hard']),
    /* 2  Terminal-Bench-Science */ pct(s['terminal-bench-science']),
    /* 3  Terminal-Bench 4.1 */     pct(s['terminalbench-4-1'] ?? s['terminalbench-4-0']),
    /* 4  FrontierCode 2.0 */       pct(s['frontiercode-2-0']),
    /* 5  AutomationBench */        pct(s['automationbench-aa']),
    /* 6  AA-Briefcase */           round0(s['aa-briefcase']),
    /* 7  GDP.pdf */                pct(s['gdp-pdf']),
    /* 8  Vals Finance Index */     null,
    /* 9  Vals Tax Agent Bench */   null,
    /* 10 Vals Legal Index */       null,
    /* 11 Omniscience accuracy */   pct(s['omniscience-accuracy']),
    /* 12 AA-3D */                  round0(s['aa-3d']),
    /* 13 Omniscience no-halluc. */ pct(s['omniscience-non-hallucination']),
    /* 14 FrontierPhysics */        pct(s['frontierphysics']),
  ];
}

function buildReleaseRecord(slug, entries) {
  // Group entries by normalized level; if duplicates exist for same level, prefer highest intelligenceIndex
  const byLevel = new Map();
  let deprecated = true;
  let creator = '';
  let name = '';
  let maxII = -1;

  for (const e of entries) {
    if (!e.deprecated) deprecated = false;
    if (!creator && e.modelCreatorName) creator = e.modelCreatorName;
    if (!name && (e.release?.name || e.name)) name = e.release?.name || e.name;
    if (typeof e.intelligenceIndex === 'number' && e.intelligenceIndex > maxII) {
      maxII = e.intelligenceIndex;
    }
    // AA lists placeholder entries with no results (e.g. Kimi K3.1 Pro "High"); they must not become the top level
    if (typeof e.intelligenceIndex !== 'number' && !Object.keys(e.scores || {}).length) continue;
    const lvl = normalizeLevel(e.suffix);
    if (lvl === null) continue; // skipped (e.g. Persistent)
    const prev = byLevel.get(lvl);
    if (!prev || (e.intelligenceIndex ?? -1) > (prev.intelligenceIndex ?? -1)) {
      byLevel.set(lvl, e);
    }
  }

  if (byLevel.size === 0) return null;

  // Sort levels from lowest to highest
  const sortedLevels = [...byLevel.keys()].sort((a, b) => {
    const ia = LEVEL_ORDER.indexOf(a);
    const ib = LEVEL_ORDER.indexOf(b);
    return (ia < 0 ? -1 : ia) - (ib < 0 ? -1 : ib);
  });

  const topLevel = sortedLevels[sortedLevels.length - 1];
  const topEntry = byLevel.get(topLevel);
  const topScores = extractAAScores(topEntry);

  const levels = {};
  for (const lvl of sortedLevels.slice(0, -1)) {
    if (!lvl) continue;
    levels[lvl] = extractAAScores(byLevel.get(lvl));
  }

  const cost = round2(topEntry.intelligenceIndexCostPerTask);
  const minutes = topEntry.intelligenceIndexTimePerTask != null
    ? round1(topEntry.intelligenceIndexTimePerTask / 60)
    : null;

  return {
    slug,
    name: name.trim(),
    creator,
    deprecated,
    maxII,
    level: topLevel,
    cost,
    minutes,
    scores: topScores,
    levels: Object.keys(levels).length ? levels : null,
  };
}

function findValsScore(valsRows, slug, modelName) {
  const normSlug = normStr(slug);
  const normName = normStr(modelName);
  const aliases = VALS_ALIASES[slug] || [];
  // 1. Exact suffix match on Vals id (e.g. "anthropic_claude-opus-5-5" -> "claudeopus55")
  for (const r of valsRows) {
    const bareId = r.id.includes('_') ? r.id.slice(r.id.indexOf('_') + 1) : r.id;
    const nb = normStr(bareId);
    if (nb === normSlug || normStr(r.name) === normName || aliases.includes(nb)) {
      return r.score;
    }
  }
  // 2. Fallback: bareId equals normName
  for (const r of valsRows) {
    const bareId = r.id.includes('_') ? r.id.slice(r.id.indexOf('_') + 1) : r.id;
    if (normStr(bareId) === normName) {
      return r.score;
    }
  }
  return null;
}

function mergeScores(oldScores, newScores) {
  const out = [];
  let changed = 0;
  for (let i = 0; i < 15; i++) {
    const ov = oldScores ? oldScores[i] : null;
    const nv = newScores ? newScores[i] : null;
    // Use fresh non-null value when available; otherwise preserve existing value
    const val = nv != null ? nv : (ov != null ? ov : null);
    if (val !== ov) changed++;
    out.push(val);
  }
  return { scores: out, changed };
}

function countNonNull(arr) {
  return arr.reduce((n, v) => n + (v != null ? 1 : 0), 0);
}

/* ---------------- Colour, shape, and key generation for new models ---------------- */
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function colorDist(a, b) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

function pickColor(usedColors) {
  let best = AUTO_PALETTE[0];
  let bestMin = -1;
  for (const c of AUTO_PALETTE) {
    const minD = usedColors.length
      ? Math.min(...usedColors.map(u => colorDist(c, u)))
      : 999;
    if (minD > bestMin) {
      bestMin = minD;
      best = c;
    }
  }
  return best;
}

function pickShape(usedShapes) {
  const counts = new Map(KNOWN_SHAPES.map(s => [s, 0]));
  for (const s of usedShapes) {
    if (counts.has(s)) counts.set(s, counts.get(s) + 1);
  }
  let best = KNOWN_SHAPES[0], minC = Infinity;
  for (const [s, c] of counts) {
    if (c < minC) { minC = c; best = s; }
  }
  return best;
}

function makeKey(slug, existingKeys) {
  let base = slug.toLowerCase().replace(/[^a-z0-9]+/g, '');
  if (!base) base = 'model';
  if (base.length > 18) base = base.slice(0, 18);
  let key = base, n = 2;
  while (existingKeys.has(key)) {
    key = base + n++;
  }
  return key;
}

/* ---------------- Formatter for data.js ---------------- */
function fmtVal(v) {
  return v == null ? '_' : String(v);
}

function fmtScores(arr) {
  return '[' + arr.map(fmtVal).join(', ') + ']';
}

function jsStr(s) {
  return "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
}

function serializeDataJs(data) {
  const lines = [];
  lines.push(`/* =====================================================================
   AI MODEL STRENGTHS — CHART DATA
   ---------------------------------------------------------------------
   This is the only file you need to edit to change what the chart shows.
   Save it, then press F5 in the browser window to see the change.
   Auto-updated by update-models.js from Artificial Analysis & Vals AI.

   HOW SCORES ARE WRITTEN
   Every score list has 15 numbers, one per test, in the order of \`tests\`
   below (0 = Tough exam questions ... 14 = Frontier physics).
   Write  _  for "no published score". Percent tests are written without
   the % sign (67.9 means 67.9%). Ratings are written without commas.
   ===================================================================== */

const _ = null; // "no published score"

window.CHART_DATA = {`);

  lines.push(`  title: ${jsStr(data.title)},`);
  lines.push(`  subtitle: ${jsStr(data.subtitle)},`);
  if (data.updatedAt) {
    lines.push(`  updatedAt: ${jsStr(data.updatedAt)},`);
  }
  lines.push('');

  // Tests
  lines.push('  tests: [');
  data.tests.forEach((t, i) => {
    const idx = String(i).padStart(2, ' ');
    let row = `    /*${idx} */ { name: ${jsStr(t.name)}, bench: ${jsStr(t.bench)}, format: ${jsStr(t.format)}, scale: ${jsStr(t.scale)}`;
    if (t.about) {
      row += `,\n               about: ${jsStr(t.about)}`;
    }
    row += ' },';
    lines.push(row);
  });
  lines.push('  ],');
  lines.push('');

  // Groups
  lines.push('  groups: [');
  for (const g of data.groups) {
    lines.push(`    { name: ${jsStr(g.name)}, tests: [${g.tests.join(', ')}] },`);
  }
  lines.push('  ],');
  lines.push('');

  // Makers
  lines.push('  makers: [');
  for (const mk of data.makers) {
    lines.push(`    { name: ${jsStr(mk.name)}, models: [${mk.models.map(jsStr).join(', ')}] },`);
  }
  lines.push('  ],');
  lines.push('');

  // Presets
  lines.push('  presets: [');
  for (const p of data.presets) {
    const mods = Array.isArray(p.models) ? `[${p.models.map(jsStr).join(', ')}]` : jsStr(p.models);
    lines.push(`    { name: ${jsStr(p.name)}, models: ${mods} },`);
  }
  lines.push('  ],');
  lines.push('');

  // startWith
  lines.push(`  startWith: [${data.startWith.map(jsStr).join(', ')}],`);
  lines.push('');

  // Models
  lines.push('  models: [');
  for (const m of data.models) {
    const fields = [
      `key: ${jsStr(m.key)}`,
      `name: ${jsStr(m.name)}`,
    ];
    if (m.aaSlug) fields.push(`aaSlug: ${jsStr(m.aaSlug)}`);
    if (m.note) fields.push(`note: ${jsStr(m.note)}`);
    fields.push(`color: ${jsStr(m.color)}`);
    fields.push(`shape: ${jsStr(m.shape)}`);
    fields.push(`level: ${jsStr(m.level ?? '')}`);
    fields.push(`cost: ${fmtVal(m.cost)}`);
    fields.push(`minutes: ${fmtVal(m.minutes)}`);
    if (m.costNote) fields.push(`costNote: ${jsStr(m.costNote)}`);

    lines.push(`    { ${fields.join(', ')},`);
    const hasLevels = m.levels && Object.keys(m.levels).length > 0;
    if (!hasLevels) {
      lines.push(`      scores: ${fmtScores(m.scores)} },`);
    } else {
      lines.push(`      scores: ${fmtScores(m.scores)},`);
      lines.push('      levels: {');
      const entries = Object.entries(m.levels);
      entries.forEach(([ln, ls], idx) => {
        const comma = idx < entries.length - 1 ? ',' : ' } },';
        const pad = ' '.repeat(Math.max(1, 7 - ln.length));
        lines.push(`        ${ln}:${pad}${fmtScores(ls)}${comma}`);
      });
    }
    lines.push('');
  }
  lines.push('  ],');
  lines.push('');

  // levelNames
  if (data.levelNames) {
    const lns = Object.entries(data.levelNames).map(([k, v]) => `${k}: ${jsStr(v)}`).join(', ');
    lines.push(`  levelNames: { ${lns} },`);
    lines.push('');
  }

  // sources
  lines.push('  sources: [');
  for (const [label, url] of data.sources) {
    lines.push(`    [${jsStr(label)}, ${jsStr(url)}],`);
  }
  lines.push('  ],');
  lines.push('');

  // look
  lines.push('  look: {');
  for (const [k, v] of Object.entries(data.look)) {
    lines.push(`    ${k}: ${v},`);
  }
  lines.push('  },');
  lines.push('};');
  lines.push('');
  return lines.join('\n');
}

/* ---------------- Validation (mirrors state.js) ---------------- */
function validateSerialized(src) {
  const sandbox = { window: {} };
  vm.runInNewContext(src, sandbox, { filename: 'data.js' });
  const d = sandbox.window.CHART_DATA;
  if (!d || !Array.isArray(d.models) || !d.models.length) {
    throw new Error('Validation failed: models array missing or empty.');
  }
  const nt = d.tests.length;
  const keys = new Set();
  for (const m of d.models) {
    if (!m.key || keys.has(m.key)) throw new Error(`Validation failed: duplicate or missing key ${m.key}`);
    keys.add(m.key);
    if (!Array.isArray(m.scores) || m.scores.length !== nt) {
      throw new Error(`Validation failed: ${m.key} scores length ${m.scores?.length} != ${nt}`);
    }
    if (m.levels) {
      for (const [ln, ls] of Object.entries(m.levels)) {
        if (!Array.isArray(ls) || ls.length !== nt) {
          throw new Error(`Validation failed: ${m.key}.${ln} scores length ${ls?.length} != ${nt}`);
        }
      }
    }
  }
  for (const mk of d.makers) {
    for (const k of mk.models) {
      if (!keys.has(k)) throw new Error(`Validation failed: maker "${mk.name}" references unknown key "${k}"`);
    }
  }
  return d;
}

/* ---------------- Main ---------------- */
async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.schedule) return manageSchedule(true);
  if (opts.unschedule) return manageSchedule(false);

  const data = loadExistingData();

  // Freshness check for --auto
  if (opts.auto && data.updatedAt) {
    const ageMs = Date.now() - Date.parse(data.updatedAt);
    if (Number.isFinite(ageMs) && ageMs >= 0 && ageMs < opts.maxAgeHours * 3600 * 1000) {
      if (!opts.quiet) {
        const hrs = (ageMs / 3600000).toFixed(1);
        console.log(`AAPie data is fresh (${hrs}h old, threshold ${opts.maxAgeHours}h). Skipping fetch.`);
      }
      return;
    }
  }

  if (!opts.quiet) console.log('Fetching latest benchmarks from Artificial Analysis & Vals AI...');

  let aaHtml, aa3dHtml, finHtml, taxHtml, legHtml;
  try {
    [aaHtml, aa3dHtml, finHtml, taxHtml, legHtml] = await Promise.all([
      fetchText(URLS.aaModels),
      fetchText(URLS.aa3d),
      fetchText(URLS.valsFin),
      fetchText(URLS.valsTax),
      fetchText(URLS.valsLeg),
    ]);
  } catch (err) {
    if (opts.auto) {
      // Offline / transient network error in --auto mode: exit cleanly so chart still opens
      if (!opts.quiet) console.log(`Offline or fetch failed (${err.message}); keeping existing data.js.`);
      return;
    }
    throw err;
  }

  const aaBySlug = parseAAModels(aaHtml);
  const aa3dBySlug = parseAA3D(aa3dHtml);
  const valsFin = parseValsTable(finHtml);
  const valsTax = parseValsTable(taxHtml);
  const valsLeg = parseValsTable(legHtml);

  // Build release records from AA
  const releases = new Map();
  const releaseByNormName = new Map();
  for (const [slug, entries] of aaBySlug) {
    const rec = buildReleaseRecord(slug, entries);
    if (!rec) continue;
    // Attach Vals scores to top-level scores
    const vf = findValsScore(valsFin, slug, rec.name);
    const vt = findValsScore(valsTax, slug, rec.name);
    const vl = findValsScore(valsLeg, slug, rec.name);
    if (vf != null) rec.scores[8] = vf;
    if (vt != null) rec.scores[9] = vt;
    if (vl != null) rec.scores[10] = vl;
    if (rec.scores[12] == null && aa3dBySlug.has(slug)) {
      rec.scores[12] = aa3dBySlug.get(slug);
    }

    releases.set(slug, rec);
    releaseByNormName.set(normStr(rec.name), rec);
    releaseByNormName.set(normStr(slug), rec);
  }

  const matchedSlugs = new Set();
  const updatedModels = [];
  const addedModels = [];

  // 1. Update existing models
  for (const m of data.models) {
    const slugHint = m.aaSlug || SLUG_OVERRIDES[m.key];
    let rec = slugHint ? releases.get(slugHint) : null;
    if (!rec) rec = releaseByNormName.get(normStr(m.name));
    if (!rec) continue;

    m.aaSlug = rec.slug;
    matchedSlugs.add(rec.slug);

    let changedFields = 0;
    const mergedTop = mergeScores(m.scores, rec.scores);
    if (mergedTop.changed > 0) {
      m.scores = mergedTop.scores;
      changedFields += mergedTop.changed;
    }

    if (rec.cost != null && rec.cost !== m.cost && !m.costNote) {
      m.cost = rec.cost;
      changedFields++;
    }
    if (rec.minutes != null && rec.minutes !== m.minutes && !m.costNote) {
      m.minutes = rec.minutes;
      changedFields++;
    }

    // Merge lower levels
    if (rec.levels) {
      const nextLevels = m.levels ? { ...m.levels } : {};
      for (const [lvl, ls] of Object.entries(rec.levels)) {
        if (lvl === m.level) continue;
        const mergedLvl = mergeScores(nextLevels[lvl], ls);
        if (!nextLevels[lvl] || mergedLvl.changed > 0) {
          nextLevels[lvl] = mergedLvl.scores;
          changedFields += mergedLvl.changed;
        }
      }
      // Keep levels sorted low -> high
      const sorted = {};
      for (const lvl of LEVEL_ORDER) {
        if (nextLevels[lvl]) sorted[lvl] = nextLevels[lvl];
      }
      for (const [lvl, ls] of Object.entries(nextLevels)) {
        if (!sorted[lvl]) sorted[lvl] = ls;
      }
      if (Object.keys(sorted).length) m.levels = sorted;
    }

    if (changedFields > 0) {
      updatedModels.push({ name: m.name, changedFields });
    }
  }

  // 2. Discover and add new frontier models
  if (!opts.existingOnly || opts.add) {
    const existingKeys = new Set(data.models.map(m => m.key));
    const usedColors = data.models.map(m => m.color).filter(Boolean);
    const usedShapes = data.models.map(m => m.shape).filter(Boolean);
    const existingSourceUrls = new Set(data.sources.map(s => s[1]));

    const candidates = [...releases.values()]
      .filter(r => !matchedSlugs.has(r.slug))
            .filter(r => opts.add === r.slug || (!opts.existingOnly && !r.deprecated && r.maxII >= opts.minII && countNonNull(r.scores) >= 5))
      .sort((a, b) => b.maxII - a.maxII);

    for (const r of candidates) {
      const key = makeKey(r.slug, existingKeys);
      existingKeys.add(key);
      const color = pickColor(usedColors);
      usedColors.push(color);
      const shape = pickShape(usedShapes);
      usedShapes.push(shape);

      const newModel = {
        key,
        name: r.name,
        aaSlug: r.slug,
        color,
        shape,
        level: r.level,
        cost: r.cost,
        minutes: r.minutes,
        scores: r.scores,
      };
      if (r.levels) newModel.levels = r.levels;

      data.models.push(newModel);

      // Add to matching maker group (or "Other labs")
      const makerName = CREATOR_TO_MAKER[r.creator] || 'Other labs';
      let makerGroup = data.makers.find(mk => mk.name === makerName);
      if (!makerGroup) {
        makerGroup = { name: makerName, models: [] };
        data.makers.push(makerGroup);
      }
      // Put newer higher-II models near the front of their maker group
      makerGroup.models.unshift(key);

      // Add to matching preset if applicable
      const presetMap = {
        'Anthropic': 'Claude',
        'OpenAI': 'OpenAI',
        'Google': r.name.startsWith('Gemini') ? 'Gemini 4' : null,
      };
      const targetPreset = presetMap[r.creator];
      if (targetPreset) {
        const preset = data.presets.find(p => p.name === targetPreset && Array.isArray(p.models));
        if (preset && !preset.models.includes(key)) {
          preset.models.unshift(key);
        }
      }

      // Add source link
      const srcUrl = `https://artificialanalysis.ai/models/${r.slug}`;
      if (!existingSourceUrls.has(srcUrl)) {
        data.sources.push([r.name, srcUrl]);
        existingSourceUrls.add(srcUrl);
      }

      addedModels.push({ name: r.name, creator: r.creator, ii: r.maxII.toFixed(1) });
    }
  }

  // Keep test #3 label aligned with Terminal-Bench 4.1 (with 4.0 fallback for older models)
  if (data.tests[3]) {
    data.tests[3].bench = 'Terminal-Bench 4.1';
    data.tests[3].about = 'Jobs done by typing commands in a terminal. Score = share that pass all tests. Older models use version 4.0.';
  }

  // Keep test #12 label aligned with AA-3D v2
  if (data.tests[12]) {
    data.tests[12].bench = 'AA-3D v2';
    data.tests[12].about = 'Interactive 3D scenes and games, judged head-to-head. A rating, not a percent: higher is picked more often.';
  }

  // 3. Update subtitle model count + month/year + updatedAt
  const now = new Date();
  const monthYear = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  data.updatedAt = now.toISOString();
  data.subtitle = `${data.models.length} models on ${data.tests.length} independent tests from Artificial Analysis and Vals AI, ${monthYear}. Each model at its highest setting.`;

  // 4. Serialize, validate, and write atomically
  const outSrc = serializeDataJs(data);
  validateSerialized(outSrc);

  if (opts.dryRun) {
    console.log(`[DRY RUN] Total models: ${data.models.length}`);
    console.log(`  Updated existing models: ${updatedModels.length}`);
    for (const u of updatedModels) console.log(`    ~ ${u.name} (${u.changedFields} field${u.changedFields === 1 ? '' : 's'})`);
    console.log(`  New models discovered: ${addedModels.length}`);
    for (const a of addedModels) console.log(`    + ${a.name} (${a.creator}, II ${a.ii})`);
    return;
  }

  fs.writeFileSync(TMP_PATH, outSrc, 'utf8');
  fs.renameSync(TMP_PATH, DATA_PATH);

  if (opts.json) console.log(JSON.stringify({ updated: updatedModels, added: addedModels }));

  if (!opts.quiet) {
    console.log(`Updated data.js (${data.models.length} models total).`);
    if (updatedModels.length) {
      console.log(`  Refreshed ${updatedModels.length} existing model${updatedModels.length === 1 ? '' : 's'}.`);
    }
    if (addedModels.length) {
      console.log(`  Added ${addedModels.length} new model${addedModels.length === 1 ? '' : 's'}:`);
      for (const a of addedModels) console.log(`    + ${a.name} (${a.creator}, II ${a.ii})`);
    }
    if (!updatedModels.length && !addedModels.length) {
      console.log('  All scores and models were already up to date.');
    }
  }
}

main().catch(err => {
  console.error('AAPie update failed:', err.message);
  process.exit(1);
});
