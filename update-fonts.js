#!/usr/bin/env node
/* =====================================================================
   AI Model Strengths — builds the lists behind the font picker:
   fonts.js   every font installed on this computer (private, not committed)
   gfonts.js  Google Fonts' "Display" category (committed, so copies and the web version have it)
   server.js runs this at each start. Usage: node update-fonts.js
   ===================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const MINE = path.join(__dirname, 'fonts.js'), GOOGLE = path.join(__dirname, 'gfonts.js');
const read = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^[^=]*=\s*/, '').replace(/;\s*$/, '')); } catch (e) { return fallback; } };
const write = (file, name, value) => { // untouched when nothing changed, so git stays clean
  const text = `window.${name} = ${JSON.stringify(value)};\n`;
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8').replace(/\r/g, '') !== text) fs.writeFileSync(file, text);
};

function installed() {
  if (process.platform !== 'win32') {
    return execFileSync('fc-list', [':', 'family'], { encoding: 'utf8' }).split('\n').map(l => l.split(',')[0]);
  }
  // GDI and WPF name some families differently; the page drops any name the browser can't draw
  const ps = `[Console]::OutputEncoding=[Text.Encoding]::UTF8
Add-Type -AssemblyName System.Drawing, PresentationCore
(New-Object System.Drawing.Text.InstalledFontCollection).Families | ForEach-Object { $_.Name }
[Windows.Media.Fonts]::SystemFontFamilies | ForEach-Object { $_.Source }`;
  return execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', windowsHide: true }).split(/\r?\n/);
}

// [family, css2 suffix]: the suffix is only needed by families that have no regular 400 weight
async function googleDisplay() {
  const res = await fetch('https://fonts.google.com/metadata/fonts', { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error('Google Fonts answered ' + res.status);
  const list = JSON.parse((await res.text()).replace(/^\)\]\}'/, '')).familyMetadataList;
  return list.filter(f => f.category === 'Display').map(f => {
    const w = Object.keys(f.fonts || {});
    if (!w.length || w.includes('400')) return [f.family, ''];
    return [f.family, w[0].endsWith('i') ? `:ital,wght@1,${parseInt(w[0], 10)}` : `:wght@${parseInt(w[0], 10)}`];
  });
}

const tidy = names => [...new Set(names.map(n => n.trim()).filter(n => n && !/["\\<>]/.test(n)))].sort((a, b) => a.localeCompare(b));

(async () => {
  let mine = read(MINE, []), google = read(GOOGLE, []);
  try { mine = tidy(installed()); } catch (e) { console.error('Installed fonts not read: ' + e.message); }
  try { google = (await googleDisplay()).sort((a, b) => a[0].localeCompare(b[0])); } catch (e) { console.error('Google Fonts not read: ' + e.message); }
  write(MINE, 'CHART_FONTS', mine);
  write(GOOGLE, 'CHART_GFONTS', google);
  console.log(`fonts.js: ${mine.length} installed · gfonts.js: ${google.length} Google display`);
})();
