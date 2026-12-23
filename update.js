/* "Update data" button: asks server.js to run the updater, then reloads with the result. */
'use strict';
(() => {
  const btn = document.getElementById('update'), out = document.getElementById('updstatus');
  const D = window.CHART_DATA;
  const KEY = 'aapie-update-result';
  if (!btn || !D) return;
  if (location.protocol !== 'file:' && !['127.0.0.1', 'localhost'].includes(location.hostname)) { btn.hidden = true; return; }

  const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  const say = (...nodes) => {
    const x = el('button', '×');
    x.type = 'button'; x.className = 'dismiss'; x.setAttribute('aria-label', 'Close'); x.onclick = () => { out.hidden = true; };
    out.hidden = false; out.replaceChildren(x, ...nodes);
  };
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const list = (title, lines) => {
    const d = el('details', ''), ul = el('ul', '');
    ul.append(...lines.map(t => el('li', t)));
    d.append(el('summary', title), ul);
    return d;
  };

  // Headline values that are still blank after an update
  function gaps() {
    return D.models.map(m => {
      const miss = D.tests.filter((t, i) => m.scores[i] == null).map(t => t.name);
      if (!m.costNote && m.cost == null) miss.push('cost');
      if (!m.costNote && m.minutes == null) miss.push('time');
      return miss.length ? `${m.name}: ${miss.join(', ')}` : null;
    }).filter(Boolean);
  }

  function showResult(r) {
    const when = new Date(D.updatedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
    const changed = r.updated.map(u => `${u.name}: ${count(u.changedFields, 'value')}`)
      .concat(r.added.map(a => `${a.name}: new model`));
    const nodes = [el('p', changed.length
      ? `Updated ${when}. ${count(r.updated.length, 'model')} changed, ${r.added.length} added.`
      : `Checked ${when}. Nothing new.`)];
    if (changed.length) nodes.push(list('What changed', changed));
    const g = gaps();
    if (g.length) nodes.push(list(`Not published by the sources (${count(g.length, 'model')})`, g));
    say(...nodes);
  }

  btn.addEventListener('click', async () => {
    if (location.protocol === 'file:') return say(el('p', 'To update, open the chart with "Open AI Model Chart.bat".'));
    btn.disabled = true;
    btn.textContent = 'Updating…';
    say(el('p', 'Fetching Artificial Analysis and Vals AI…'));
    try {
      const res = await fetch('api/update', { method: 'POST', headers: { 'X-AAPie': '1' } });
      const body = await res.json().catch(() => ({ error: 'Open the chart with "Open AI Model Chart.bat" to update.' }));
      if (!res.ok || body.error) throw new Error(body.error || `HTTP ${res.status}`);
      sessionStorage.setItem(KEY, JSON.stringify(body));
      location.reload();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Update data';
      say(el('p', 'Update failed: ' + err.message));
    }
  });

  const last = sessionStorage.getItem(KEY);
  if (last) { sessionStorage.removeItem(KEY); showResult(JSON.parse(last)); }
})();
