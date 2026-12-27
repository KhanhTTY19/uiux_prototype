/* State, storage in the browser, and every operation that changes data. */
(function (root) {
  'use strict';
  const PC = root.PC, { M, H, hm } = PC.t, C = PC.cfg, KEY = 'pulsecare.v1', VER = 4;             // a new VER makes tablets drop data saved by an older build
  let anchor = Date.now(), timer = null;
  const subs = [];
  PC.S = null;
  PC.real = () => Date.now();
  PC.now = () => PC.S.clock.base + (Date.now() - anchor);   // the demo clock stands still while the app is closed
  PC.tab = () => PC.S.tablets[PC.S.tablet];
  PC.user = () => { const s = PC.tab().session; return s ? PC.staff[s.uid] : null; };
  PC.changed = fn => subs.push(fn);

  PC.storageOk = true;
  function write() {
    timer = null;
    PC.S.clock.base = PC.now(); anchor = Date.now();
    try { root.localStorage.setItem(KEY, JSON.stringify(PC.S)); PC.storageOk = true; } catch (e) { PC.storageOk = false; }
  }
  PC.save = write;
  // Drafts must survive a sudden lock or a dead battery, so a change is written at once, not later.
  PC.commit = function () { write(); subs.forEach(f => f()); };
  PC.load = function () {
    let s = null;
    try { s = JSON.parse(root.localStorage.getItem(KEY)); } catch (e) { /* damaged or blocked storage: start fresh */ }
    PC.S = s && s.v === VER ? s : PC.seed();
    PC.S.demo.tab = true;                                    // a hidden demo strip is back after a restart
    anchor = Date.now();
    Object.values(PC.S.tablets).forEach(t => {               // anything caught half-way through sending goes back to the queue
      t.outbox.forEach(x => { if (x.state === 'sending') x.state = 'waiting'; });
    });
    const t = PC.tab(), limit = PC.S.prefs.autolock;
    if (t.session && limit && Date.now() - (t.session.touch || 0) > limit * 1000) PC.ops.lock('closed');
    write();
  };
  // The app is open in a second tab and that one has just saved. Take its data over without writing, or the two tabs would answer each other for ever.
  PC.pull = function (text) { try { const s = JSON.parse(text); if (s && s.v === VER) { PC.S = s; anchor = Date.now(); } } catch (e) { /* ignore half-written data */ } };
  PC.resume = () => { anchor = Date.now(); };
  PC.shiftClock = ms => { PC.S.clock.base = PC.now() + ms; anchor = Date.now(); };
  PC.setClock = ms => { PC.S.clock.base = ms; anchor = Date.now(); };
  PC.reset = function () { PC.S = PC.seed(); anchor = Date.now(); write(); subs.forEach(f => f()); };

  const log = (t, ev, id) => { t.log.push({ at: PC.now(), ev, id: id || '' }); if (t.log.length > 60) t.log.shift(); };
  const pendingOf = t => t.outbox.filter(x => x.type === 'obs').map(x => ({ pid: x.data.pid, id: x.id, at: x.data.at }));

  const ops = PC.ops = {
    /* ---------- people ---------- */
    unlock(uid) {
      const t = PC.tab();
      t.session = { uid, since: PC.now(), touch: Date.now(), checked: {} };
      t.lastUser = uid; t.tries = 0;
      PC.commit();
    },
    lock(why) {
      const t = PC.tab();
      if (!t.session) return;
      Object.keys(t.drafts).forEach(id => { if (!PC.draftTyped(t.drafts[id])) delete t.drafts[id]; });
      t.lastUser = t.session.uid; t.lockedAt = PC.now(); t.lockWhy = why || ''; t.session = null;
      PC.commit();
    },
    wrongPin() {
      const t = PC.tab();
      t.tries = (t.tries || 0) + 1;
      if (t.tries >= C.pinTries) { t.tries = 0; t.waitUntil = Date.now() + C.pinWait * 1000; }
      PC.commit();
    },
    checked(pid) { const s = PC.tab().session; s.checked[pid] = PC.now(); PC.commit(); },

    /* ---------- drafts ---------- */
    // kind: round (all six) | extra (any) | fill (what a round still lacks) | repeat (one flagged value again)
    startDraft(pid, kind, opt) {
      const t = PC.tab(), u = PC.user(), p = PC.S.patients[pid]; opt = opt || {};
      const same = Object.values(t.drafts).find(d => d.uid === u.id && d.pid === pid && d.kind === kind && (d.repeatOf || null) === (opt.repeatOf || null));
      if (same) return same;
      t.dn = (t.dn || 0) + 1;
      const d = t.drafts['d' + t.dn] = {
        id: 'd' + t.dn, uid: u.id, pid, enc: p.enc, bed: p.bed, kind, fields: opt.fields || PC.KEYS.slice(), repeatOf: opt.repeatOf || null,
        raw: {}, no: {}, at: PC.now(), source: 'monitor', note: '', active: (opt.fields || PC.KEYS)[0], fresh: true, savedAt: null, startedAt: PC.now(),
        time: { open: Date.now(), first: 0, keys: 0, back: 0, broken: false }
      };
      PC.commit();
      return d;
    },
    touch(d) { d.savedAt = PC.now(); PC.commit(); },
    discard(id) { delete PC.tab().drafts[id]; PC.commit(); },

    /* ---------- submit, undo, take back ---------- */
    submit(d) {
      const t = PC.tab(), id = d.reserved || t.id + '-' + String(t.next++).padStart(3, '0'), now = PC.now(), values = {}, no = {};
      d.fields.forEach(k => {
        if (PC.fieldState(d, k) === 'ok') values[k] = PC.entry.value(k, d.raw[k]);
        else if (d.no[k]) no[k] = d.no[k];
      });
      d.reserved = id;                                       // the ID never changes, so sending twice cannot create two records
      const data = {
        id, pid: d.pid, enc: d.enc, bed: d.bed, at: d.at, by: d.uid, tablet: t.id, source: d.source, kind: d.kind === 'fill' ? 'round' : d.kind,
        values, no, repeatOf: d.repeatOf, note: d.note, submittedAt: now, sharedAt: null
      };
      PC.S.timer = { ms: Date.now() - d.time.open, first: d.time.first ? d.time.first - d.time.open : 0, keys: d.time.keys, back: d.time.back, broken: d.time.broken, bed: d.bed, n: Object.keys(values).length, at: now };
      t.outbox.push({ type: 'obs', id, data, draft: d, state: 'hold', holdUntil: Date.now() + C.undoMs, tries: 0 });
      delete t.drafts[d.id];
      log(t, 'Saved on tablet', id);
      report(t); PC.commit();
      return id;
    },
    // Nobody else has seen it yet, so its author may change anything. The reading becomes a draft again.
    takeBack(id) {
      const t = PC.tab(), i = t.outbox.findIndex(x => x.id === id), x = t.outbox[i];
      if (!x || x.state === 'sending') return null;
      t.outbox.splice(i, 1);
      if (x.type === 'obs') { x.draft.fresh = true; x.draft.time.broken = true; t.drafts[x.draft.id] = x.draft; }
      log(t, 'Taken back by author', id);
      report(t); PC.commit();
      return x.draft || x;
    },

    /* ---------- network ---------- */
    setNet(tid, net) {
      const t = PC.S.tablets[tid], was = t.net;
      if (was === net) return;
      if (was === 'online') t.lastContact = PC.now();
      t.net = net;
      log(t, net === 'online' ? 'Ward Wi-Fi back' : net === 'weak' ? 'Ward Wi-Fi weak' : 'Ward Wi-Fi lost');
      if (net === 'online') t.outbox.forEach((x, i) => { if (x.state === 'waiting' || x.state === 'held') { x.state = 'waiting'; x.tries = x.tries || 0; x.goAt = Date.now() + 500 + i * 500; } });
      report(t); PC.commit();
    },
    retry(tid, id) {
      const t = PC.S.tablets[tid], x = t.outbox.find(y => y.id === id);
      if (x) { x.state = 'sending'; x.sentAt = Date.now(); x.forced = t.net !== 'offline'; PC.commit(); return; }
      if (PC.S.obs[id]) { log(t, 'Sent again: already stored, nothing added', id); PC.commit(); }
    },

    /* ---------- corrections ---------- */
    askFix(c) {
      const t = PC.tab(), u = PC.user(); t.cn = (t.cn || 0) + 1;
      const id = 'C' + t.id.slice(1) + '-' + String(t.cn).padStart(2, '0');
      const data = Object.assign({ id, by: u.id, at: PC.now(), sharedAt: null, status: 'waiting', decidedBy: null, decidedAt: null, reply: '' }, c);
      t.outbox.push({ type: 'corr', id, data, state: 'hold', holdUntil: Date.now() + 1200, tries: 0 });
      log(t, 'Correction request saved', id); PC.commit();
      return id;
    },
    decide(id, ok, reply) {
      const c = PC.S.corrections[id], u = PC.user(), now = PC.now();
      if (!c || c.status !== 'waiting') return;
      Object.assign(c, { status: ok ? 'approved' : 'declined', decidedBy: u.id, decidedAt: now, reply: reply || '' });
      if (ok && c.field === 'patient') {                     // wrong patient: hide it there, copy it to the right one, keep both linked
        const o = PC.S.obs[c.oid], q = PC.S.patients[c.to], t = PC.tab(), nid = t.id + '-' + String(t.next++).padStart(3, '0');
        PC.S.obs[nid] = Object.assign({}, o, { id: nid, pid: q.id, enc: q.enc, bed: q.bed, movedFrom: o.id, submittedAt: now, sharedAt: now });
        c.copy = nid;
      }
      PC.commit();
    },
    held(id, ok) {
      const h = (PC.S.held || {})[id]; if (!h) return;
      if (ok) PC.S.obs[id] = Object.assign({}, h.data, { sharedAt: PC.now(), heldBy: PC.user().id });
      h.done = ok ? 'accepted' : 'returned'; h.doneAt = PC.now();
      PC.commit();
    },

    /* ---------- head nurse asks someone to look at a gap ---------- */
    ask(pid, round, to) {
      const S = PC.S; S.askN = (S.askN || 0) + 1;
      S.asks['Q' + S.askN] = { id: 'Q' + S.askN, pid, round, to, by: PC.user().id, at: PC.now(), reply: '' };
      PC.commit();
    },
    answer(id, text) { const a = PC.S.asks[id]; a.reply = text; a.replyAt = PC.now(); a.replyBy = PC.user().id; PC.commit(); },
    seen(uid, ids) {
      const l = PC.S.seen[uid] = PC.S.seen[uid] || []; let n = 0;
      ids.forEach(i => { if (!l.includes(i)) { l.push(i); n++; } });
      if (n) PC.commit();
    }
  };

  function report(t) { if (t.net === 'online') t.reported = { at: PC.now(), pending: pendingOf(t) }; }

  function deliver(t, x) {
    const S = PC.S, now = PC.now();
    t.outbox = t.outbox.filter(y => y !== x);
    if (x.type === 'corr') { S.corrections[x.id] = Object.assign({}, x.data, { sharedAt: now }); log(t, 'Correction request stored', x.id); return; }
    const p = S.patients[x.data.pid];
    if (p.discharged || p.enc !== x.data.enc) {
      S.held = S.held || {}; S.held[x.id] = { id: x.id, data: x.data, at: now, why: 'The admission was closed at ' + hm(p.discharged || now) + ', before this reading reached the ward system.' };
      log(t, 'Held for the head nurse: admission closed', x.id); return;
    }
    if (S.obs[x.id]) { log(t, 'Already stored, nothing added', x.id); return; }
    S.obs[x.id] = Object.assign({}, x.data, { sharedAt: now });
    log(t, 'Stored by the ward system', x.id);
  }

  // Runs four times a second. Returns true when something on screen has to change.
  PC.tick = function () {
    const S = PC.S, real = Date.now(); let dirty = false;
    Object.values(S.tablets).forEach(t => {
      if (t.net === 'online') t.lastContact = PC.now();
      t.outbox.slice().forEach(x => {
        if (x.state === 'hold' && real >= x.holdUntil) { x.state = t.net === 'online' ? 'sending' : 'waiting'; x.sentAt = real; dirty = true; if (t.net === 'weak') { x.state = 'sending'; } }
        else if (x.state === 'waiting' && t.net === 'online' && real >= (x.goAt || 0)) { x.state = 'sending'; x.sentAt = real; dirty = true; }
        else if (x.state === 'sending' && real - x.sentAt >= (t.net === 'weak' && !x.forced ? 2500 : C.sendMs)) {
          dirty = true;
          if (t.net === 'online' || x.forced) deliver(t, x);
          else { x.tries++; x.state = 'waiting'; log(t, 'Send try ' + x.tries + ': timed out', x.id); }
        }
      });
      if (dirty) report(t);
    });
    if (dirty) PC.commit();
    return dirty;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
