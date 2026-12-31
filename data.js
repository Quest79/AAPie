/* =====================================================================
   AI MODEL STRENGTHS — CHART DATA
   ---------------------------------------------------------------------
   This is the only file you need to edit to change what the chart shows.
   Save it, then press F5 in the browser window to see the change.
   Auto-updated by update-models.js from Artificial Analysis & Vals AI.

   HOW SCORES ARE WRITTEN
   Every score list has 15 numbers, one per test, in the order of `tests`
   below (0 = Tough exam questions ... 14 = Frontier physics).
   Write  _  for "no published score". Percent tests are written without
   the % sign (67.9 means 67.9%). Ratings are written without commas.
   ===================================================================== */

const _ = null; // "no published score"

window.CHART_DATA = {
  title: 'Where each AI model is strongest',
  subtitle: '42 models on 15 independent tests from Artificial Analysis and Vals AI, December 2026. Each model at its highest setting.',
  updatedAt: '2026-12-31T23:42:58.349Z',

  tests: [
    /* 0 */ { name: 'Tough exam questions', bench: 'HLE-Diamond', format: 'pct', scale: 'ratio',
               about: 'Very hard expert questions, 500 reasoning and 500 knowledge. Score = share answered correctly.' },
    /* 1 */ { name: 'Physics research', bench: 'CritPt v2', format: 'pct', scale: 'ratio',
               about: 'Unpublished research-level physics problems. Score = share solved.' },
    /* 2 */ { name: 'Science lab tasks', bench: 'Terminal-Bench-Science', format: 'pct', scale: 'ratio',
               about: 'Real science computing tasks done in a terminal. Score = share that pass all tests.' },
    /* 3 */ { name: 'Command-line tasks', bench: 'Terminal-Bench 4.1', format: 'pct', scale: 'ratio',
               about: 'Jobs done by typing commands in a terminal. Score = share that pass all tests. Older models use version 4.0.' },
    /* 4 */ { name: 'Hardest coding', bench: 'FrontierCode 2.0', format: 'pct', scale: 'ratio',
               about: 'Changes to real open-source code, judged on whether it is good enough to merge. Higher is better.' },
    /* 5 */ { name: 'Automating app tasks', bench: 'AutomationBench', format: 'pct', scale: 'ratio',
               about: 'Multi-app business chores (email, sheets, CRM). Score = share of goals met; breaking a rule scores that task 0.' },
    /* 6 */ { name: 'Office work', bench: 'AA-Briefcase', format: 'int', scale: 'elo',
               about: 'Long office projects judged head-to-head. A rating, not a percent: a bigger gap means picked more often.' },
    /* 7 */ { name: 'Long PDF documents', bench: 'GDP.pdf', format: 'pct', scale: 'ratio',
               about: 'Work answered from long professional PDFs. Score = share of tries that meet every requirement.' },
    /* 8 */ { name: 'Finance', bench: 'Vals Finance Index', format: 'pct', scale: 'ratio',
               about: 'Analyst research, financial modelling and corporate tax research. Higher percent is better.' },
    /* 9 */ { name: 'Tax work', bench: 'Vals Tax Agent Bench', format: 'pct', scale: 'ratio',
               about: 'US corporate tax research done by the model on its own. Higher percent is better.' },
    /*10 */ { name: 'Legal', bench: 'Vals Legal Index', format: 'pct', scale: 'ratio',
               about: 'Legal research and drafting. Higher percent is better.' },
    /*11 */ { name: 'Knows the facts', bench: 'AA-Omniscience accuracy', format: 'pct', scale: 'ratio',
               about: 'Out of all the questions, the share answered correctly.' },
    /*12 */ { name: '3D scene building', bench: 'AA-3D v2', format: 'int', scale: 'ratio',
               about: 'Interactive 3D scenes and games, judged head-to-head. A rating, not a percent: higher is picked more often.' },
    /*13 */ { name: 'No made-up answers', bench: 'AA-Omniscience non-hallucination', format: 'pct', scale: 'ratio',
               about: 'Out of the questions it didn\'t get right, the share where it gave no wrong answer (declined or partial).' },
    /*14 */ { name: 'Frontier physics', bench: 'FrontierPhysics', format: 'pct', scale: 'ratio',
               about: 'Physics research projects run by the model and reviewed like a paper. Higher percent is better.' },
  ],

  groups: [
    { name: 'Science and reasoning', tests: [0, 1, 14, 2] },
    { name: 'Coding', tests: [3, 4] },
    { name: '3D', tests: [12] },
    { name: 'Office and business work', tests: [5, 6, 7] },
    { name: 'Professional fields', tests: [8, 9, 10] },
    { name: 'Knowledge', tests: [11, 13] },
  ],

  makers: [
    { name: 'Anthropic', models: ['claudesonnet56', 'claudeopus56', 'opus', 'sonnet', 'haiku', 'fable', 'opus5'] },
    { name: 'OpenAI', models: ['astra63', 'astra', 'sol', 'terra', 'luna', 'sol6', 'sol56'] },
    { name: 'Google', models: ['geminihelium', 'neon', 'argon', 'carbon', 'hydrogen'] },
    { name: 'Meta', models: ['museglimmer15', 'museember11', 'wf', 'wonder', 'ember'] },
    { name: 'Moonshot (Kimi) and Alibaba', models: ['kimik32flash', 'kimi', 'qwen', 'qwenflash', 'qwen35'] },
    { name: 'Z.ai, SpaceXAI and DeepSeek', models: ['glm54', 'deepseekv41flash', 'glm', 'grok', 'deepseek'] },
    { name: 'Other labs', models: ['mistral50nano', 'grok5', 'ling33flash', 'amazonergo', 'step5', 'mistral50flash', 'subqsavant15', 'minimaxm4'] },
  ],

  presets: [
    { name: 'Claude', models: ['claudesonnet56', 'claudeopus56', 'opus', 'sonnet', 'haiku', 'fable'] },
    { name: 'OpenAI', models: ['astra63', 'sol', 'terra', 'luna'] },
    { name: 'Gemini 4', models: ['geminihelium', 'neon', 'argon', 'carbon', 'hydrogen'] },
    { name: 'Test leaders', models: 'LEADERS' },
    { name: 'Show all', models: 'ALL' },
    { name: 'Older models', models: ['opus', 'opus5', 'astra63', 'astra', 'sol', 'sol6', 'sol56'] },
    { name: 'Clear', models: [] },
  ],

  startWith: ['opus', 'astra63', 'neon'],

  models: [
    { key: 'opus', name: 'Claude Opus 5.5', aaSlug: 'claude-opus-5-5', color: '#d37b0d', shape: 'circle', level: 'Max', cost: 12.22, minutes: 28.2,
      scores: [67.9, 68, 59, 59.1, 46.9, 64.7, 1789, 39.4, 65.3, 44.5, 75.4, _, 1115, _, _],
      levels: {
        Low:    [41.7, 36, 24.3, 31.3, 15.8, 46.9, 1276, 32.8, _, _, _, _, _, _, _],
        Medium: [51.4, 54, 43.3, 53, 33.1, 52.9, 1612, 39.8, _, _, _, _, _, _, _],
        High:   [55.6, 59.5, 49, 56.1, 35.9, 54.7, 1675, 38, _, _, _, _, _, _, _],
        Xhigh:  [64, 67.5, 61.9, 59.6, 44.2, 60.4, 1753, 41.8, _, _, _, _, _, _, _] } },

    { key: 'opus5', name: 'Claude Opus 5', note: 'older', color: '#e3a868', shape: 'circle', level: 'Max', cost: 11.82, minutes: 24.2,
      scores: [44.8, 50, 28.6, 49, 31.2, 56.6, 1653, 21.6, _, 47.1, _, _, _, _, _],
      levels: {
        Low:    [_, _, _, 26.3, _, 51.8, 1207, 17.2, _, _, _, _, _, _, _],
        Medium: [_, _, _, 34.3, _, 54.3, 1430, 20, _, _, _, _, _, _, _],
        High:   [_, _, _, 46, _, 53.6, 1557, 19.6, _, _, _, _, _, _, _],
        Xhigh:  [_, _, _, 46.5, _, 53.2, 1629, 21, _, _, _, _, _, _, _] } },

    { key: 'sonnet', name: 'Claude Sonnet 5.5', aaSlug: 'claude-sonnet-5-5', color: '#cc2538', shape: 'ring', level: 'Max', cost: 12.25, minutes: 37.8,
      scores: [53.3, 59, 53.3, 65.2, 41.9, 69.3, 1804, 44, 64.5, 42, 70.9, _, 1110, _, _],
      levels: {
        Low:    [20.6, 26, 10.5, 20.2, 7.1, 39.6, 1268, 25.2, _, _, _, _, _, _, _],
        Medium: [23.8, 33.5, 16.2, 30.3, 11, 45, 1433, 27.6, _, _, _, _, _, _, _],
        High:   [33.8, 51.5, 34.3, 43.9, 25.5, 49.6, 1628, 34.8, _, _, _, _, _, _, _],
        Xhigh:  [44.1, 57.5, 52.4, 56.6, 35.6, 57.2, 1730, 41.6, _, _, _, _, _, _, _] } },

    { key: 'haiku', name: 'Claude Haiku 5.5', aaSlug: 'claude-haiku-5-5', color: '#9c8d34', shape: 'ringsq', level: 'Max', cost: 2.28, minutes: 18.5,
      scores: [29.6, 43.5, 20, 34.3, 34.9, 45.9, 1567, 35.8, 57.5, 31.9, 72.7, 34.7, 891, 65.8, 5.9],
      levels: {
        Low:    [14.1, 21.5, 1.9, 12.6, 8, 26, 1108, 18, _, _, _, 30.4, _, 59.5, 2.1],
        Medium: [16.8, 30.5, 7.1, 15.2, 16.1, 28.2, 1361, 22.8, _, _, _, 31.7, _, 59.6, 1.9],
        High:   [23.7, 45, 10, 22.7, 23.2, 33.7, 1433, 29.6, _, _, _, 31.8, _, 61.1, 1.7],
        Xhigh:  [28.8, 47.5, 18.1, 28.8, 29.9, 42, 1516, 33.6, _, _, _, 33.8, _, 60.8, 2.9] } },

    { key: 'fable', name: 'Claude Fable 5.2', aaSlug: 'claude-fable-5-2', color: '#d12c80', shape: 'pent', level: 'Max', cost: 32.67, minutes: 51.8,
      scores: [80.2, 76.5, 74.8, 62.1, 48.8, 81.3, 1777, 43.6, 63.6, 32.1, 72.2, 79.1, 1208, 40.7, 32.9],
      levels: {
        Low:    [60.8, 60, 53.8, 54.5, 38.4, 64.3, 1556, 39.8, _, _, _, 76.3, _, 43.6, 22.8],
        Medium: [66.3, 61.5, 60.5, 55.6, 41.3, 63.4, 1614, 40.4, _, _, _, 77, _, 41.5, 28.1],
        High:   [73.8, 73, 70, 60.1, 49.1, 68.6, 1671, 41.6, 63.6, 32.1, 69.2, 77.2, _, 42, 26.3],
        Xhigh:  [75.8, 73.5, 67.6, 62.1, 47.6, 71.1, 1731, 42.8, _, _, _, 78, _, 39.6, 32] } },

    { key: 'astra63', name: 'GPT-6.3 Astra', aaSlug: 'gpt-6-3-astra', color: '#0289ea', shape: 'rect', level: 'Max', cost: 9.33, minutes: 17.9,
      scores: [73.9, 72, 82.9, 66.2, 48.4, 82.4, 1747, 47.6, 62.3, 31, 75.5, 65.4, 1360, 36, 35.2],
      levels: {
        Low:    [45.9, 58, 41.9, 48.5, 23.3, 61, 1167, 42.2, _, _, _, 58.7, _, 48.8, 9.3],
        Medium: [56.2, 66.5, 73.3, 60.6, 44.8, 71.3, 1487, 45.2, _, _, _, 60.4, _, 50, 25],
        High:   [66, 70.5, 78.1, 64.1, 45, 77.7, 1645, 45.8, _, _, _, 62.8, _, 47, 27.7],
        Xhigh:  [69.1, 71, 79, 66.7, 44.6, 80, 1687, 47, _, _, _, 65.2, _, 41.8, 29.1] } },

    { key: 'astra', name: 'GPT-6.2 Astra', note: 'older', color: '#7fbef0', shape: 'rect', level: 'Max', cost: 4, minutes: 14.2,
      scores: [72.2, 71.5, 78.1, 64.1, 45.4, 77.2, 1644, 29.8, 57.3, 21.8, 69.7, _, 1318, _, _],
      levels: {
        Low:    [47.7, 61, 51, _, 32.7, 68.6, 1039, 28, _, _, _, _, _, _, _],
        Medium: [56, 67.5, 74.8, _, 46.6, 72.8, 1407, 28.4, _, _, _, _, _, _, _],
        High:   [65.9, 71.5, 75.2, _, 47.1, 76, 1570, 28.6, _, _, _, _, _, _, _],
        Xhigh:  [67.3, 70.5, 78.6, _, 49, 76.1, 1593, 28, _, _, _, _, _, _, _] } },

    { key: 'sol', name: 'GPT-6.2 Sol', aaSlug: 'gpt-6-2-sol', color: '#734ad3', shape: 'ringtri', level: 'Max', cost: 1.14, minutes: 9.4,
      scores: [64, 62.5, 67.6, 60.1, 44.4, 68.9, 1607, 44.8, 56.7, 24.8, 69.1, 61.6, 1281, 44.6, 21.8],
      levels: {
        Low:    [34.5, 58, 37.1, 37.9, 31.4, 52.8, 1230, 40, _, _, _, 54.6, _, 34.2, 11.1],
        Medium: [50.7, 64, 60.5, 53.5, 41.4, 64.7, 1490, 41.2, _, _, _, 59.2, _, 38.9, 15.5],
        High:   [58.3, 61.5, 67.6, 58.1, 40.2, 67.4, 1539, 42.8, _, _, _, 61.4, _, 40, 17.9],
        Xhigh:  [61.8, 62.5, 66.7, 55.1, 42.8, 68.6, 1572, 45.2, _, _, _, 60.7, _, 43.8, 16.7] } },

    { key: 'sol6', name: 'GPT-6 Sol', aaSlug: 'gpt-6-sol-daybreak-blue', note: 'older', color: '#9a7fe0', shape: 'ringtri', level: 'Max', cost: 2.47, minutes: 7,
      scores: [45.2, 66.5, 30, 43.9, 35.6, 61.6, 1472, 25.2, _, 15, _, _, 1131, _, _],
      levels: {
        Off:    [9.5, _, 5.7, 13.1, _, 34.2, 1106, 17, _, _, _, _, _, _, _],
        Low:    [_, _, 3.3, 9.1, _, 53.9, 885, 24.2, _, _, _, _, _, _, _],
        Medium: [_, _, 8.6, 18.7, _, 58, 1148, 23.8, _, _, _, _, _, _, _],
        High:   [_, _, 17.1, 26.3, _, 60.1, 1264, 24.4, _, _, _, _, _, _, _],
        Xhigh:  [_, _, 17.6, 30.3, _, 61.7, 1357, 24.6, _, _, _, _, _, _, _] } },

    { key: 'sol56', name: 'GPT-5.6 Sol', note: 'older', color: '#bcaee6', shape: 'ringtri', level: 'Max', cost: _, minutes: _, costNote: 'No cost or time (not on the full Artificial Analysis test set)',
      scores: [_, 60, 22.4, 39.9, _, 60.1, 1478, 27.2, _, 31.1, _, _, _, _, _],
      levels: {
        Off:    [_, _, _, _, _, 22.7, 1006, 15.2, _, _, _, _, _, _, _],
        Low:    [_, _, _, 1, _, 41, 1045, 21, _, _, _, _, _, _, _],
        Medium: [_, _, _, 14.6, _, 51.3, 1240, 26.2, _, _, _, _, _, _, _],
        High:   [_, _, _, 20.7, _, 55.3, 1368, 27.8, _, _, _, _, _, _, _],
        Xhigh:  [_, _, _, 24.7, _, 55.3, 1436, 27.6, _, _, _, _, _, _, _] } },

    { key: 'terra', name: 'GPT-6.1 Terra', aaSlug: 'gpt-6-1-terra', color: '#1ea2cb', shape: 'ringhex', level: 'Max', cost: 1.08, minutes: 15.2,
      scores: [47.3, 68, 58.1, 56.6, 42.1, 64, 1397, 42.6, 53.3, 17.1, 60.4, 47.6, _, 65.5, 15.1],
      levels: {
        Off:    [14.5, 33.5, 24.3, 26.8, 33.4, 51, 1223, 37.8, _, _, _, 40.7, _, 22.9, 3.7],
        Low:    [24.9, 50.5, 7.6, 15.2, 24.5, 52.9, 1031, 37, _, _, _, 45.6, _, 58.4, 2.5],
        Medium: [31.3, 56.5, 24.8, 31.8, 34.5, 56.8, 1193, 41.8, _, _, _, 47.4, _, 60.4, 6.1],
        High:   [35.4, 61.5, 33.3, 42.9, 37.5, 60.3, 1265, 42, _, _, _, 47.3, _, 63, 7.6],
        Xhigh:  [42.3, 60.5, 41.9, 46.5, 36.9, 62.5, 1329, 41, _, _, _, 48, _, 63.2, 10.2] } },

    { key: 'luna', name: 'GPT-6 Luna', aaSlug: 'gpt-6-luna', color: '#b051c5', shape: 'ringpent', level: 'Max', cost: 0.27, minutes: 10.5,
      scores: [22.2, 42.5, 8.6, 12.6, 25.2, 45.9, 1335, 39.4, 53.1, 20, 64.7, 39.6, 1000, 20.7, 3.1],
      levels: {
        Off:    [6.3, 5, 1, 1.5, 1.6, 8.6, 907, 7.4, _, _, _, 30.1, _, 20, 0],
        Low:    [10.2, 9.5, 1, 0, 2.2, 14, 744, 11.2, _, _, _, 36.1, _, 15.2, 0],
        Medium: [15.1, 27.5, 1.4, 2.5, 12.8, 35.4, 1096, 26.6, _, _, _, 38.7, _, 14.7, 1.9],
        High:   [15.6, 31, 2.9, 5.1, 18.6, 38.6, 1182, 29.8, _, _, _, 39, _, 15.1, 2.7],
        Xhigh:  [18.9, 37, 5.2, 8.1, 18.4, 41.6, 1233, 35.2, _, _, _, 38.6, _, 16, 3] } },

    { key: 'neon', name: 'Gemini 4 Neon', aaSlug: 'gemini-4-neon', color: '#09af51', shape: 'tri', level: 'Xhigh', cost: 10.79, minutes: 24.2,
      scores: [71.3, 60.5, 71.9, 65.2, 44.4, 89.3, 1691, 41, 68.3, 54.9, 80.8, 60.5, 1219, 85.6, 24.6],
      levels: {
        Low:    [54.2, 62, 27.1, 32.8, 26.9, 70.4, 1290, 43.6, _, _, _, 56.6, _, 81.2, 5.8],
        Medium: [63.6, 61.5, 54.8, 55.1, 36.9, 78.4, 1514, 43.2, _, _, _, 57.9, _, 83.8, 12],
        High:   [68.4, 59, 65.7, 63.6, 43.3, 87.3, 1622, 42, _, _, _, 59.4, _, 86.1, 20.8] } },

    { key: 'argon', name: 'Gemini 4 Argon', aaSlug: 'gemini-4-argon', color: '#017c5d', shape: 'tridown', level: 'High', cost: 9.95, minutes: 27.8,
      scores: [56.7, 52.5, 52.9, 58.1, 25.7, 76.6, 1480, 21.8, 66, 49.2, 79.7, 48.3, 1147, 95.7, _],
      levels: {
        Medium: [42.5, 53.5, 48.6, 56.1, 25, 70.5, 1463, 25.6, _, _, _, 49, _, 84.6, _] } },

    { key: 'carbon', name: 'Gemini 4 Carbon', aaSlug: 'gemini-4-carbon', note: 'limited access', color: '#68a911', shape: 'plus', level: 'High', cost: 8.74, minutes: 30,
      scores: [69.1, 69, 65.7, 66.7, 40.6, 77.5, 1603, 41.2, 67.1, 51.8, 80, 58.3, 1174, 88.6, 12.7],
      levels: {
        Low:    [61.9, 65, 62.4, 62.1, 29.6, 75.6, 1556, 43.4, _, _, _, 49.2, _, 80.2, 12],
        Medium: [67.4, 69, 62.9, 61.6, 39.5, 76.7, 1595, 38, _, _, _, 48.9, _, 95.8, 15.6] } },

    { key: 'hydrogen', name: 'Gemini 4 Hydrogen', aaSlug: 'gemini-4-hydrogen', color: '#0a8e7a', shape: 'hex', level: 'Xhigh', cost: 3.72, minutes: 15,
      scores: [58.8, 66, 55.2, 56.1, 39, 85.4, 1561, 38, 66.1, 52.3, 76.4, 50.5, 1119, 91.5, 14.8],
      levels: {
        Low:    [32.2, 48, 2.4, 6.6, 9.3, 52.6, 946, 32, _, _, _, 46.2, _, 81.2, 1.4],
        Medium: [47.7, 61, 17.6, 28.8, 31.5, 68.7, 1297, 41.8, _, _, _, 48.3, _, 87.5, 6.7],
        High:   [54.9, 61.5, 44.8, 56.1, 36.3, 78.6, 1494, 41.8, _, _, _, 48.2, _, 91.3, 11.4] } },

    { key: 'wf', name: 'Muse Wonder Full', aaSlug: 'muse-wonder-full', color: '#b19005', shape: 'dia', level: 'Max', cost: _, minutes: _, costNote: 'No price (Muse Code only)',
      scores: [48.5, 56.5, 37.1, 55.6, 37.8, 66.8, 1714, 50, 64.6, 43, 77.9, 41, _, 82.4, 15.7] },

    { key: 'wonder', name: 'Muse Wonder', aaSlug: 'muse-wonder', color: '#9f5021', shape: 'ringtridown', level: 'Max', cost: 8.32, minutes: 7.8,
      scores: [39, 50.5, 28.6, 53.5, 27.9, 56, 1645, 46.2, 61.2, 36.3, 77.4, 38, _, 79.1, 10.3],
      levels: {
        High:   [34.5, 51, 25.2, 39.4, 26.6, 55.3, 1604, 44.2, _, _, _, 38.2, _, 77.8, 5.6] } },

    { key: 'ember', name: 'Muse Ember', color: '#999a2a', shape: 'ringstar', level: 'Max', cost: 0.14, minutes: 3.2,
      scores: [25.1, 39, 20, 40.9, 27.2, 68.1, 1520, 22.8, 60.9, 38.2, 75.7, _, _, _, _],
      levels: {
        Xhigh:  [23.6, 38.5, 17.6, 35.4, 22, 66.7, 1525, 22.4, _, _, _, _, _, _, _] } },

    { key: 'kimi', name: 'Kimi K3.1 Pro', aaSlug: 'kimi-k3-1-pro', color: '#257a1e', shape: 'dash', level: '', cost: 4.55, minutes: 36.1,
      scores: [37.3, 39, 34.3, 69.2, 25.5, 73.2, 1661, 50.6, 56, 24.9, 69.3, 48.9, 1114, 62.7, 5] },

    { key: 'qwen', name: 'Qwen4 Max', aaSlug: 'qwen4-max', color: '#9d6fe3', shape: 'target', level: '', cost: 2.38, minutes: 22.1,
      scores: [44.9, 43, 23.3, 49.5, 26.5, 73.6, 1676, 35, 62, 40.4, 79.5, 43.7, _, 71.6, 2.5] },

    { key: 'qwenflash', name: 'Qwen3.8 Flash Next', aaSlug: 'qwen3-8-flash-next', color: '#c4a7f5', shape: 'target', level: '', cost: 0.57, minutes: 25.4,
      scores: [16.3, 24.5, 7.1, 24.2, 27.1, 54.8, 1560, 15.6, _, _, _, 23.5, _, 53.2, _] },

    { key: 'qwen35', name: 'Qwen4 35B A3B', aaSlug: 'qwen4-35b-a3b', color: '#6b3fb8', shape: 'target', level: 'Xhigh', cost: 0.24, minutes: 48.6,
      scores: [11.1, 13.5, 5.2, 21.7, 16.1, 49.1, 1489, 31.4, _, _, _, 18.9, _, 79.6, 2],
      levels: {
        Off:    [5.9, 4.5, 0, 0.5, 7.4, 20.9, 1348, 13.2, _, _, _, 17.2, _, 49.4, 0],
        Low:    [10.2, 13.5, 1.9, 11.6, 16.9, _, 1459, _, _, _, _, 18.5, _, 79.4, _],
        High:   [9.9, 12.5, 2.4, 11.1, 15.9, _, 1487, _, _, _, _, 19.3, _, 80.1, _] } },

    { key: 'glm', name: 'GLM-5.3', color: '#c52091', shape: 'star', level: 'Max', cost: 5.01, minutes: 27.1,
      scores: [17.9, 33.5, 9.5, 41.9, 21.6, 62.2, 1501, 11.2, 61.4, 43.3, 74.6, _, 794, _, _],
      levels: {
        Low:    [17.5, 21.5, 3.8, _, 12.7, 52, 1187, 8.8, _, _, _, _, _, _, _] } },

    { key: 'grok', name: 'Grok 4.7', aaSlug: 'grok-4-7', color: '#cf7a5c', shape: 'x', level: 'Xhigh', cost: 16.07, minutes: 30.7,
      scores: [23.2, 33.5, 13.3, 25.3, 28.9, 68.7, 1628, 45.2, 58.8, 35.8, 75, 42.7, 905, 80, 5.7],
      levels: {
        Low:    [18.5, 43.5, 5.2, 16.2, 21.8, 50.2, 1488, 42.2, _, _, _, 45.7, _, 66.2, 3.2],
        High:   [23.6, 37, 11.4, 25.8, 27.5, 65.1, 1624, 45.2, _, _, _, 41.8, _, 79.8, 6.5] } },

    { key: 'deepseek', name: 'DeepSeek V4.1 Flash 1017', color: '#1ba09c', shape: 'ringdia', level: 'Max', cost: 0.6, minutes: 13.8,
      scores: [25.3, 25, 12.9, 33.8, 28.5, 66.6, 1570, 17.2, 60.9, 44.4, 71.9, _, _, _, _],
      levels: {
        Off:    [7.1, 1, 2.4, 9.1, 6.1, 48.8, 1430, 4.4, _, _, _, _, _, _, _],
        High:   [20.8, 27.5, 10.5, 28.8, 16.8, 68.5, 1416, 14.2, _, _, _, _, _, _, _] } },

    { key: 'claudeopus56', name: 'Claude Opus 5.6', aaSlug: 'claude-opus-5-6', color: '#eab308', shape: 'ring', level: 'Max', cost: 11.54, minutes: 27.2,
      scores: [75.9, 70.5, 80, 73.7, 50.9, 91.8, 1756, 42, 64.1, 38.3, 75, 76.2, 1246, 69, 34.4],
      levels: {
        Low:    [68.6, 72.5, 65.7, 64.6, 54.3, 79.4, 1614, 42, _, _, _, 74.2, _, 63.7, 23.3],
        Medium: [70.9, 72, 62.4, 66.2, 52.9, 82.1, 1645, 41, _, _, _, 74.2, _, 64.8, 25],
        High:   [73.4, 70.5, 71.9, 67.7, 53.2, 83.7, 1677, 42.2, _, _, _, 74.9, _, 65.3, 24.4],
        Xhigh:  [74.8, 73.5, 73.3, 68.7, 53.2, 85.7, 1699, 41.8, _, _, _, 76.1, _, 63.9, 25.3] } },

    { key: 'claudesonnet56', name: 'Claude Sonnet 5.6', aaSlug: 'claude-sonnet-5-6', color: '#d946ef', shape: 'ringsq', level: 'Max', cost: 7.96, minutes: 22.3,
      scores: [65.7, 66, 71, 62.6, 48.9, 83.4, 1732, 39.2, 61.1, 31, 72.7, 71.6, 1259, 65.4, 27],
      levels: {
        Low:    [51, 57.5, 38.1, 46, 44.6, 73.6, 1426, 39.6, _, _, _, 69.1, _, 58.3, 13.9],
        Medium: [53.8, 60, 43.3, 52, 48.2, 74.1, 1495, 40.2, _, _, _, 69.7, _, 57.3, 17.2],
        High:   [60.5, 62.5, 55.2, 57.1, 52.4, 79, 1604, 38.8, _, _, _, 70.6, _, 60.8, 20.7],
        Xhigh:  [63.9, 63.5, 65.2, 61.6, 51.1, 80, 1665, 40.2, _, _, _, 71.1, _, 61.1, 24.6] } },

    { key: 'geminihelium', name: 'Gemini Helium', aaSlug: 'gemini-helium', color: '#3b82f6', shape: 'tri', level: 'Xhigh', cost: 3.78, minutes: 12.4,
      scores: [64.7, 63, 62.4, 62.1, 40.2, 85.2, 1752, 37.4, 63.6, 44.5, 79.9, 55.9, _, 81.9, 20.1],
      levels: {
        Minimal: [27.1, 47.5, 1.9, 7.1, 6.1, 57.6, 1132, 32.6, _, _, _, 48.7, _, 40.8, 1],
        Low:    [33.7, 56, 2.4, 9.6, 9.6, 60.7, 1198, 38, _, _, _, 51.2, _, 70.3, 1.8],
        Medium: [45, 62.5, 31.4, 39.4, 23.8, 69.8, 1516, 42, _, _, _, 52.9, _, 80.1, 6.7],
        High:   [57.1, 63.5, 51.4, 58.6, 37.1, 80.5, 1654, 36.4, _, _, _, 53.8, _, 84.2, 11.3] } },

    { key: 'minimaxm4', name: 'MiniMax-M4', aaSlug: 'minimax-m4', color: '#f43f5e', shape: 'tridown', level: 'Max', cost: 1.8, minutes: 38,
      scores: [43.7, 49, 46.2, 58.6, 32.9, 71.4, 1623, 35.6, 63.7, 44.5, 74.1, 41, _, 58.4, 4.6],
      levels: {
        Low:    [29.2, 41.5, 51, 52.5, 22.4, 72.2, 1499, 33.4, _, _, _, 39.5, _, 33.1, 2.6],
        Medium: [31.2, 42.5, 41.4, 48.5, 28.1, 74.9, 1544, _, _, _, _, 40.1, _, 39.2, _],
        High:   [29.4, 38.5, 41, 41.9, 28.1, 75.2, 1575, _, _, _, _, 39.6, _, 40.4, _],
        Xhigh:  [32.5, 42.5, 41, 44.9, 30.1, 74.4, 1586, _, _, _, _, 40.2, _, 39.2, _] } },

    { key: 'deepseekv41flash', name: 'DeepSeek V4.1 Flash 1214', aaSlug: 'deepseek-v4-1-flash', color: '#ec4899', shape: 'dia', level: 'Max', cost: 1.17, minutes: 21.7,
      scores: [33.1, 42, 41.4, 55.6, 28.4, 75.8, 1632, 38.8, 61.2, 41.8, 72.2, 38.8, _, 35.8, 3.1],
      levels: {
        Off:    [6.7, 9, 17.6, 28.8, 15.4, 52.1, 1529, 18.4, _, _, _, 26, _, 58.1, 0.5],
        Low:    [24.4, 41, 30.5, 46, 25.2, 71.1, 1604, 37.8, _, _, _, 38.3, _, 43.3, 2.5],
        High:   [28.6, 42.5, 34.3, 54.5, 26.9, 74.4, 1619, 35, _, _, _, 37.8, _, 40.3, 2.6] } },

    { key: 'subqsavant15', name: 'SubQ Savant 1.5', aaSlug: 'subq-savant-1-5', color: '#84cc16', shape: 'hex', level: '', cost: 0.92, minutes: 32.3,
      scores: [30.6, _, 32.9, 47, 31.9, 76.1, 1604, 37.2, _, _, _, 39.8, _, 36.2, 3] },

    { key: 'glm54', name: 'GLM-5.4', aaSlug: 'glm-5-4', color: '#6366f1', shape: 'pent', level: 'Max', cost: 9.25, minutes: 13.2,
      scores: [36.9, 52, 24.8, 46.5, 28.2, 57.6, 1652, 42.8, 60.5, 42.2, 74.7, 26, 1046, 88.1, 2.2],
      levels: {
        Low:    [14.3, 49, 15.7, 33.8, 16.2, 48.3, 1479, 30.8, _, _, _, 31.8, _, 46.1, 1.3],
        High:   [25, 45.5, 19.5, 37.4, 24.3, 53.9, 1620, _, _, _, _, 35.1, _, 48, _] } },

    { key: 'museember11', name: 'Muse Ember 1.1', aaSlug: 'muse-ember-1-1', color: '#f97316', shape: 'plus', level: 'Max', cost: 0.09, minutes: 6.7,
      scores: [29, 46.5, 29, 54, 29.7, 61.4, 1567, 43, 60.6, 34.1, 76.9, 25, 1101, 75.8, 7],
      levels: {
        High:   [27.6, _, 25.7, 41.9, 25.9, 57.6, 1431, 43.8, _, _, _, 24.7, _, 78.3, 6.5],
        Xhigh:  [30, _, 30, 45.5, 27, 58.7, 1464, 44.8, _, _, _, 24.5, _, 79.9, 7.5] } },

    { key: 'mistral50flash', name: 'Mistral 5 Flash', aaSlug: 'mistral-5-0-flash', color: '#10b981', shape: 'star', level: 'Max', cost: 0.97, minutes: 11.1,
      scores: [32.7, 53.5, 23.3, 44.4, 24.9, 79.3, 1672, 47.8, 59.2, 39.4, 73.8, 36.7, _, 54.9, 2.1] },

    { key: 'step5', name: 'Step 5', aaSlug: 'step-5', color: '#18a8f0', shape: 'x', level: '', cost: 1.9, minutes: 6.3,
      scores: [43.5, 47, 22.9, 45.5, 25.1, 63.3, 1473, 33.2, 55.4, 27.3, 72.8, 50.1, _, 63.9, 0.9] },

    { key: 'kimik32flash', name: 'Kimi K3.2 Flash', aaSlug: 'kimi-k3-2-flash', color: '#22c55e', shape: 'ringdia', level: '', cost: 1.13, minutes: 32.8,
      scores: [39.3, 35.5, 37.6, 58.6, 30.3, 75.7, 1747, 49, 67.8, 60.9, 73.1, 35.8, _, 69.2, 10.4],
      levels: {
        Low:    [12.6, _, 23.3, 35.9, 9.6, 65.7, 1588, 38.4, _, _, _, 32.5, _, 24.3, 2.5],
        Medium: [17.5, _, 25.7, 47, 18.9, 71.8, 1677, 43.8, _, _, _, 33, _, 29, 6.1],
        High:   [27.5, _, 38.6, 54.5, 25, 74.8, 1727, 50.4, _, _, _, 34.9, _, 40.3, 7.6],
        Xhigh:  [34, _, 33.3, 52.5, 29.3, 76.4, 1720, 49.4, _, _, _, 35.9, _, 44.3, 13.9] } },

    { key: 'amazonergo', name: 'Amazon Ergo', aaSlug: 'amazon-ergo', color: '#a855f7', shape: 'ringtridown', level: '', cost: 2.15, minutes: 9.9,
      scores: [20.5, 38, 20.5, 50, 28.8, 70.1, 1627, 24.6, _, _, _, 34, 920, 77.4, 1.4] },

    { key: 'ling33flash', name: 'Ling 3.3 Flash', aaSlug: 'ling-3-3-flash', color: '#06b6d4', shape: 'ringhex', level: '', cost: 4.58, minutes: 16.2,
      scores: [37.1, _, 39, 61.1, 23.9, 78.7, 1632, 38, _, _, _, 34, _, 79.2, 1.4] },

    { key: 'grok5', name: 'Grok 5', aaSlug: 'grok-5', color: '#8b5cf6', shape: 'ringpent', level: 'Max', cost: 6.97, minutes: 10.4,
      scores: [60.2, _, 78.6, 67.7, 44.7, 88.1, 1822, 46, _, _, _, 48.5, _, 93.9, 21.9],
      levels: {
        Low:    [35.1, _, 58.6, 48, 40.9, 74.1, 1570, 43.8, _, _, _, 54.5, _, 77.5, 12.5],
        Medium: [55.2, _, 72.9, 63.6, 45.2, 80, 1726, 47.8, _, _, _, 54.8, _, 85.1, 18.7],
        High:   [59.4, _, 75.7, 68.2, 47.8, 85.5, 1790, 47.8, _, _, _, 54.3, _, 89.5, 22.4] } },

    { key: 'mistral50nano', name: 'Mistral 5 Nano', aaSlug: 'mistral-5-0-nano', color: '#14b8a6', shape: 'ringstar', level: 'Max', cost: 0.57, minutes: 7.4,
      scores: [24.6, 40, 19, 33.8, 28.2, 75.2, 1591, 45.6, 59.5, 36.2, 75.3, 19.7, _, 82.4, 2.9] },

    { key: 'museglimmer15', name: 'Muse Glimmer 1.5', aaSlug: 'muse-glimmer-1-5', color: '#e06c1f', shape: 'dash', level: 'Xhigh', cost: 2.77, minutes: 5.9,
      scores: [24.7, 38.5, 18.1, 34.8, 26.2, 54.7, 1545, 44.4, _, _, _, 20.9, _, 66.1, 1.5] },

  ],

  levelNames: { Off: 'Reasoning off', Xhigh: 'Extra high (Xhigh)' },

  sources: [
    ['Artificial Analysis evaluations', 'https://artificialanalysis.ai/evaluations'],
    ['Artificial Analysis leaderboard', 'https://artificialanalysis.ai/leaderboards/models'],
    ['Artificial Analysis AA-3D', 'https://artificialanalysis.ai/evaluations/aa-3d'],
    ['Vals Finance Index', 'https://www.vals.ai/benchmarks/finance_index'],
    ['Vals Tax Agent Bench', 'https://vals.ai/benchmarks/tax_agent_bench'],
    ['Vals Legal Index', 'https://www.vals.ai/benchmarks/legal_index'],
    ['Fable 5.2 vs Neon', 'https://artificialanalysis.ai/models/comparisons/claude-fable-5-2-vs-gemini-4-neon'],
    ['Sonnet 5.5 vs Neon', 'https://artificialanalysis.ai/models/comparisons/claude-sonnet-5-5-vs-gemini-4-neon'],
    ['Haiku 5.5 vs Neon', 'https://artificialanalysis.ai/models/comparisons/claude-haiku-5-5-vs-gemini-4-neon'],
    ['Neon vs Opus 5.5', 'https://artificialanalysis.ai/models/comparisons/gemini-4-neon-vs-claude-opus-5-5'],
    ['GPT-6.3 Astra vs Neon', 'https://artificialanalysis.ai/models/comparisons/gpt-6-3-astra-vs-gemini-4-neon'],
    ['Neon vs GPT-6.2 Astra', 'https://artificialanalysis.ai/models/comparisons/gemini-4-neon-vs-gpt-6-2-astra'],
    ['Argon vs Neon', 'https://artificialanalysis.ai/models/comparisons/gemini-4-argon-vs-gemini-4-neon'],
    ['Carbon vs Neon', 'https://artificialanalysis.ai/models/comparisons/gemini-4-carbon-vs-gemini-4-neon'],
    ['Hydrogen vs Neon', 'https://artificialanalysis.ai/models/comparisons/gemini-4-hydrogen-vs-gemini-4-neon'],
    ['Neon vs Muse Wonder Full', 'https://artificialanalysis.ai/models/comparisons/gemini-4-neon-vs-muse-wonder-full'],
    ['GLM-5.3 vs Neon', 'https://artificialanalysis.ai/models/comparisons/glm-5-3-vs-gemini-4-neon'],
    ['Grok 4.7 vs Neon', 'https://artificialanalysis.ai/models/comparisons/grok-4-7-vs-gemini-4-neon'],
    ['DeepSeek V4.1 Flash 1017 vs Neon', 'https://artificialanalysis.ai/models/comparisons/deepseek-v4-1-flash-1017-vs-gemini-4-neon'],
    ['GPT-6.2 Sol vs Neon', 'https://artificialanalysis.ai/models/comparisons/gpt-6-2-sol-vs-gemini-4-neon'],
    ['GPT-6.1 Terra vs Neon', 'https://artificialanalysis.ai/models/comparisons/gpt-6-1-terra-vs-gemini-4-neon'],
    ['GPT-6 Luna vs Neon', 'https://artificialanalysis.ai/models/comparisons/gpt-6-luna-vs-gemini-4-neon'],
    ['Muse Ember vs Muse Wonder', 'https://artificialanalysis.ai/models/comparisons/muse-ember-vs-muse-wonder'],
    ['Kimi K3.1 Pro vs Neon', 'https://artificialanalysis.ai/models/comparisons/kimi-k3-1-pro-vs-gemini-4-neon'],
    ['Claude Opus 5', 'https://artificialanalysis.ai/models/claude-opus-5'],
    ['GPT-6 Sol', 'https://artificialanalysis.ai/models/gpt-6-sol'],
    ['GPT-5.6 Sol', 'https://artificialanalysis.ai/models/gpt-5-6-sol'],
    ['Qwen4 Max vs Neon', 'https://artificialanalysis.ai/models/comparisons/qwen4-max-vs-gemini-4-neon'],
    ['Qwen3.8 Flash Next vs Neon', 'https://artificialanalysis.ai/models/comparisons/qwen3-8-flash-next-vs-gemini-4-neon'],
    ['Qwen3.8 Flash Next', 'https://artificialanalysis.ai/models/qwen3-8-flash-next'],
    ['Qwen4 35B A3B vs Neon', 'https://artificialanalysis.ai/models/comparisons/qwen4-35b-a3b-vs-gemini-4-neon'],
    ['Claude Opus 5.6', 'https://artificialanalysis.ai/models/claude-opus-5-6'],
    ['Claude Sonnet 5.6', 'https://artificialanalysis.ai/models/claude-sonnet-5-6'],
    ['Gemini Helium', 'https://artificialanalysis.ai/models/gemini-helium'],
    ['MiniMax-M4', 'https://artificialanalysis.ai/models/minimax-m4'],
    ['DeepSeek V4.1 Flash 1214', 'https://artificialanalysis.ai/models/deepseek-v4-1-flash'],
    ['SubQ Savant 1.5', 'https://artificialanalysis.ai/models/subq-savant-1-5'],
    ['GLM-5.4', 'https://artificialanalysis.ai/models/glm-5-4'],
    ['Muse Ember 1.1', 'https://artificialanalysis.ai/models/muse-ember-1-1'],
    ['Mistral 5 Flash', 'https://artificialanalysis.ai/models/mistral-5-0-flash'],
    ['Step 5', 'https://artificialanalysis.ai/models/step-5'],
    ['Kimi K3.2 Flash', 'https://artificialanalysis.ai/models/kimi-k3-2-flash'],
    ['Amazon Ergo', 'https://artificialanalysis.ai/models/amazon-ergo'],
    ['Ling 3.3 Flash', 'https://artificialanalysis.ai/models/ling-3-3-flash'],
    ['Grok 5', 'https://artificialanalysis.ai/models/grok-5'],
    ['Mistral 5 Nano', 'https://artificialanalysis.ai/models/mistral-5-0-nano'],
    ['Muse Glimmer 1.5', 'https://artificialanalysis.ai/models/muse-glimmer-1-5'],
  ],

  look: {
    bloom: 0.9,
    aberration: 0.35,
    motionKick: 1,
    grain: 0.05,
    scanlines: 0.1,
    vignette: 0.55,
    nebula: 0.6,
    grid: 0.5,
    stars: 0.6,
    sweep: 0.5,
    sparks: 0.7,
    quality: 1.5,
  },
};
