/* 12 Ward review, 13 Export for paper, 14 Sync diagnostics. */
(function (root) {
  'use strict';
  const PC = root.PC, U = PC.ui, { ico, st, btn, seg, note, kv, dots, value, bp } = U, { hm, dmy, span } = PC.t, esc = PC.esc, F = PC.F, C = PC.cfg, SC = PC.screens;
  const GAPS = ['missing', 'incomplete', 'due', 'pending', 'unknown'];
  const vals = (s, k) => PC.roundVals(s, k === 'bp' ? ['sbp', 'dbp'] : [k]).map(e => '<span class="nowrap">' + (k === 'bp' ? bp(e) : value(e, k)) + '</span>').join(' ') || (s.main.some(e => e.o.no[k === 'bp' ? 'sbp' : k]) ? '<span class="dim">not obt.</span>' : '<span class="dim">–</span>');
  const roundsNow = c => PC.shiftRounds(c.now).filter(r => r - C.round.early <= c.now);

  /* ================= 12 Ward review ================= */
  // The current round as twelve cards, the whole shift as one sheet. Both open the same detail panel on the right.
  SC.sheet = {
    html(c) {
      const m = c.mem.sheet = c.mem.sheet || { scope: 'shift', lens: 'done', sel: null }, v = c.v, beds = PC.bedList(c.S), rounds = roundsNow(c), cur = rounds[rounds.length - 1], R = {};
      beds.forEach(p => { R[p.id] = {}; rounds.forEach(r => { R[p.id][r] = PC.roundState(v, p.id, r); }); });
      const gaps = []; rounds.slice().reverse().forEach(r => beds.forEach(p => { const s = R[p.id][r]; if (GAPS.includes(s.key) && !(s.key === 'unknown' && !p.every)) gaps.push({ p, r, s }); }));
      const count = {}; beds.forEach(p => { const k = R[p.id][cur].key; count[k] = (count[k] || 0) + 1; });
      const one = m.scope === 'round', sel = one ? (m.sel && m.sel.r === cur ? m.sel : { pid: ((gaps[0] && gaps[0].r === cur ? gaps[0].p : null) || beds[0]).id, r: cur }) : m.sel;
      const on = (p, r) => sel && sel.pid === p.id && sel.r === r;

      /* detail on demand */
      let side;
      if (sel && R[sel.pid] && R[sel.pid][sel.r]) {
        const p = c.S.patients[sel.pid], s = R[p.id][sel.r], e = PC.roundMain(s), prev = v.byPid[p.id].filter(q => q.at < sel.r - C.round.early && q.kind !== 'repeat').pop();
        const ask = Object.values(c.S.asks).filter(a => a.pid === p.id && a.round === sel.r).pop(), to = PC.staff[p.nurse], canAsk = ['missing', 'due', 'unknown', 'incomplete'].includes(s.key) && p.every;
        side = '<div><div class="cardhead"><h2>Bed ' + p.bed + ', ' + hm(sel.r) + '</h2>' + (one ? '' : '<button type="button" class="back close" data-act="cell" data-id="" aria-label="Close">' + ico('x') + '</button>') + '</div><p class="dim small">' + esc(p.name) + '</p></div><div>' + st(s.key) + (s.why && s.key !== 'missing' ? '<p class="dim small" style="margin-top:6px">' + esc(s.why) + '.</p>' : '') + '</div>' +
          kv(e ? [['Measured', hm(e.at) + (s.late ? ' (late)' : '') + ', ' + esc(PC.who(e.by))]].concat(['bp', 'hr', 'rr', 'spo2', 'temp'].map(k => [k === 'bp' ? 'BP' : PC.shortName(k), vals(s, k)])) : [['Expected', hm(sel.r)], ['Last record', prev ? hm(prev.at) + ', ' + esc(PC.who(prev.by)) : '–'], ['Assigned', esc(to.name)]]) +
          (ask ? note(ask.reply ? '<b>' + esc(PC.who(ask.replyBy)) + ', ' + hm(ask.replyAt) + ':</b> ' + esc(ask.reply) : 'Asked ' + esc(PC.who(ask.to)) + ' at ' + hm(ask.at) + '. No reply yet.') : '') +
          (canAsk && !ask ? to.past ? note(esc(to.name) + ' is not on this shift.') : c.v.live ? btn('Ask ' + esc(to.name), 'asknurse', { cls: 'full', d: { id: p.id, r: sel.r, to: to.id } }) : note('Asking needs a connection.', 'warn', 'nowifi') : '') +
          (e ? btn('Open this reading', 'go', { cls: 'full', d: { to: 'obs/' + e.id } }) : '') + btn('Open Bed ' + p.bed, 'go', { cls: 'full', d: { to: 'history/' + p.id } });
      } else {
        side = '<h2>To follow up</h2>' + (gaps.length ? '<div class="linelist">' + gaps.map(g => '<button type="button" data-act="cell" data-id="' + g.p.id + '" data-r="' + g.r + '"><span><b>Bed ' + g.p.bed + '</b>, ' + hm(g.r) + '</span>' + st(g.s.key, g.s.key === 'incomplete' ? g.s.have.length + ' of 6' : null) + '</button>').join('') + '</div>' : '<p class="dim">No gap in this shift.</p>') + '<p class="dim small">A time in the sheet means all six values are there. Tap it to see them.</p>';
      }

      let row, main;
      if (one) {
        row = '<div class="tally">' + ['complete', 'incomplete', 'missing', 'due', 'pending', 'unknown', 'notdue'].filter(k => count[k]).map(k => st(k, count[k] + ' ' + U.WORDS[k][1].toLowerCase())).join('') + '</div>';
        main = '<div class="beds">' + beds.map(p => {
          const s = R[p.id][cur], l = PC.lastOf(v, p.id);
          return '<button type="button" class="bed' + (on(p, cur) ? ' on' : '') + '" data-k="rb-' + p.id + '" data-act="cell" data-id="' + p.id + '" data-r="' + cur + '" aria-pressed="' + !!on(p, cur) + '"><span class="bed-top"><span class="bed-n">Bed ' + p.bed + '</span><span class="dim small">' + PC.staff[p.nurse].ini + '</span></span>' + st(s.key, s.key === 'incomplete' ? s.have.length + ' of 6' : null) + '<span class="bed-last">Last ' + (l ? hm(l.at) : '–') + '</span></button>';
        }).join('') + '</div>';
      } else {
        const L = m.lens, word = { missing: 'Missing', due: 'Due', pending: 'Pending', unknown: 'Unknown' };
        const cell = (p, r) => {
          const s = R[p.id][r], e = PC.roundMain(s); let html, cls = s.key;
          if (L === 'done' || !e) html = s.key === 'complete' ? hm(e.at) : s.key === 'incomplete' ? '<i>' + s.have.length + ' of 6</i>' : word[s.key] ? '<i>' + word[s.key] + '</i>' : '<span class="dim">–</span>';
          else { html = '<span class="vline">' + vals(s, L) + '</span>'; cls = ''; }
          return '<td><button type="button" class="cell ' + cls + (on(p, r) ? ' sel' : '') + '" data-act="cell" data-id="' + p.id + '" data-r="' + r + '" aria-label="Bed ' + p.bed + ', ' + hm(r) + ', ' + U.WORDS[s.key][1] + '">' + html + '</button></td>';
        };
        row = '<div class="row">' + seg([['done', 'Completeness'], ['bp', 'BP'], ['hr', 'HR'], ['rr', 'RR'], ['spo2', 'SpO₂'], ['temp', 'Temp']], L, 'lens', { label: 'Show in the sheet' }) + '</div>';
        main = '<div class="sheetwrap whole"><table class="sheet fix"><colgroup><col style="width:178px"></colgroup><thead><tr><th>Bed</th>' + rounds.map(r => '<th>' + hm(r) + '</th>').join('') + '</tr></thead><tbody>' + beds.map(p => '<tr data-k="sr-' + p.id + '"><td><button type="button" class="rowbtn" data-act="go" data-to="history/' + p.id + '"><b>' + p.bed + '</b>' + esc(p.name) + '</button></td>' + (rounds.every(r => R[p.id][r].key === 'unknown') ? '<td colspan="' + rounds.length + '"><button type="button" class="cell whole' + (on(p, cur) ? ' sel' : '') + '" data-act="cell" data-id="' + p.id + '" data-r="' + cur + '">' + ico('q') + 'Unknown: ' + esc(R[p.id][cur].why.toLowerCase()) + '</button></td>' : rounds.map(r => cell(p, r)).join('')) + '</tr>').join('') + '</tbody></table></div>';
      }
      const counted = beds.filter(p => !['notdue', 'later'].includes(R[p.id][cur].key)).length;
      return '<div class="title"><h1 tabindex="-1">Ward review</h1><span class="sub">' + dots(hm(cur) + ' round, ' + (count.complete || 0) + ' of ' + counted + ' complete', v.live ? '' : 'shared data as of ' + hm(c.t.lastContact)) + '</span><div class="right row">' + seg([['round', hm(cur) + ' round'], ['shift', 'Whole shift']], m.scope, 'scope', { label: 'Period' }) + btn('Prepare export', 'go', { cls: 'main', d: { to: 'export' } }) + '</div></div>' +
        row + '<div class="sheetcols">' + main + '<aside class="card stack">' + side + '</aside></div>';
    }
  };

  /* ================= 13 Export ================= */
  const ptext = (e, k) => { const v = e.values[k]; if (v == null) return e.o.no[k] ? 'n/o' : ''; const fix = e.fixes.find(q => q.field === k); return PC.show(k, v) + (e.flags.some(f => f.key === k) ? ' !' : '') + (fix ? ' *' : ''); };
  const pbp = e => e.values.sbp == null && e.values.dbp == null ? (e.o.no.sbp ? 'n/o' : '') : (ptext(e, 'sbp') || '–') + ' / ' + (ptext(e, 'dbp') || '–');
  SC.export = {
    html(c) {
      const m = c.mem.exp = c.mem.exp || { who: 'all', period: 'round', bed: '05' }, v = c.v, beds = PC.bedList(c.S), rounds = roundsNow(c), cur = rounds[rounds.length - 1];
      const chosen = m.who === 'all' ? beds : beds.filter(p => p.bed === m.bed), use = m.period === 'round' ? [cur] : rounds;
      let gaps = 0, pend = 0; const fixes = [];
      chosen.forEach(p => use.forEach(r => { const s = PC.roundState(v, p.id, r); if (['missing', 'due', 'incomplete'].includes(s.key)) gaps++; if (s.key === 'pending') pend++; s.list.forEach(e => e.fixes.forEach(f => fixes.push([p, e, f]))); }));
      const cells = e => '<td>' + pbp(e) + '</td>' + ['hr', 'rr', 'spo2', 'temp'].map(k => '<td>' + ptext(e, k) + '</td>').join('');
      let body;
      if (m.period === 'round') {
        body = '<table><thead><tr><th>Bed, patient</th><th>ID</th><th>Time</th><th>BP mmHg</th><th>HR bpm</th><th>RR /min</th><th>SpO₂ %</th><th>Temp °C</th><th>By</th></tr></thead><tbody>' + chosen.map(p => {
          const s = PC.roundState(v, p.id, cur), a = '<td>' + p.bed + ' &nbsp;' + esc(p.name) + '</td><td style="white-space:nowrap">' + p.id + '</td>';
          return s.list.length ? s.list.map(e => '<tr>' + a + '<td style="white-space:nowrap">' + hm(e.at) + (e.kind === 'repeat' ? ' R' : '') + '</td>' + cells(e) + '<td>' + esc(PC.who(e.by)) + (e.local ? ', not shared' : '') + '</td></tr>').join('') : '<tr>' + a + '<td colspan="7">' + ({ due: 'not recorded yet', missing: 'NOT RECORDED', pending: 'waiting on another tablet, not shared', unknown: 'unknown', notdue: 'not due this round', later: '' }[s.key]) + '</td></tr>';
        }).join('') + '</tbody></table>';
      } else {
        body = chosen.map(p => {
          const cols = []; rounds.forEach(r => { const s = PC.roundState(v, p.id, r); if (s.list.length) s.list.forEach(e => cols.push({ t: e.at, e })); else if (s.key !== 'later' && s.key !== 'notdue') cols.push({ t: r, s }); });
          const row = (l, f) => '<tr><td>' + l + '</td>' + cols.map(x => '<td>' + (x.e ? f(x.e) : l === 'BP mmHg' ? ({ missing: 'NOT REC.', due: 'due', pending: 'pending', unknown: 'unknown' }[x.s.key]) : '') + '</td>').join('') + '</tr>';
          return '<div class="sheetblock"><h2>Bed ' + p.bed + ' &nbsp; ' + esc(p.name) + ' &nbsp; ' + p.id + ' &nbsp; ' + p.enc + ' &nbsp; born ' + p.dob + '</h2>' + (cols.length ? '<table><thead><tr><th style="width:92px">Time</th>' + cols.map(x => '<th>' + hm(x.t) + (x.e && x.e.kind === 'repeat' ? ' R' : '') + '</th>').join('') + '</tr></thead><tbody>' + row('BP mmHg', pbp) + [['HR bpm', 'hr'], ['RR /min', 'rr'], ['SpO₂ %', 'spo2'], ['Temp °C', 'temp']].map(([l, k]) => row(l, e => ptext(e, k))).join('') + row('By', e => esc(PC.who(e.by))) + '</tbody></table>' : '<p>No reading this shift.</p>') + '</div>';
        }).join('');
      }
      return '<div class="title">' + U.back(c.backTo[0], c.backTo[1]) + '<h1 tabindex="-1">Export for paper</h1></div><div class="exp"><section class="exp-side"><div><span class="lbl">Patients</span>' + seg([['all', 'All 12'], ['one', 'One bed']], m.who, 'expwho', { cls: 'full', label: 'Patients' }) + '</div>' +
        (m.who === 'one' ? '<div class="bedpick">' + beds.map(p => btn(p.bed, 'expbed', { on: p.bed === m.bed, cls: p.bed === m.bed ? 'sel' : '', d: { v: p.bed } })).join('') + '</div>' : '') +
        '<div><span class="lbl">Period</span>' + seg([['round', hm(cur) + ' round'], ['shift', 'Shift']], m.period, 'expperiod', { cls: 'full', label: 'Period' }) + '</div>' +
        '<div class="tally">' + st(gaps ? 'incomplete' : 'complete', gaps ? PC.plural(gaps, 'gap') : 'No gap') + (pend ? st('pending', pend + ' not shared yet') : '') + (fixes.length ? st('amend', fixes.length + ' amended') : '') + '</div>' +
        '<p class="dim small">Draft layout. The ward has to approve the real one before use.' + (c.v.live ? '' : ' Shared data as of ' + hm(c.t.lastContact) + '.') + '</p>' + btn('Print', 'print', { cls: 'main big full', ico: 'print' }) + '</section>' +
        '<div class="paperscroll"><article class="paper"><div class="ph"><div><h1>' + C.ward + ', vital signs</h1><div>' + dmy(cur) + ', ' + (m.period === 'round' ? hm(cur) + ' round' : C.shift.label.toLowerCase()) + '</div></div><div class="end">Printed ' + (dmy(cur) === dmy(c.now) ? '' : dmy(c.now) + ', ') + hm(c.now) + ' by ' + esc(c.u.name) + ', ' + c.u.title + '<br>Tablet ' + c.t.label + ', shared data up to ' + hm(v.live ? c.now : c.t.lastContact) + '</div></div>' + body +
        '<div class="fine">! outside demo limits &nbsp; * amended &nbsp; n/o not obtained &nbsp; R repeat' + (fixes.length ? '<br>' + fixes.map(([p, e, f]) => '* Bed ' + p.bed + ', ' + hm(e.at) + ': ' + PC.fixName(f) + ' was ' + esc(PC.fixVal(c.S, f, f.from)) + ', approved by ' + esc(PC.who(f.decidedBy)) + ' ' + hm(f.decidedAt)).join('<br>') : '') + '<br>PulseCare ICU student prototype. All patients are fictional. This layout has not been approved by a hospital.</div><div class="sign"><div>Prepared by</div><div>Checked by</div><div>Time</div></div></article></div></div>';
    }
  };

  /* ================= 14 Diagnostics ================= */
  SC.diag = {
    html(c) {
      const T = Object.values(c.S.tablets), sel = c.S.tablets[c.mem.diag] || T.find(t => t.outbox.length) || c.t, log = sel.log.slice().reverse(), me = c.t;
      const blind = t => !c.v.live && t !== me;              // without contact this tablet knows nothing new about the others
      const net = t => blind(t) ? st('unknown', 'Not known') : t.net === 'online' ? st('complete', 'Online') : t.net === 'weak' ? st('incomplete', 'Weak') : t === me ? st('incomplete', 'No Wi-Fi') : st('unknown', 'No contact');
      const stale = t => t !== me && (t.net === 'offline' || blind(t)), known = t => stale(t) ? t.reported.pending.length : t.outbox.length;
      const events = T.reduce((a, t) => a.concat(t.log.map(e => Object.assign({ t: t.label }, e))), []).sort((a, b) => b.at - a.at).slice(0, 5), again = lastStored(sel, c);
      return '<div class="title"><h1 tabindex="-1">Ward 03 tablets</h1><span class="sub">Technical data only. Names and values of patients are hidden from IT.</span></div>' +
        '<div class="cols main-side"><section class="stack"><table><thead><tr><th>Tablet</th><th>Wi-Fi</th><th>Last contact</th><th>Queue</th><th>Battery</th></tr></thead><tbody>' + T.map(t => '<tr class="' + (t === sel ? 'pick' : '') + '"' + U.row + ' data-act="diagpick" data-id="' + t.id + '" data-k="dg-' + t.id + '"><td><b>' + t.label + '</b><br><span class="dim small">' + esc(t.place) + '</span></td><td>' + net(t) + '</td><td>' + hm(blind(t) ? Math.min(me.lastContact, t.lastContact) : t.net === 'online' ? c.now : t.lastContact) + (t.net === 'online' || blind(t) ? '' : '<br><span class="dim small">' + span(c.now - t.lastContact) + ' ago</span>') + '</td><td>' + known(t) + (stale(t) ? '<br><span class="dim small">last report</span>' : '') + '</td><td>' + (stale(t) ? '–' : t.battery + ' %') + '</td></tr>').join('') + '</tbody></table>' +
        '<h2 style="margin-top:6px">Recent events</h2><table><tbody>' + events.map(e => '<tr><td style="width:76px">' + hm(e.at) + '</td><td style="width:70px">' + e.t + '</td><td>' + esc(e.ev) + '</td><td class="end">' + e.id + '</td></tr>').join('') + '</tbody></table></section>' +
        '<section class="card stack"><h2>' + sel.label + ' queue</h2>' + (stale(sel) ? note('No contact since ' + hm(Math.min(sel.lastContact, blind(sel) ? me.lastContact : Infinity)) + '. Its queue cannot be read from here.', 'warn', 'nowifi') : sel.outbox.length ? sel.outbox.map(x => kv([['Record', '<b>' + x.id + '</b>'], ['Created', hm(x.data.submittedAt || x.data.at) + ', user ' + ((PC.staff[x.data.by] || {}).ini || '')], ['Attempts', x.tries + ', same ID'], ['State', st(x.state === 'waiting' ? 'pending' : 'sending', x.state === 'waiting' ? 'Waiting' : 'Sending')], ['Contents', 'hidden from IT']]) + btn('Retry now, same ID', 'retry', { cls: 'main full', d: { t: sel.id, id: x.id }, off: x.state === 'sending' ? 'Already sending.' : '' })).join('') : '<p class="dim">Nothing is waiting.</p>') +
        (log.length ? '<div><h3>Log</h3><ul class="log">' + log.slice(0, 5).map(e => '<li>' + hm(e.at) + ' &nbsp;' + esc(e.ev) + (e.id ? ' <b>' + e.id + '</b>' : '') + '</li>').join('') + '</ul></div>' : '') + (again ? btn('Send ' + again + ' again', 'retry', { cls: 'full', d: { t: sel.id, id: again } }) : '') + btn('Copy log', 'copylog', { cls: 'full', d: { t: sel.id } }) + '</section></div>';
    }
  };
  // Lets IT show that a second send of the same ID adds nothing.
  const lastStored = (t, c) => { const l = t.log.filter(e => e.ev === 'Stored by the ward system' && c.S.obs[e.id]).pop(); return l && t.net === 'online' && !t.outbox.length ? l.id : ''; };
})(typeof globalThis !== 'undefined' ? globalThis : window);
