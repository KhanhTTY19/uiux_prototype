/* 08 Alerts, 09 Observation, 10 History, 11 Correction request, and the approval that belongs to it. */
(function (root) {
  'use strict';
  const PC = root.PC, U = PC.ui, { ico, st, btn, seg, note, kv, dots, value, bp } = U, { hm, span, H } = PC.t, esc = PC.esc, F = PC.F, C = PC.cfg, SC = PC.screens, src = PC.src;

  /* ---------- words for a correction, used on five screens ---------- */
  PC.fixVal = (S, c, v) => c.field === 'at' ? hm(v) : c.field === 'patient' ? (S.patients[v] ? 'Bed ' + S.patients[v].bed + ', ' + S.patients[v].name : v) : PC.show(c.field, v);
  PC.fixName = c => c.field === 'at' ? 'Time' : c.field === 'patient' ? 'Patient' : F[c.field].label;
  PC.fixText = (S, c) => PC.fixName(c) + ' ' + esc(PC.fixVal(S, c, c.from)) + ' to <b>' + esc(PC.fixVal(S, c, c.to)) + '</b>';
  PC.fixState = c => c.local ? st('pending') : c.status === 'waiting' ? st('waiting', 'Waiting') : c.status === 'approved' ? st('amend', 'Approved ' + hm(c.decidedAt)) : st('unknown', 'Declined ' + hm(c.decidedAt));

  /* ================= 08 Alerts ================= */
  const alertState = a => a.state === 'fixed' ? st('amend', 'Corrected to ' + PC.show(a.key, a.e.values[a.key])) : a.state === 'repeat' ? st('repeat', 'Repeat ' + hm(a.rep.at) + ': ' + PC.show(a.key, a.rep.values[a.key])) : a.state === 'asked' ? st('waiting', 'Correction requested') : a.state === 'later' ? st('next', 'Next ' + hm(a.later.at) + ': ' + PC.show(a.key, a.later.values[a.key])) : st('flag', 'No repeat yet');
  SC.alerts = {
    html(c) {
      const seen = c.S.seen[c.u.id] || [], all = c.v.alerts, isNew = a => !seen.includes(a.e.id), P = c.S.patients;
      const sets = { all, open: all.filter(a => a.state === 'open'), new: all.filter(isNew) }, f = sets[c.mem.alertf] ? c.mem.alertf : 'all';
      return '<div class="title"><h1 tabindex="-1">Flagged readings</h1><span class="sub">' + (c.v.live ? C.limitsNote : 'Shared data as of ' + hm(c.v.t.lastContact)) + '</span><div class="right">' + seg([['all', 'All (' + all.length + ')'], ['open', 'Open (' + sets.open.length + ')'], ['new', 'New (' + sets.new.length + ')']], f, 'alertf', { label: 'Show' }) + '</div></div>' +
        (sets[f].length ? '<table class="flags"><thead><tr><th>Bed</th><th>Reading</th><th>Measured</th><th>Source</th><th>By</th><th>Status</th><th></th></tr></thead><tbody>' + sets[f].map(a =>
          '<tr data-k="al-' + a.id + '"' + U.tap + ' data-act="go" data-to="obs/' + a.e.id + '?k=' + a.key + '"><td class="nowrap"><b>Bed ' + P[a.e.pid].bed + '</b>' + (isNew(a) ? '<span class="newtag">New</span>' : '') + '<br><span class="dim small">' + esc(P[a.e.pid].name) + '</span></td>' +
          '<td class="nowrap"><span class="' + (a.state === 'fixed' ? 'dim struck' : 'flagged') + '" style="font-size:19px">' + PC.shortName(a.key) + ' ' + PC.show(a.key, a.state === 'fixed' ? a.e.o.values[a.key] : a.value) + '</span> <span class="unit">' + F[a.key].unit + '</span><br><span class="dim small">' + PC.limitText(a.key, a.side).toLowerCase() + '</span></td>' +
          '<td>' + hm(a.e.at) + '<br><span class="dim small">' + span(c.now - a.e.at) + ' ago</span></td><td>' + src(a.e.o) + '</td><td>' + esc(PC.who(a.e.by)) + '</td><td>' + alertState(a) + (a.e.local ? ' ' + st('pending') : '') + '</td><td class="end">' + btn('Open', 'go', { cls: 'mini', d: { to: 'obs/' + a.e.id + '?k=' + a.key } }) + '</td></tr>').join('') + '</tbody></table>'
          : '<div class="blank">Nothing in this list.</div>');
    }
  };

  /* ================= 09 Observation ================= */
  SC.obs = {
    html(c) {
      const e0 = c.v.byId[c.a[0]]; if (!e0) return PC.gonePage();
      const e = e0.repeatOf && c.v.byId[e0.repeatOf] ? c.v.byId[e0.repeatOf] : e0, k = c.q.k || (e0.repeatOf && Object.keys(e0.values)[0]) || (e.flags[0] && e.flags[0].key) || Object.keys(e.o.values).find(x => PC.flagSide(x, e.o.values[x])) || 'hr';
      const p = c.S.patients[e.pid], reps = c.v.repeatsOf(e.id, k), rep = reps[reps.length - 1], nurse = c.u.role === 'nurse', open = c.v.live || !e.local;
      const fix = e.fixes.find(x => x.field === k), ask = e.asks[0], was = PC.flagSide(k, e.o.values[k]);
      const top = (title, label) => '<div class="cardhead"><h2>' + title + '</h2>' + (label || '') + '</div>', hero = v => '<div class="hero">' + PC.show(k, v) + '<span class="unit">' + F[k].unit + ' ' + F[k].label + '</span></div>';
      const facts = q => {
        const rest = PC.KEYS.filter(x => x !== k && q.values[x] != null).map(x => '<span class="nowrap">' + PC.shortName(x) + ' ' + value(q, x) + '</span>').join(', ');
        return kv([['Measured', '<b>' + hm(q.at) + '</b>, ' + src(q.o).toLowerCase() + (q.at !== q.o.at ? ' <span class="dim">(typed as ' + hm(q.o.at) + ')</span>' : '')], ['Entered by', esc(PC.who(q.by)) + ', ' + hm(q.o.submittedAt)], ['Status', q.local ? st('pending', 'Only on ' + c.t.label) : st('shared', 'Shared ' + hm(q.o.sharedAt))], q.o.note && ['Note', esc(q.o.note)], rest && ['Other values', rest]]);
      };
      let mid = '', right, again = '';
      const measure = (label, cls) => nurse && !p.discharged && !e.gone ? btn(label, 'go', { cls, ico: 'repeat', d: { to: 'bed/' + p.id + '?do=repeat:' + e.id + ':' + k } }) : '';
      if (rep) {
        mid = ico('arrow') + 'repeat'; right = '<section class="card linked">' + top('Repeat, ' + rep.id, st('repeat', span(rep.at - e.at) + ' later')) + hero(rep.values[k]) + facts(rep) + '</section>'; again = measure('Measure again', '');
      } else if (fix) {
        mid = ico('arrow') + 'corrected'; right = '<section class="card">' + top('Corrected value', st('amend')) + hero(fix.to) + kv([['Requested by', esc(PC.who(fix.by)) + ', ' + hm(fix.at)], ['Reason', esc(fix.reason)], ['Approved by', esc(PC.who(fix.decidedBy)) + ', ' + hm(fix.decidedAt)]]) + '<p class="dim small">Charts and the ward sheet use ' + PC.show(k, fix.to) + '. The original stays here.</p></section>';
      } else if (ask) {
        mid = ico('arrow') + 'requested'; right = '<section class="card">' + top('Correction requested', ask.local ? st('pending') : st('waiting')) + '<p style="font-size:20px;margin:12px 0">' + PC.fixText(c.S, ask) + '</p>' + kv([['Requested by', esc(PC.who(ask.by)) + ', ' + hm(ask.at)], ['Reason', esc(ask.reason)]]) + '<p class="dim small">The value changes only after the head nurse approves.</p></section>';
      } else {
        right = '<section class="card stack"><h2>' + (was ? 'No repeat yet' : 'No repeat linked') + '</h2><p class="dim">' + (was ? 'The tablet cannot tell a wrong reading from a real change. Look at the patient first.' : 'This value is inside the demo limits.') + '</p></section>'; again = measure('Measure ' + F[k].label + ' again', was ? 'main' : '');
      }
      return PC.patientHead(c, p) + (e.gone ? note('<b>Recorded on the wrong patient.</b> Moved to ' + esc(PC.fixVal(c.S, e.gone, e.gone.to)) + ' at ' + hm(e.gone.decidedAt) + '. It no longer counts for ' + esc(p.name) + '.', 'warn', 'pen') : '') +
        '<div class="pair"><section class="card">' + top('Original, ' + e.id, was ? st('flag', PC.limitText(k, was)) : '') + hero(e.o.values[k]) + facts(e) + '</section><div class="mid">' + mid + '</div>' + right + '</div>' +
        c.v.corr.filter(x => x.oid === e.id && x.status === 'declined').map(x => note('Correction declined by ' + esc(PC.who(x.decidedBy)) + ' at ' + hm(x.decidedAt) + ': ' + PC.fixText(c.S, x) + (x.reply ? '. ' + esc(x.reply) + '.' : ''))).join('') +
        '<div class="foot">' + (nurse && !ask && !e.gone && open && !e.local ? btn('Request a correction', 'go', { ico: 'pen', d: { to: 'correct/' + e.id + '?k=' + k } }) : '') +
        '<span class="push"></span>' + btn('Open ' + F[k].label + ' trend', 'trend', { d: { id: p.id, plot: k === 'sbp' || k === 'dbp' ? 'bp' : k, oid: e.id } }) + again + '</div>';
    }
  };

  /* ================= 10 History ================= */
  // Columns of the bed sheet: every reading in the period, plus every round that has none.
  PC.sheetColumns = function (v, p, from, to) {
    const cols = v.byPid[p.id].filter(e => e.at >= from && e.at <= to).map(e => ({ t: e.at, e }));
    for (let r = Math.ceil(from / H) * H; r <= Math.min(to, v.now); r += H) { const s = PC.roundState(v, p.id, r); if (['missing', 'due', 'unknown'].includes(s.key) || (s.key === 'pending' && !s.here)) cols.push({ t: r, gap: s }); }
    return cols.sort((a, b) => a.t - b.t);
  };
  // Only whole columns are ever visible: half of 13:07 or 118 at the edge could be read as another number.
  let shownFor = '';
  const wholeColumns = function (w, what) {
    if (!w) return;
    const lead = 150, n = Math.max(1, Math.floor((w.clientWidth - lead) / 72)), col = Math.floor((w.clientWidth - lead) / n), s = document.documentElement.style;
    s.setProperty('--col', col + 'px'); s.setProperty('--lead', w.clientWidth - n * col + 'px');
    if (shownFor !== what || !w.dataset.done) { shownFor = what; w.dataset.done = 1; w.scrollLeft = 1e5; }        // the newest reading first
    w.onscroll = () => w.classList.toggle('more', w.scrollLeft > 2); w.onscroll();
  };
  const bedTable = function (c, p, hours, pick) {
    const cols = PC.sheetColumns(c.v, p, c.now - hours * H, c.now);
    const row = (label, f, first) => '<tr><td><span class="rowbtn">' + label + '</span></td>' + cols.map(x => x.gap ? (first ? '<td class="no small" rowspan="7">' + { due: 'Due now', pending: 'Pending', missing: 'No record', unknown: 'Unknown' }[x.gap.key] + '</td>' : '') : '<td' + (pick === x.e.id ? ' style="background:var(--primary-soft)"' : '') + '><button type="button" class="cell" data-act="go" data-to="obs/' + x.e.id + '"><span class="nowrap">' + f(x.e) + '</span></button></td>').join('') + '</tr>';
    return '<div class="sheetwrap steps-x" style="flex:0 1 auto"><table class="sheet wide"><thead><tr><th>Measured</th>' + cols.map(x => '<th>' + hm(x.t) + '</th>').join('') + '</tr></thead><tbody>' +
      row('BP <span class="unit">mmHg</span>', bp, true) + ['hr', 'rr', 'spo2', 'temp'].map(k => row(F[k].label + ' <span class="unit">' + F[k].unit + '</span>', e => value(e, k))).join('') + row('Source', e => '<span class="dim">' + src(e.o) + '</span>') + row('By', e => '<span class="dim">' + esc(PC.who(e.by)) + (e.local ? ' ' + ico('pend') : '') + '</span>') + '</tbody></table></div>';
  };
  SC.history = {
    html(c) {
      const p = c.S.patients[c.a[0]]; if (!p) return PC.gonePage();
      const h = c.mem.hist = c.mem.hist || { plot: 'all', h: 12, view: 'chart' }, v = c.v, from = c.now - h.h * H, all = v.byPid[p.id].filter(e => e.at >= from), last = PC.lastOf(v, p.id);
      const keys = h.plot === 'all' ? PC.KEYS : PC.PLOTS[h.plot].keys, list = all.filter(e => keys.some(k => e.values[k] != null));
      const pick = list.find(e => e.id === c.mem.pick) || list[list.length - 1] || null, i = list.indexOf(pick), silent = last && c.now - last.at > (p.every || 1) * H + C.round.grace;
      let side;
      if (!pick) side = '<div class="blank">No reading in the last ' + h.h + ' hours.</div>';
      else if (h.plot === 'all') {
        const step = (q, label, icon) => '<button type="button" class="btn mini" data-act="pick" data-id="' + (q || pick).id + '" aria-label="' + label + '"' + (q ? '' : ' disabled') + '>' + ico(icon) + '</button>';
        side = '<div class="card stack"><div class="row">' + step(list[i - 1], 'Earlier reading', 'back') + '<div class="grow" style="text-align:center"><b style="font-size:21px">' + hm(pick.at) + '</b><br><span class="dim small">' + dots(esc(PC.who(pick.by)), src(pick.o).toLowerCase()) + '</span></div>' + step(list[i + 1], 'Later reading', 'next') + '</div>' +
          kv([['BP', bp(pick) + ' <span class="unit">mmHg</span>']].concat(['hr', 'rr', 'spo2', 'temp'].map(k => [F[k].label, value(pick, k, { unit: 1 })])).concat([pick.o.note && ['Note', esc(pick.o.note)]])) + (pick.local ? '<div>' + st('pending', 'Only on ' + c.t.label) + '</div>' : '') + btn('Open this reading', 'go', { cls: 'full', d: { to: 'obs/' + pick.id } }) + '</div>';
      } else {
        const rows = PC.sheetColumns(v, p, from, c.now).filter(x => x.gap || keys.some(k => x.e.values[k] != null)).reverse();
        side = '<table><thead><tr><th>Time</th><th>' + PC.PLOTS[h.plot].label + '</th><th>Source</th><th>By</th></tr></thead><tbody>' + rows.map(x => x.gap ? '<tr class="dim"><td>' + hm(x.t) + '</td><td colspan="3">' + ({ due: 'due now', missing: 'no record', unknown: 'unknown', pending: 'pending sync' }[x.gap.key]) + '</td></tr>'
          : '<tr class="' + (pick === x.e ? 'pick' : '') + '"' + U.row + ' data-act="pick" data-id="' + x.e.id + '" data-k="h-' + x.e.id + '"><td>' + hm(x.t) + '</td><td class="nowrap">' + (h.plot === 'bp' ? bp(x.e) : value(x.e, keys[0])) + '</td><td>' + src(x.e.o) + '</td><td>' + esc(PC.who(x.e.by)) + '</td></tr>').join('') + '</tbody></table>' + btn('Open ' + hm(pick.at) + ' reading', 'go', { cls: 'full', d: { to: 'obs/' + pick.id } });
      }
      return PC.patientHead(c, p, (silent ? st('unknown', 'Nothing since ' + hm(last.at)) : '') + '<span class="dim small">' + (last ? 'Shared data up to ' + hm(v.live ? c.now : c.t.lastContact) : 'No reading yet') + '</span>' + (c.u.role === 'physician' ? '' : btn('Export', 'expone', { cls: 'mini', d: { bed: p.bed } }))) +
        '<div class="row wrap" style="justify-content:space-between">' + (h.view === 'chart' ? seg([['all', 'All']].concat(Object.entries(PC.PLOTS).map(([k, x]) => [k, x.label])), h.plot, 'plot', { label: 'Vital sign' }) : '<h2>Every reading and every gap</h2>') + '<div class="row">' + seg([3, 6, 12, 24].map(x => [x, x + ' h']), h.h, 'hours', { label: 'Period' }) + seg([['chart', 'Chart'], ['table', 'Table']], h.view, 'hview', { label: 'View' }) + '</div></div>' +
        (h.view === 'table' ? bedTable(c, p, h.h, c.mem.pick) : '<div class="hist"><div class="chartbox" data-k="chart" data-keep id="chart"></div><div class="side" data-k="side-' + h.plot + '">' + side + '</div></div>');
    },
    after(c) {
      const el = document.getElementById('chart'), p = c.S.patients[c.a[0]], h = c.mem.hist; if (!p) return;
      if (el) PC.chart(el, c.v, p, h.plot === 'all' ? Object.keys(PC.PLOTS) : [h.plot], h.h, c.mem.pick);
      if (h.view === 'table') wholeColumns(document.querySelector('.steps-x'), 'hist-' + p.id + h.h);
    }
  };

  /* ================= 11 Correction request ================= */
  // The reason decides what the form asks for: a value, a time or a patient.
  const WHY = { slip: 'Typing slip', time: 'Wrong time', patient: 'Wrong patient', other: 'Other' };
  SC.correct = {
    enter(c) { const e = c.v.byId[c.a[0]]; if (!e) return; const k = c.q.k && e.values[c.q.k] != null ? c.q.k : Object.keys(e.values)[0]; c.mem.fix = { oid: e.id, why: 'slip', field: k, raw: '', at: e.at, to: '' }; },
    html(c) {
      const e = c.v.byId[c.a[0]]; if (!e) return PC.gonePage(); if (!c.mem.fix || c.mem.fix.oid !== e.id) SC.correct.enter(c);
      const x = c.mem.fix;
      const p = c.S.patients[e.pid], k = x.field, typing = ['slip', 'other'].includes(x.why), v = PC.entry.value(k, x.raw), ok = PC.fixReady(e, x), unit = '<span class="unit">' + F[k].unit + '</span>';
      const box = (a, b, words) => '<div class="fromto"><div><span class="lbl">Recorded</span><div class="cellbox' + (words ? ' words' : '') + '">' + a + '</div></div>' + ico('arrow') + '<div><span class="lbl">Proposed</span><div class="cellbox new' + (words ? ' words' : '') + '">' + b + '</div></div></div>';
      const body = typing ? box('<span>' + PC.show(k, e.values[k]) + '</span>' + unit, '<span class="row" style="gap:3px">' + PC.entry.text(k, x.raw) + '<i class="caret"></i></span>' + unit) +
          '<p class="dim small">' + (PC.entry.state(k, x.raw) === 'bad' ? '<b style="color:var(--due)">' + F[k].label + ' must be ' + F[k].min + ' to ' + F[k].max + '.</b>' : PC.swapped(v, e.values[k]) ? 'Same digits in another order.' : 'Type the right ' + F[k].label + ', or tap another value on the left.') + '</p>'
        : x.why === 'time' ? box(hm(e.at), hm(x.at)) + '<div><span class="lbl">Real time of measurement</span><div class="step">' + [-10, -1].map(n => '<button type="button" data-act="fixtime" data-v="' + n + '" aria-label="' + -n + ' minutes earlier">−' + -n + '</button>').join('') + '<output>' + hm(x.at) + '</output>' + [1, 10].map(n => '<button type="button" data-act="fixtime" data-v="' + n + '" aria-label="' + n + ' minutes later">+' + n + '</button>').join('') + '</div></div>'
        : '<div><span class="lbl">Who was measured?</span><div class="choice">' + PC.bedList(c.S).filter(q => q.id !== p.id && !q.discharged).map(q => btn('<b>Bed ' + q.bed + '</b><br><span class="small">' + esc(q.name) + '</span>', 'fixto', { on: x.to === q.id, cls: 'left' + (x.to === q.id ? ' sel' : ''), d: { v: q.id } })).join('') + '</div></div><p class="dim small aside">After approval the reading moves to the right patient. Both records stay linked.</p>';
      return PC.patientHead(c, p) + '<div class="cor' + (typing ? '' : ' wide') + '"><section class="card" style="gap:4px"><h2>Original, ' + e.id + '</h2><p class="dim small" style="margin-bottom:6px">' + dots(hm(e.at), src(e.o).toLowerCase(), esc(PC.who(e.by))) + '</p>' +
        Object.keys(e.values).map(q => '<button type="button" class="pickrow" data-act="fixfield" data-v="' + q + '" aria-pressed="' + (typing && q === k) + '"><span>' + F[q].label + '</span><b>' + PC.show(q, e.values[q]) + '</b></button>').join('') + '</section>' +
        '<section class="card"><h2>Request a correction</h2><div><span class="lbl">Reason</span>' + seg(Object.entries(WHY), x.why, 'fixwhy', { cls: 'full', label: 'Reason' }) + '</div>' + body +
        '<div class="foot">' + btn('Cancel', 'go', { d: { to: 'obs/' + e.id + (c.q.k ? '?k=' + c.q.k : '') } }) + btn('Send request', 'fixsend', { cls: 'push' + (ok === true ? ' main' : ''), off: ok === true ? '' : ok }) + '</div></section>' + (typing ? '<section class="pad" aria-label="Keypad">' + PC.numpad + '</section>' : '') + '</div>' +
        '<div class="flow">' + st('draft', '1 Request') + ico('arrow') + st('waiting', '2 Head nurse decides') + ico('arrow') + st('amend', '3 Approved or declined') + '<span>The original is always kept.</span></div>';
    }
  };
  PC.fixReady = function (e, x) {
    if (x.why === 'time') return x.at !== e.at || 'Set the real time first.';
    if (x.why === 'patient') return x.to ? true : 'Choose the patient who was measured.';
    if (PC.entry.state(x.field, x.raw) !== 'ok') return 'Type the right value first.';
    return PC.entry.value(x.field, x.raw) !== e.values[x.field] || 'The new value is the same as the recorded one.';
  };
  PC.fixWhy = x => WHY[x.why];

  /* ================= Approval by the head nurse (second half of 11) ================= */
  const NO = ['Same as the paper chart', 'Please measure again instead', 'More detail needed'];
  SC.approvals = {
    html(c) {
      const S = c.S, all = c.v.corr.slice().sort((a, b) => (a.status !== 'waiting') - (b.status !== 'waiting') || b.at - a.at), held = Object.values(S.held || {}).filter(h => !h.done), id = c.a[0] || (held[0] && held[0].id) || (all[0] && all[0].id);
      const x = all.find(q => q.id === id), h = (S.held || {})[id], n = all.filter(q => q.status === 'waiting').length + held.length;
      const item = (i, a, b, s) => '<tr class="' + (i === id ? 'pick' : '') + '"' + U.row + ' data-act="go" data-to="approvals/' + i + '" data-k="ap-' + i + '"><td>' + a + '<br><span class="dim small">' + b + '</span></td><td class="end">' + s + '</td></tr>';
      let body = '<div class="blank">Nothing to decide.</div>';
      if (h) {
        const q = h.data, p = S.patients[q.pid];
        body = '<section class="card stack"><h2>Held reading ' + h.id + '</h2><p>' + esc(h.why) + '</p>' + kv([['Patient', 'Bed ' + q.bed + ', ' + esc(p.name)], ['Measured', hm(q.at) + ', ' + esc(PC.who(q.by))], ['Values', PC.KEYS.filter(k => q.values[k] != null).map(k => '<span class="nowrap">' + PC.shortName(k) + ' <b>' + PC.show(k, q.values[k]) + '</b></span>').join(', ')]]) +
          (h.done ? note('You ' + (h.done === 'accepted' ? 'kept' : 'returned') + ' this reading at ' + hm(h.doneAt) + '.') : '<div class="foot">' + btn('Return to ' + esc(PC.who(q.by)), 'heldno', { cls: 'big', d: { id: h.id } }) + btn('Keep in the record', 'heldyes', { cls: 'main big push', d: { id: h.id } }) + '</div>') + '</section>';
      } else if (x) {
        const e = c.v.byId[x.oid], p = S.patients[x.pid], own = x.by === c.u.id, words = x.field === 'patient' ? ' words' : '';
        const near = e && c.v.byPid[p.id].filter(q => q.id !== e.id && q.values[x.field] != null && Math.abs(q.at - e.at) < 3 * H);
        body = '<section class="card stack"><div class="cardhead"><h2>Bed ' + p.bed + ', ' + esc(p.name) + '</h2>' + PC.fixState(x) + '</div>' +
          '<div class="fromto"><div><span class="lbl">' + PC.fixName(x) + ', recorded</span><div class="cellbox' + words + '">' + esc(PC.fixVal(S, x, x.from)) + '</div></div>' + ico('arrow') + '<div><span class="lbl">Proposed</span><div class="cellbox new' + words + '">' + esc(PC.fixVal(S, x, x.to)) + '</div></div></div>' +
          kv([['Record', x.oid + (e ? ', measured ' + hm(e.o.at) + ' by ' + esc(PC.who(e.by)) : '')], ['Requested by', esc(PC.who(x.by)) + ', ' + hm(x.at)], ['Reason', esc(x.reason)], near && near.length && ['Nearby values', near.slice(-4).map(q => '<span class="nowrap">' + hm(q.at) + ' <b>' + PC.show(x.field, q.values[x.field]) + '</b></span>').join(', ')], x.reply && ['Reply', esc(x.reply)], x.copy && ['Copied to', x.copy]]) +
          (x.status !== 'waiting' ? note('Decided by ' + esc(PC.who(x.decidedBy)) + ' at ' + hm(x.decidedAt) + '. The original value stays in the record.') : !c.v.live ? note('Deciding needs a connection to the ward system.', 'warn', 'nowifi') : own ? note('Someone else has to decide on your own request.', 'warn') :
            c.mem.declining === x.id ? '<div class="stack tight"><h3>Why do you decline?</h3>' + NO.map(q => btn(q, 'decline', { cls: 'left', d: { id: x.id, v: q } })).join('') + btn('Cancel', 'declineask', { cls: 'quiet', d: { id: '' } }) + '</div>'
              : '<div class="foot">' + btn('Decline', 'declineask', { cls: 'big', d: { id: x.id } }) + btn('Approve ' + esc(x.field === 'patient' ? 'the move' : PC.fixVal(S, x, x.to)), 'approve', { cls: 'main big push', d: { id: x.id } }) + '</div>') + '</section>';
      }
      return '<div class="title"><h1 tabindex="-1">Corrections</h1><span class="sub">' + (n ? PC.plural(n, 'item') + ' to decide' : 'Nothing waiting') + '</span></div><div class="cols listbody"><div>' + (all.length || held.length ? '<table><tbody>' +
        held.map(q => item(q.id, '<b>Bed ' + q.data.bed + '</b> Held reading', 'Admission closed before sync', st('waiting', 'To decide'))).join('') + all.map(q => item(q.id, '<b>Bed ' + S.patients[q.pid].bed + '</b> &nbsp;' + PC.fixText(S, q), dots(esc(PC.who(q.by)), hm(q.at), esc(q.reason)), q.status === 'waiting' ? st('waiting', 'To decide') : PC.fixState(q))).join('') + '</tbody></table>' : '<div class="blank">No request this shift.</div>') + '</div>' + body + '</div>';
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
