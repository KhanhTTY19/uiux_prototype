/* The installed app: files on the tablet, start without network, update, and opening index.html straight from a folder. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { suite, serve, check, same, ROOT } from './lib.mjs';
import { written, expected } from './stamp.mjs';
const copy = h => h.p.waitForFunction(() => /ready/.test(PC.mem.device.copy), null, { timeout: 20000 }), listed = () => fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/const FILES = \[([\s\S]*?)\];/)[1].match(/'[^']+'/g).map(s => s.slice(1, -1));
const png = f => { const b = fs.readFileSync(path.join(ROOT, f)); return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20); };

await suite('pwa', [
  ['P1', 'Offline copy: the server is gone, the app still starts with the same data', async h => {
    const s = await serve(); h.url = s.url; await h.open(); await copy(h); await h.hold('T3', 'H-017'); await h.openBed('ICU-14089'); await h.type('11876'); await s.close();
    await h.p.reload(); await h.p.waitForFunction(() => window.PC && document.querySelector('.fields')); same(await h.ev(() => Object.values(PC.tab().drafts)[0].raw), { sbp: '118', dbp: '76' }, 'draft after a start without network'); same(await h.ev(async () => { await document.fonts.ready; return [400, 500, 600, 700].every(w => document.fonts.check(w + ' 16px "Be Vietnam Pro"')) && [...document.fonts].some(f => f.status === 'loaded'); }), true, 'font from the offline copy');
    for (const f of ['design-system.html', 'touch-test.html', 'design-system.html#status', './', 'index.html?from=home']) { await h.p.goto(s.url + f); check((await h.p.locator('body').innerText()).length > 200, f + ' opens without network'); }
    const left = await h.ev(async n => { const c = await caches.open((await caches.keys())[0]); return n.length - (await c.keys()).length; }, listed()); same(left, 0, 'files missing in the offline copy'); return listed().length + ' files stored';
  }],
  ['P2', 'Update: a new version waits, is offered in the demo panel, then replaces the old one', async h => {
    let v = 'pulsecare-old'; const s = await serve(0, (n, b) => n === 'sw.js' ? b.toString().replace(/const VERSION = '[^']+'/, `const VERSION = '${v}'`) : b); h.url = s.url; await h.open(); await copy(h); v = 'pulsecare-new'; await h.p.reload(); await h.p.waitForFunction(() => window.PC && PC.mem.device); await h.ev(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    await h.p.waitForFunction(() => PC.mem.device.update, null, { timeout: 15000 }); same(await h.ev(() => caches.keys().then(k => k.length)), 2, 'both versions stored, old one still running'); await h.act('dpanel', '[data-v="demo"]'); await Promise.all([h.p.waitForNavigation(), h.act('dupdate').catch(() => {})]); await h.p.waitForFunction(() => window.PC && document.querySelector('.app')); await h.p.waitForFunction(() => caches.keys().then(k => k.join() === 'pulsecare-new')); await s.close();
  }],
  ['P3', 'Hosts that redirect index.html to "/": still starts without network', async h => {
    const http = await import('node:http'), inner = await serve(), s = http.createServer(async (q, r) => { const u = q.url.split('?')[0]; if (/\.html$/.test(u)) { r.writeHead(308, { Location: u === '/index.html' ? '/' : u.replace('.html', '') }); return r.end(); } const f = u === '/' ? 'index.html' : /\.\w+$/.test(u) ? u.slice(1) : u.slice(1) + '.html', a = await fetch(inner.url + f); r.writeHead(a.status, { 'Content-Type': a.headers.get('content-type') }); r.end(Buffer.from(await a.arrayBuffer())); });
    await new Promise(d => s.listen(0, '127.0.0.1', d)); const url = 'http://127.0.0.1:' + s.address().port + '/'; h.url = url; await h.p.goto(url); await h.p.waitForFunction(() => window.PC && PC.S); await copy(h); s.closeAllConnections(); await new Promise(d => s.close(d)); await inner.close();
    for (const f of ['', 'index.html', 'design-system', 'touch-test.html']) { await h.p.goto(url + f); check((await h.p.locator('body').innerText()).length > 200, '"' + f + '" opens without network'); }
  }],
  ['P4', 'Manifest, icons and file list are complete, the version was renewed after the last change', async () => {
    const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8')); same([m.display, !!m.name, !!m.short_name, !!m.start_url], ['standalone', true, true, true], 'manifest'); m.icons.filter(i => i.src.endsWith('.png')).forEach(i => same(png(i.src), i.sizes, i.src)); same(png('icons/apple-touch-icon.png'), '180x180', 'icon for iPad'); check(m.icons.some(i => /maskable/.test(i.purpose)), 'maskable icon');
    const all = []; (function walk(d) { fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach(e => { const f = d ? d + '/' + e.name : e.name; if (e.isDirectory()) walk(f); else if (!/LICENSE|^sw\.js$/.test(f)) all.push(f); }); })(''); same(all.sort(), listed().sort(), 'files in the folder and files in sw.js'); same(written(), expected(), 'version in sw.js, run node tests/stamp.mjs');
  }],
  ['P5', 'Opened from a folder without any server: works and remembers', async h => {
    h.url = pathToFileURL(ROOT).href + '/'; await h.open(); await h.signIn('H-017'); await h.openBed('ICU-14089'); await h.type('118'); await h.p.reload(); await h.p.waitForFunction(() => window.PC && document.querySelector('.fields')); same(await h.ev(() => Object.values(PC.tab().drafts)[0].raw), { sbp: '118' }, 'draft'); same(await h.ev(() => PC.mem.device.mode), 'a file on this computer', 'device note');
    for (const f of ['design-system.html', 'touch-test.html']) { await h.p.goto(h.url + f); check((await h.p.locator('body').innerText()).length > 200, f); }
  }],
  ['P7', 'In a sub-folder of a host, as on GitHub Pages: installs its offline copy and starts without network', async h => {
    const http = await import('node:http'), inner = await serve(), s = http.createServer(async (q, r) => { const u = q.url.split('?')[0]; if (!u.startsWith('/our-group/pulsecare/')) { r.writeHead(404); return r.end('not found'); } const a = await fetch(inner.url + u.slice(21)); r.writeHead(a.status, { 'Content-Type': a.headers.get('content-type') || 'text/plain' }); r.end(Buffer.from(await a.arrayBuffer())); });
    await new Promise(d => s.listen(0, '127.0.0.1', d)); const url = 'http://127.0.0.1:' + s.address().port + '/our-group/pulsecare/'; await h.p.goto(url); await h.p.waitForFunction(() => window.PC && PC.S); await copy(h); s.closeAllConnections(); await new Promise(d => s.close(d)); await inner.close();
    for (const f of ['', 'index.html', 'design-system.html', 'touch-test.html']) { await h.p.goto(url + f); check((await h.p.locator('body').innerText()).length > 200, '"' + f + '" opens without network'); }
  }],
  ['P8', 'From a laptop over plain http, without a certificate: works, and says that the offline copy needs HTTPS', async (h, { cx }) => {
    const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json' };
    await cx.route('http://laptop.lan/**', r => { const f = new URL(r.request().url()).pathname.slice(1) || 'index.html', full = path.join(ROOT, f); return fs.existsSync(full) ? r.fulfill({ status: 200, contentType: mime[f.split('.').pop()], body: fs.readFileSync(full) }) : r.fulfill({ status: 404, body: '' }); });
    h.url = 'http://laptop.lan/'; await h.open(); same(await h.ev(() => window.isSecureContext), false, 'a page without HTTPS'); await h.signIn('H-017'); await h.openBed('ICU-14089'); await h.type('118'); await h.act('dpanel', '[data-v="demo"]'); check((await h.text('.demo')).includes('needs an HTTPS address'), 'the panel explains it'); await h.act('dscene', '[data-v="offline"]'); await h.hold('T3', 'K-011'); await h.act('copylog'); await h.settle(); await h.sees(/Log copied|Copying is blocked/);
  }],
  ['P9', 'index.html opened inside a ZIP, without its folders: says what to do', async h => {
    const alone = fs.mkdtempSync(path.join(os.tmpdir(), 'pulsecare-')); fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(alone, 'index.html')); await h.p.goto(pathToFileURL(alone).href + '/index.html'); const t = await h.p.locator('body').innerText(); fs.rmSync(alone, { recursive: true }); check(t.includes('extract the whole folder first'), 'got: ' + t);
  }, { errors: true }],
  ['P6', 'Touch test page: counts right, wrong, double and missed touches', async h => {
    await h.p.goto(h.url + 'touch-test.html'); check((await h.p.locator('body').innerText()).includes('Nobody has been tested on this device yet'), 'starts empty'); const digits = () => h.p.locator('#target b').allInnerTexts().then(a => a.join('').replace(/\D/g, ''));
    await h.p.locator('[data-act="start"]').tap(); let d = await digits(); const wrong = String((Number(d[0]) + 1) % 10); await h.p.locator(`.key[data-k="${wrong}"]`).tap(); for (const c of d) { await h.p.waitForTimeout(125); await h.p.locator(`.key[data-k="${c}"]`).tap(); } await h.p.waitForFunction(() => !document.querySelector('#target')); let r = (await h.ev(() => JSON.parse(localStorage.getItem('pulsecare.touch'))))[0]; same([r.pad, r.touches, r.wrong, r.twice, r.missed], ['app', 15, 1, 0, 0], 'app keypad');
    await h.p.waitForTimeout(450);      // the result has just appeared under the finger: as in the app, buttons ignore touches for a moment
    await h.p.locator('[data-act="pad"][data-v="plain"]').tap(); await h.p.locator('[data-act="start"]').tap(); d = await digits(); const b = await h.p.locator('.plain').boundingBox(); await h.p.touchscreen.tap(b.x + 5, b.y + 5); for (const c of d) await h.p.locator(`.plain [data-k="${c}"]`).tap(); await h.p.waitForFunction(() => !document.querySelector('#target')); r = (await h.ev(() => JSON.parse(localStorage.getItem('pulsecare.touch'))))[1]; same([r.pad, r.touches, r.wrong, r.missed], ['plain', 15, 0, 1], 'ordinary keypad, one touch beside the keys');
  }]
]);
