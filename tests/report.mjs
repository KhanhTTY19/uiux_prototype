/* Writes the result tables into docs/test-report.md from tests/results/*.json, so that the report can only say what was really run. node tests/report.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { BASE } from './lib.mjs';
const dir = path.join(BASE, 'tests/results'), file = path.join(BASE, 'docs/test-report.md'), all = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
const SUITES = { flows: 'Bảy luồng chính', edge: 'Tình huống lỗi', demo: 'Kịch bản demo 7 phút', clock: 'Để app mở lâu', layout: 'Bố cục và tương phản', random: 'Bấm loạn', pwa: 'Cài đặt, offline, mở từ thư mục' };
const order = b => (/^chrome/.test(b) ? 'a' : /^webkit/.test(b) ? 'b' + (100 - parseFloat(b.split(' ')[1])) : 'c') + b, browsers = [...new Set(all.map(r => r.browser))].sort((a, b) => order(a) < order(b) ? -1 : 1);
const name = b => { const [n, v] = b.split(' '); return n === 'chrome' ? 'Chrome ' + parseInt(v, 10) : n === 'webkit' ? 'Safari (WebKit ' + v + ')' : 'Firefox ' + parseInt(v, 10); }, line = a => '| ' + a.join(' | ') + ' |';
const rowsOf = (s, b) => all.filter(r => r.suite === s && r.browser === b).flatMap(r => r.rows), sum = { pass: 0, fail: 0, 'not run': 0 };
const top = [line(['Bộ test', ...browsers.map(name)]), line(['---', ...browsers.map(() => '---')])];
for (const s in SUITES) top.push(line([`${SUITES[s]} (\`${s}\`)`, ...browsers.map(b => { const rows = rowsOf(s, b), n = k => rows.filter(r => r.result === k).length; rows.forEach(r => { sum[r.result]++; }); return !rows.length ? 'không chạy' : `${n('pass')}/${rows.length} đạt` + (n('fail') ? `, **${n('fail')} hỏng**` : '') + (n('not run') ? `, ${n('not run')} không chạy được` : ''); })]));
top.push('', `Cộng lại: **${sum.pass} lượt đạt, ${sum.fail} lượt hỏng, ${sum['not run']} lượt không chạy được** trên trình duyệt đó.`);
const list = [], mark = { pass: 'đạt', fail: '**hỏng**', 'not run': 'không chạy được' };
for (const s in SUITES) {
  const rows = new Map(); browsers.forEach(b => rowsOf(s, b).forEach(x => { if (!rows.has(x.id)) rows.set(x.id, { title: x.title, by: {} }); rows.get(x.id).by[b] = x; })); if (!rows.size) continue; const used = browsers.filter(b => rowsOf(s, b).length);
  list.push(`### ${SUITES[s]} (\`tests/${s}.mjs\`)`, '', line(['', 'Test', ...used.map(name)]), line(['---', '---', ...used.map(() => '---')])); [...rows].sort((a, b) => a[0] < b[0] ? -1 : 1).forEach(([id, r]) => list.push(line([id, r.title, ...used.map(b => r.by[b] ? mark[r.by[b].result] : '–')]))); list.push('');
}
const put = (text, key, lines) => { const a = `<!-- ${key}:start -->`, b = `<!-- ${key}:end -->`, i = text.indexOf(a), j = text.indexOf(b); if (i < 0 || j < i) throw new Error('marker ' + key + ' is missing'); return text.slice(0, i + a.length) + '\n' + lines.join('\n') + '\n' + text.slice(j); };
fs.writeFileSync(file, put(put(fs.readFileSync(file, 'utf8'), 'results', top), 'tests', list)); console.log(top.join('\n'));
