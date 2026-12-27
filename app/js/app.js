/* The running app: which screen is shown, what a touch does, lock after inactivity. */
(function (root) {
  'use strict';
  const PC = root.PC, U = PC.ui, { ico, btn, seg } = U, { hm, M, landed } = PC.t, esc = PC.esc, C = PC.cfg, SC = PC.screens;
  const doc = root.document;
  const mem = PC.mem = { filter: 'all', alertf: 'all', pin: '', guard: 0, idle: Date.now(), tab: null };
  let rootEl, routeKey = '', queued = false, lastMin = '';

  /* ---------- where are we ---------- */
  function parse() {
    const [path, q] = root.location.hash.replace(/^#\/?/, '').split('?'), a = path.split('/').map(s => { try { return decodeURIComponent(s); } catch (e) { return s; } }), o = {};
    new URLSearchParams(q || '').forEach((v, k) => { o[k] = v; });
    return { name: a[0] || '', a: a.slice(1), q: o };
  }
  PC.home = () => { const u = PC.user(); return u ? PC.access[u.role][0] : 'lock'; };
  PC.go = function (to, replace) {
    guard();
    if (root.location.hash === '#/' + to) return PC.render();
    if (replace) root.location.replace('#/' + to); else root.location.hash = '#/' + to;
  };
  // Double-tap guard. A wet glove often lands twice. After every change of screen, touches are ignored for a
  // moment, so the second landing can never press a button on a screen the nurse has not seen yet.
  // Keys are the exception: a finger that lands far from the touch that changed the screen is typing, and a lost digit would make 118 a 18.
  const guard = PC.guard = () => { mem.guard = Date.now() + C.guardMs; };
  // Also closed while the address has already changed and the new screen is not drawn yet.
  let drawn = '';
  const since = t => { const d = Date.now() - t; return d < 0 ? Infinity : d; };                 // a clock that is set back must not lock anybody out
  const late = () => root.location.hash !== drawn, guarded = () => since(mem.guard - C.guardMs) < C.guardMs || late();

  const TABS = {
    nurse: [['ward', 'Ward'], ['alerts', 'Alerts'], ['sync', 'Drafts & sync']],
    physician: [['ward', 'Ward'], ['alerts', 'Alerts']],
    head: [['sheet', 'Review'], ['ward', 'Ward'], ['approvals', 'Corrections'], ['alerts', 'Alerts']],
    it: [['diag', 'Diagnostics']]
  };
  const TABNAME = { ward: 'Ward', alerts: 'Alerts', sync: 'Drafts', sheet: 'Review', approvals: 'Corrections', diag: 'Diagnostics' };

  PC.ctx = function () {
    const S = PC.S, t = PC.tab(), u = PC.user(), now = PC.now(), r = parse(), v = PC.view(S, S.tablet, now);
    const c = { S, t, u, now, v, mem, name: r.name, a: r.a, q: r.q };
    if (!u) c.name = 'lock';
    else if (!PC.access[u.role].includes(r.name) || !SC[r.name]) c.name = null;
    const tabs = u ? TABS[u.role].map(x => x[0]) : [];
    if (tabs.includes(c.name)) mem.tab = c.name; else if (!tabs.includes(mem.tab)) mem.tab = tabs[0];
    c.tab = mem.tab;
    // Back always sits in the same corner and always names where it goes.
    const up = c.name === 'record' ? 'bed/' + ((t.drafts[c.a[0]] || {}).pid || '') : c.name === 'review' ? 'record/' + c.a[0] : c.name === 'correct' ? 'obs/' + c.a[0] : null;
    c.backTo = up ? [c.name === 'record' ? 'Bed' : c.name === 'review' ? 'Edit' : 'Record', up] : [TABNAME[mem.tab] || 'Ward', mem.tab || 'ward'];
    if (c.name === 'export') c.backTo = mem.fromHistory ? ['History', mem.fromHistory] : u.role === 'head' ? ['Review', 'sheet'] : ['Drafts', 'sync'];
    if (c.name === 'obs' && mem.fromHistory && mem.fromHistory.split('/')[1].split('?')[0] === ((v.byId[c.a[0]] || {}).pid)) c.backTo = ['History', mem.fromHistory];
    return c;
  };

  PC.theme = function () {
    const p = PC.S.prefs.theme, h = PC.t.hour(PC.now());
    return p === 'auto' ? (h >= 21 || h < 6 ? 'night' : 'day') : p;
  };

  /* ---------- frame ---------- */
  function top(c) {
    const { t, u, v } = c, wait = t.outbox.filter(x => x.type === 'obs').length;
    const n = { alerts: PC.openAlerts(v), sync: u && u.role === 'nurse' ? Object.values(t.drafts).filter(d => d.uid === u.id && PC.draftTyped(d)).length + wait : 0, approvals: v.corr.filter(x => x.status === 'waiting').length + Object.values(c.S.held || {}).filter(h => !h.done).length };
    const net = t.net === 'online' ? '<span class="net">' + ico('wifi') + 'Online</span>' : t.net === 'weak' ? '<span class="net weak">' + ico('wifi') + 'Weak Wi-Fi</span>' : '<span class="net off">' + ico('nowifi') + 'Offline' + (wait ? ', ' + wait + ' waiting' : '') + '</span>';
    return '<header class="top"><div class="brand">PulseCare<span>ICU</span></div>' + (u ? '<nav class="tabs" aria-label="Main">' + TABS[u.role].map(([k, l]) => '<button type="button" class="tab" data-act="go" data-to="' + k + '"' + (c.tab === k ? ' aria-current="page"' : '') + '>' + l + (n[k] ? '<span class="count ' + (k === 'alerts' ? '' : 'work') + '">' + n[k] + '</span>' : '') + '</button>').join('') + '</nav>' : '') +
      '<div class="top-r">' + (u ? '' : '<span class="dim small">Tablet ' + t.label + ' · ' + esc(t.place) + '</span>') + net + '<span class="bat' + (t.battery <= 15 && !t.charging ? ' low' : '') + '">' + U.battery(t.battery, t.charging) + '<span>' + t.battery + ' %</span></span><span class="clock" data-hold="demo">' + hm(c.now) + '</span>' +
      (u ? '<button type="button" class="me" data-act="menu" aria-haspopup="true"><b>' + u.name + '</b><small>' + u.title + '</small></button>' + btn('Lock', 'locknow', { ico: 'lock', cls: 'lock' }) : btn(PC.theme() === 'night' ? 'Day colours' : 'Night colours', 'flip', { cls: 'lock' })) + '</div></header>';
  }
  // One message at a time, the most urgent first. Nothing here makes a sound.
  function notice(c) {
    const t = c.t, left = PC.lockLeft();
    if (c.u && left != null && left <= C.lockWarn) return '<div class="notice hard" data-k="n-lock" role="status">' + ico('lock') + '<div class="grow"><b>Locking in ' + left + ' s.</b> Your draft is kept. Touch anywhere to stay.</div></div>';
    if (!t.charging && t.battery <= 5) return '<div class="notice hard" data-k="n-bat" role="status">' + ico('warn') + '<div class="grow"><b>Battery ' + t.battery + ' %. Finish on paper.</b> Everything typed so far is saved on ' + t.label + ' and will be there after charging.</div></div>';
    if (c.u && c.u.role === 'it' && t.net === 'offline') return '<div class="notice" data-k="n-net" role="status">' + ico('nowifi') + '<div class="grow">' + t.label + ' has no ward Wi-Fi since ' + hm(t.lastContact) + '. Use a connected tablet to look at the others.</div></div>';
    if (c.u && t.net === 'offline' && !['record', 'review', 'status', 'sync'].includes(c.name)) return '<div class="notice" data-k="n-net" role="status">' + ico('nowifi') + '<div class="grow">No ward Wi-Fi since ' + hm(t.lastContact) + '. ' + (c.u.role === 'nurse' ? 'You can keep recording: ' + t.label + ' sends it later. ' : '') + 'Other beds are shown as of ' + hm(t.lastContact) + '.</div></div>';
    if (!t.charging && t.battery <= 15) return '<div class="notice" data-k="n-bat2" role="status">' + ico('warn') + '<div class="grow"><b>Battery ' + t.battery + ' %.</b> Put ' + t.label + ' on the charger after this bed.</div></div>';
    return '';
  }
  function menu(c) {
    const pad = c.S.prefs.pad[c.u.id] || 'right';
    return '<div class="shade" data-act="closemenu"' + U.tap + '></div><div class="menu" role="dialog" aria-label="' + c.u.name + '"><div class="cardhead"><div><b style="font-size:20px">' + c.u.name + '</b><br><span class="dim small">' + c.u.title + ' · ' + c.u.id + '</span></div><button type="button" class="back close" data-act="closemenu" aria-label="Close">' + ico('x') + '</button></div>' + btn('Switch staff', 'switch', { ico: 'user' }) +
      '<div><span class="lbl">Screen colours</span>' + seg([['auto', 'Auto'], ['day', 'Day'], ['night', 'Night']], c.S.prefs.theme, 'theme', { cls: 'full', label: 'Screen colours' }) + '<p class="dim small" style="margin-top:6px">Auto: night from 21:00 to 06:00</p></div>' +
      (c.u.role === 'nurse' ? '<div><span class="lbl">Keypad side</span>' + seg([['left', 'Left hand'], ['right', 'Right hand']], pad, 'padside', { cls: 'full', label: 'Keypad side' }) + '</div>' : '') + btn('Clean the screen, 20 s', 'wipe', { cls: 'quiet' }) + '</div>';
  }
  function dialog(c) {
    const d = mem.dialog; if (!d) return '';
    if (d.type === 'discard') { const x = c.t.drafts[d.id]; if (!x) return ''; return '<div class="shade dark"><div class="dialog" role="alertdialog" aria-label="Discard draft"><h2>Discard this draft?</h2><p>Bed ' + c.S.patients[x.pid].bed + ', ' + PC.draftCount(x) + ' of ' + x.fields.length + ' values, measured ' + hm(x.at) + '. It has not been submitted and cannot be brought back.</p><div class="row">' + btn('Keep the draft', 'closedialog', { cls: 'main big grow' }) + btn('Discard', 'discard', { cls: 'big', d: { id: d.id } }) + '</div></div></div>'; }
    if (d.type === 'reply') { const a = c.S.asks[d.id], p = c.S.patients[a.pid]; return '<div class="shade dark"><div class="dialog" role="dialog" aria-label="Reply"><h2>Bed ' + p.bed + ', ' + hm(a.round) + ' round</h2><p>Tell ' + esc(PC.who(a.by)) + ' why nothing is shared yet:</p>' + ['Recording it now', 'Patient is away from the ward', 'Written on paper only', 'Need someone to cover this bed'].map(q => btn(q, 'reply', { cls: 'left', d: { id: d.id, v: q } })).join('') + btn('Cancel', 'closedialog') + '</div></div>'; }
    return '';
  }

  /* ---------- draw ---------- */
  // A window smaller than the smallest tablet, such as a small laptop with an enlarged display: the whole page is shown a little smaller, nothing is squeezed.
  function fit() {
    const w = root.innerWidth, h = root.innerHeight, z = w > h ? Math.min(1, w / 960, h / 540) : 1, s = rootEl.style;
    s.width = z < 1 ? w / z + 'px' : ''; s.height = z < 1 ? h / z + 'px' : ''; s.transform = z < 1 ? 'scale(' + z + ')' : '';
  }
  // The address changes at once; if a browser is late, its hashchange event draws the page instead.
  function leave(to) { root.location.replace('#/' + to); if (root.location.hash === '#/' + to) PC.render(); }
  // Something unforeseen broke. Nobody may be left with a dead page at a bedside: lead back to the start page, what was typed is already stored.
  // If the start page breaks as well, the stored data are damaged and the prototype starts again with clean demo data.
  let faults = 0;
  function fault(e) {
    root.console.error(e); if (++faults > 2) return;
    Object.assign(mem, { dialog: null, menu: false, reasons: false, wrong: null, hist: null, sheet: null, exp: null, fix: null, pick: null, panel: '', anew: true });
    rootEl.textContent = ''; if (faults === 2) PC.reset();
    PC.toast(faults === 1 ? 'Something went wrong. Everything typed is kept.' : 'The stored data were damaged. The demo starts again.'); leave(PC.home());
  }
  const safely = (f, ...a) => { try { return f(...a); } catch (e) { fault(e); } };
  function draw() { queued = false; safely(() => { show(); faults = 0; }); }
  function show() {
    const c = PC.ctx();
    if (!c.name) return leave(PC.home());
    // Back button of the tablet after Submit, or an address of somebody else's draft: that draft is not open any more.
    if (['record', 'review', 'compare'].includes(c.name)) {
      const d = c.t.drafts[c.a[0]];
      if (!d || d.uid !== c.u.id) { PC.toast('This draft is no longer open.'); return leave('ward'); }
      if (c.name === 'compare' && !PC.newerThan(c, d)) return leave('record/' + d.id);
      if (c.name === 'review' && !PC.draftReady(d)) return leave('record/' + d.id);
    }
    drawn = root.location.hash;
    const key = (c.u ? c.u.id : '-') + c.S.tablet + '|' + (c.name === 'lock' ? 'lock' : root.location.hash.split('?')[0]), fresh = key !== routeKey || !!mem.anew;
    if (fresh) {
      routeKey = key; mem.anew = false; guard(); mem.reasons = false; mem.declining = ''; mem.auto = null; mem.typed = false; if (c.name !== 'bed') mem.wrong = null;
      if (c.name === 'history') mem.fromHistory = root.location.hash.slice(2); else if (['ward', 'alerts', 'sheet', 'approvals', 'sync'].includes(c.name)) mem.fromHistory = '';
      if (SC[c.name].enter) SC[c.name].enter(c);
    }
    doc.documentElement.dataset.theme = PC.theme();
    const tc = doc.querySelector('meta[name="theme-color"]'); if (tc) tc.content = PC.theme() === 'night' ? '#18232C' : '#EEF2F6';
    const wipe = mem.wipe ? Math.ceil((mem.wipe - Date.now()) / 1000) : 0;
    PC.paint(rootEl, '<div class="app" data-k="app">' + top(c) + notice(c) + '<main class="view" data-k="v-' + esc(key) + '" id="view">' + SC[c.name].html(c) + '</main>' +
      (mem.menu && c.u ? menu(c) : '') + dialog(c) + (c.name === 'record' ? '' : PC.toastHTML()) +
      (wipe > 0 ? '<div class="wipe" data-k="wipe" role="status"><b>' + wipe + '</b><span style="font-size:20px">Touch is off. Wipe the glass.</span></div>' : '') + '</div>' + (PC.demoHTML ? PC.demoHTML(c) : ''));
    if (SC[c.name].after) SC[c.name].after(c);
    if (fresh && !mem.first) { const h = rootEl.querySelector('main h1'); if (h) h.focus({ preventScroll: true }); }
    if (fresh) guard();                                    // the moment counts from when the new screen can be seen, not from when drawing began
    mem.first = false; lastMin = hm(c.now);
  }
  PC.render = function () { if (!queued) { queued = true; Promise.resolve().then(draw); } };
  PC.toastHTML = () => mem.toast ? '<div class="toast" data-k="toast" role="status">' + esc(mem.toast) + '</div>' : '';
  PC.toast = function (text) { mem.toast = text; mem.toastAt = Date.now(); clearTimeout(mem.toastT); mem.toastT = setTimeout(() => { mem.toast = ''; PC.render(); }, 3800); PC.render(); };

  /* ---------- typing ---------- */
  const draftNow = () => { const r = parse(); return PC.user() && r.name === 'record' ? PC.tab().drafts[r.a[0]] : null; };
  const filled = (d, k) => ['ok', 'no'].includes(PC.fieldState(d, k));
  function setActive(d, k) { d.active = k; d.fresh = true; mem.auto = null; }
  // The app moves on by itself when a number is certainly complete. mem.auto remembers that, because hands are quicker than eyes:
  // Next field (or Enter) pressed out of habit has already happened and must not skip a field, and Delete still means the digit typed last.
  function advance(d) {
    const from = d.active, i = d.fields.indexOf(from), order = d.fields.slice(i + 1).concat(d.fields.slice(0, i));
    setActive(d, order.find(k => !filled(d, k)) || null); mem.auto = { id: d.id, from, to: d.active, t: 0 };
  }
  function type(d, k, quiet, at) {
    const a = mem.auto && mem.auto.id === d.id && mem.auto.to === d.active && !d.raw[d.active] ? mem.auto : null;
    if (a && a.to && k === 'next') {
      if (!a.t) { a.t = at; return quiet ? null : PC.toast(PC.F[a.to].label + ' is open already. Press Next field again to leave it empty.'); }
      if (at - a.t < C.twice.ms) return;
    }
    if (a && k === 'del') setActive(d, a.from);
    const key = d.active;
    if (k === 'prev' || k === 'next') {
      if (k === 'next' && key && ['bad', 'part'].includes(PC.fieldState(d, key))) return PC.toast(PC.entryError(d, key) || PC.F[key].label + ' is not complete yet.');
      const i = key ? d.fields.indexOf(key) : d.fields.length, j = i + (k === 'next' ? 1 : -1);
      if (j >= 0 && j < d.fields.length) setActive(d, d.fields[j]); else if (k === 'next') setActive(d, d.fields.find(q => !filled(d, q)) || null);
      return PC.commit();
    }
    if (!key) return PC.toast('All values are entered. Tap one to change it.');
    if (k === 'no') { mem.reasons = true; mem.reasonFor = 'one'; return PC.render(); }
    mem.reasons = false; d.time.first = d.time.first || Date.now();
    if (k === 'del') { d.raw[key] = (d.raw[key] || '').slice(0, -1); delete d.no[key]; d.fresh = false; d.time.back++; return PC.ops.touch(d); }
    let raw = d.fresh ? '' : d.raw[key] || '';               // first digit after choosing a field replaces the old number
    if (raw.length >= 3) return PC.toast('Three digits already. Use Delete to change them.');
    raw = PC.entry.add(raw, k); d.raw[key] = raw; delete d.no[key]; d.fresh = false; d.time.keys++;
    if (PC.entry.done(key, raw) && !PC.entryError(d, key)) advance(d);
    PC.ops.touch(d);
  }
  function pin(k) {
    const t = PC.tab(), uid = mem.pickUser || t.lastUser, s = PC.staff[uid];
    if ((t.waitUntil || 0) > Date.now()) return;
    if (!s || s.past) return PC.toast('Choose your name first.');
    if (mem.checking) return;
    mem.pin = k === 'del' ? mem.pin.slice(0, -1) : (mem.pin + k).slice(0, 4);
    if (mem.pin.length === 4) {
      const ok = mem.pin === s.pin; mem.checking = true;     // short pause: the fourth dot is seen, a bounced touch is lost
      setTimeout(() => {
        mem.checking = false; mem.pin = ''; mem.idle = Date.now();
        if (ok) { mem.pickUser = null; mem.tab = null; mem.pick = null; guard(); PC.ops.unlock(uid); PC.go(PC.access[s.role][0], true); } else PC.ops.wrongPin();
        PC.render();
      }, 200);
    }
    PC.render();
  }
  function fixType(k) {
    const x = mem.fix; if (!x || !['slip', 'other'].includes(x.why)) return;
    x.raw = k === 'del' ? x.raw.slice(0, -1) : x.raw.length < 3 ? PC.entry.add(x.raw, k) : x.raw; PC.render();
  }
  // at: when the key was pressed, in the time of the page.
  PC.typeKey = function (k, quiet, at = root.performance.now()) {
    if (!PC.user()) return /^\d$|^del$/.test(k) ? pin(k) : null;
    const d = draftNow(); if (d) return type(d, k, quiet, at);
    if (parse().name === 'correct') fixType(k);
  };

  /* ---------- what each button does ---------- */
  const X = PC.act = {
    go: d => PC.go(d.to), home: () => PC.go(PC.home()), why: d => PC.toast(d.why),
    pickuser(d) { if (mem.checking) return; mem.pickUser = d.v; mem.pin = ''; PC.render(); },
    wipe() { mem.menu = false; mem.wipe = Date.now() + C.wipeSecs * 1000; PC.render(); },
    flip() { PC.S.prefs.theme = PC.theme() === 'night' ? 'day' : 'night'; PC.commit(); },
    locknow() { lock('user'); },
    menu() { mem.menu = !mem.menu; PC.render(); }, closemenu() { mem.menu = false; PC.render(); }, closedialog() { mem.dialog = null; guard(); PC.render(); },
    switch() { lock('switch'); mem.pickUser = 'none'; PC.render(); },
    theme(d) { PC.S.prefs.theme = d.v; PC.commit(); }, padside(d) { PC.S.prefs.pad[PC.user().id] = d.v; PC.commit(); },

    filter(d) { mem.filter = d.v; PC.render(); }, alertf(d) { mem.alertf = d.v; PC.render(); },
    openbed(d) {
      mem.wrong = null; const u = PC.user(); if (!d.id) return;
      if (u.role === 'nurse') PC.go('bed/' + d.id); else PC.go('history/' + d.id);
    },
    wrist(d) {
      const c = PC.ctx(), p = c.S.patients[c.a[0]];
      if (d.id !== p.id) { mem.wrong = d.id ? { pid: p.id, id: d.id } : { pid: p.id, none: true }; guard(); return PC.render(); }
      const plan = PC.bedPlan(c, p); let dr = plan.draft;
      if (dr) { dr.time.broken = true; setActive(dr, dr.fields.find(k => !filled(dr, k)) || null); }
      else dr = PC.ops.startDraft(p.id, plan.kind, plan.opt);
      dr.matchedAt = PC.now(); dr.matchedIn = c.t.session.since; mem.wrong = null; PC.commit();
      PC.go((plan.draft && PC.newerThan(c, dr) ? 'compare/' : 'record/') + dr.id);
    },
    wristagain() { mem.wrong = null; guard(); PC.render(); },
    resume(d) {
      const t = PC.tab(), dr = t.drafts[d.id];
      // The wristband check holds until the tablet is locked. After that the nurse may be at another bed.
      if (dr.matchedIn === t.session.since && !PC.S.patients[dr.pid].discharged) return PC.go((PC.newerThan(PC.ctx(), dr) ? 'compare/' : 'record/') + dr.id);
      PC.go('bed/' + dr.pid + '?do=draft:' + dr.id);
    },
    field(d) { const x = draftNow(); mem.reasons = false; setActive(x, d.v); PC.commit(); },
    time(d) {
      const x = draftNow(), n = x.at + Number(d.v) * M; if (n > PC.now()) return PC.toast('The measurement cannot be later than now.');
      x.at = n; x.kept = true; PC.ops.touch(x);
    },
    source(d) { const x = draftNow(); x.source = d.v; PC.ops.touch(x); },
    keeptime() { draftNow().kept = true; PC.commit(); },
    restart() { const x = draftNow(); x.raw = {}; x.no = {}; x.at = PC.now(); setActive(x, x.fields[0]); PC.ops.touch(x); PC.toast('Cleared. Enter the new values.'); },
    reasonfor(d) { mem.reasonFor = d.v; PC.render(); }, noreason() { mem.reasons = false; PC.render(); },
    reason(d) {
      const x = draftNow(), ks = mem.reasonFor === 'all' ? x.fields.filter(k => PC.fieldState(x, k) === 'empty' || k === x.active) : [x.active];
      ks.forEach(k => { x.no[k] = d.v; x.raw[k] = ''; }); mem.reasons = false; mem.reasonFor = 'one'; advance(x); PC.ops.touch(x);
    },
    toreview() {
      const x = draftNow(); if (PC.draftReady(x)) return PC.go((PC.newerThan(PC.ctx(), x) ? 'compare/' : 'review/') + x.id);
      const bad = x.fields.find(k => ['bad', 'part'].includes(PC.fieldState(x, k))) || x.fields.find(k => PC.fieldState(x, k) === 'empty'), left = x.fields.filter(k => !filled(x, k));
      mem.reasons = false; setActive(x, bad); PC.commit(); PC.toast(PC.entryError(x, bad) || 'Still empty: ' + left.map(k => PC.F[k].label).join(', ') + '. Type the value or choose Not obtained.');
    },
    editfield(d) { const id = parse().a[0], x = PC.tab().drafts[id]; if (d.v) { setActive(x, d.v); PC.commit(); } PC.go('record/' + id); },
    notepick(d) { const x = PC.tab().drafts[parse().a[0]]; x.note = x.note === d.v ? '' : d.v; PC.commit(); },
    submit() { const x = PC.tab().drafts[parse().a[0]]; if (!x || !PC.draftReady(x)) return; guard(); if (PC.newerThan(PC.ctx(), x)) return PC.go('compare/' + x.id, true); PC.go('status/' + PC.ops.submit(x), true); },
    takeback(d) { const x = PC.ops.takeBack(d.id); if (!x) return PC.toast('Already sent. Use Request a correction.'); setActive(x, null); x.matchedIn = PC.tab().session.since; PC.commit(); PC.go('record/' + x.id); PC.toast('Back to draft. Nobody else has seen it.'); },
    askdiscard(d) { mem.dialog = { type: 'discard', id: d.id }; guard(); PC.render(); },
    discard(d) { mem.dialog = null; PC.ops.discard(d.id); guard(); PC.toast('Draft discarded.'); if (['bed', 'compare', 'record'].includes(parse().name)) PC.go('ward'); },
    keepearlier(d) { const x = PC.tab().drafts[d.id]; x.earlier = true; x.kept = true; PC.commit(); PC.go('record/' + x.id); },

    trend(d) { mem.hist = Object.assign({ h: 12 }, mem.hist, { plot: d.plot, view: 'chart' }); mem.pick = d.oid; PC.go('history/' + d.id); },
    plot(d) { mem.hist.plot = d.v; PC.render(); }, hours(d) { mem.hist.h = Number(d.v); PC.render(); }, hview(d) { mem.hist.view = d.v; PC.render(); }, pick(d) { mem.pick = d.id; PC.render(); },

    fixwhy(d) { mem.fix.why = d.v; PC.render(); }, fixfield(d) { const x = mem.fix; x.field = d.v; x.raw = ''; if (['time', 'patient'].includes(x.why)) x.why = 'slip'; PC.render(); },
    fixtime(d) { const n = mem.fix.at + Number(d.v) * M; if (n <= PC.now()) mem.fix.at = n; PC.render(); }, fixto(d) { mem.fix.to = d.v; PC.render(); },
    fixsend() {
      const c = PC.ctx(), e = c.v.byId[c.a[0]], x = mem.fix; if (PC.fixReady(e, x) !== true) return;
      const base = { oid: e.id, pid: e.pid, bed: e.o.bed, note: '' };
      if (x.why === 'time') PC.ops.askFix(Object.assign(base, { field: 'at', from: e.at, to: x.at, reason: PC.fixWhy(x) }));
      else if (x.why === 'patient') PC.ops.askFix(Object.assign(base, { field: 'patient', from: e.pid, to: x.to, reason: PC.fixWhy(x) }));
      else { const to = PC.entry.value(x.field, x.raw); PC.ops.askFix(Object.assign(base, { field: x.field, from: e.values[x.field], to, reason: x.why === 'slip' && PC.swapped(to, e.values[x.field]) ? 'Typing slip, digits swapped' : PC.fixWhy(x) })); }
      PC.go('obs/' + e.id + (['slip', 'other'].includes(x.why) ? '?k=' + x.field : ''), true); PC.toast(PC.tab().net === 'online' ? 'Request sent to the head nurse.' : 'Request saved on ' + PC.tab().label + '. It is sent when Wi-Fi returns.');
    },
    approve(d) { PC.ops.decide(d.id, true); guard(); PC.toast('Approved. The original value is kept.'); PC.go('approvals/' + d.id, true); },
    declineask(d) { mem.declining = d.id; guard(); PC.render(); }, decline(d) { mem.declining = ''; PC.ops.decide(d.id, false, d.v); guard(); PC.toast('Declined. The nurse can see your reason.'); },
    heldyes(d) { PC.ops.held(d.id, true); guard(); }, heldno(d) { PC.ops.held(d.id, false); guard(); },

    scope(d) { mem.sheet.scope = d.v; PC.render(); }, lens(d) { mem.sheet.lens = d.v; PC.render(); },
    cell(d) { mem.sheet.sel = d.id ? { pid: d.id, r: Number(d.r) } : null; PC.render(); },
    asknurse(d) { PC.ops.ask(d.id, Number(d.r), d.to); PC.toast('Sent to ' + PC.who(d.to) + '.'); }, askreply(d) { mem.dialog = { type: 'reply', id: d.id }; guard(); PC.render(); },
    reply(d) { PC.ops.answer(d.id, d.v); mem.dialog = null; guard(); PC.toast('Reply sent.'); },
    expone(d) { mem.exp = { who: 'one', period: 'shift', bed: d.bed }; PC.go('export'); },
    expwho(d) { mem.exp.who = d.v; PC.render(); }, expbed(d) { mem.exp.bed = d.v; PC.render(); }, expperiod(d) { mem.exp.period = d.v; PC.render(); }, print() { root.print(); },
    diagpick(d) { mem.diag = d.id; PC.render(); }, retry(d) { PC.ops.retry(d.t, d.id); },
    copylog(d) {
      const t = PC.S.tablets[d.t], text = t.log.map(e => hm(e.at) + '\t' + t.label + '\t' + e.ev + '\t' + e.id).join('\n');
      const fall = () => { const a = doc.createElement('textarea'); a.value = text; doc.body.appendChild(a); a.select(); let ok = false; try { ok = doc.execCommand('copy'); } catch (e) { /* not allowed */ } a.remove(); PC.toast(ok ? 'Log copied.' : 'Copying is blocked by this browser.'); };
      if (root.navigator.clipboard && root.isSecureContext) root.navigator.clipboard.writeText(text).then(() => PC.toast('Log copied.'), fall); else fall();
    }
  };
  function lock(why) { mem.toast = ''; mem.menu = false; mem.dialog = null; mem.pin = ''; mem.pickUser = null; mem.pick = null; mem.fromHistory = ''; PC.ops.lock(why); if (root.location.hash !== '#/') root.location.replace('#/'); PC.render(); }
  PC.lockNow = lock;

  /* ---------- touch ---------- */
  const inDemo = el => el.closest && el.closest('.strip, .demo');
  // Keys act when the finger lands. The click that follows when it lifts is the same touch: it must press nothing, neither the key again nor
  // what has come up in its place. With quick fingers or a slow tablet several landings come before the first click, so each one is remembered.
  let last = { k: '', t: 0 }, landings = [], down = -1e9, spot = [-999, -999];
  const near = (ev, x, y, r = C.sameSpot) => Math.hypot(ev.clientX - x, ev.clientY - y) < r;
  const lifted = ev => { const i = ev.detail > 0 ? landings.findIndex(l => near(ev, l.x, l.y) && landed(ev) - l.at < 1e4) : -1; if (i >= 0) landings.splice(i, 1); return i >= 0; };
  // hit: the last press that counted. Some people double-click everything and a wet glove lands twice. On the same spot right after it, that is
  // still the same press, whatever has opened under the finger. Only typing, minus and plus and the two arrows are repeated on purpose.
  // Measured by when the finger landed (at) and by when the tablet got round to it (t): on a tablet that hangs for a moment these are not the same.
  let hit = { el: null, key: '', t: 0, at: -1e9, x: 0, y: 0 };
  const STEPS = ['time', 'fixtime', 'pick', 'dclock'], within = (gap, ms) => gap >= 0 && gap < ms;
  const count = (el, ev, key) => { hit = { el, key, t: Date.now(), at: landed(ev), x: ev.clientX, y: ev.clientY }; };
  const again = (el, ev, step) => (within(landed(ev) - hit.at, step ? C.bounce.same : C.twice.ms) || (!step && since(hit.t) < C.twice.ms)) &&
    (el === hit.el || ((ev.type !== 'click' || ev.detail > 0) && Math.hypot(ev.clientX - hit.x, ev.clientY - hit.y) < C.twice.px));
  const echo = (el, ev) => !hit.key && again(el, ev);                               // a key that has come up under the second half of a double click
  function press(el, ev) {
    // Measured from landing to landing, not by when a busy tablet got round to it. A mouse does not bounce: a quick double click on 0 is 00.
    const k = el.dataset.key, at = landed(ev), gap = at - last.t;
    if (gap >= 0 && gap < (k === last.k && ev.pointerType !== 'mouse' ? C.bounce.same : C.bounce.any)) return;
    last = { k, t: at }; count(el, ev, k);
    safely(PC.typeKey, k, false, at);
    Promise.resolve().then(() => { const n = rootEl.querySelector('.key[data-key="' + k + '"]'); if (n) { n.classList.add('hit'); setTimeout(() => n.classList.remove('hit'), 130); } });
  }
  function wake() { mem.idle = Date.now(); if (PC.stayOn) PC.stayOn(); }
  const unsay = () => { if (mem.toast && Date.now() - mem.toastAt > 700) { mem.toast = ''; PC.render(); } };      // read or not, a message never stands in the way of the next touch
  function listen() {
    doc.addEventListener('pointerdown', ev => {
      down = landed(ev); const mark = () => { landings = landings.concat({ x: ev.clientX, y: ev.clientY, at: down }).slice(-12); };
      if (mem.wipe) return mark();
      const demo = inDemo(ev.target), left = PC.lockLeft(), warned = left != null && left <= C.lockWarn, back = near(ev, ...spot);
      wake(); if (!guarded()) spot = [ev.clientX, ev.clientY]; if (warned) PC.render();      // spot: where the finger was when the screen changed
      if (!demo) unsay();
      // The lock warning moves the page a little when it goes, so the touch that answers it presses nothing else.
      const el = ev.target.closest('.key[data-key]');
      if ((el || warned) && !demo) mark(); else landings = landings.filter(l => !near(ev, l.x, l.y, C.sameSpot * 1.5));      // a new touch here: what a sliding finger left behind is over
      // Keys answer when the finger lands, not when it lifts: a finger that slides on gel still counts.
      if (el && !demo) { ev.preventDefault(); if (ev.button > 0 || late() || (back && guarded()) || echo(el, ev)) return; spot = [-999, -999]; press(el, ev); }
      const chart = ev.target.closest('.chartbox'); if (chart && chart.nearest) { const id = chart.nearest(ev.clientX); if (id) { mem.pick = id; PC.render(); } }
      if (ev.target.closest('[data-hold="demo"]')) mem.holdT = setTimeout(() => { PC.S.demo.tab = !PC.S.demo.tab; PC.commit(); }, 1500);
    });
    doc.addEventListener('pointermove', ev => { const chart = ev.target.closest && ev.target.closest('.chartbox'); if (chart && chart.nearest && (ev.pointerType === 'mouse' || ev.buttons)) { const id = chart.nearest(ev.clientX); if (id && id !== mem.pick) { mem.pick = id; PC.render(); } } }, { passive: true });
    ['pointerup', 'pointercancel'].forEach(n => doc.addEventListener(n, () => clearTimeout(mem.holdT)));
    doc.addEventListener('click', ev => {
      if (mem.wipe) return;
      const k = ev.target.closest('.key[data-key]'), done = lifted(ev);
      // Screen readers and keyboards send a click only. After a finger or a mouse the key has answered already.
      if (k) { if (!done && !(ev.detail && landed(ev) - down < 1000) && !guarded() && !echo(k, ev)) press(k, ev); return; }
      if (done) return;
      const el = ev.target.closest('[data-act]'); if (!el) return;
      const twice = again(el, ev, STEPS.includes(el.dataset.act));
      if (!twice && guarded() && !inDemo(el)) return;
      count(el, ev, ''); if (twice) return;
      const f = X[el.dataset.act]; if (f) safely(f, el.dataset, el, ev);
    });
    doc.addEventListener('keydown', ev => {
      wake(); if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (ev.key === 'Escape') { if (mem.menu || mem.dialog || mem.panel || mem.wipe) { mem.menu = mem.panel = false; mem.dialog = null; mem.wipe = 0; PC.render(); } return; }
      if (mem.wipe) return;
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('tr[data-act]')) { ev.preventDefault(); return ev.target.click(); }
      const d = draftNow(); if (mem.dialog || !(d || !PC.user() || parse().name === 'correct')) return;
      // A laptop. Digits by the place of the key as well: some keyboards have other characters in that row, and a number pad may have Num Lock off.
      const n = /^\d$/.test(ev.key) ? ev.key : (/^(?:Digit|Numpad)(\d)$/.exec(ev.code) || [])[1];
      if (n || ev.key === 'Backspace') { ev.preventDefault(); if (n && ev.repeat) return; unsay(); PC.typeKey(n || 'del'); mem.typed = true; return; }
      // Enter or a space after a number means: next. It must not press the button that was clicked before the typing began.
      if ((ev.key === 'Enter' || ev.key === ' ') && (mem.typed || !(doc.activeElement && doc.activeElement.closest('button, a')))) { ev.preventDefault(); if (d && !ev.repeat) PC.typeKey('next', true, landed(ev)); }
      else if (d && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { ev.preventDefault(); PC.typeKey(ev.key === 'ArrowRight' ? 'next' : 'prev', true, landed(ev)); }
    });
    doc.addEventListener('focusin', () => { mem.typed = false; });             // somebody walks through the buttons with Tab: Enter presses them again
    root.addEventListener('hashchange', () => { mem.menu = false; guard(); PC.render(); });
    const sized = () => { fit(); PC.render(); };
    root.addEventListener('resize', () => { sized(); clearTimeout(mem.sizeT); mem.sizeT = setTimeout(sized, 350); });      // some tablets report the new size a moment after they were turned
    doc.body.addEventListener('touchstart', () => {}, { passive: true });      // without it an iPad shows no pressed state on buttons
    root.addEventListener('storage', ev => { if (ev.key === 'pulsecare.v1' && ev.newValue) { PC.pull(ev.newValue); PC.render(); } });
    const sleep = () => { if (!mem.hiddenAt) { mem.hiddenAt = Date.now(); if (PC.tab().session) PC.tab().session.touch = mem.idle; PC.save(); } };
    const back = () => { if (!mem.hiddenAt) return; const away = Date.now() - mem.idle, lim = PC.S.prefs.autolock; mem.hiddenAt = 0; PC.resume(); if (PC.user() && lim && away > lim * 1000) lock('idle'); PC.render(); };
    doc.addEventListener('visibilitychange', () => doc.hidden ? sleep() : back());
    root.addEventListener('pagehide', sleep); root.addEventListener('pageshow', back);
  }
  PC.lockLeft = () => { const l = PC.S.prefs.autolock; return l && PC.user() ? Math.max(0, l - Math.floor((Date.now() - mem.idle) / 1000)) : null; };

  /* ---------- heartbeat ---------- */
  let beat = 0;
  function tick() {
    if (doc.hidden) return;
    beat++; PC.tick();
    const left = PC.lockLeft(), t = PC.tab();
    if (left === 0) { lock('idle'); PC.toast('Locked after ' + (PC.S.prefs.autolock >= 60 ? PC.S.prefs.autolock / 60 + ' min' : PC.S.prefs.autolock + ' s') + ' without touch.'); return; }
    if (mem.wipe && Date.now() >= mem.wipe) { mem.wipe = 0; wake(); PC.render(); }
    const live = mem.wipe || (left != null && left <= C.lockWarn) || t.outbox.some(x => x.state === 'hold') || (t.waitUntil || 0) > Date.now() - 1000;
    if (hm(PC.now()) !== lastMin || (live && beat % 2 === 0)) PC.render();
    if (beat % 40 === 0 && doc.hasFocus()) { if (t.session) t.session.touch = mem.idle; PC.save(); }
    if (parse().name === 'obs' && PC.user() && beat % 4 === 0) { const id = parse().a[0]; if (PC.S.obs[id]) PC.ops.seen(PC.user().id, [id]); }
  }
  PC.start = function () {
    rootEl = doc.getElementById('root');
    try { PC.load(); } catch (e) { PC.reset(); }             // stored data of the right version, but incomplete
    PC.changed(PC.render); mem.first = true; listen(); fit(); draw(); setInterval(tick, 250);
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
