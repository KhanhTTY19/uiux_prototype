/* Rules of the ward, no screen code: number entry, rounds, flags, and what one tablet is able to know. */
(function (root) {
  'use strict';
  const PC = root.PC, { M, H, hour } = PC.t, C = PC.cfg;

  /* ---------- number entry ---------- */
  // `raw` is the string of digits typed. Temperature gets its decimal point by itself: 368 is 36.8.
  PC.entry = {
    value(key, raw) {
      if (!raw) return null;
      return PC.F[key].dec && raw.length === 3 ? Number(raw) / 10 : Number(raw);
    },
    text(key, raw) {
      if (!raw) return '';
      return PC.F[key].dec && raw.length >= 2 ? raw.slice(0, 2) + '.' + raw.slice(2) : raw;
    },
    // 37 means 37.0 as soon as the field is left. While it is being typed the point waits for its last digit.
    full: (key, raw) => raw && PC.F[key].dec && raw.length === 2 ? raw + '0' : raw,
    // Somebody who writes 076 on paper means 76.
    add: (raw, digit) => (raw + digit).replace(/^0+(?=\d)/, ''),
    // empty | part (may still become valid) | ok | bad (no further digit can make it valid)
    state(key, raw) {
      if (!raw) return 'empty';
      const f = PC.F[key], v = this.value(key, raw);
      if (f.dec) {
        if (raw.length === 1) return v * 10 + 9 < f.min || v * 10 > f.max ? 'bad' : 'part';
        return v < f.min || v > f.max ? 'bad' : 'ok';
      }
      if (v >= f.min && v <= f.max) return 'ok';
      return v < f.min && v > 0 && v * 10 <= f.max ? 'part' : 'bad';
    },
    // True only when the number is valid and one more digit could not give another valid number.
    // Heart rate 74 is finished (740 is impossible); 29 is not (it may be 290), so the app waits for Next.
    done(key, raw) {
      if (this.state(key, raw) !== 'ok') return false;
      return PC.F[key].dec ? raw.length === 3 : this.value(key, raw) * 10 > PC.F[key].max;
    }
  };
  PC.show = (key, v) => v == null ? '' : PC.F[key].dec ? Number(v).toFixed(1) : String(v);
  PC.flagSide = (key, v) => { const f = PC.F[key]; return v == null ? null : f.low != null && v < f.low ? 'below' : f.high != null && v > f.high ? 'above' : null; };
  PC.limitText = (key, side) => (side === 'below' ? 'Below ' : 'Above ') + PC.show(key, PC.F[key][side === 'below' ? 'low' : 'high']);

  // What is wrong with a typed field, in words the nurse can act on. Null when fine.
  PC.entryError = function (d, key) {
    const raw = d.raw[key], f = PC.F[key], E = PC.entry;
    if (!raw) return null;
    if (E.state(key, raw) === 'bad') return f.name + ' ' + E.text(key, raw).replace(/\.$/, '') + ' is outside the accepted range. This tablet accepts ' + f.min + ' to ' + f.max + '.';
    if (key === 'dbp' || key === 'sbp') {
      const s = E.value('sbp', d.raw.sbp), b = E.value('dbp', d.raw.dbp);
      if (s != null && b != null && E.state('sbp', d.raw.sbp) === 'ok' && E.state('dbp', d.raw.dbp) === 'ok' && b >= s) return 'Diastolic (' + b + ') must be lower than systolic (' + s + ').';
    }
    return null;
  };
  PC.fieldState = function (d, key) {                        // empty | part | ok | bad | no
    if (d.no[key]) return 'no';
    const st = PC.entry.state(key, d.raw[key]);
    return st === 'ok' && PC.entryError(d, key) ? 'bad' : st;
  };
  PC.draftCount = d => d.fields.filter(k => ['ok', 'no'].includes(PC.fieldState(d, k))).length;
  PC.draftTyped = d => d.fields.some(k => d.raw[k] || d.no[k]);
  PC.draftReady = d => d.kind === 'extra'
    ? d.fields.some(k => PC.fieldState(d, k) === 'ok') && d.fields.every(k => ['ok', 'no', 'empty'].includes(PC.fieldState(d, k)))
    : PC.draftCount(d) === d.fields.length;

  /* ---------- rounds ---------- */
  PC.roundOf = ms => Math.floor((ms + C.round.early) / H) * H;
  // The rounds of the evening shift that began last. It stays the subject of the review until the next one opens, also after midnight.
  PC.shiftRounds = function (ms) {
    const day = Math.floor((ms - C.shift.from * H + C.round.early) / (24 * H)) * 24 * H, r = [];
    for (let h = C.shift.from; h < C.shift.to; h++) r.push(day + h * H);
    return r;
  };

  /* ---------- what one tablet can see ---------- */
  // Shared records that reached this tablet, plus readings submitted on it that are still waiting.
  // Drafts are not in here: they belong to their author only.
  PC.view = function (S, tid, now) {
    const t = S.tablets[tid], cut = t.net === 'online' ? Infinity : t.lastContact;
    const corr = Object.values(S.corrections).filter(c => c.sharedAt <= cut)
      .map(c => c.decidedAt && c.decidedAt > cut ? Object.assign({}, c, { status: 'waiting', decidedAt: null, decidedBy: null }) : c)
      .concat(t.outbox.filter(x => x.type === 'corr').map(x => Object.assign({ local: true }, x.data)));
    const byOid = {};
    corr.forEach(c => (byOid[c.oid] = byOid[c.oid] || []).push(c));

    const items = [], byId = {}, byPid = {};
    const add = (o, local) => {
      const e = { o, id: o.id, pid: o.pid, at: o.at, by: o.by, kind: o.kind, repeatOf: o.repeatOf, local, values: Object.assign({}, o.values), fixes: [], asks: [], gone: null };
      (byOid[o.id] || []).forEach(c => {
        if (c.status === 'waiting') e.asks.push(c);
        else if (c.status === 'approved') {
          e.fixes.push(c);
          if (c.field === 'patient') e.gone = c; else if (c.field === 'at') e.at = c.to; else e.values[c.field] = c.to;
        }
      });
      e.flags = Object.keys(e.values).map(k => ({ key: k, side: PC.flagSide(k, e.values[k]) })).filter(f => f.side);
      items.push(e); byId[e.id] = e;
    };
    Object.values(S.obs).forEach(o => { if (o.sharedAt <= cut) add(o, false); });
    t.outbox.forEach(x => { if (x.type === 'obs') add(x.data, true); });
    items.sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
    Object.keys(S.patients).forEach(id => { byPid[id] = []; });
    items.forEach(e => { if (!e.gone && byPid[e.pid]) byPid[e.pid].push(e); });

    const v = { S, t, tid, now, cut, items, byId, byPid, corr, live: t.net === 'online', round: PC.roundOf(now) };
    v.repeatsOf = (oid, key) => items.filter(e => e.repeatOf === oid && !e.gone && (!key || e.values[key] != null));
    v.alerts = alertsOf(v);
    return v;
  };

  // One entry for every value that was outside the limits when it was recorded.
  function alertsOf(v) {
    const out = [];
    v.items.forEach(e => {
      if (e.gone) return;
      Object.keys(e.o.values).forEach(key => {
        const was = PC.flagSide(key, e.o.values[key]), is = PC.flagSide(key, e.values[key]);
        if (!was && !is) return;
        const fix = e.fixes.find(c => c.field === key), ask = e.asks.find(c => c.field === key || c.field === 'patient');
        const rep = v.repeatsOf(e.id, key).pop(), later = v.byPid[e.pid].find(x => x.at > e.at && x.kind !== 'repeat' && x.values[key] != null);
        out.push({
          id: e.id + ':' + key, e, key, side: is || was, value: is ? e.values[key] : e.o.values[key], fix, ask, rep, later,
          state: !is ? 'fixed' : rep ? 'repeat' : ask ? 'asked' : later ? 'later' : 'open'
        });
      });
    });
    return out.sort((a, b) => (a.state !== 'open') - (b.state !== 'open') || b.e.at - a.e.at);
  }
  PC.openAlerts = v => v.alerts.filter(a => a.state === 'open').length;

  /* ---------- state of one bed in one round ---------- */
  // complete | incomplete | due | missing | pending | unknown | notdue | later
  PC.roundState = function (v, pid, round) {
    const p = v.S.patients[pid], from = round - C.round.early, to = from + H, now = v.now;
    const list = v.byPid[pid].filter(e => e.at >= from && e.at < to), main = list.filter(e => e.kind !== 'repeat');
    const have = PC.KEYS.filter(k => main.some(e => e.values[k] != null));
    const out = (key, why, more) => Object.assign({ key, why: why || '', list, main, have, lack: PC.KEYS.filter(k => !have.includes(k)), last: main[main.length - 1] || null }, more);

    if (main.length) {
      if (main.some(e => e.local)) return out('pending', 'Saved on ' + v.t.label + ', not shared yet', { here: true });
      if (have.length === PC.KEYS.length) return out('complete', '', { late: main[0].at - round > C.round.grace });
      return out('incomplete', 'No ' + PC.KEYS.filter(k => !have.includes(k)).map(k => PC.F[k].label).join(', '));
    }
    if (p.discharged && p.discharged < to) return out('notdue', 'Discharged ' + PC.t.hm(p.discharged));
    if (!p.every) return out('unknown', 'Recording times not confirmed since admission');
    if (p.every === 2 && hour(round) % 2 === 0) return out('notdue', 'Recorded every 2 hours');
    // A tablet in contact reports that it holds a reading. It never reports the values.
    for (const t of Object.values(v.S.tablets)) {
      if (t.id === v.tid || t.reported.at > v.cut) continue;
      const hit = t.reported.pending.find(x => x.pid === pid && x.at >= from && x.at < to);
      if (hit) return out('pending', t.label + ' said at ' + PC.t.hm(t.reported.at) + ' that a reading is waiting', { here: false, tablet: t, when: hit.at });
    }
    if (now < from) return out('later', '');
    const bay = PC.bays.find(b => b.beds.includes(p.bed)), keeper = v.S.tablets[bay.tablet];
    if (!v.live && v.t.bay !== bay.name && to > v.t.lastContact) return out('unknown', 'This tablet has had no contact since ' + PC.t.hm(v.t.lastContact));
    if (v.live && keeper.id !== v.tid && keeper.net === 'offline' && to > keeper.lastContact) return out('unknown', 'No contact with ' + keeper.label + ' since ' + PC.t.hm(keeper.lastContact) + '. A reading may be waiting there');
    return now <= round + C.round.grace ? out('due', 'Open until ' + PC.t.hm(round + C.round.grace)) : out('missing', 'Nothing recorded for ' + PC.t.hm(round));
  };

  // What to print for one value in one round: the newest, plus every flagged one before it. A flagged value is never hidden.
  PC.roundVals = function (s, keys) {
    const l = s.list.filter(e => keys.some(k => e.values[k] != null));
    return l.filter((e, i) => i === l.length - 1 || e.flags.some(f => keys.includes(f.key)));
  };
  PC.roundMain = s => s.main.find(e => e.kind === 'round') || s.main[0] || null;

  PC.bedList = S => PC.bays.reduce((a, b) => a.concat(b.beds), []).map(bed => Object.values(S.patients).find(p => p.bed === bed)).filter(Boolean);
  PC.lastOf = (v, pid, key) => { const l = v.byPid[pid]; for (let i = l.length - 1; i >= 0; i--) if (key ? l[i].values[key] != null : l[i].kind !== 'repeat') return l[i]; return null; };

  // Names that are easy to mix up: one contains the other, or first and last words match.
  PC.lookalikes = function (S, pid) {
    const me = S.patients[pid].name.toLowerCase().split(' ');
    return Object.values(S.patients).filter(p => {
      if (p.id === pid || p.discharged) return false;
      const o = p.name.toLowerCase().split(' '), n = Math.min(me.length, o.length);
      return me.slice(0, n).join() === o.slice(0, n).join() || (me[0] === o[0] && me[me.length - 1] === o[o.length - 1]);
    });
  };
  // IDs offered in the wristband check: this patient, look-alikes, then the nearest beds.
  PC.wristChoices = function (S, pid) {
    const beds = PC.bedList(S), i = beds.findIndex(p => p.id === pid), ids = [pid].concat(PC.lookalikes(S, pid).map(p => p.id));
    [1, -1, 2, -2, 3, -3].forEach(d => { const p = beds[i + d]; if (p && !ids.includes(p.id) && ids.length < 4) ids.push(p.id); });
    return ids.sort();
  };
  // Same digits in another order, e.g. 47 for 74.
  PC.swapped = (a, b) => a != null && b != null && a !== b && String(a).length === String(b).length && String(a).split('').sort().join() === String(b).split('').sort().join();
})(typeof globalThis !== 'undefined' ? globalThis : window);
