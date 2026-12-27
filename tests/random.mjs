/* Somebody who taps anything, in every role, thousands of times. Looks for exceptions, empty pages, strange words, lost or changed records. */
import { suite, check } from './lib.mjs';

async function wild({ seed, steps, w, role }) {
  let x = seed; const rnd = n => { x = (x * 48271) % 2147483647; return x % n; }, wait = ms => new Promise(r => setTimeout(r, ms)), trail = [], used = {}, screens = {}, before = {}, problems = [];
  const moves = []; addEventListener('hashchange', () => { moves.push(Date.now()); if (moves.length > 200) moves.shift(); });      // browsers refuse more than 200 changes of address in 10 s, no person is that fast
  window.print = () => {}; PC.cfg.undoMs = 300; PC.S.prefs.autolock = 0;
  const keep = () => Object.values(PC.S.obs).forEach(o => { before[o.id] = before[o.id] || JSON.stringify([o.pid, o.at, o.by, o.values]); });
  keep();
  for (let i = 0; i < steps && problems.length < 3; i++) {
    while (moves.filter(t => t > Date.now() - 1e4).length > 120) await wait(150);
    PC.mem.guard = 0; if (PC.mem.wipe) PC.mem.wipe = 0; if (!PC.S.demo.tab) { PC.S.demo.tab = true; PC.commit(); }
    if (!PC.user() && rnd(3)) { const t = PC.tab(); t.session = { uid: role || Object.keys(PC.staff).filter(k => !PC.staff[k].past)[rnd(5)], since: PC.now(), touch: Date.now(), checked: {} }; t.waitUntil = 0; PC.commit(); await wait(0); }
    const all = [...document.querySelectorAll('.app [data-act], .app .key, .strip [data-act], .demo [data-act]')].filter(e => e.getClientRects().length && !['dupdate', 'dhide'].includes(e.dataset.act)), demo = rnd(12) === 0;
    let pool = all.filter(e => !!e.closest('.strip, .demo') === demo); if (!pool.length) pool = all; const top = pool.filter(e => e.closest('.dialog, .menu')); if (top.length && rnd(6)) pool = top;
    const e = pool[rnd(pool.length)]; if (!e) { problems.push('nothing to tap on ' + location.hash); break; }
    trail.push((e.dataset.key ? 'key ' + e.dataset.key : e.dataset.act + ' ' + (e.dataset.id || e.dataset.v || e.dataset.to || '')) + ' @' + location.hash.slice(1)); if (trail.length > 14) trail.shift(); used[e.dataset.act || 'key'] = 1; sessionStorage.last = trail[trail.length - 1];
    const scene = e.dataset.act === 'dscene' || e.dataset.act === 'dreset', pd = new PointerEvent('pointerdown', { bubbles: true, cancelable: true }); e.dispatchEvent(pd); if (!e.dataset.key) e.click();
    if (rnd(40) === 0 && window.navigation && navigation.canGoBack && location.hash.length > 2) { sessionStorage.last = 'back'; history.back(); } await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); await wait(0); if (rnd(60) === 0) PC.tick(); if (rnd(300) === 0) await wait(1300);
    const view = document.querySelector('#view'), t = document.querySelector('.app').textContent; screens[(location.hash.slice(2).split('/')[0] || 'lock')] = 1; const say = m => problems.push(m + '\n  after: ' + trail.join('  >  '));
    if (!view || view.textContent.trim().length < 20) say('empty page');
    const odd = t.match(/undefined|NaN|\[object|null|Invalid Date|Infinity|Something went wrong|data were damaged/); if (odd) say('strange word "' + odd[0] + '" on ' + location.hash);
    if (t.includes('This page is not available')) say('dead page ' + location.hash);
    if (view.scrollWidth > view.clientWidth + 1) say('scrolls sideways on ' + location.hash);
    if (PC.user() && PC.user().role === 'it') { const hit = Object.values(PC.S.patients).find(p => t.includes(p.name)); if (hit) say('IT sees a patient: ' + t.slice(Math.max(0, t.indexOf(hit.name) - 90), t.indexOf(hit.name) + 60).replace(/\s+/g, ' ')); }
    if (scene) { for (const k in before) delete before[k]; }
    else if (i % 10 === 0) for (const k in before) { const o = PC.S.obs[k]; if (!o) { say('record ' + k + ' disappeared'); break; } if (JSON.stringify([o.pid, o.at, o.by, o.values]) !== before[k]) { say('record ' + k + ' was changed'); break; } }
    keep(); const ids = PC.tab().outbox.map(q => q.id); if (new Set(ids).size !== ids.length) say('two waiting records with one ID');
  }
  let saved = null; try { saved = JSON.parse(localStorage.getItem('pulsecare.v1')); } catch (e) { problems.push('saved data is damaged'); } if (!saved || saved.v !== PC.seed().v) problems.push('saved data is missing');
  return { problems, used: Object.keys(used).length, screens: Object.keys(screens) };
}
const extra = Number((process.argv.find(a => a.startsWith('--seed=')) || '=0').split('=')[1]);              // --seed=7 taps in another order than the last time
const run = (id, title, role, w, x, base) => [id, title, async h => {
  await h.p.setViewportSize({ width: w, height: x }); await h.open(); let n = 0; const seen = new Set(); h.p.setDefaultTimeout(60000);
  for (const seed of [1, 2, 3].map(i => base * 1000 + extra * 10 + i)) {
    let r = { problems: [], screens: [] };
    // Going back past a reload may load the page again. That is fine, but no other touch may ever leave the page.
    try { r = await h.ev(wild, { seed, steps: 400, w, role }); n += 400; } catch (e) { if (!/context was destroyed/.test(e.message)) throw e; await h.p.waitForFunction(() => window.PC && document.querySelector('.app')); const last = await h.ev(() => sessionStorage.last); check(last === 'back', 'the page was left by: ' + last); await h.ev(() => PC.reset()); }
    r.screens.forEach(s => seen.add(s)); check(!r.problems.length, 'seed ' + seed + ': ' + r.problems.join('\n')); await h.p.reload(); await h.p.waitForFunction(() => window.PC && document.querySelector('.app')); }
  return n + ' random taps, screens: ' + [...seen].join(' ');
}];
await suite('random', [
  run('R1', 'A nurse taps at random', 'H-017', 1080, 786, 1), run('R2', 'A physician taps at random', 'T-008', 1180, 820, 2), run('R3', 'The head nurse taps at random', 'N-002', 1280, 800, 3), run('R4', 'IT support taps at random', 'K-011', 1024, 650, 4), run('R5', 'Everybody, changing tablets and scenes', '', 1080, 810, 5)
]);
