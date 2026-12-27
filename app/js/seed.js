/* Fictional ward used by the demo. Same data every time: the generator below has a fixed seed. */
(function (root) {
  'use strict';
  const PC = root.PC, { at, M, H } = PC.t;

  const BEDS = [
    // bed, id, name, sex, age, encounter, dob, admitted, nurse, every(h), [sbp, dbp, hr, rr, spo2, temp]
    ['01', 'ICU-14052', 'Tran Van Hai',       'M', 58, 'E-41', '02-06-1968', '05-12-2026', 'HA',    1, [132, 78, 82, 16, 96, 37.0]],
    ['02', 'ICU-14071', 'Le Thi Hoa',         'F', 73, 'E-46', '19-01-1953', '07-12-2026', 'HA',    1, [142, 80, 76, 15, 95, 36.7]],
    ['03', 'ICU-14083', 'Pham Quoc Binh',     'M', 45, 'E-50', '27-08-1981', '08-12-2026', 'L-024', 2, [124, 76, 70, 14, 98, 36.6]],
    ['04', 'ICU-14077', 'Do Thi Lan',         'F', 62, 'E-48', '11-04-1964', '08-12-2026', 'H-017', 1, [128, 74, 88, 18, 95, 37.4]],
    ['05', 'ICU-14089', 'Nguyen Thi Mai',     'F', 67, 'E-52', '14-03-1959', '09-12-2026', 'H-017', 1, [121, 78, 76, 17, 96, 37.0]],
    ['06', 'ICU-14106', 'Nguyen Thi Mai Anh', 'F', 71, 'E-57', '30-10-1955', '11-12-2026', 'H-017', 1, [136, 82, 80, 17, 95, 36.9]],
    ['07', 'ICU-14094', 'Vu Minh Duc',        'M', 39, 'E-54', '05-07-1987', '10-12-2026', 'L-024', 1, [126, 76, 78, 15, 97, 37.1]],
    ['08', 'ICU-14097', 'Hoang Van Nam',      'M', 80, 'E-55', '23-02-1946', '10-12-2026', 'L-024', 1, [138, 76, 98, 19, 94, 37.2]],
    ['09', 'ICU-14061', 'Bui Thi Thu',        'F', 55, 'E-44', '16-09-1971', '06-12-2026', 'NA',    1, [118, 70, 84, 16, 97, 36.8]],
    ['10', 'ICU-14102', 'Dang Van Quang',     'M', 66, 'E-56', '08-05-1960', '11-12-2026', 'NA',    1, [146, 84, 72, 15, 96, 36.9]],
    ['11', 'ICU-14113', 'Ngo Thi Ha',         'F', 49, 'E-60', '21-12-1976', '12-12-2026', 'NA',    0, null],
    ['12', 'ICU-14045', 'Ly Van Tuan',        'M', 70, 'E-39', '03-11-1956', '04-12-2026', 'HA',    1, [130, 72, 90, 18, 94, 37.1]]
  ];
  PC.bays = [
    { name: 'Bay A', beds: ['01', '02', '03', '04'], tablet: 'T1' },
    { name: 'Bay B', beds: ['05', '06', '07', '08'], tablet: 'T3' },
    { name: 'Bay C', beds: ['09', '10', '11', '12'], tablet: 'T2' }
  ];

  // minute each bed was recorded in the 21:00 and 22:00 rounds (22:00: blank = still open)
  const M21 = { '01': 6, '02': 3, '03': 10, '04': 8, '06': 2, '07': 5, '08': 4, '09': 7, '10': 5, '12': 9 };
  const M22 = { '01': 5, '02': 2, '04': 8, '07': 6, '10': 3, '12': 9 };

  function rng(seed) { let x = seed; return () => (x = (x * 48271) % 2147483647) / 2147483647; }

  PC.seed = function () {
    const patients = {}, obs = {}, corrections = {};
    const n = { T1: 40, T2: 19, T3: 118 };   // T2 ends at 087: 088 is the reading still waiting on that tablet
    const rows = [];

    BEDS.forEach(([bed, id, name, sex, age, enc, dob, adm, nurse, every, base], i) => {
      patients[id] = { id, bed, name, sex, age, enc, dob, adm, nurse, every, discharged: 0 };
      if (!base) return;
      const r = rng(911 + i * 77), jit = a => Math.round((r() + r() - 1) * a);
      for (let k = -1; k <= 23; k++) {                       // 23:00 yesterday to 22:00 today
        const h = (k + 24) % 24, day = k < 0 ? -1 : 0;
        if (every === 2 && h % 2 === 0) { jit(1); continue; }
        if (k === 23) break;
        const mins = k === 21 ? M21[bed] : k === 22 ? M22[bed] : 1 + Math.floor(r() * 11);
        const p = (k + 1) / 23;                              // 0 at the start of the day, 1 now
        const v = base.slice(), wave = Math.sin((k + i) / 3.1);
        v[0] += jit(7) + wave * 4; v[1] += jit(5) + wave * 2; v[2] += jit(5) + wave * 3;
        v[3] += jit(2); v[4] += jit(1.6); v[5] += jit(2.4) / 10 + wave * .1;
        if (bed === '07') {                                  // drifts slowly for hours without ever crossing a limit
          const q = Math.max(0, (k - 11) / 11);
          v[0] -= q * 21; v[1] -= q * 9; v[2] += q * 25; v[3] += q * 6.4; v[4] -= q * 3.4; v[5] += q * .7;
        }
        if (mins == null) continue;
        if (bed === '02' && k === 18) continue;              // a round nobody recorded
        const by = h >= 15 && h < 23 ? nurse : h >= 7 && h < 15 ? (i % 2 ? 'MI' : 'YE') : (i % 3 ? 'TH' : 'MI');
        rows.push({ id: '', bed, pid: id, enc, at: at(h, mins, day), by, v: v.map((x, j) => j === 5 ? Math.round(x * 10) / 10 : Math.round(x)) });
      }
    });

    const put = (o, tab, num) => {
      const [sbp, dbp, hr, rr, spo2, temp] = o.v;
      const oid = tab + '-' + String(num != null ? num : n[tab]++).padStart(3, '0');
      const values = {};
      Object.entries({ sbp, dbp, hr, rr, spo2, temp }).forEach(([k, x]) => { if (x != null) values[k] = x; });
      obs[oid] = {
        id: oid, pid: o.pid, enc: o.enc, bed: o.bed, at: o.at, by: o.by, tablet: tab, source: 'monitor', kind: o.kind || 'round',
        values, no: o.no || {}, repeatOf: o.repeatOf || null, note: o.note || '', submittedAt: o.at + M, sharedAt: o.at + M
      };
      return oid;
    };
    const mai = patients['ICU-14089'], nam = patients['ICU-14097'];
    const named = [];
    rows.sort((a, b) => a.at - b.at).forEach(o => {
      if (o.bed === '05' && o.at >= at(20) && o.at < at(21)) { o.at = at(20, 2); o.by = 'HA'; o.v = [122, 79, 77, 17, 96, 37.0]; }
      if (o.bed === '10' && o.at >= at(19) && o.at < at(20)) { o.v[5] = null; o.no = { temp: 'Device not available' }; }
      if (o.bed === '12' && o.at >= at(19) && o.at < at(20)) { o.v[5] = 39.6; named.push(o); }
      const bay = PC.bays.find(b => b.beds.includes(o.bed));
      const tab = o.at >= at(21, 55) && o.bed !== '07' ? 'T1' : bay.tablet;
      o.oid = put(o, tab, o.bed === '07' && o.at > at(22) ? 213 : null);
    });
    // Bed 05, 21:54: Long typed 47 instead of 74. Bed 08: a real fast heart rate, measured again five minutes later.
    put({ pid: mai.id, enc: mai.enc, bed: '05', at: at(21, 54), by: 'L-024', v: [120, 78, 47, 17, 96, 37.1] }, 'T3', 212);
    const hot = put({ pid: nam.id, enc: nam.enc, bed: '08', at: at(22, 1), by: 'HA', v: [140, 78, 118, 21, 94, 37.3] }, 'T1');
    put({ pid: nam.id, enc: nam.enc, bed: '08', at: at(22, 6), by: 'L-024', v: [null, null, 104, null, null, null], kind: 'repeat', repeatOf: hot, note: 'Patient settled after turning' }, 'T1');

    const swapped = named[0];
    corrections['C-007'] = {
      id: 'C-007', oid: swapped.oid, pid: swapped.pid, bed: '12', field: 'temp', from: 39.6, to: 36.9, reason: 'Typing slip', note: '',
      by: 'HA', at: at(19, 12), sharedAt: at(19, 12), status: 'approved', decidedBy: 'N-002', decidedAt: at(19, 20), reply: ''
    };

    const now = at(22, 12);
    const tablet = (id, label, place, bay, more) => Object.assign({
      id, label, place, bay, net: 'online', lastContact: now, battery: 82, charging: false,
      session: null, lastUser: null, lockedAt: null, drafts: {}, outbox: [], next: 100, log: [], reported: { at: now, pending: [] }
    }, more);
    const thu = patients['ICU-14061'];

    return {
      v: 4, clock: { base: now }, tablet: 'T3',
      patients, obs, corrections, asks: {}, seen: { 'H-017': [hot], 'L-024': [hot] },
      tablets: {
        T1: tablet('T1', 'T-01', 'Nurses’ station', 'Bay A', { battery: 100, charging: true, next: n.T1 }),
        T2: tablet('T2', 'T-02', 'Bay C', 'Bay C', {
          net: 'weak', lastContact: at(22, 5), battery: 57, next: 89, lastUser: 'NA', lockedAt: at(22, 6),
          reported: { at: at(22, 5), pending: [{ pid: thu.id, id: 'T2-088', at: at(21, 58) }] },
          outbox: [{
            type: 'obs', id: 'T2-088', state: 'waiting', tries: 3, holdUntil: 0,
            data: { id: 'T2-088', pid: thu.id, enc: thu.enc, bed: '09', at: at(21, 58), by: 'NA', tablet: 'T2', source: 'monitor', kind: 'round', values: { sbp: 119, dbp: 71, hr: 85, rr: 16, spo2: 97, temp: 36.8 }, no: {}, repeatOf: null, note: '', submittedAt: at(21, 59), sharedAt: null }
          }],
          log: [
            { at: at(21, 59), ev: 'Saved on tablet', id: 'T2-088' }, { at: at(21, 59), ev: 'Send try 1: timed out', id: 'T2-088' },
            { at: at(22, 1), ev: 'Send try 2: timed out', id: 'T2-088' }, { at: at(22, 5), ev: 'Send try 3: timed out', id: 'T2-088' }]
        }),
        T3: tablet('T3', 'T-03', 'Bay B', 'Bay B', {
          next: 214, lastUser: 'H-017', lockedAt: at(22, 9), log: [{ at: at(22, 7), ev: 'Stored by the ward system', id: 'T3-213' }]
        })
      },
      prefs: { theme: 'auto', pad: {}, autolock: 120 },
      demo: { tab: true, notes: false, bedside: '' },
      timer: null
    };
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
