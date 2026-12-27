/* The app stays open for hours: every screen through the whole next day, and three hours without a touch. */
import { suite, check, same } from './lib.mjs';
import { STATES, show } from './screens.mjs';
const LATER = []; for (let m = 15; m <= 27 * 60; m += m < 150 ? 15 : 45) LATER.push(m);

async function through(minutes) {
  const start = JSON.stringify(PC.S), out = [], M = 6e4; let n = 0;
  for (const m of minutes) {
    PC.pull(start); PC.shiftClock(m * M); PC.mem.dialog = null; PC.tick(); PC.render(); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
    const view = document.querySelector('#view'), text = document.querySelector('.app').innerText, at = PC.t.hm(PC.now()) + ' '; n++;
    const odd = text.match(/undefined|NaN|\[object|\bnull\b|Invalid Date|Infinity|(^|\s)-\d+ (min|h|s)\b/); if (odd) out.push(at + 'strange word "' + odd[0].trim() + '"');
    if (view.innerText.trim().length < 30) out.push(at + 'empty page'); if (view.scrollWidth > view.clientWidth + 1) out.push(at + 'scrolls sideways'); if (text.includes('This page is not available')) out.push(at + 'dead page');
  }
  PC.pull(start); PC.render(); return { n, out };
}
const group = (id, title, states) => [id, title, async h => {
  await h.open(); await h.p.setViewportSize({ width: 1180, height: 820 }); const bad = []; let n = 0;
  for (const [name, code, then] of states) { await show(h.p, code, then); const r = await h.ev(through, LATER); n += r.n; r.out.forEach(x => bad.push(name + ' at ' + x)); }
  check(!bad.length, bad.length + ' findings\n' + bad.join('\n')); return n + ' screens drawn, up to 27 hours later';
}];
await suite('clock', [
  group('C1', 'Signing in, ward and recording, through the next day', STATES.filter(s => /^0[1-6]/.test(s[0]))), group('C2', 'Reading, correcting, reviewing and printing, through the next day', STATES.filter(s => !/^0[1-6]/.test(s[0]))),
  ['C3', 'Three hours without a touch: nothing grows, nothing is lost, work goes on', async h => {
    await h.open({ clock: true }); await h.hold('T3', 'H-017'); await h.openBed('ICU-14089'); await h.quick('1187674'); const size = () => h.ev(() => [localStorage.getItem('pulsecare.v1').length, document.getElementsByTagName('*').length]), a = await size();
    for (let i = 0; i < 6; i++) await h.p.clock.runFor(30 * 60e3); const b = await size(); check(b[0] < a[0] * 1.05 && b[1] < a[1] * 1.1, 'saved data and page grew from ' + a + ' to ' + b); same(await h.ev(() => Object.values(PC.tab().drafts)[0].raw), { sbp: '118', dbp: '76', hr: '74' }, 'draft'); await h.sees('Still right?');
    await h.act('restart'); await h.quick('1187674' + '1697368'); await h.act('toreview'); await h.act('submit'); same(await h.route(), 'status/T3-214', 'submitted'); return 'saved data ' + a[0] + ' → ' + b[0] + ' characters';
  }]
]);
