/* Trend charts. Rules: a gap stays a gap, one axis per chart, the exact numbers are always in the table beside it. */
(function (root) {
  'use strict';
  const PC = root.PC, { H, M, hm } = PC.t, F = PC.F;
  // Range each chart shows when all values are ordinary; it grows when a value lies outside.
  const BASE = { bp: [50, 170], hr: [40, 130], rr: [6, 30], spo2: [84, 100], temp: [35.5, 39] };
  const STEP = { bp: [20, 40, 60], hr: [20, 40, 60], rr: [4, 8, 12, 20], spo2: [2, 5, 10, 20], temp: [.5, 1, 2, 4] };
  PC.PLOTS = { bp: { keys: ['sbp', 'dbp'], label: 'BP', unit: 'mmHg' }, hr: { keys: ['hr'], label: 'HR', unit: 'bpm' }, rr: { keys: ['rr'], label: 'RR', unit: '/min' }, spo2: { keys: ['spo2'], label: 'SpO₂', unit: '%' }, temp: { keys: ['temp'], label: 'Temp', unit: '°C' } };

  const pts = (list, key) => list.filter(e => e.values[key] != null).map(e => ({ e, t: e.at, y: e.values[key], flag: e.flags.some(f => f.key === key), fix: e.fixes.find(c => c.field === key) }));
  const n1 = x => Math.round(x * 10) / 10;

  // Six hours of one value, for the ward cards. No axis: it answers "going up or down?", the number stands next to it.
  PC.spark = function (list, key, now, every) {
    const from = now - 6 * H, p = pts(list, key).filter(q => q.t >= from), W = 100, h = 27;
    if (p.length < 2) return '<svg viewBox="0 0 100 27" aria-hidden="true"></svg>';
    const span = { hr: 40, spo2: 10 }[key] || 40, ys = p.map(q => q.y), mid = (Math.max(...ys) + Math.min(...ys)) / 2, half = Math.max(span / 2, (Math.max(...ys) - Math.min(...ys)) / 2 + 1);
    const X = t => n1((t - from) / (now - from) * (W - 6) + 2), Y = y => n1(4 + (1 - (y - (mid - half)) / (2 * half)) * (h - 8));
    let d = '';
    p.forEach((q, i) => { d += (i && q.t - p[i - 1].t <= (every || 1) * H + 40 * M ? 'L' : 'M') + X(q.t) + ' ' + Y(q.y); });
    const last = p[p.length - 1];
    return '<svg viewBox="0 0 100 27" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="' + d + '" stroke="var(--series)" stroke-width="2" vector-effect="non-scaling-stroke"/>' +
      '<path d="M' + X(last.t) + ' ' + Y(last.y) + 'h.01" stroke="' + (last.flag ? 'var(--flag)' : 'var(--series)') + '" stroke-width="7" vector-effect="non-scaling-stroke"/></svg>';
  };

  // plots: list of names from PC.PLOTS, stacked on one shared time axis
  PC.chart = function (el, v, p, plots, hours, pick) {
    const W = el.clientWidth, Ht = el.clientHeight;
    if (!W || !Ht) return;
    const one = plots.length === 1, L = one ? 52 : 104, R = 58, T = one ? 34 : 6, B = 28;
    const to = v.now + (hours <= 3 ? 6 : hours * 2) * M, from = v.now - hours * H;
    const all = v.byPid[p.id], list = all.filter(e => e.at >= from - 3 * H && e.at <= to);
    const X = t => L + (t - from) / (to - from) * (W - L - R);
    const rowH = (Ht - T - B) / plots.length, gapLimit = (p.every || 1) * H + 40 * M;
    let s = '<defs><clipPath id="plotclip"><rect x="' + (L - 6) + '" y="0" width="' + (W - L - R + 12) + '" height="' + Ht + '"/></clipPath></defs>';

    // no record: any silence longer than the schedule allows
    const seen = list.filter(e => e.kind !== 'repeat').map(e => e.at), holes = []; let words = '';
    for (let i = 1; i < seen.length; i++) if (seen[i] - seen[i - 1] > gapLimit) holes.push([seen[i - 1], seen[i], 0]);
    if (seen.length && v.now - seen[seen.length - 1] > gapLimit && !p.discharged) holes.push([seen[seen.length - 1], v.now, 1]);
    holes.forEach(([a, b, open]) => {
      const x1 = Math.max(X(a) + 7, L), x2 = Math.min(X(b) - (open ? 0 : 7), W - R);
      if (x2 - x1 < 4) return;
      s += '<rect x="' + n1(x1) + '" y="' + T + '" width="' + n1(x2 - x1) + '" height="' + (Ht - T - B) + '" fill="var(--gap)"/>';
      if (x2 - x1 > 78) words += '<g text-anchor="middle" paint-order="stroke" stroke="var(--gap)" stroke-width="6"><text x="' + n1((x1 + x2) / 2) + '" y="' + (T + 20) + '">No record</text>' + (one && x2 - x1 > 110 ? '<text x="' + n1((x1 + x2) / 2) + '" y="' + (T + 38) + '">' + hm(a) + ' to ' + (open ? 'now' : hm(b)) + '</text>' : '') + '</g>';
    });

    // shared time axis
    const every = hours <= 3 ? 1 : hours <= 6 ? 1 : hours <= 12 ? 2 : 4;
    for (let t = Math.ceil(from / H) * H; t <= to; t += H) {
      if (PC.t.hour(t) % every) continue;
      s += '<line x1="' + n1(X(t)) + '" x2="' + n1(X(t)) + '" y1="' + T + '" y2="' + (Ht - B) + '" stroke="var(--grid)"/><text x="' + n1(X(t)) + '" y="' + (Ht - 8) + '" text-anchor="middle">' + hm(t) + '</text>';
    }
    s += words;                                              // after the grid, so no line runs through the text
    const picked = pick && list.find(e => e.id === pick);
    if (picked) s += '<line x1="' + n1(X(picked.at)) + '" x2="' + n1(X(picked.at)) + '" y1="' + T + '" y2="' + (Ht - B) + '" stroke="var(--ink-2)" stroke-width="1.5"/>';

    plots.forEach((name, r) => {
      const P = PC.PLOTS[name], top = T + r * rowH + (one ? 6 : 9), bot = T + (r + 1) * rowH - (one ? 6 : 9);
      const series = P.keys.map(k => pts(list, k)), vis = [].concat(...series).filter(q => q.t >= from);
      let [lo, hi] = BASE[name];
      vis.forEach(q => { lo = Math.min(lo, q.y); hi = Math.max(hi, q.y); });
      const step = STEP[name].find(x => (hi - lo) / x * 24 <= bot - top) || STEP[name][STEP[name].length - 1];
      if (one) { lo = Math.ceil(lo / step - 1) * step; hi = Math.ceil(hi / step) * step; } if (name === 'spo2') hi = one ? 100 : 100.8;
      const Y = y => bot - (y - lo) / (hi - lo) * (bot - top);
      if (r) s += '<line x1="0" x2="' + W + '" y1="' + n1(T + r * rowH) + '" y2="' + n1(T + r * rowH) + '" stroke="var(--line)"/>';
      if (one) s += '<text class="strong" x="12" y="21">' + P.label + ' (' + P.unit + ')</text>';
      else s += '<text class="strong" x="12" y="' + n1((top + bot) / 2) + '">' + P.label + '</text><text x="12" y="' + n1((top + bot) / 2 + 17) + '">' + P.unit + '</text>';

      const limits = [];
      P.keys.forEach(k => ['low', 'high'].forEach(w => { const y = F[k][w]; if (y != null && y > lo && y < hi && !(name === 'bp' && ((k === 'sbp' && w === 'low') || (k === 'dbp' && w === 'high')))) limits.push([y, w]); }));
      for (let y = Math.ceil(lo / step - 1e-9) * step; y <= hi + 1e-9; y += step) {
        const near = limits.some(l => Math.abs(Y(l[0]) - Y(y)) < 13);
        s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + n1(Y(y)) + '" y2="' + n1(Y(y)) + '" stroke="var(--grid)"/>';
        if (!near) s += '<text x="' + (L - 8) + '" y="' + n1(Y(y) + 5) + '" text-anchor="end">' + (F[P.keys[0]].dec && step < 1 ? y.toFixed(1) : Math.round(y)) + '</text>';
      }
      limits.forEach(([y, w]) => {
        s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + n1(Y(y)) + '" y2="' + n1(Y(y)) + '" stroke="var(--limit)" stroke-width="1.5" stroke-dasharray="6 5"/><text class="bound" x="' + (L - 8) + '" y="' + n1(Y(y) + 5) + '" text-anchor="end">' + y + '</text>';
        if (one) s += '<text class="bound" x="' + (L + 6) + '" y="' + n1(Y(y) + (w === 'low' ? 17 : -7)) + '">' + (w === 'low' ? 'demo lower limit' : 'demo upper limit') + '</text>';
      });

      s += '<g clip-path="url(#plotclip)">';
      series.forEach((q, si) => {
        const col = si ? 'var(--series-2)' : 'var(--series)';
        for (let i = 1; i < q.length; i++) {
          const a = q[i - 1], b = q[i];
          if (b.t - a.t > gapLimit) continue;
          const rep = b.e.repeatOf === a.e.id;
          s += '<line x1="' + n1(X(a.t)) + '" y1="' + n1(Y(a.y)) + '" x2="' + n1(X(b.t)) + '" y2="' + n1(Y(b.y)) + '" stroke="' + (rep ? 'var(--link)' : col) + '" stroke-width="2"' + (rep ? ' stroke-dasharray="3 4"' : '') + ' stroke-linecap="round"/>';
        }
        q.forEach(o => {
          const x = n1(X(o.t)), y = n1(Y(o.y)), big = picked && picked.id === o.e.id, rad = (hours > 12 ? 3 : 4) + (big ? 2 : 0);
          if (o.fix) s += '<line x1="' + x + '" x2="' + x + '" y1="' + y + '" y2="' + n1(Y(o.fix.from)) + '" stroke="var(--amend)" stroke-dasharray="2 3"/><circle cx="' + x + '" cy="' + n1(Y(o.fix.from)) + '" r="4" fill="var(--bg)" stroke="var(--amend)" stroke-width="1.5"/>';
          if (o.flag) s += '<path d="M' + x + ' ' + n1(y - 8) + 'l8 14h-16z" fill="var(--flag)" stroke="var(--bg)" stroke-width="2"/>' + (o === q[q.length - 1] ? '' : '<text class="lim" x="' + n1(+x - 12) + '" y="' + n1(+y + 6) + '" text-anchor="end">' + PC.show(P.keys[si], o.y) + '</text>');
          else if (o.e.kind === 'repeat') s += '<circle cx="' + x + '" cy="' + y + '" r="' + (rad + 1) + '" fill="var(--bg)" stroke="var(--link)" stroke-width="2.5"/>';
          else s += '<circle cx="' + x + '" cy="' + y + '" r="' + rad + '" fill="' + (o.fix ? 'var(--amend)' : col) + '" stroke="var(--bg)" stroke-width="2" paint-order="stroke"/>';
        });
      });
      s += '</g>';
      // the newest value is written at the end of the line
      const ends = series.map((q, si) => { const l = q[q.length - 1]; return l && l.t >= from ? { y: Y(l.y), text: PC.show(P.keys[si], l.y), flag: l.flag } : null; });
      if (ends[1] && ends[0] && ends[1].y - ends[0].y < 17) ends[1].y = ends[0].y + 17;
      ends.forEach(q => { if (q) s += '<text class="' + (q.flag ? 'lim' : 'strong') + '" x="' + (W - R + 10) + '" y="' + n1(q.y + 5) + '" style="font-size:16px">' + q.text + '</text>'; });
    });
    el.innerHTML = '<svg class="chart" viewBox="0 0 ' + W + ' ' + Ht + '" role="img" aria-label="Trend of ' + plots.map(x => PC.PLOTS[x].label).join(', ') + ' for the last ' + hours + ' hours. Exact values are in the table.">' + s + '</svg>';
    // touch or mouse: snap to the nearest reading, however far the finger is from the dot
    el.nearest = clientX => {
      const b = el.getBoundingClientRect(), t = from + ((clientX - b.left) * el.offsetWidth / b.width - L) / (W - L - R) * (to - from);
      const c = list.filter(e => e.at >= from && plots.some(n => PC.PLOTS[n].keys.some(k => e.values[k] != null)));
      return c.length ? c.reduce((a, b) => Math.abs(b.at - t) < Math.abs(a.at - t) ? b : a).id : null;
    };
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
