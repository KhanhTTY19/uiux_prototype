/* Touch test: 14 digits, as many as one bed, on two keypads. Counts what really happened on this device. Starts with an empty table. */
(function () {
  'use strict';
  const PC = window.PC, { btn, seg, note } = PC.ui, esc = PC.esc, C = PC.cfg, doc = document, KEY = 'pulsecare.touch', page = doc.getElementById('page');
  const COND = { bare: 'Bare hand', gloves: 'Gloves', gel: 'Gloves and gel' }, PAD = { app: 'PulseCare', plain: 'Ordinary, 44 px' };
  const s = { who: 'P1', cond: 'bare', pad: 'app', run: null, last: null, runs: [], msg: '', sure: false };
  try { s.runs = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* no storage: keep the results on the page only */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(s.runs)); } catch (e) { /* same */ } };

  const between = (a, b) => String(a + Math.floor(Math.random() * (b - a + 1)));
  const newRun = () => ({ sets: [['BP systolic', between(100, 159)], ['BP diastolic', between(55, 95)], ['Heart rate', between(60, 99)], ['Resp. rate', between(12, 24)], ['SpO₂', between(92, 99)], ['Temperature', between(360, 384)]], i: 0, t0: 0, touches: 0, wrong: 0, twice: 0, digits: 0, filtered: 0, prev: { k: '', t: 0 } });
  const plain = r => r.sets.map(x => x[1]).join('');

  /* ---------- one digit has been registered ---------- */
  function digit(k) {
    const r = s.run; if (!r) return; const now = performance.now(), want = plain(r)[r.i];
    r.digits++;
    if (k === want) r.i++; else if (k === r.prev.k && now - r.prev.t < 250) r.twice++; else r.wrong++;
    r.prev = { k, t: now };
    if (r.i === 14) {
      s.last = { who: s.who, cond: s.cond, pad: s.pad, s: Math.round((now - r.t0) / 100) / 10, touches: r.touches, wrong: r.wrong, twice: r.twice, missed: Math.max(0, r.touches - r.digits - r.filtered), w: window.innerWidth, h: window.innerHeight };
      s.runs.push(s.last); s.run = null; ended = now; keep();
    }
    draw();
  }
  /* The keypad of the app: answers on contact, gaps belong to keys, bounces are ignored. The ordinary one waits for a clean click. */
  let bounce = { k: '', t: 0 }, onKey = false, ended = -1e9;              // onKey, ended: the lift of the last key must not press what appears under the finger
  doc.addEventListener('pointerdown', ev => {
    const box = ev.target.closest('.padbox'); onKey = !!box && !!s.run && s.pad === 'app'; if (!box || !s.run) return;
    const r = s.run, now = performance.now(); r.touches++; if (!r.t0) r.t0 = now;
    if (s.pad !== 'app') return;
    ev.preventDefault(); const el = ev.target.closest('.key[data-k]'); if (!el) return;
    const k = el.dataset.k, at = PC.t.landed(ev), gap = at - bounce.t;
    if (gap >= 0 && gap < (k === bounce.k && ev.pointerType !== 'mouse' ? C.bounce.same : C.bounce.any)) { r.filtered++; return; }
    bounce = { k, t: at }; el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 130); digit(k);
  });
  doc.addEventListener('click', ev => {
    if ((onKey || performance.now() - ended < C.guardMs) && ev.detail) { onKey = false; return; }
    const p = ev.target.closest('.plain [data-k]'); if (p) return digit(p.dataset.k);
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const v = b.dataset.v, a = b.dataset.act; s.msg = ''; if (a !== 'erase') s.sure = false;
    if (a === 'cond' || a === 'pad') s[a] = v;
    if (a === 'start') { s.who = (doc.getElementById('who') || {}).value || s.who; s.run = newRun(); s.last = null; window.scrollTo(0, 0); }
    if (a === 'stop') s.run = null;
    if (a === 'removelast') { s.runs.pop(); s.last = null; keep(); }
    if (a === 'erase') { if (s.sure) { s.runs = []; s.last = null; s.sure = false; keep(); } else s.sure = true; }
    if (a === 'copy') copy();
    draw();
  });
  doc.addEventListener('input', ev => { if (ev.target.id === 'who') s.who = ev.target.value; });
  function copy() {
    const text = ['Person\tHand\tKeypad\tSeconds\tTouches\tWrong\tDouble\tMissed\tScreen'].concat(s.runs.map(r => [r.who, COND[r.cond], PAD[r.pad], r.s, r.touches, r.wrong, r.twice, r.missed, r.w + 'x' + r.h].join('\t'))).join('\n');
    const say = ok => { s.msg = ok ? 'Copied. Paste it into a spreadsheet.' : 'Copying is blocked by this browser.'; draw(); };
    const fall = () => { const t = doc.createElement('textarea'); t.value = text; doc.body.appendChild(t); t.select(); let ok = false; try { ok = doc.execCommand('copy'); } catch (e) { /* not allowed */ } t.remove(); say(ok); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => say(true), fall); else fall();
  }

  /* ---------- page ---------- */
  const median = a => { const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const result = r => '<b>' + r.s.toFixed(1) + ' s</b>, ' + r.touches + ' touches for 14 digits, ' + r.wrong + ' wrong, ' + r.twice + ' double, ' + r.missed + ' missed';
  const table = (head, rows) => '<div class="sheetwrap" style="flex:none"><table><thead><tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  function draw() {
    if (s.run) {
      const r = s.run; let n = 0;
      const target = r.sets.map(([l, d]) => { const from = n; n += d.length; const now = r.i >= from && r.i < n; return '<div class="' + (now ? 'now' : '') + '"><small>' + l + '</small><b>' + d.split('').map((c, i) => (l === 'Temperature' && i === 2 ? '.' : '') + (from + i < r.i ? '<i>' + c + '</i>' : from + i === r.i ? '<u>' + c + '</u>' : c)).join('') + '</b></div>'; }).join('');
      const pad = s.pad === 'app' ? '<div class="keys">' + '123456789'.split('').map(k => '<button type="button" class="key" data-k="' + k + '">' + k + '</button>').join('') + '<span></span><button type="button" class="key" data-k="0">0</button><span></span></div>' : '<div class="plain">' + '123456789'.split('').map(k => '<button type="button" data-k="' + k + '">' + k + '</button>').join('') + '<span></span><button type="button" data-k="0">0</button></div>';
      if (page.dataset.run !== s.pad) { page.dataset.run = s.pad; page.innerHTML = '<div class="run"><section><h1>Type the numbers</h1><p class="dim" style="margin-top:6px">' + esc(s.who) + ', ' + COND[s.cond].toLowerCase() + ', keypad ' + PAD[s.pad] + '. The clock starts with your first touch. After a wrong digit just type the right one.</p><div class="target" id="target"></div><div class="row" style="margin-top:18px">' + btn('Stop, do not count', 'stop', { cls: 'quiet' }) + '</div></section><section class="padbox" aria-label="Keypad">' + pad + '</section></div>'; }
      doc.getElementById('target').innerHTML = target; return;              // the keypad itself is never redrawn while somebody types
    }
    delete page.dataset.run;
    const groups = []; Object.keys(COND).forEach(c => Object.keys(PAD).forEach(p => { const l = s.runs.filter(r => r.cond === c && r.pad === p); if (l.length) groups.push([COND[c], PAD[p], l.length, median(l.map(r => r.s)).toFixed(1) + ' s', Math.round(1400 * l.length / l.reduce((a, r) => a + r.touches, 0)) + ' %', l.reduce((a, r) => a + r.wrong, 0), l.reduce((a, r) => a + r.twice, 0), l.reduce((a, r) => a + r.missed, 0)]); }));
    page.innerHTML = '<h1>Touch test with gloves</h1><p class="dim" style="margin-top:6px">Fourteen digits, as many as one bed needs. Do it with a bare hand, with gloves, and with gloves and sanitizer gel, on both keypads. Let every second person start with the other keypad, otherwise practice favours the later one.</p>' +
      '<section class="demoarea" style="margin-top:20px"><div class="setup"><label><span class="lbl">Person, a code and no name</span><input id="who" value="' + esc(s.who) + '" maxlength="12" autocomplete="off"></label><div><span class="lbl">Hand</span>' + seg(Object.entries(COND), s.cond, 'cond', { cls: 'full', label: 'Hand' }) + '</div><div><span class="lbl">Keypad</span>' + seg(Object.entries(PAD), s.pad, 'pad', { cls: 'full', label: 'Keypad' }) + '</div>' + btn('Start', 'start', { cls: 'main big' }) + '</div>' + (s.last ? '<div style="margin-top:16px">' + note(result(s.last)) + '</div>' : '') + '</section>' +
      '<section class="part"><h2>Results on this device</h2>' + (s.runs.length ? table(['Hand', 'Keypad', 'Runs', 'Median time', 'First touch counted', 'Wrong', 'Double', 'Missed'], groups) + '<h3 style="margin:22px 0 8px">Every run</h3>' + table(['Person', 'Hand', 'Keypad', 'Time', 'Touches', 'Wrong', 'Double', 'Missed'], s.runs.map(r => [esc(r.who), COND[r.cond], PAD[r.pad], r.s.toFixed(1) + ' s', r.touches, r.wrong, r.twice, r.missed])) +
        '<div class="row wrap" style="margin-top:16px">' + btn('Copy results', 'copy') + btn('Remove the last run', 'removelast', { cls: 'quiet' }) + btn(s.sure ? 'Tap again to erase all runs' : 'Erase all runs', 'erase', { cls: 'quiet' }) + '<span class="dim small" role="status">' + s.msg + '</span></div>' : '<div class="blank">Nobody has been tested on this device yet.</div>') +
      '<p class="dim small" style="margin-top:18px">Missed: the glass was touched but no digit came. Double: one press gave the digit twice. First touch counted: 14 needed digits divided by all touches. Times are for typing only, without reading a monitor, so they are not the time for one bed.</p></section>';
  }
  draw();
})();
