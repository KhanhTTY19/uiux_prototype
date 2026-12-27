/* Rehearsal: the 7-minute demo of README.md, step by step, with the words that are on the buttons. On laptops with a mouse, on tablets with a finger. */
import { pathToFileURL } from 'node:url';
import { suite, check, ROOT, NotRun } from './lib.mjs';
const steps = (w, x, theme, { folder, pace, habits } = {}) => async h => {
  if (!h.p.getByRole) throw new NotRun('this old test browser cannot search by button names'); if (folder) h.url = pathToFileURL(ROOT).href + '/';
  await h.p.setViewportSize({ width: w, height: x }); await h.open({ real: true, lock: 120, theme }); h.pace = pace || 0; if (habits) { h.twice = 180; h.board = true; } const { p } = h, view = p.locator('.app');
  const tap = async (name, o = {}) => { await h.ready(); await h.touch(p.getByRole('button', { name, exact: !!o.exact }).first()); await h.settle(); }, scene = async n => { await tap('Demo', { exact: true }); await tap(n); await h.ready(); };
  // 0 before the talk
  await tap('Demo', { exact: true }); await tap('Reset all demo data'); await tap('Tap again to erase'); await tap('Demo', { exact: true }); await tap('Never'); await tap('Close');
  // 1 Huong, one bed
  await tap(/^HUHuong|Huong/); await h.type('0017'); await p.waitForFunction(() => PC.user()); await h.sees('ICU Ward 03'); await tap(/^Bed 05/); await tap(/ICU-14106/); await h.sees('ICU-14106 is Nguyen Thi Mai Anh in Bed 06'); await tap('Read the wristband again'); await tap(/ICU-14089/); await h.type('1187674'); await h.sees('3 of 6');
  // 2 called away
  await tap('Save draft & lock'); await h.sees('1 unfinished draft'); await tap(/Long/); await h.type('0024'); await p.waitForFunction(() => PC.user()); await h.sees('Draft by Huong'); await tap('Lock', { exact: true }); await tap(/Huong/); await h.type('0017'); await p.waitForFunction(() => PC.user()); await tap('Resume'); await tap(/ICU-14089/); await h.type('1697368'); await tap('Review & submit'); await h.sees('(+27)'); await tap('Submit observation'); await h.sees(/Saved, sending in/); await h.shared('T3-214'); await h.settle(); await h.sees('Shared with the ward', 'Copy to the paper chart');
  // 3 no Wi-Fi
  await scene('3. Recorded without Wi-Fi'); await h.sees('Offline, 1 waiting', 'Pending sync'); await tap('Wi-Fi off'); await h.shared('T3-214', 15000); await h.settle(); await h.sees('Everything submitted here is shared');
  // 4 SpO2 82 %
  await scene('4. SpO₂ 82'); await h.sees('SpO₂ 82', 'No repeat yet'); await tap('Open', { exact: true }); await tap('Measure SpO₂ again'); await tap(/ICU-14089/); await h.type('96'); await tap('Review & submit'); await tap('Probe repositioned'); await tap('Submit observation'); await h.shared('T3-217'); await h.settle(); await tap(/^Alerts/); await h.sees('Repeat'); await tap('Open', { exact: true }); await h.sees('82', '96');
  // 5 Loan, end of shift
  await scene('5. End of shift'); await h.sees('Ward review', 'To follow up'); await tap(/Bed 06, 22:00/); await tap('Ask Huong'); await h.sees('Asked Huong'); await tap('HR', { exact: true }); await tap(/^Corrections/); await h.sees('Heart rate 47 to 74'); await tap('Approve 74'); await h.sees('Approved'); await tap(/^Review/); await tap('Prepare export'); await tap('Shift', { exact: true }); await h.sees('Heart rate was 47, approved by Loan');
  // 6 Trung, trend without any limit crossed
  await tap('Lock', { exact: true }); await tap(/Trung/); await h.type('0008'); await p.waitForFunction(() => PC.user()); await tap(/^Bed 07/); await h.sees('Vu Minh Duc'); await tap('HR', { exact: true }); await tap('12 h'); check((await p.locator('#chart svg').textContent()).includes('demo upper limit'), 'chart'); await tap('Table', { exact: true }); await h.sees('Every reading and every gap');
  // questions: why, sign out
  await tap('Why?'); check((await h.text('.demo')).includes('Turn numbers'), 'notes'); await tap('Close'); await tap('Lock', { exact: true }); await h.sees('Sign in'); await h.p.goto(h.url + 'design-system.html'); check((await p.locator('body').innerText()).includes('Status words'), 'design system page'); await p.goBack(); await p.waitForFunction(() => window.PC && document.querySelector('.person'));
};
await suite('demo', [['D1', 'Demo script on an iPad in Safari, 1080 × 786', steps(1080, 786, 'auto')], ['D2', 'Demo script as installed app, 1180 × 820', steps(1180, 820, 'day')], ['D3', 'Demo script on a small laptop with a mouse, 1366 × 650', steps(1366, 650, 'day'), { mouse: true }], ['D4', 'Demo script on an Android tablet, 1280 × 752', steps(1280, 752, 'auto')],
  ['D5', 'Demo script on a laptop at an old projector, browser bars showing, mouse, 1280 × 552', steps(1280, 552, 'day'), { mouse: true }], ['D6', 'Demo script from the folder, without server and network, mouse, 1536 × 690', steps(1536, 690, 'day', { folder: true }), { mouse: true }],
  ['D7', 'Demo script by a fast presenter: half a second between two touches, never waiting for the app, 1180 × 820', steps(1180, 820, 'auto', { pace: 500 })],
  ['D8', 'Demo script by somebody who double-clicks every button, types on the laptop keyboard and presses Enter after it, 1366 × 650', steps(1366, 650, 'day', { habits: true }), { mouse: true }]]);
