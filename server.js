#!/usr/bin/env node
/* =====================================================================
   AI Model Strengths — local server for the "Update data" button
   Serves the chart on 127.0.0.1 only and runs update-models.js on request.

   Usage: node server.js [--open] [--port=8765]
   ===================================================================== */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile, exec } = require('child_process');

const ROOT = __dirname;
const PORT = Number((process.argv.find(a => a.startsWith('--port=')) || '').split('=')[1]) || 8765;
const URL_ = `http://127.0.0.1:${PORT}/`;
const HOSTS = [`127.0.0.1:${PORT}`, `localhost:${PORT}`];
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const FILES = new Set(['index.html', 'style.css', 'data.js', 'fonts.js', 'gfonts.js', 'state.js', 'gl.js', 'overlap.js', 'gl3d.js', 'draw.js', 'ui.js', 'app.js', 'update.js']);

let busy = false;

function send(res, code, type, body) {
  res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
const json = (res, code, obj) => send(res, code, 'application/json', JSON.stringify(obj));

function runUpdate(res) {
  if (busy) return json(res, 409, { error: 'An update is already running.' });
  busy = true;
  execFile(process.execPath, [path.join(ROOT, 'update-models.js'), '--json'], { timeout: 90000 }, (err, stdout, stderr) => {
    busy = false;
    if (err) return json(res, 500, { error: stderr.trim() || err.message });
    try {
      json(res, 200, JSON.parse(stdout.trim().split('\n').pop()));
    } catch (e) {
      json(res, 500, { error: 'The updater gave no readable result.' });
    }
  });
}

const server = http.createServer((req, res) => {
  // Reject other host names (DNS rebinding)
  if (!HOSTS.includes(req.headers.host)) return send(res, 403, 'text/plain', 'Forbidden');
  const name = req.url.split('?')[0].slice(1) || 'index.html';

  if (name === 'api/ping') return json(res, 200, { app: 'aapie' });
  if (name === 'api/update') {
    // Only this page may start an update
    const origin = req.headers.origin;
    if (req.method !== 'POST' || req.headers['x-aapie'] !== '1' || (origin && origin !== `http://${req.headers.host}`)) {
      return send(res, 403, 'text/plain', 'Forbidden');
    }
    return runUpdate(res);
  }
  if (!FILES.has(name)) return send(res, 404, 'text/plain', 'Not found');
  fs.readFile(path.join(ROOT, name), (err, buf) => {
    if (err) return send(res, 404, 'text/plain', 'Not found');
    send(res, 200, TYPES[path.extname(name)], buf);
  });
});

function openBrowser() {
  if (!process.argv.includes('--open')) return;
  const cmd = process.platform === 'win32' ? `start "" "${URL_}"` : process.platform === 'darwin' ? `open ${URL_}` : `xdg-open ${URL_}`;
  exec(cmd);
}

server.on('error', async err => {
  if (err.code !== 'EADDRINUSE') throw err;
  // Already running: just open the page. Anything else on the port: open the file instead.
  const ours = await fetch(URL_ + 'api/ping').then(r => r.json()).then(j => j.app === 'aapie', () => false);
  if (ours) return openBrowser();
  console.error(`Port ${PORT} is used by another program; opening the chart without the update button.`);
  if (process.argv.includes('--open') && process.platform === 'win32') exec(`start "" "${path.join(ROOT, 'index.html')}"`);
  process.exitCode = 1;
});

server.listen(PORT, '127.0.0.1', () => {
  execFile(process.execPath, [path.join(ROOT, 'update-fonts.js')], { timeout: 60000 }, () => {}); // newly installed fonts
  console.log(`AI Model Strengths is at ${URL_}  (close this window to stop)`);
  openBrowser();
});
