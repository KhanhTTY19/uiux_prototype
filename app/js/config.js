/* PulseCare ICU: settings, time helpers and staff. All numbers here are demo values, not clinical advice. */
(function (root) {
  'use strict';
  const PC = root.PC = root.PC || {};
  const M = 60e3, H = 3600e3;

  PC.VERSION = '1.0.0';

  PC.cfg = {
    ward: 'ICU Ward 03',
    // Hard range: outside it the tablet refuses the number (typing slip).
    // low / high: illustrative alert limits. The ward must approve real ones.
    fields: [
      { key: 'sbp',  label: 'Systolic BP',  name: 'Systolic blood pressure',  unit: 'mmHg', min: 40, max: 300, low: 90,  high: 160, dec: 0 },
      { key: 'dbp',  label: 'Diastolic BP', name: 'Diastolic blood pressure', unit: 'mmHg', min: 20, max: 200, low: 50,  high: 100, dec: 0 },
      { key: 'hr',   label: 'Heart rate',   name: 'Heart rate',               unit: 'bpm',  min: 20, max: 300, low: 50,  high: 110, dec: 0 },
      { key: 'rr',   label: 'Resp. rate',   name: 'Respiratory rate',         unit: '/min', min: 4,  max: 80,  low: 10,  high: 24,  dec: 0 },
      { key: 'spo2', label: 'SpO₂',         name: 'Oxygen saturation',        unit: '%',    min: 30, max: 100, low: 90,  high: null, dec: 0 },
      { key: 'temp', label: 'Temperature',  name: 'Temperature',              unit: '°C',   min: 25, max: 45,  low: 36,  high: 38,  dec: 1 }
    ],
    limitsNote: 'Demo limits, not for clinical use',
    shift: { from: 15, to: 23, label: 'Evening shift 15:00 to 23:00' },
    round: { early: 5 * M, grace: 30 * M },          // a 22:00 round takes readings from 21:55 to 22:54, late after 22:30
    lineGap: 100 * M,                                 // charts never join two readings further apart than this
    staleDraft: 15 * M,                               // after this a resumed draft asks "keep the time or measure again?"
    undoMs: 5000, sendMs: 900, guardMs: 420, sameSpot: 90,         // sameSpot: px, about 17 mm on the glass
    bounce: { any: 45, same: 80 },                    // ms: a second contact this soon is the glove bouncing, not a second press
    twice: { ms: 500, px: 28 },                       // a second press this soon and this close is a double click and counts once
    lockWarn: 20, pinTries: 3, pinWait: 30, wipeSecs: 20,
    notObtained: ['Patient refused', 'Device not available', 'Patient away from bed', 'Not possible right now', 'Other reason']
  };
  PC.F = {}; PC.cfg.fields.forEach(f => { PC.F[f.key] = f; });
  PC.KEYS = PC.cfg.fields.map(f => f.key);

  // Demo date 12-12-2026. UTC on purpose: the same clock on every device, whatever its time zone.
  const T0 = Date.UTC(2026, 11, 12);
  const p2 = n => String(n).padStart(2, '0');
  PC.t = {
    M, H,
    at: (h, m = 0, day = 0) => T0 + ((day * 24 + h) * 60 + m) * M,
    hm: ms => { const d = new Date(ms); return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); },
    dmy: ms => { const d = new Date(ms); return p2(d.getUTCDate()) + '-' + p2(d.getUTCMonth() + 1) + '-' + d.getUTCFullYear(); },
    hour: ms => new Date(ms).getUTCHours(),
    span: ms => { const m = Math.max(0, Math.round(ms / M)); return m < 1 ? 'under 1 min' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : ''); },
    // When a touch landed, in the time of the page. A busy tablet gets round to it later. Some browsers stamp events by another clock: then now has to do.
    landed: ev => { const now = root.performance.now(), t = ev.timeStamp; return t > 0 && t <= now + 5 && now - t < 5000 ? t : now; }
  };

  PC.staff = {
    'H-017': { id: 'H-017', name: 'Huong', role: 'nurse',     title: 'Nurse',      pin: '0017', ini: 'HU' },
    'L-024': { id: 'L-024', name: 'Long',  role: 'nurse',     title: 'Nurse',      pin: '0024', ini: 'LO' },
    'T-008': { id: 'T-008', name: 'Trung', role: 'physician', title: 'Physician',  pin: '0008', ini: 'TR' },
    'N-002': { id: 'N-002', name: 'Loan',  role: 'head',      title: 'Head nurse', pin: '0002', ini: 'LN' },
    'K-011': { id: 'K-011', name: 'Khoi',  role: 'it',        title: 'IT support', pin: '0011', ini: 'KH' },
    // appear only as authors of earlier readings, they cannot sign in to the demo
    'HA': { id: 'HA', name: 'Ha', role: 'nurse', title: 'Nurse', ini: 'HA', past: true },
    'NA': { id: 'NA', name: 'Nam', role: 'nurse', title: 'Nurse', ini: 'NA', past: true },
    'MI': { id: 'MI', name: 'Minh', role: 'nurse', title: 'Nurse', ini: 'MI', past: true },
    'YE': { id: 'YE', name: 'Yen', role: 'nurse', title: 'Nurse', ini: 'YE', past: true },
    'TH': { id: 'TH', name: 'Thao', role: 'nurse', title: 'Nurse', ini: 'TH', past: true }
  };
  PC.who = id => (PC.staff[id] || { name: id }).name;

  // Which screens each role may open. The first one is the home screen.
  PC.access = {
    nurse:     ['ward', 'bed', 'record', 'review', 'status', 'compare', 'sync', 'alerts', 'obs', 'history', 'correct', 'export'],
    physician: ['ward', 'history', 'alerts', 'obs'],
    head:      ['sheet', 'ward', 'history', 'alerts', 'obs', 'approvals', 'export'],
    it:        ['diag']
  };

  PC.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
})(typeof globalThis !== 'undefined' ? globalThis : window);
