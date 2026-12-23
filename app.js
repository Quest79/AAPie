/* =====================================================================
   AI Model Strengths — startup, dirty-flag render loop, 3D dispatch & idle wake
   Load order in index.html: data.js -> state.js -> gl.js -> overlap.js -> gl3d.js -> draw.js -> ui.js -> app.js
   ===================================================================== */
'use strict';

let lastPortal = 0, rafId = 0, lastFrame = -1, lastZoomText = '', lastTex3d = null, lastChartUpload = 0;
function wake() {
  if (!DATA_OK || rafId) return;
  lastFrame = -1;
  rafId = requestAnimationFrame(loop);
}

// sparks / radar sweep: animate the small fx layer every frame; the full chart canvas only redraws when something moves
function hasFxAnim() {
  if (is3D()) return false;
  if (LOOK.sparks > 0 && view !== 'cost') return true;
  if (LOOK.sweep > 0 && vw.radar > .01) return true;
  return false;
}
function hasBgAnim() {
  if (!gl) return false;
  return LOOK.nebula > 0 || LOOK.stars > 0 || LOOK.grain > 0 || (!is3D() && LOOK.sweep > 0 && vw.radar > .01) || !tintSettled;
}

function tickFrame(dt) {
  dtG = dt;
  let moving = update(dt);
  const in3d = is3D();
  if (in3d) {
    if (GL3D.updateCam(dt, drag)) moving = true;
    if (view === 'radar' && GL3D.stepLayerHeights(dt)) moving = true;
  }
  if (overlapOn() && performance.now() - lastPortal > 32) { chartDirty = true; lastPortal = performance.now(); } // drifts slowly: 30 redraws a second are enough
  const fxOn = !in3d && !!gl && hasFxAnim();
  const needChart = chartDirty || moving || (!gl && hasFxAnim());
  const needUI = uiDirty || needChart || uiAnimating;
  if (in3d) {
    if (needChart || !lastTex3d) { lastTex3d = GL3D.render(cc.width, cc.height); chartDirty = false; }
    if (needUI) { GL3D.drawUI3D(); uiDirty = false; }
    resolveHover();
    renderGL(needChart, lastTex3d);
  } else {
    lastTex3d = null;
    if (needChart) { drawChart(); chartDirty = false; }
    if (needUI) { drawUI(); uiDirty = false; }
    resolveHover();
    if (fxOn) drawFx();
    if (gl) renderGL(needChart, null, fxOn);
  }
  const zt = in3d
    ? '×' + ((view === 'cost' ? 760 : 680) / Math.max(1, GL3D.cam.dist)).toFixed(1)
    : '×' + (cam.z / fitFor(view === 'table' ? 'radar' : view).z).toFixed(1);
  if (zt !== lastZoomText) { lastZoomText = zt; $('zoomlvl').textContent = zt; }
  return { moving, needChart, needUI };
}

function exportPNG() {
  chartDirty = true; uiDirty = true;
  tickFrame(0);
  if (gl) gl.finish();
  const out = document.createElement('canvas');
  out.width = ui.width; out.height = ui.height;
  const octx = out.getContext('2d');
  octx.fillStyle = '#06070b';
  octx.fillRect(0, 0, out.width, out.height);
  octx.drawImage(gl ? glc : cc, 0, 0, out.width, out.height);
  octx.drawImage(ui, 0, 0, out.width, out.height);
  const a = document.createElement('a');
  a.download = `ai-model-strengths-${view}${is3D() ? '-3d' : ''}.png`;
  a.href = out.toDataURL('image/png');
  a.click();
}

const _updTxt = (() => {
  if (!DATA_OK || !D.updatedAt) return '';
  const dt = new Date(D.updatedAt);
  return Number.isNaN(dt.getTime()) ? '' : ' · data ' + dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
})();
let _fpsN = 0, _fpsT = 0;
function loop(now) {
  if (!_fpsT) _fpsT = now;
  _fpsN++;
  if (now - _fpsT >= 500) {
    const fpsTxt = Math.round(_fpsN * 1000 / (now - _fpsT)) + ' fps';
    $('ver').textContent = 'v' + VERSION + _updTxt + ' · ' + fpsTxt;
    if ($('fps')) $('fps').textContent = fpsTxt;
    _fpsN = 0; _fpsT = now;
  }
  if (lastFrame < 0 || now < lastFrame) lastFrame = now; // first frame, or a timestamp older than page clock
  const dt = Math.min(1 / 30, (now - lastFrame) / 1000);
  lastFrame = now;
  const st = tickFrame(dt);
  rafId = 0;
  if (st.moving || uiAnimating || hasFxAnim() || hasBgAnim() || overlapOn() || drag) {
    rafId = requestAnimationFrame(loop);
  }
}

if (DATA_OK) {
  initUI();
  $('title').textContent = D.title;
  $('ver').textContent = 'v' + VERSION + _updTxt;
  document.title = D.title;
  $('scalelbl').textContent = `Outer ring = best of all ${M.length}`;
  setSwitch('nums', showNums); setSwitch('scale', scaleAll);
  if ($('btn-3d')) $('btn-3d').setAttribute('aria-pressed', String(mode3d && !!gl));
  $('costbar').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.x === xMode)));
  document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === view)));
  $('table').hidden = view !== 'table'; $('costbar').hidden = view !== 'cost' || is3D();
  document.body.classList.toggle('noside', !sideOpen);
  GL3D.reset(view, true);
  updateHint();
  renderSide(); renderTable();
  resize();
  { const f = fitFor(view === 'table' ? 'radar' : view); cam.x = cam.tx = f.x; cam.y = cam.ty = f.y; cam.z = f.z * .55; cam.tz = f.z; cam.fly = true; }
  retarget(true);
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) markDirty(true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { wCache.clear(); markDirty(true); });
  markDirty(true);

  // handy for debugging & benchmarking in the browser console: __chart.step(60)
  window.__chart = { M, cam, GL3D, get view() { return view; }, get mode3d() { return mode3d; }, get baseK() { return baseK; }, get motion() { return [mot, mdx, mdy]; }, get running() { return !!rafId; },
    setView, set3D, setBase, exportPNG, LOOK, vp, markDirty, wake,
    step(n = 60) {
      const times = []; let uploads = 0;
      for (let i = 0; i < n; i++) {
        const t0 = performance.now();
        const r = tickFrame(1 / 60);
        if (gl) gl.finish();
        times.push(performance.now() - t0);
        if (r.needChart) uploads++;
      }
      times.sort((a, b) => a - b);
      const avg = times.reduce((a, b) => a + b, 0) / times.length;
      const pct = p => times[Math.min(times.length - 1, Math.floor(times.length * p))];
      return { avg: +avg.toFixed(3), p50: +pct(.5).toFixed(3), p99: +pct(.99).toFixed(3), max: +times[times.length - 1].toFixed(3), uploads, n };
    }
  };
}
