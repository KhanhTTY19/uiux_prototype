/* Shared by all browser tests: a small web server, a browser, and a "finger" that uses the app the way a person does.
   Needs playwright-core and Google Chrome. PW (for Chrome) and PW_WEBKIT (for --webkit and --firefox) may point to playwright-core folders outside this project. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const BASE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.join(BASE, 'app');      // ROOT is what goes onto a tablet
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };

export function serve(port = 0, change = (name, body) => body) {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      const name = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html', file = path.join(ROOT, name);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { r.writeHead(404); return r.end('not found'); }
      r.writeHead(200, { 'Content-Type': TYPE[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); r.end(change(name, fs.readFileSync(file)));
    });
    s.listen(port, '127.0.0.1', () => ok({ url: 'http://127.0.0.1:' + s.address().port + '/', port: s.address().port, close: () => new Promise(d => { s.closeAllConnections(); s.close(d); }) }));
  });
}

export async function launch(name) {
  const at = process.env[name === 'chrome' ? 'PW' : 'PW_WEBKIT'], mod = await import(at ? pathToFileURL(path.join(at, 'index.mjs')).href : 'playwright-core');
  return name === 'chrome' ? mod.chromium.launch({ channel: 'chrome' }) : mod[name].launch();
}

/* A test that cannot run in this browser is reported as not run, never as passed. */
export class NotRun extends Error {}
export const check = (ok, what) => { if (!ok) throw new Error(what); };
export const same = (a, b, what) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(what + ': got ' + x + ', expected ' + y); };

/* One person holding one tablet, or sitting at a laptop with a mouse (mouse: true).
   A person does not wait until a button is free: what lies under the finger is what gets pressed. So a covered button is an error here, not a reason to wait.
   pace: milliseconds between two touches, without looking whether the app is ready.
   twice: this person double-clicks every button, with so many milliseconds between. board: types on the keyboard of the laptop and presses Enter after it. */
export class Hand {
  constructor(page, url, mouse = false) { this.p = page; this.url = url; this.mouse = mouse; this.taps = 0; this.pace = 0; this.at = [-999, -999, 0]; this.twice = 0; this.board = false; }
  ev(f, a) { return this.p.evaluate(f, a); }
  async settle() { await this.ev(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); }
  async open(o = {}) {
    if (o.clock) { if (!this.p.clock) throw new NotRun('the time cannot be fast-forwarded in this browser'); await this.p.clock.install(); }
    await this.p.goto(this.url + 'index.html'); await this.p.waitForFunction(() => window.PC && PC.S && document.querySelector('.app'));
    // The five seconds for Undo are shortened, except in tests that are about them (real: true).
    await this.ev(o => { if (!o.real) PC.cfg.undoMs = 700; PC.S.prefs.autolock = o.lock || 0; PC.S.prefs.theme = o.theme || 'day'; PC.commit(); if (o.scene) PC.scene(o.scene); }, o);
    await this.settle(); return this;
  }
  ready() { return this.pace ? this.p.waitForTimeout(this.pace) : this.p.waitForFunction(() => Date.now() >= PC.mem.guard); }       // the app ignores touches right after a change of screen
  async touch(loc) {
    await loc.waitFor(); await loc.scrollIntoViewIfNeeded();
    const over = await loc.evaluate(e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y), m = document.querySelector('.toast'), b = m && m.getBoundingClientRect(); return !(t === e || e.contains(t)) ? 'covered by ' + (t ? t.nodeName + ' ' + t.className : 'nothing') : b && !e.contains(m) && x > b.left && x < b.right && y > b.top && y < b.bottom ? 'hidden behind the message "' + m.textContent + '"' : ''; });
    if (over) throw new Error('"' + (await loc.innerText()).trim().replace(/\s+/g, ' ').slice(0, 30) + '" is ' + over);
    // Two presses on the same spot within half a second are a double click. Somebody who really means the second one takes a little longer.
    const [x, y, key] = await loc.evaluate(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, !!e.closest('.key')]; }), left = 530 - (Date.now() - this.at[2]);
    if (!key && left > 0 && Math.hypot(x - this.at[0], y - this.at[1]) < 45) await this.p.waitForTimeout(left);
    if (this.mouse) await loc.click(); else await loc.tap(); this.taps++; this.at = [x, y, Date.now()];
    if (this.twice) { await this.p.waitForTimeout(this.twice); await this.p.mouse.click(x, y); this.at[2] = Date.now(); }
  }
  async key(k) { await this.touch(this.p.locator(`.key[data-key="${k}"]`)); await this.p.waitForTimeout(115); }
  async type(s) { if (this.board) { for (const c of s) { await this.p.keyboard.press(c); await this.p.waitForTimeout(90); } await this.p.keyboard.press('Enter'); return this.settle(); } if (this.pace) await this.p.waitForTimeout(250); else await this.ready(); for (const c of s) await this.key(c); await this.settle(); }                    // real touches
  async quick(s) { await this.ev(s => { for (const c of s) PC.typeKey(c); }, s); await this.settle(); }                // same digits without touching, where typing is not what is tested
  async act(name, more = '') { await this.ready(); await this.touch(this.p.locator(`[data-act="${name}"]${more}`).first()); await this.settle(); }
  async to(route) { await this.ev(r => PC.go(r), route); await this.settle(); await this.ready(); }
  async signIn(id) { const pin = await this.ev(id => PC.staff[id].pin, id); await this.act('pickuser', `[data-v="${id}"]`); await this.type(pin); await this.p.waitForFunction(() => PC.user()); await this.settle(); }
  async hold(tablet, id) { await this.ev(([t, id]) => { const S = PC.S; S.tablet = t; const x = S.tablets[t]; x.session = id ? { uid: id, since: PC.now(), touch: Date.now(), checked: {} } : null; PC.mem.tab = null; PC.commit(); PC.go(id ? PC.access[PC.staff[id].role][0] : ''); }, [tablet, id]); await this.settle(); await this.ready(); }
  async openBed(pid, id = pid) { await this.act('openbed', `[data-id="${pid}"]`); await this.act('wrist', `[data-id="${id}"]`); }
  route() { return this.ev(() => location.hash.slice(2)); }
  text(sel = '#view') { return this.p.locator(sel).first().innerText().then(t => t.replace(/\s+/g, ' ')); }
  async sees(...words) { const t = await this.text('.app'); for (const w of words) check(w instanceof RegExp ? w.test(t) : t.includes(w), 'the screen should show "' + w + '"'); }
  async not(...words) { const t = await this.text('.app'); for (const w of words) check(!(w instanceof RegExp ? w.test(t) : t.includes(w)), 'the screen should not show "' + w + '"'); }
  has(sel) { return this.p.locator(sel).count().then(n => n > 0); }
  shared(id, ms = 12000) { return this.p.waitForFunction(id => !!PC.S.obs[id], id, { timeout: ms }); }
}

/* Runs a list of tests, each in a clean browser profile. Prints one line per test and saves the result. */
export async function suite(name, tests) {
  const which = process.argv.includes('--webkit') ? 'webkit' : process.argv.includes('--firefox') ? 'firefox' : 'chrome', arg = n => (process.argv.find(a => a.startsWith('--' + n + '=')) || '').split('=')[1] || '', only = arg('only').split(',').filter(Boolean), [part, of] = (arg('part') || '1/1').split('/').map(Number);
  tests = tests.filter((t, i) => i % of === part - 1);                                            // --part=1/2 runs every second test, so two halves can run side by side
  const srv = await serve(), browser = await launch(which), rows = [], t0 = Date.now(), todo = tests.filter(t => !only.length || only.some(x => t[0].startsWith(x)));
  async function one([id, title, fn, { mouse = false, errors = false } = {}]) {
    const cx = await browser.newContext({ viewport: { width: 1080, height: 786 }, hasTouch: !mouse }), page = await cx.newPage(), errs = [], out = [];
    page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).map(l => l.trim().replace(/http:\/\/[^/]+\//, '')).join(' '))); page.on('console', m => { if (m.type() === 'error' && !(page.url().startsWith('file:') && /Origin null is not allowed/.test(m.text()))) errs.push(m.text()); });      // Safari does not read the manifest of a page opened from a folder, where nothing can be installed anyway
    page.on('request', q => { if (!/^(http:\/\/127\.0\.0\.1:|http:\/\/laptop\.lan\/|file:|data:|blob:)/.test(q.url())) out.push(q.url()); });
    if (process.env.TRACE) { page.on('framenavigated', f => console.log(id, 'at', f.url())); page.on('close', () => console.log(id, 'page closed')); page.on('crash', () => console.log(id, 'page crashed')); }
    page.setDefaultTimeout(12000); let bad = '', info, skip = '';
    try { info = await fn(new Hand(page, srv.url, mouse), { browser, cx, srv, which }); if (errs.length && !errors) bad = 'page error: ' + [...new Set(errs)].join(' | '); if (out.length) bad += ' outside request: ' + out.join(', '); }
    catch (e) { if (e instanceof NotRun) skip = e.message; else bad = e.message.split('Call log')[0].trim() + (errs.length ? ' | page error: ' + [...new Set(errs)].join(' | ') : ''); }
    await cx.close(); rows.push({ id, title, result: bad ? 'fail' : skip ? 'not run' : 'pass', note: bad || skip || info || '' });
    console.log((bad ? 'FAIL ' : skip ? 'skip ' : 'pass ') + id + '  ' + title + (bad || skip || info ? '\n       ' + (bad || skip || info).split('\n').slice(0, process.env.FULL ? 999 : 8).join('\n       ') : ''));
  }
  const next = async () => { for (let t; (t = todo.shift());) await one(t); };
  await Promise.all(Array.from({ length: Number(arg('jobs')) || 3 }, next)); rows.sort((x, y) => x.id < y.id ? -1 : 1);
  const v = browser.version(); await browser.close(); await srv.close();
  const n = k => rows.filter(r => r.result === k).length, failed = n('fail'); console.log(`${name} on ${which} ${v}: ${n('pass')} passed, ${failed} failed, ${n('not run')} not run, ${Math.round((Date.now() - t0) / 1000)} s`);
  if (!only.length) { fs.mkdirSync(path.join(BASE, 'tests/results'), { recursive: true }); fs.writeFileSync(path.join(BASE, `tests/results/${name}-${which}${parseInt(v, 10)}${of > 1 ? '-' + part : ''}.json`), JSON.stringify({ suite: name, browser: which + ' ' + v, seconds: Math.round((Date.now() - t0) / 1000), rows }, null, 1)); }
  process.exitCode = failed ? 1 : 0;
}
