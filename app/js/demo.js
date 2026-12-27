/* The presenter's tools. Everything in here is outside the product: a grey strip below the app and a panel on demand. */
(function (root) {
  'use strict';
  const PC = root.PC, { ico, seg } = PC.ui, { at, hm, M, H } = PC.t, esc = PC.esc, mem = PC.mem, X = PC.act;
  const MAI = 'ICU-14089', ANH = 'ICU-14106';

  /* ---------- what the bedside monitor shows, so that there is something to copy ---------- */
  function monitor(c) {
    const r = c.name, d = c.t.drafts[c.a[0]], x = c.t.outbox.find(y => y.id === c.a[0]);
    const pid = r === 'bed' ? c.a[0] : d ? d.pid : x ? x.data.pid : null, p = pid && c.S.patients[pid];
    if (!p || c.u.role !== 'nurse') return null;
    const set = (c.S.demo.mon || {})[pid], l = c.v.byPid[pid], last = k => { for (let i = l.length - 1; i >= 0; i--) if (l[i].values[k] != null && !PC.flagSide(k, l[i].values[k])) return l[i].values[k]; return null; };
    const v = set || (pid === MAI ? { sbp: 118, dbp: 76, hr: 74, rr: 16, spo2: 97, temp: 36.8 } : pid === ANH ? { sbp: 134, dbp: 81, hr: 79, rr: 17, spo2: 95, temp: 36.9 } : { sbp: last('sbp') || 124, dbp: last('dbp') || 72, hr: last('hr') || 80, rr: last('rr') || 16, spo2: last('spo2') || 97, temp: last('temp') || 36.8 });
    return { p, v };
  }

  const b = (label, act, d, on) => '<button type="button" data-act="' + act + '"' + PC.ui.data(d) + (on != null ? ' aria-pressed="' + on + '"' : '') + '>' + label + '</button>';
  PC.demoHTML = function (c) {
    const S = c.S, t = c.t, dm = S.demo; if (!dm.tab) return '';
    const m = c.u && monitor(c), off = t.net !== 'online';
    const mid = !c.u ? 'Demo PINs: ' + Object.values(PC.staff).filter(s => s.pin).map(s => s.name + ' <b>' + s.pin + '</b>').join(', ')
      : m ? '<span class="mon"><i>Monitor at Bed ' + m.p.bed + '</i> BP <b>' + m.v.sbp + '/' + m.v.dbp + '</b> HR <b>' + m.v.hr + '</b> RR <b>' + m.v.rr + '</b> SpO₂ <b>' + m.v.spo2 + '</b> T <b>' + m.v.temp.toFixed(1) + '</b></span> <span class="wb">Wristband <b>' + m.p.id + '</b></span>'
      : 'Simulated ward and patients. No server, no real data.';
    return '<aside class="strip" data-k="strip" aria-label="Demo controls">' + b('Tablet ' + t.label, 'dtab', { v: S.tablet === 'T3' ? 'T1' : 'T3' }) + b(t.net === 'weak' ? 'Wi-Fi weak' : off ? 'Wi-Fi off' : 'Wi-Fi on', 'dnet', { v: off ? 'online' : 'offline' }, !off) + b('+5 min', 'dclock', { v: 5 }) + '<div class="mid">' + mid + '</div>' + b('Why?', 'dpanel', { v: 'why' }, mem.panel === 'why') + b('Demo', 'dpanel', { v: 'demo' }, mem.panel === 'demo') + '</aside>' + (mem.panel ? panel(c) : '');
  };

  function panel(c) {
    const S = c.S, t = c.t, dv = mem.device || {};
    const head = h => '<div class="demo-h"><h2>' + h + '</h2>' + b('Close', 'dpanel', { v: '' }) + '</div>';
    if (mem.panel === 'why') {
      const l = PC.notes[c.name] || [];
      return '<aside class="demo" data-k="why" aria-label="Design notes">' + head('Why is it like this?') + l.map(n => '<section class="why"><h3>' + esc(n[0]) + '</h3><p>' + esc(n[1]) + '</p><p>' + esc(n[2]) + '</p><p class="kind">' + n[3] + '</p></section>').join('') + '<p class="fine">Turn numbers refer to the official interview log of 8 November 2026 (20 turns).</p></aside>';
    }
    const T = S.timer, scenes = [['start', '1. Start of the round, 22:12'], ['resume', '2. Huong was called away'], ['offline', '3. Recorded without Wi-Fi'], ['spo2', '4. SpO₂ 82 %, patient talking'], ['shift', '5. End of shift, head nurse']];
    const last = T ? '<b>' + (T.ms / 1000).toFixed(1) + ' s</b> from opening the form to Submit, Bed ' + T.bed + ', ' + T.keys + ' digits, ' + T.back + ' deleted' + (T.broken ? '. Interrupted, do not count it' : '') : 'No reading submitted yet';
    return '<aside class="demo" data-k="demo" aria-label="Demo panel">' + head('Demo controls') +
      '<h3>Go to a scene</h3><div class="list">' + scenes.map(s => b(s[1], 'dscene', { v: s[0] })).join('') + '</div>' +
      '<h3>Simulated tablet</h3>' + seg([['T3', 'T-03 Bay B'], ['T1', 'T-01 Station']], S.tablet, 'dtab', { cls: 'full', label: 'Tablet' }) +
      '<h3>Simulated ward Wi-Fi for ' + t.label + '</h3>' + seg([['online', 'On'], ['weak', 'Weak'], ['offline', 'Off']], t.net, 'dnet', { cls: 'full', label: 'Ward Wi-Fi' }) +
      '<h3>Battery</h3>' + seg([[82, '82 %'], [14, '14 %'], [4, '4 %']], t.battery, 'dbat', { cls: 'full', label: 'Battery' }) +
      '<h3>Ward clock ' + hm(c.now) + '</h3>' + seg([[1, '+1 min'], [5, '+5'], [15, '+15'], [30, '+30']], '', 'dclock', { cls: 'full', label: 'Clock' }) +
      '<h3>Lock after no touch</h3>' + seg([[30, '30 s'], [120, '2 min'], [0, 'Never']], S.prefs.autolock, 'dlock', { cls: 'full', label: 'Auto-lock' }) +
      '<h3>Things that happen on a ward</h3><div class="list">' + b('Long records Bed 05 now, on T-01', 'devent', { v: 'other' }) + b('Beds 05 and 06 swap places', 'devent', { v: 'swap' }) + b('Bed 05 is discharged', 'devent', { v: 'out' }) + '</div>' +
      '<h3>Last entry, real time</h3><p>' + last + '.</p>' +
      '<h3>This device, not simulated</h3><p>Internet: <b>' + (root.navigator.onLine ? 'connected' : 'not connected') + '</b><br>Offline copy: <b>' + esc(dv.copy || 'checking') + '</b><br>Running as: <b>' + esc(dv.mode || '') + '</b><br>Screen: <b>' + (dv.lamp ? 'kept on by the app' : 'follows the settings of this device') + '</b><br>Storage: <b>' + (PC.storageOk ? 'working' : 'blocked') + '</b>, version ' + PC.VERSION + '</p>' + (dv.update ? b('Load the new version', 'dupdate') : '') +
      '<div class="list">' + '<a href="design-system.html">Design system</a><a href="touch-test.html">Touch test with gloves</a>' + '</div>' +
      '<div class="list">' + b('Hide this strip (hold the clock to bring it back)', 'dhide') + b(mem.sure ? 'Tap again to erase all demo data' : 'Reset all demo data', 'dreset') + '</div></aside>';
  }

  /* ---------- scenes ---------- */
  const rec = (id, pid, time, by, values, more) => { const S = PC.S, p = S.patients[pid]; S.obs[id] = Object.assign({ id, pid, enc: p.enc, bed: p.bed, at: time, by, tablet: id.split('-')[0], source: 'monitor', kind: 'round', values, no: {}, repeatOf: null, note: '', submittedAt: time + M, sharedAt: time + M }, more); };
  const V1 = { sbp: 118, dbp: 76, hr: 74, rr: 16, spo2: 97, temp: 36.8 };
  const draft = (uid, pid, time, raw) => ({ id: 'd1', uid, pid, enc: PC.S.patients[pid].enc, bed: PC.S.patients[pid].bed, kind: 'round', fields: PC.KEYS.slice(), repeatOf: null, raw, no: {}, at: time, source: 'monitor', note: '', active: 'rr', fresh: true, savedAt: time + M, startedAt: time, matchedAt: time, matchedIn: 0, time: { open: Date.now(), first: 0, keys: 0, back: 0, broken: true } });
  const enter = (tid, uid) => { const S = PC.S; S.tablet = tid; const t = S.tablets[tid]; t.session = uid ? { uid, since: PC.now(), touch: Date.now(), checked: {} } : null; if (uid) t.lastUser = uid; };
  const SCENES = {
    start() { return ''; },
    resume() {
      const S = PC.S, t = S.tablets.T3; PC.setClock(at(22, 21)); t.dn = 1; t.drafts.d1 = draft('H-017', MAI, at(22, 14), { sbp: '118', dbp: '76', hr: '74' });
      t.lastUser = 'H-017'; t.lockedAt = at(22, 15); return '';
    },
    offline() {
      const S = PC.S, t = S.tablets.T3; PC.setClock(at(22, 20)); t.net = 'offline'; t.lastContact = at(22, 13); t.next = 215; t.dn = 1;
      const d = draft('H-017', MAI, at(22, 14), { sbp: '118', dbp: '76', hr: '74', rr: '16', spo2: '97', temp: '368' }); d.reserved = 'T3-214';
      t.outbox.push({ type: 'obs', id: 'T3-214', state: 'waiting', tries: 0, holdUntil: 0, draft: d, data: { id: 'T3-214', pid: MAI, enc: 'E-52', bed: '05', at: at(22, 14), by: 'H-017', tablet: 'T3', source: 'monitor', kind: 'round', values: Object.assign({}, V1), no: {}, repeatOf: null, note: '', submittedAt: at(22, 15), sharedAt: null } });
      t.log.push({ at: at(22, 13), ev: 'Ward Wi-Fi lost', id: '' }, { at: at(22, 15), ev: 'Saved on tablet', id: 'T3-214' });
      enter('T3', 'H-017'); return 'sync';
    },
    rounds() {
      const S = PC.S; rec('T3-214', MAI, at(22, 14), 'H-017', Object.assign({}, V1)); rec('T3-216', MAI, at(22, 30), 'L-024', { spo2: 82 }, { kind: 'extra', note: 'Patient moving' }); S.tablets.T3.next = 217;
      const q = S.tablets.T2.outbox.shift(); if (q) { S.obs[q.id] = Object.assign({}, q.data, { sharedAt: at(22, 24) }); S.tablets.T2.net = 'online'; S.tablets.T2.reported = { at: at(22, 24), pending: [] }; S.tablets.T2.log.push({ at: at(22, 24), ev: 'Stored by the ward system', id: q.id }); }
    },
    spo2() {
      SCENES.rounds(); PC.setClock(at(22, 31)); rec('T3-215', ANH, at(22, 18), 'H-017', { sbp: 134, dbp: 81, hr: 79, rr: 17, spo2: 95, temp: 36.9 });
      PC.S.demo.mon = { [MAI]: Object.assign({}, V1, { spo2: 96 }) }; enter('T3', 'L-024'); return 'alerts';
    },
    shift() {
      const S = PC.S; SCENES.rounds(); PC.setClock(at(22, 50)); rec('T3-217', MAI, at(22, 33), 'L-024', { spo2: 96 }, { kind: 'repeat', repeatOf: 'T3-216', note: 'Probe repositioned' }); S.tablets.T3.next = 218;
      S.corrections['C3-01'] = { id: 'C3-01', oid: 'T3-212', pid: MAI, bed: '05', field: 'hr', from: 47, to: 74, reason: 'Typing slip, digits swapped', note: '', by: 'L-024', at: at(22, 40), sharedAt: at(22, 40), status: 'waiting', decidedBy: null, decidedAt: null, reply: '' }; S.tablets.T3.cn = 1;
      enter('T1', 'N-002'); return 'sheet';
    }
  };
  function scene(n) {
    const keep = PC.S.prefs, tab = PC.S.demo.tab;
    PC.S = PC.seed(); PC.S.prefs = keep; PC.S.demo.tab = tab; PC.setClock(at(22, 12));
    Object.assign(mem, { filter: 'all', alertf: 'all', pin: '', pickUser: null, hist: null, sheet: null, exp: null, pick: null, fix: null, wrong: null, dialog: null, menu: false, toast: '', tab: null, idle: Date.now(), diag: null, reasons: false, declining: '', fromHistory: '', anew: true });
    const to = SCENES[n]();
    PC.commit(); PC.guard();
    if (to) PC.go(to); else if (root.location.hash.length > 2) root.location.hash = '#/';
    PC.render();
  }
  PC.scene = scene;

  Object.assign(X, {
    dpanel(d) { mem.panel = mem.panel === d.v ? '' : d.v; mem.sure = false; PC.render(); },
    dtab(d) { mem.menu = false; mem.tab = null; mem.pin = ''; mem.pickUser = null; mem.idle = Date.now(); PC.S.tablet = d.v; const u = PC.user(); PC.commit(); const h = '#/' + (u ? PC.access[u.role][0] : ''); if (root.location.hash !== h) root.location.hash = h; PC.toast('You are now holding ' + PC.tab().label + ', ' + PC.tab().place + '.'); },
    dnet(d) { PC.ops.setNet(PC.S.tablet, d.v); },
    dbat(d) { const t = PC.tab(); t.battery = Number(d.v); t.charging = false; PC.commit(); },
    dclock(d) { PC.shiftClock(Number(d.v) * M); PC.commit(); },
    dlock(d) { PC.S.prefs.autolock = Number(d.v); mem.idle = Date.now(); PC.stayOn(); PC.commit(); },
    dscene(d) { mem.panel = ''; scene(d.v); },
    devent(d) {
      const S = PC.S, now = PC.now(), mai = S.patients[MAI], anh = S.patients[ANH];
      if (d.v === 'other') { const t1 = S.tablets.T1; rec('T1-' + t1.next++, MAI, now, 'L-024', { sbp: 121, dbp: 77, hr: 76, rr: 16, spo2: 96, temp: 36.9 }, { submittedAt: now, sharedAt: now }); PC.toast('Long recorded Bed ' + mai.bed + ' on T-01.'); }
      if (d.v === 'swap') { [mai.bed, anh.bed] = [anh.bed, mai.bed]; PC.toast('The patients of Beds 05 and 06 have changed places.'); }
      if (d.v === 'out') { mai.discharged = now; PC.toast('The patient of Bed ' + mai.bed + ' was discharged at ' + hm(now) + '.'); }
      PC.commit();
    },
    dhide() { PC.S.demo.tab = false; mem.panel = ''; PC.commit(); PC.toast('Hold the clock for 1.5 s, or restart the app, to show the demo strip again.'); },
    dreset() { if (!mem.sure) { mem.sure = true; return PC.render(); } mem.sure = false; mem.panel = ''; const { theme, autolock } = PC.S.prefs; PC.reset(); Object.assign(PC.S.prefs, { theme, autolock }); scene('start'); PC.toast('Demo data reset.'); },
    dupdate() { if (PC.applyUpdate) PC.applyUpdate(); }
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
