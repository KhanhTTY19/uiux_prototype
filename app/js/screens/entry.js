/* Screens used at the bedside. Numbers are those of the wireframe: 01 Sign in, 02 Ward, 03 Bed, 04 Record, 05 Review, 06 Status, 07 Drafts & sync. */
(function (root) {
  'use strict';
  const PC = root.PC, U = PC.ui, { ico, st, btn, seg, back, note, kv, dots, patient, value, bp } = U, { hm, span, M } = PC.t, esc = PC.esc, F = PC.F, C = PC.cfg;
  const SC = PC.screens = PC.screens || {}, plural = (n, a, b) => n + ' ' + (n === 1 ? a : b || a + 's');
  const mine = c => Object.values(c.t.drafts).filter(d => d.uid === c.u.id && PC.draftTyped(d));
  const othersDraft = (c, pid) => Object.values(c.t.drafts).find(d => d.pid === pid && d.uid !== c.u.id && PC.draftTyped(d));
  const waiting = t => t.outbox.filter(x => x.type === 'obs');
  // A colleague recorded the same patient after this draft was started. Any screen that could send the draft says so first.
  PC.newerThan = (c, d) => d.kind === 'repeat' || d.earlier ? null : c.v.byPid[d.pid].filter(e => e.by !== d.uid && e.at > d.at && e.kind !== 'repeat').pop() || null;
  const newer = PC.newerThan, newerText = (c, d) => { const e = newer(c, d); return '<b>' + esc(PC.who(e.by)) + ' recorded this patient at ' + hm(e.at) + '</b>, after you started.'; };
  const src = o => o.source === 'monitor' ? 'Monitor' : 'Manual';
  PC.plural = plural; PC.src = src;

  const key = (k, label, cls) => '<button type="button" class="key ' + (cls || '') + '" data-key="' + k + '" data-k="key-' + k + '"' + (k.length > 1 ? '' : ' aria-label="' + k + '"') + '>' + label + '</button>';
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(k => key(k, k)).join('');
  PC.numpad = '<div class="keys">' + digits + '<span></span>' + key('0', '0') + key('del', ico('del') + 'Delete', 'word') + '</div>';

  /* ================= 01 Sign in ================= */
  SC.lock = {
    html(c) {
      const t = c.t, sel = PC.staff[c.mem.pickUser] ? c.mem.pickUser : t.lastUser && !PC.staff[t.lastUser].past && !c.mem.pickUser ? t.lastUser : null;
      const wait = Math.max(0, Math.ceil(((t.waitUntil || 0) - Date.now()) / 1000)), n = (c.mem.pin || '').length;
      const nd = Object.values(t.drafts).filter(PC.draftTyped).length, nq = waiting(t).length;
      const kept = [nd && plural(nd, 'unfinished draft'), nq && plural(nq, 'reading') + ' waiting to be sent'].filter(Boolean).join(' and ');
      const msg = wait ? 'Three wrong PINs. Try again in ' + wait + ' s.' : t.tries ? 'Wrong PIN. ' + plural(C.pinTries - t.tries, 'try', 'tries') + ' left.' : sel ? 'PIN of ' + PC.who(sel) : 'Choose your name first';
      return '<div class="lockscr"><div class="card signin"><section><h1 tabindex="-1">Sign in</h1><p class="dim small">' + (t.lockedAt ? ico('lock') + ' Locked by ' + esc(PC.who(t.lastUser)) + ' at ' + hm(t.lockedAt) : 'Choose your name') + (kept ? '<br>Kept on this tablet: ' + kept : '') + '</p>' +
        '<div class="people" role="group" aria-label="Staff on this shift">' + Object.values(PC.staff).filter(s => !s.past).map(s =>
          '<button type="button" class="person" data-act="pickuser" data-v="' + s.id + '" aria-pressed="' + (s.id === sel) + '"><span class="ini" aria-hidden="true">' + s.ini + '</span><b>' + s.name + '</b><span class="dim">' + s.title + '</span></button>').join('') + '</div></section>' +
        '<section class="pinbox"><div class="pinmsg ' + (wait || t.tries ? 'bad' : '') + '" role="status">' + msg + '</div><div class="dots" aria-label="' + n + ' of 4 digits">' + [0, 1, 2, 3].map(i => '<i class="' + (n > i ? 'on' : '') + '"></i>').join('') + '</div>' + PC.numpad + '</section></div>' +
        btn('Clean the screen', 'wipe', { cls: 'quiet mini' }) + '</div>';
    }
  };

  /* ================= 02 Ward ================= */
  const shortName = PC.shortName = k => ({ sbp: 'BP sys', dbp: 'BP dia', hr: 'HR', rr: 'RR', spo2: 'SpO₂', temp: 'Temp' }[k]);
  SC.ward = {
    html(c) {
      const { v, u, mem } = c, beds = PC.bedList(c.S), doc = u.role === 'physician', nurse = u.role === 'nurse';
      const info = {}; beds.forEach(p => { info[p.id] = { r: PC.roundState(v, p.id, v.round), last: PC.lastOf(v, p.id), open: v.alerts.filter(a => a.e.pid === p.id && a.state === 'open') }; });
      const todo = p => ['due', 'missing', 'incomplete'].includes(info[p.id].r.key);
      const sets = { all: beds, mine: beds.filter(p => p.nurse === u.id), todo: beds.filter(todo), flag: beds.filter(p => info[p.id].open.length) };
      const f = sets[mem.filter] && (nurse || mem.filter !== 'mine') ? mem.filter : 'all', shown = new Set(sets[f].map(p => p.id));
      const counted = beds.filter(p => !['notdue', 'later'].includes(info[p.id].r.key)), done = counted.filter(p => info[p.id].r.key === 'complete').length;

      const card = p => {
        const { r, last, open } = info[p.id], dr = nurse && mine(c).find(d => d.pid === p.id), other = nurse && !dr && othersDraft(c, p.id);
        const flag = open.length ? st('flag', shortName(open[0].key) + ' ' + PC.show(open[0].key, open[0].value)) : '', lastText = '<span>Last <b>' + (last ? hm(last.at) : '–') + '</b></span>';
        let label = st(r.key, r.key === 'incomplete' ? r.have.length + ' of 6' : null), foot = '<span class="bed-last">' + (dr ? st('draft', 'Draft ' + PC.draftCount(dr) + ' of ' + dr.fields.length) : other ? st('draft', 'Draft by ' + PC.who(other.uid)) : lastText) + flag + '</span>';
        if (doc) {                                           // a physician looks for direction, a nurse for work
          const line = k => { const e = PC.lastOf(v, p.id, k); return e ? '<span>' + shortName(k) + '</span><b class="' + (e.flags.some(x => x.key === k) ? 'flagged' : '') + '">' + e.values[k] + '</b>' + PC.spark(v.byPid[p.id], k, v.now, p.every) : ''; };
          label = ['pending', 'unknown'].includes(r.key) ? st(r.key) : '<span class="dim small">' + (last ? hm(last.at) : '') + '</span>';
          foot = last ? '<span class="bed-trend">' + line('hr') + line('spo2') + '</span>' : '<span class="bed-last">No shared reading yet</span>';
        }
        return '<button type="button" class="bed' + (shown.has(p.id) ? '' : ' out') + '" data-k="bed-' + p.id + '" data-act="openbed" data-id="' + p.id + '"><span class="bed-top"><span class="bed-n">Bed ' + p.bed + '</span>' + label + '</span>' +
          '<span class="bed-name">' + esc(p.name) + '</span><span class="bed-id">' + dots(p.sex, p.age + ' y', nurse ? '' : p.id) + '</span>' + foot + '</button>';
      };
      const filters = [['all', 'All 12']].concat(nurse ? [['mine', 'My beds (' + sets.mine.length + ')']] : [], doc ? [] : [['todo', 'To record (' + sets.todo.length + ')']], [['flag', 'Flagged (' + sets.flag.length + ')']]);
      const d = nurse && mine(c)[0], more = nurse ? mine(c).length - 1 : 0, P = c.S.patients;
      const asks = nurse ? Object.values(c.S.asks).filter(a => a.to === u.id && !a.reply && ['due', 'missing', 'incomplete', 'unknown'].includes(PC.roundState(v, a.pid, a.round).key)) : [];
      return '<div class="title"><h1 tabindex="-1">' + C.ward + ' · 12 beds</h1><span class="sub">' + (doc ? 'Shared data up to ' + hm(v.live ? v.now : v.t.lastContact) : hm(v.round) + ' round, ' + done + ' of ' + counted.length + ' complete') + '</span><div class="right">' + seg(filters, f, 'filter', { label: 'Show beds' }) + '</div></div>' +
        (d ? '<div class="callrow" data-k="resume">' + ico('pen') + '<div class="grow"><b>Bed ' + P[d.pid].bed + ', ' + esc(P[d.pid].name) + '.</b> Your draft has ' + PC.draftCount(d) + ' of ' + d.fields.length + ' values' + (more ? ', and there ' + (more === 1 ? 'is 1 more draft' : 'are ' + more + ' more drafts') : '') + '.' + (newer(c, d) ? ' ' + newerText(c, d) : '') + '</div>' + btn('Resume', 'resume', { cls: 'main', d: { id: d.id } }) + '</div>' : '') +
        asks.map(a => '<div class="callrow" data-k="ask-' + a.id + '">' + ico('info') + '<div class="grow"><b>' + esc(PC.who(a.by)) + ' asks about Bed ' + P[a.pid].bed + '.</b> Nothing is shared for the ' + hm(a.round) + ' round.</div>' + btn('Reply', 'askreply', { d: { id: a.id } }) + btn('Record', 'openbed', { cls: 'main', d: { id: a.pid } }) + '</div>').join('') +
        '<div class="beds">' + beds.map(card).join('') + '</div>';
    }
  };

  /* ================= 03 Bed ================= */
  // What opening this bed should start, in the order a nurse would want it.
  PC.bedPlan = function (c, p) {
    const w = c.q.do || '', r = PC.roundState(c.v, p.id, c.v.round);
    const [what, oid, k] = w.split(':'), e = c.v.byId[oid];
    if (what === 'repeat' && e) {
      return { r, kind: 'repeat', opt: { repeatOf: oid, fields: k === 'sbp' || k === 'dbp' ? ['sbp', 'dbp'] : [k] }, title: 'Measure ' + F[k].label + ' again', sub: 'The first reading, ' + PC.show(k, e.values[k]) + ' ' + F[k].unit + ' at ' + hm(e.at) + ', stays in the record.' };
    }
    const d = mine(c).find(x => x.pid === p.id && (!w.startsWith('draft:') || w === 'draft:' + x.id));
    if (d) return { r, draft: d, title: 'Resume your draft', sub: PC.draftCount(d) + ' of ' + d.fields.length + ' values, measured ' + hm(d.at) + '.' };
    if (r.key === 'incomplete') return { r, kind: 'fill', opt: { fields: r.lack }, title: 'Add ' + r.lack.map(k => F[k].label).join(', '), sub: 'The ' + hm(c.v.round) + ' round has ' + r.have.length + ' of 6 values.' };
    if (['due', 'missing', 'unknown', 'later'].includes(r.key)) return { r, kind: 'round', title: 'Record the ' + hm(c.v.round) + ' round', sub: r.why && r.key !== 'due' ? r.why + '.' : '' };
    return { r, kind: 'extra', title: 'Record an extra reading', sub: r.key === 'complete' ? 'The ' + hm(c.v.round) + ' round is already complete (' + hm(r.last.at) + ', ' + esc(PC.who(r.last.by)) + ').' : r.why + '.' };
  };
  SC.bed = {
    html(c) {
      const p = c.S.patients[c.a[0]]; if (!p) return gone();
      const v = c.v, plan = PC.bedPlan(c, p), last = PC.lastOf(v, p.id), w = c.mem.wrong && c.mem.wrong.pid === p.id ? c.mem.wrong : null, other = othersDraft(c, p.id);
      let main;
      if (p.discharged) {
        main = note('<b>' + esc(p.name) + ' was discharged at ' + hm(p.discharged) + '.</b><br>The admission is closed, so nothing new can be recorded.' + (plan.draft ? ' Your draft stays readable until you discard it.' : ''), 'stop') +
          (plan.draft ? '<div class="foot">' + btn('Discard my draft', 'askdiscard', { d: { id: plan.draft.id } }) + '</div>' : '');
      } else if (w && w.none) {
        main = note('<b>Stop. Do not record on this bed.</b><br>The wristband matches nobody the tablet expects here. Use the paper chart and tell the head nurse.', 'stop') +
          '<div class="foot">' + btn('Back to ward', 'go', { d: { to: 'ward' } }) + btn('Read the wristband again', 'wristagain', { cls: 'main push' }) + '</div>';
      } else if (w) {
        const q = c.S.patients[w.id];
        main = note('<b>' + esc(w.id) + ' is ' + esc(q.name) + ' in Bed ' + q.bed + '.</b><br>You opened Bed ' + p.bed + ', ' + esc(p.name) + '. Nothing has been recorded.', 'stop') +
          '<div class="foot">' + btn('Read the wristband again', 'wristagain') + btn('Open Bed ' + q.bed, 'openbed', { cls: 'main push', d: { id: q.id } }) + '</div>';
      } else {
        main = PC.lookalikes(c.S, p.id).map(q => note('Bed ' + q.bed + ': <b>' + esc(q.name) + '</b>, similar name', 'warn')).join('') +
          (plan.draft && plan.draft.bed !== p.bed ? note('This patient moved from Bed ' + plan.draft.bed + ' to <b>Bed ' + p.bed + '</b>. The draft follows the patient, not the bed.', 'warn') : '') +
          (other ? note('<b>' + esc(PC.who(other.uid)) + ' started a draft here at ' + hm(other.startedAt) + '.</b> Only ' + esc(PC.who(other.uid)) + ' can see its values. If you take over, measure again: the reading will be under your name.', 'warn') : '') +
          '<div><h2>' + plan.title + '</h2><p class="dim">' + (plan.sub ? plan.sub + '<br>' : '') + 'Tap the ID you read on the wristband:</p></div>' +
          '<div class="wrist">' + PC.wristChoices(c.S, p.id).map(id => btn(U.wid(id), 'wrist', { d: { id } })).join('') + '</div><div class="last">' + btn('None of these', 'wrist', { d: { id: '' } }) + '</div>';
      }
      return '<div class="cols bedcols"><section class="card idcard"><div class="idhead">' + back(c.backTo[0], c.backTo[1]) + st(plan.r.key, dots(U.WORDS[plan.r.key][1], hm(v.round) + ' round')) + '</div>' +
        '<div><div class="idname"><span class="bedtag">Bed ' + p.bed + '</span><h1 tabindex="-1">' + esc(p.name) + '</h1></div><p class="dim" style="margin-top:8px">' + dots(p.sex === 'F' ? 'Female' : 'Male', p.age + ' y', 'born ' + p.dob) + '</p></div>' + main + '</section>' +
        '<section class="card stack"><div><h2>Latest values</h2>' + (last ? '<p class="dim small">Measured ' + dots(hm(last.at), src(last.o).toLowerCase(), esc(PC.who(last.by))) + (last.local ? '<br>Only on this tablet so far' : '') + '</p></div>' +
          kv([['BP', bp(last) + ' <span class="unit">mmHg</span>']].concat(['hr', 'rr', 'spo2', 'temp'].map(k => [F[k].label, value(last, k, { unit: 1 })]))) : '<p class="dim">No reading has been shared since admission.</p></div>') +
        btn('Open history', 'go', { d: { to: 'history/' + p.id }, cls: 'full' }) + '</section></div>';
    }
  };
  const gone = PC.gonePage = () => '<h1 tabindex="-1">This page is not available</h1><p>The patient or record cannot be found on this tablet.</p><div>' + btn('Back to start', 'home') + '</div>';
  const head = PC.patientHead = (c, p, right) => patient(p, { back: c.backTo, right });

  /* ================= 04 Record ================= */
  const lastFor = PC.lastFor = (c, d, k) => { if (d.repeatOf) { const e = c.v.byId[d.repeatOf]; return e && e.values[k] != null ? e : null; } const l = c.v.byPid[d.pid].filter(e => e.values[k] != null && e.at <= d.at); return l[l.length - 1] || null; };
  const checkedMark = d => st('complete', 'Wristband checked');
  SC.record = {
    html(c) {
      const d = c.t.drafts[c.a[0]]; if (!d || d.uid !== c.u.id) return gone();
      const p = c.S.patients[d.pid], act = d.active, ready = PC.draftReady(d), old = d.savedAt && !d.kept && c.now - d.at > C.staleDraft && PC.draftTyped(d);
      const fields = d.fields.map(k => {
        const s = PC.fieldState(d, k), raw = d.raw[k], on = act === k, side = s === 'ok' ? PC.flagSide(k, PC.entry.value(k, raw)) : null, l = lastFor(c, d, k);
        const hint = s === 'no' ? '<span class="fs">' + esc(d.no[k]) + '</span>'
          : s === 'bad' ? '<span class="fs bad">' + (PC.entry.state(k, raw) === 'bad' ? 'Only ' + F[k].min + ' to ' + F[k].max : 'Must be below systolic') + '</span>'
          : side ? '<span class="fs flag">' + ico('flag') + ' ' + PC.limitText(k, side) + '</span>'
          : '<span class="fs">' + (l ? (d.repeatOf ? 'First ' : 'Last ') + PC.show(k, l.values[k]) + '<span class="at"> at ' + hm(l.at) + '</span>' : 'No earlier value') + '</span>';
        return '<button type="button" class="field ' + s + (on ? ' on' : '') + '" data-k="f-' + k + '" data-act="field" data-v="' + k + '" aria-pressed="' + on + '"><span class="fl">' + F[k].label + (s === 'ok' || s === 'no' ? ico(s === 'ok' ? 'check' : 'skip') : '') + '</span>' +
          '<span class="fv">' + (s === 'no' ? 'Not obtained' : raw ? '<span class="' + (on && d.fresh ? 'fresh' : '') + '">' + PC.entry.text(k, on ? raw : PC.entry.full(k, raw)) + '</span>' : '') + (on && !(raw && d.fresh) ? '<i class="caret"></i>' : '') + '<span class="unit">' + (s === 'no' ? '' : F[k].unit) + '</span></span>' + hint + '</button>';
      }).join('');
      const empty = d.fields.filter(k => PC.fieldState(d, k) === 'empty' || k === act);
      const pad = c.mem.reasons && act ? '<div class="reasons"><h2>Why is ' + F[act].label + ' not obtained?</h2>' + (empty.length > 1 ? seg([['one', 'This value'], ['all', 'All ' + empty.length + ' empty values']], c.mem.reasonFor || 'one', 'reasonfor', { cls: 'full', label: 'Apply to' }) : '') +
          C.notObtained.map(r => btn(r, 'reason', { cls: 'left', d: { v: r } })).join('') + btn('Cancel', 'noreason', { cls: 'quiet' }) + '</div>'
        : '<div class="keys">' + digits + key('no', ico('skip') + 'Not obtained', 'word') + key('0', '0') + key('del', ico('del') + 'Delete', 'word') + key('prev', ico('back') + 'Previous', 'word') + key('next', '<span>Next field</span>' + ico('next'), 'word wide') + '</div>';
      return head(c, p, checkedMark(d)) + '<div class="rec' + (c.S.prefs.pad[c.u.id] === 'left' ? ' flip' : '') + '"><section class="form" aria-label="Values">' +
        (newer(c, d) ? '<div class="callrow">' + ico('info') + '<div class="grow">' + newerText(c, d) + '</div>' + btn('Compare', 'go', { cls: 'mini', d: { to: 'compare/' + d.id } }) + '</div>'
          : old ? '<div class="callrow">' + ico('clock') + '<div class="grow">Measured ' + hm(d.at) + ', <b>' + span(c.now - d.at) + ' ago</b>. Still right?</div>' + btn('Keep ' + hm(d.at), 'keeptime', { cls: 'mini' }) + btn('Measure again', 'restart', { cls: 'mini' }) + '</div>' : '') +
        '<div class="meta"><div><span class="lbl">Measured at</span><div class="step"><button type="button" data-act="time" data-v="-1" aria-label="One minute earlier">−</button><output>' + hm(d.at) + '</output><button type="button" data-act="time" data-v="1" aria-label="One minute later">+</button></div></div>' +
        '<div class="grow"><span class="lbl">Source</span>' + seg([['monitor', 'Monitor'], ['manual', 'Manual']], d.source, 'source', { cls: 'full', label: 'Source' }) + '</div>' + st(ready ? 'complete' : 'draft', PC.draftCount(d) + ' of ' + d.fields.length) + '</div>' +
        '<div class="fields' + (d.fields.length < 3 ? ' few' : '') + '">' + fields + '</div>' +
        '<p class="saved">' + (d.savedAt ? ico('check') + 'Draft saved on ' + c.t.label + ' at ' + hm(d.savedAt) + (PC.storageOk ? '' : '. <b>Storage is full: use paper</b>') : 'Every digit is saved as you type.') + '</p>' +
        '<div class="foot">' + btn('Save draft &amp; lock', 'locknow', { ico: 'lock', cls: 'big' }) + btn('Review &amp; submit', 'toreview', { cls: 'big push' + (ready ? ' main' : '') }) + PC.toastHTML() + '</div></section>' +
        '<section class="pad" aria-label="Keypad">' + pad + '</section></div>';
    }
  };

  /* ================= 05 Review ================= */
  const NOTES = ['Patient moving', 'Probe repositioned', 'Reading uncertain'];
  SC.review = {
    html(c) {
      const d = c.t.drafts[c.a[0]]; if (!d || d.uid !== c.u.id) return gone();
      const p = c.S.patients[d.pid], live = c.t.net === 'online', no = Object.keys(d.no).filter(k => d.no[k]);
      const cells = d.fields.filter(k => PC.fieldState(d, k) !== 'empty').map(k => {
        const s = PC.fieldState(d, k), x = PC.entry.value(k, d.raw[k]), l = lastFor(c, d, k), side = s === 'ok' ? PC.flagSide(k, x) : null, diff = l && s === 'ok' ? Math.round((x - l.values[k]) * 10) / 10 : 0;
        const was = l ? 'Was ' + PC.show(k, l.values[k]) + ' at ' + hm(l.at) + (diff ? ' (' + (diff > 0 ? '+' : '−') + PC.show(k, Math.abs(diff)) + ')' : '') : '';
        return '<button type="button" class="valbox' + (side ? ' flagged' : '') + '" data-act="editfield" data-v="' + k + '" data-k="r-' + k + '"><span class="fl">' + F[k].label + '</span>' +
          (s === 'no' ? '<span class="big words">Not obtained</span><span class="was">' + esc(d.no[k]) + '</span>' : '<span class="big">' + PC.show(k, x) + '<span class="unit">' + F[k].unit + '</span></span><span class="was">' + (side ? ico('flag') + ' ' + PC.limitText(k, side) + '. ' : '') + was + '</span>') + '</button>';
      }).join('');
      return head(c, p, checkedMark(d)) + '<div class="title"><h2>Check before submitting</h2><span class="sub">' + dots('Measured <b>' + hm(d.at) + '</b>', src(d), 'entered by ' + esc(c.u.name), d.repeatOf && 'repeat of ' + d.repeatOf) + '</span></div><div class="vals">' + cells + '</div>' +
        '<div class="row wrap"><span class="dim small">Note, if needed:</span>' + NOTES.map(x => btn(x, 'notepick', { on: d.note === x, cls: 'mini' + (d.note === x ? ' sel' : ''), d: { v: x } })).join('') + '</div>' +
        (no.length ? note('The round will show as <b>Incomplete</b>: no ' + no.map(k => F[k].label).join(', ') + '.') : '') +
        (live ? '' : note('No ward Wi-Fi. ' + c.t.label + ' keeps this reading and sends it later. Until then nobody else can see it.', 'warn', 'nowifi')) +
        '<div class="foot">' + btn('Back to edit', 'editfield', { ico: 'back', cls: 'big', d: { v: '' } }) + btn(live ? 'Submit observation' : 'Save on this tablet', 'submit', { cls: 'main big push' }) + '</div>';
    }
  };

  /* ================= 06 Status ================= */
  SC.status = {
    html(c) {
      const id = c.a[0], x = c.t.outbox.find(y => y.id === id), held = !c.S.obs[id] && (c.S.held || {})[id], r = x ? x.data : c.S.obs[id] || (held && held.data);
      if (!r) return gone();
      const p = c.S.patients[r.pid], state = held ? 'held' : !x ? 'shared' : x.state, left = x ? Math.max(0, Math.ceil((x.holdUntil - Date.now()) / 1000)) : 0, live = c.t.net === 'online', on = c.t.label;
      const e = c.v.byId[id], n = Object.keys(r.values).length, V = r.values, dash = k => V[k] == null ? '–' : PC.show(k, V[k]);
      const next = PC.bedList(c.S).filter(q => q.id !== r.pid && ['due', 'missing', 'incomplete'].includes(PC.roundState(c.v, q.id, c.v.round).key)).sort((a, b) => (b.nurse === c.u.id) - (a.nurse === c.u.id))[0];
      const flagged = e ? e.flags.filter(f => !c.v.repeatsOf(id, f.key).length) : [], sending = state === 'sending' || (state === 'hold' && live);
      const title = { hold: live ? 'Saved, sending in ' + left + ' s' : 'Saved on this tablet only', sending: 'Sending to the ward', waiting: 'Saved on this tablet only', shared: 'Shared with the ward', held: 'Held for the head nurse' }[state];
      const box = (now, s, text) => '<div class="stepbox' + (now ? ' now' : '') + '">' + s + '<p>' + text + '</p></div>';
      const cells = [['BP', V.sbp == null && V.dbp == null ? '–' : dash('sbp') + '/' + dash('dbp')], ['HR', dash('hr')], ['RR', dash('rr')], ['SpO₂', dash('spo2')], ['Temp', dash('temp')]].filter(q => r.kind === 'round' || q[1] !== '–');
      return head(c, p, state === 'shared' ? st('shared') : state === 'held' ? st('waiting', 'Held') : st(sending ? 'sending' : 'pending')) +
        '<div class="title"><h2 role="status">' + title + '</h2><span class="sub">' + dots('Record ' + id, n < 6 && r.kind === 'round' && n + ' of 6 values') + '</span></div>' +
        '<div class="steps">' + box(false, st('draft'), 'measured ' + hm(r.at)) + ico('arrow') + box(!['shared', 'held'].includes(state), st('pending', 'On ' + on), 'saved ' + hm(r.submittedAt)) + ico('arrow') +
          box(state === 'shared', st('shared'), state === 'shared' ? 'the ward sees it since ' + hm(r.sharedAt || c.now) : state === 'held' ? 'the head nurse decides' : live ? 'in a moment' : 'when Wi-Fi returns') + '</div>' +
        (state === 'held' ? note(esc(held.why) + ' Loan decides whether it is kept.', 'warn') : '') +
        (state === 'waiting' || (state === 'hold' && !live) ? note('<b>Other tablets cannot see this reading yet.</b> If it matters now, tell the physician directly. It is sent by itself when Wi-Fi returns.', 'warn', 'nowifi') : '') +
        '<div><h2 style="margin-bottom:8px">Copy to the paper chart, ' + hm(r.at) + '</h2><div class="paperrow">' + cells.map(q => '<div><span>' + q[0] + '</span><b>' + q[1] + '</b></div>').join('') + '</div></div>' +
        (flagged.length ? '<div class="callrow">' + ico('flag') + '<div class="grow">' + flagged.map(f => '<b>' + F[f.key].label + ' ' + PC.show(f.key, e.values[f.key]) + '</b> is ' + PC.limitText(f.key, f.side).toLowerCase()).join(', ') + ' (demo limit).</div>' + btn('Measure again', 'go', { ico: 'repeat', d: { to: 'bed/' + r.pid + '?do=repeat:' + id + ':' + flagged[0].key } }) + '</div>' : '') +
        '<div class="foot">' + (state === 'hold' ? btn('Undo, ' + left + ' s', 'takeback', { ico: 'undo', cls: 'big', d: { id } }) : state === 'waiting' ? btn('Edit before sending', 'takeback', { ico: 'pen', cls: 'big', d: { id } }) : state === 'shared' && r.by === c.u.id ? btn('Request a correction', 'go', { ico: 'pen', cls: 'big', d: { to: 'correct/' + id } }) : '') +
        btn('Back to ward', 'go', { cls: 'big push' + (next ? '' : ' main'), d: { to: 'ward' } }) + (next ? btn('Next: Bed ' + next.bed, 'openbed', { cls: 'main big', after: 'next', d: { id: next.id } }) : '') + '</div>';
    }
  };

  /* ================= A newer reading exists (alternative flow of 04) ================= */
  SC.compare = {
    html(c) {
      const d = c.t.drafts[c.a[0]]; if (!d || d.uid !== c.u.id) return gone();
      const e = newer(c, d); if (!e) return gone();
      const who = esc(PC.who(e.by)), row = k => '<tr><td class="dim">' + F[k].label + '</td><td>' + (PC.fieldState(d, k) === 'ok' ? '<b>' + PC.entry.text(k, PC.entry.full(k, d.raw[k])) + '</b>' : '<span class="dim">–</span>') + '</td><td>' + value(e, k, { unit: 1 }) + '</td></tr>';
      return head(c, c.S.patients[d.pid]) + '<div class="title"><h2>' + who + ' recorded this bed after you started</h2></div><table class="low"><thead><tr><th>Value</th><th>Your draft, ' + hm(d.at) + '</th><th>' + who + ', ' + hm(e.at) + (e.local ? ', only on this tablet' : ', shared') + '</th></tr></thead><tbody>' + PC.KEYS.map(row).join('') + '</tbody></table>' +
        note('The reading of ' + who + ' stays as it is. If you keep yours, you finish it and it is stored as an earlier reading of ' + hm(d.at) + '.') +
        '<div class="foot">' + btn('Discard my draft', 'askdiscard', { cls: 'big', d: { id: d.id } }) + btn('Keep mine as an earlier reading', 'keepearlier', { cls: 'big push', d: { id: d.id } }) + '</div>';
    }
  };

  /* ================= 07 Drafts & sync ================= */
  SC.sync = {
    html(c) {
      const t = c.t, v = c.v, ds = mine(c), P = c.S.patients;
      const away = Object.values(c.S.tablets).filter(x => x.id !== t.id && x.net === 'online' && v.live).reduce((a, x) => a.concat(Object.values(x.drafts).filter(d => d.uid === c.u.id && PC.draftTyped(d)).map(d => [x, d])), []);
      const mineShared = v.items.filter(e => !e.local && e.by === c.u.id && e.at >= PC.shiftRounds(c.now)[0]).reverse().slice(0, 5), fixes = v.corr.filter(x => x.by === c.u.id).sort((a, b) => b.at - a.at).slice(0, 4);
      const table = (cols, rows) => '<table><thead><tr>' + cols.map(x => '<th>' + x + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table>';
      return '<div class="title"><h1 tabindex="-1">Drafts and sync</h1><span class="sub">' + t.label + ', ' + (v.live ? 'last sync ' + hm(c.now) : t.net === 'weak' ? 'weak Wi-Fi, sending may fail' : 'no Wi-Fi since ' + hm(t.lastContact)) + '</span><div class="right">' + btn('Export for paper', 'go', { d: { to: 'export' } }) + '</div></div>' +
        '<div class="cols even"><section class="stack"><h2>My drafts</h2>' +
        (ds.length ? ds.map(d => '<div class="card stack" data-k="dr-' + d.id + '"><div><div class="cardhead"><b style="font-size:18px">Bed ' + P[d.pid].bed + ' · ' + esc(P[d.pid].name) + '</b>' + st('draft') + '</div><p class="dim small">' + dots('Filled ' + PC.draftCount(d) + ' of ' + d.fields.length, 'measured ' + hm(d.at), 'saved ' + hm(d.savedAt || d.at)) + '</p>' + (newer(c, d) ? '<p class="small">' + newerText(c, d) + '</p>' : '') + '</div><div class="row">' + btn('Discard', 'askdiscard', { cls: 'quiet', d: { id: d.id } }) + btn('Resume', 'resume', { cls: 'main grow', d: { id: d.id } }) + '</div></div>').join('') : '<div class="blank">No unfinished draft.</div>') +
        away.map(([x, d]) => note('You also have a draft for Bed ' + P[d.pid].bed + ' on <b>' + x.label + '</b> (' + esc(x.place) + '). A draft stays on the tablet where you typed it.')).join('') +
        (fixes.length ? '<h2 style="margin-top:8px">My correction requests</h2>' + table(['Record', 'Change', 'Status'], fixes.map(f => '<tr><td class="nowrap">' + f.oid + '</td><td>' + PC.fixText(c.S, f) + '</td><td>' + PC.fixState(f) + '</td></tr>')) : '') + '</section>' +
        '<section class="stack"><h2>Waiting on this tablet (' + t.label + ')</h2>' + (t.outbox.length ? table(['Record', 'Bed', 'Measured', 'Status', ''], t.outbox.map(x => {
          const o = x.data;
          return '<tr data-k="q-' + x.id + '"><td class="nowrap"><b>' + x.id + '</b><br><span class="dim small">' + esc(PC.who(o.by)) + '</span></td><td>' + P[o.pid].bed + '</td><td>' + hm(o.at) + '</td><td>' + st(x.state === 'waiting' ? 'pending' : 'sending') + '</td><td class="end">' + (x.type === 'obs' && o.by === c.u.id && x.state === 'waiting' ? btn('Edit', 'takeback', { cls: 'mini', d: { id: x.id } }) : '') + '</td></tr>';
        })) + (v.live ? '' : note('Sent by itself when Wi-Fi returns. Keep the paper chart up to date.', 'warn', 'nowifi')) : '<div class="blank">Nothing is waiting. Everything submitted here is shared.</div>') +
        '<h2 style="margin-top:8px">Recently shared by me</h2>' + (mineShared.length ? table(['Record', 'Bed', 'Measured', 'Status'], mineShared.map(e => '<tr data-k="s-' + e.id + '"><td class="nowrap">' + e.id + '</td><td>' + P[e.pid].bed + '</td><td>' + hm(e.at) + '</td><td>' + (e.gone ? st('amend', 'Moved') : st('shared')) + '</td></tr>')) : '<p class="dim">None yet this shift.</p>') + '</section></div>';
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
