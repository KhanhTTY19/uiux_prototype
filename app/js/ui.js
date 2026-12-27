/* Small building blocks shared by every screen, and the function that updates the page without losing focus or scroll. */
(function (root) {
  'use strict';
  const PC = root.PC, { esc, F } = PC, { hm } = PC.t;

  const ICO = {
    lock: '<rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    check: '<path d="M4 12.5 9.5 18 20 6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', minus: '<path d="M6 12h12"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.4 2"/>',
    pend: '<path d="M8 20V5M4.5 8.5 8 5l3.5 3.5M16 4v15M12.5 15.5 16 19l3.5-3.5"/>',
    q: '<path d="M8.6 9a3.5 3.5 0 1 1 5.2 3c-1.2.7-1.8 1.3-1.8 2.6M12 18.6v.1"/>',
    half: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
    repeat: '<path d="M4.6 14.5A8 8 0 1 0 5.8 7.2L4 9M4 4.5V9h4.5"/>', pen: '<path d="M4 20l1-4.3L16.3 4.4l3.3 3.3L8.3 19z"/>',
    back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    undo: '<path d="M9 14 4 9l5-5M4 9h10a5.5 5.5 0 0 1 0 11h-3"/>', del: '<path d="M9 5h11.5v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5"/>',
    skip: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
    warn: '<path d="M12 3.5 22 20.5H2zM12 10v4.5M12 17.4v.1"/>', print: '<path d="M7 9V3.5h10V9M7 17.5H4V9h16v8.5h-3M7 14h10v6.5H7z"/>',
    wifi: '<path d="M3 9.5a13.5 13.5 0 0 1 18 0M6.3 13a8.6 8.6 0 0 1 11.4 0M9.4 16.4a4 4 0 0 1 5.2 0M12 19.6v.1"/>',
    nowifi: '<path d="M3 9.5a13.4 13.4 0 0 1 6-3.1M21 9.5a13.4 13.4 0 0 0-7.4-3.4M6.3 13a8.6 8.6 0 0 1 4-2.1M9.4 16.4a4 4 0 0 1 5.2 0M12 19.6v.1M4 3.5l16.5 17"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c.8-4 4-6 8-6s7.2 2 8 6"/>'
  };
  const ico = (n, c) => n === 'flag' ? '<svg class="ico fill ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 22 20.5H2z"/></svg>'
    : '<svg class="ico ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + ICO[n] + '</svg>';

  const WORDS = {
    complete: ['check', 'Complete'], shared: ['check', 'Shared'], due: ['clock', 'Due now'], missing: ['x', 'Missing'], incomplete: ['half', 'Incomplete'],
    pending: ['pend', 'Pending sync'], sending: ['pend', 'Sending'], unknown: ['q', 'Unknown'], notdue: ['minus', 'Not due'], later: ['minus', 'Not yet'],
    flag: ['flag', 'Outside limits'], repeat: ['repeat', 'Repeat'], amend: ['pen', 'Amended'], draft: ['pen', 'Draft'], waiting: ['clock', 'Waiting'], next: ['arrow', 'Next value']
  };
  const st = (k, text) => '<span class="st ' + k + '">' + ico(WORDS[k][0]) + esc(text == null ? WORDS[k][1] : text) + '</span>';

  const data = d => Object.keys(d || {}).map(k => ' data-' + k + '="' + esc(d[k]) + '"').join('');
  // A button that cannot work now stays tappable and says why (o.off).
  const btn = (label, act, o) => {
    o = o || {};
    return '<button type="button" class="btn ' + (o.cls || '') + '" ' + (o.off ? 'data-act="why" data-why="' + esc(o.off) + '" aria-disabled="true"' : 'data-act="' + act + '"') +
      data(o.d) + (o.on != null ? ' aria-pressed="' + !!o.on + '"' : '') + '>' + (o.ico ? ico(o.ico) : '') + '<span>' + label + '</span>' + (o.after ? ico(o.after) : '') + '</button>';
  };
  // For anything that can be tapped and is not a button, such as a table row. Safari sends no click for a touch on it unless the element itself listens.
  const tap = ' onclick=""', row = ' tabindex="0"' + tap;
  const seg = (items, on, act, o) => '<div class="seg ' + ((o && o.cls) || '') + '" role="group" aria-label="' + esc((o && o.label) || '') + '">' +
    items.map(([v, l]) => '<button type="button" data-act="' + act + '" data-v="' + esc(v) + '" aria-pressed="' + (String(v) === String(on)) + '">' + l + '</button>').join('') + '</div>';
  const back = (label, to) => '<button type="button" class="back" data-act="go" data-to="' + esc(to) + '" aria-label="Back to ' + esc(label) + '">' + ico('back') + esc(label) + '</button>';
  const note = (text, k, icon) => '<div class="note ' + (k || '') + '">' + ico(icon || (k ? 'warn' : 'info')) + '<div>' + text + '</div></div>';
  const kv = rows => '<table class="kv"><tbody>' + rows.filter(Boolean).map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') + '</tbody></table>';
  const dots = (...parts) => parts.filter(Boolean).join(' · ');
  const wid = id => { const i = id.length - 3; return esc(id.slice(0, i)) + '<b>' + esc(id.slice(i)) + '</b>'; };

  // Same strip, same place on every screen that belongs to one patient
  const patient = (p, o) => '<section class="patient" aria-label="Patient">' + back(o.back[0], o.back[1]) + '<span class="bedtag">Bed ' + esc(p.bed) + '</span><h1 class="name" tabindex="-1">' + esc(p.name) + '</h1>' +
    '<span class="ids">' + dots(p.sex === 'F' ? 'Female' : 'Male', p.age + ' y', 'ID <b>' + esc(p.id) + '</b>') + '</span><div class="right">' + (o.right || '') + '</div></section>';

  // One value with its unit, flag and amendment mark
  const value = (e, key, o) => {
    const v = e.values[key]; o = o || {};
    if (v == null) return e.o.no[key] ? '<span class="dim">not obtained</span>' : '<span class="dim">–</span>';
    const flag = e.flags.some(f => f.key === key), fix = e.fixes.find(c => c.field === key);
    return '<span class="' + (flag ? 'flagged' : fix ? 'fixed' : 'val') + '">' + PC.show(key, v) + '</span>' + (o.unit ? ' <span class="unit">' + F[key].unit + '</span>' : '') +
      (flag ? ' ' + ico('flag', 'flagged') + '<span class="sr">outside limits</span>' : '') + (fix ? ' ' + ico('pen', 'fixed') + '<span class="sr">amended</span>' : '') +
      (e.kind === 'repeat' ? ' ' + ico('repeat') + '<span class="sr">repeat</span>' : '');
  };
  const bp = e => e.values.sbp == null && e.values.dbp == null ? '<span class="dim">–</span>' : value(e, 'sbp') + '<span class="dim">/</span>' + value(e, 'dbp');
  const battery = (n, charging) => '<svg viewBox="0 0 30 16" aria-hidden="true"><rect x="1" y="1" width="25" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="27.5" y="5" width="2.5" height="6" fill="currentColor"/><rect x="4" y="4" width="' + Math.max(1.5, 19 * n / 100) + '" height="8" fill="currentColor"/></svg>' + (charging ? '<span class="sr">charging</span>' : '');

  PC.ui = { ico, st, btn, seg, tap, row, back, note, kv, dots, patient, value, bp, battery, data, wid, WORDS };

  /* ---------- page update ---------- */
  // Changes only what differs between the page and the new HTML. Elements with data-k keep their identity.
  const keyOf = n => n.nodeType === 1 ? n.getAttribute('data-k') : null;
  const like = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && keyOf(a) === keyOf(b);
  function node(a, b) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (a.hasAttribute('data-keep')) return;                 // drawn by code after the update (charts, text being typed)
    for (const t of Array.from(a.attributes)) if (!b.hasAttribute(t.name)) a.removeAttribute(t.name);
    for (const t of Array.from(b.attributes)) if (a.getAttribute(t.name) !== t.value) a.setAttribute(t.name, t.value);
    kids(a, b);
  }
  function kids(a, b) {
    const keyed = new Map();
    for (const n of Array.from(a.childNodes)) { const k = keyOf(n); if (k) keyed.set(k, n); }
    let cur = a.firstChild;
    for (const want of Array.from(b.childNodes)) {
      const k = keyOf(want);
      let hit = k ? keyed.get(k) : cur && like(cur, want) ? cur : null;
      if (hit && !like(hit, want)) hit = null;
      if (!hit) { a.insertBefore(want, cur); continue; }
      if (hit === cur) cur = cur.nextSibling; else a.insertBefore(hit, cur);
      node(hit, want);
    }
    while (cur) { const n = cur.nextSibling; a.removeChild(cur); cur = n; }
  }
  PC.paint = function (el, html) { const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); };
})(typeof globalThis !== 'undefined' ? globalThis : window);
