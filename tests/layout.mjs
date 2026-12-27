/* Measures every screen at tablet, laptop and portrait sizes: nothing cut off, nothing overlapping, targets large enough, main button in sight, text readable in both themes. */
import { suite, check } from './lib.mjs';
import { STATES, show } from './screens.mjs';

const LAND = [[1024, 650], [1080, 705], [1080, 810], [1180, 713], [1180, 820], [1280, 665], [1280, 800], [1366, 1024], [1366, 650], [1536, 730], [1920, 960]], LOW = [[1280, 585], [1366, 600], [1536, 690], [1280, 552], [1024, 600]], ODD = [[981, 683], [960, 600], [1138, 543], [1024, 552]], TINY = [[1093, 487], [1093, 446], [819, 614], [1024, 500], [720, 405]], PORT = [[810, 1080], [820, 1180], [800, 1280], [768, 1024], [744, 1133]];

function audit(portrait) {
  const out = [], W = innerWidth, H = innerHeight, app = document.querySelector('.app'), z = app.getBoundingClientRect().width / app.offsetWidth, name = e => (e.className && e.className.baseVal === undefined ? '.' + String(e.className).split(' ').join('.') : e.nodeName) + ' "' + (e.textContent || '').trim().slice(0, 26) + '"';
  const R = e => e.getBoundingClientRect(), shown = e => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none'; };
  const view = document.querySelector('#view'); if (view.scrollWidth > view.clientWidth + 1) out.push('page scrolls sideways by ' + (view.scrollWidth - view.clientWidth));
  /* text */
  const texts = [], walk = document.createTreeWalker(document.querySelector('#root'), NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    if (!n.nodeValue.trim()) continue; const e = n.parentElement; if (!shown(e) || e.closest('.sr, noscript, style, .paper')) continue;
    const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (r.width < 1) continue;
    let box = { l: 0, t: 0, r: W, b: H }, hidden = false, cut = '';
    for (let a = e; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a), b = R(a); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const scrollX = /auto|scroll/.test(s.overflowX), scrollY = /auto|scroll/.test(s.overflowY);
      if (!scrollX && !cut && (r.right > b.right + 1.5 || r.left < b.left - 1.5)) cut = 'cut off by ' + Math.round(Math.max(r.right - b.right, b.left - r.left)) + ' px';
      if (!scrollY && !cut && r.width > 4 && (r.bottom > b.bottom + 3 || r.top < b.top - 3)) cut = 'cut off below';
      box = { l: Math.max(box.l, b.left), t: Math.max(box.t, b.top), r: Math.min(box.r, b.right), b: Math.min(box.b, b.bottom) };
    }
    const c = { left: Math.max(r.left, box.l), right: Math.min(r.right, box.r), top: Math.max(r.top, box.t), bottom: Math.min(r.bottom, box.b) };      // the part that is really visible
    if (r.bottom < box.t + 2 || r.top > box.b - 2 || r.right < box.l + 2 || r.left > box.r - 2) hidden = true;         // scrolled away
    if (hidden) continue; if (cut) out.push('text ' + cut + ': ' + name(e)); if (Math.min(r.right, box.r) > W + 1 || Math.max(r.left, box.l) < -1) out.push('text outside the screen: ' + name(e));
    const top = document.elementFromPoint((r.left + r.right) / 2, (Math.max(r.top, box.t) + Math.min(r.bottom, box.b)) / 2);
    if (top && (top === e || top.contains(e) || e.contains(top) || top.closest('svg') === e.closest('svg'))) texts.push({ e, r: c, stuck: !!e.closest('th, .sheet td:first-child') });
  }
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = texts[i], b = texts[j]; if (a.stuck !== b.stuck || (a.stuck && a.e.closest('.sheetwrap'))) continue;                        // rows slide under a fixed heading on purpose
    if (a.e.contains(b.e) || b.e.contains(a.e)) { if (a.e === b.e || a.e.closest('p,td,div') === b.e.closest('p,td,div')) continue; } const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (x > 2 && y > 5) out.push('texts overlap: ' + name(a.e) + ' and ' + name(b.e)); }
  /* touch targets */
  const T = [...app.querySelectorAll('button, [data-act]:not(.shade)')].filter(e => shown(e) && R(e).width).map(e => ({ e, r: R(e) }));
  T.forEach(({ e, r }) => { if (r.height < 34.5 * z || r.width < 40 * z) out.push('target only ' + Math.round(r.width) + ' × ' + Math.round(r.height) + ': ' + name(e)); });
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i], b = T[j]; if (a.e.contains(b.e) || b.e.contains(a.e) || (!!a.e.closest('.menu, .dialog, .toast') !== !!b.e.closest('.menu, .dialog, .toast'))) continue; const sa = a.e.closest('.sheetwrap, .side'), sb = b.e.closest('.sheetwrap, .side'); if (sa !== sb || (sa && sa.scrollHeight > sa.clientHeight)) continue; if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1) out.push('targets overlap: ' + name(a.e) + ' and ' + name(b.e)); }
  /* the button that leads on must be visible without scrolling */
  if (!portrait) app.querySelectorAll('#view .btn.main, #view .foot .btn').forEach(e => { if (e.closest('.sheetcols, .cols .stack, .exp-side') && !e.closest('.foot')) return; const r = R(e), v = R(view); if (r.bottom > v.bottom + 1 || r.top < v.top - 1) out.push('hidden below the edge by ' + Math.round(r.bottom - v.bottom) + ' px: ' + name(e)); });
  return [...new Set(out)];
}
function contrast() {
  const out = [], rgb = c => { const m = c.match(/[\d.]+/g).map(Number); return m.length < 4 ? m.concat(1) : m; }, L = c => { const v = c.slice(0, 3).map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  let n = 0, min = 99; const walk = document.createTreeWalker(document.querySelector('#root'), NodeFilter.SHOW_TEXT);
  for (let t; (t = walk.nextNode());) {
    if (!t.nodeValue.trim()) continue; const e = t.parentElement, s = getComputedStyle(e); if (s.visibility === 'hidden' || e.closest('.sr, noscript')) continue; const g = document.createRange(); g.selectNodeContents(t); if (g.getBoundingClientRect().width < 1) continue;
    const layers = []; for (let a = e; a; a = a.parentElement) { const b = rgb(getComputedStyle(a).backgroundColor); if (b[3] > 0) { layers.push(b); if (b[3] === 1) break; } } let bg = [255, 255, 255, 1]; layers.reverse().forEach(l => { bg = over(l, bg); });
    let fg = rgb(e instanceof SVGElement ? s.fill : s.color); let o = 1; for (let a = e; a; a = a.parentElement) o *= Number(getComputedStyle(a).opacity); fg[3] *= o; fg = over(fg, bg);
    const x = L(fg), y = L(bg), c = (Math.max(x, y) + .05) / (Math.min(x, y) + .05), big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && s.fontWeight >= 700); n++; min = Math.min(min, c); if (c < (big ? 3 : 4.5)) out.push(c.toFixed(2) + ' "' + t.nodeValue.trim().slice(0, 30) + '" in .' + (e.className.baseVal || e.className));
  }
  return { n, min, out: [...new Set(out)] };
}
const at0 = name => STATES.find(s => s[0] === name)[1];
const sizes = (id, title, list, portrait) => [id, title, async h => {
  await h.open(); const bad = []; let n = 0;
  for (const [w, x] of list) { await h.p.setViewportSize({ width: w, height: x }); for (const [name, code, then] of STATES) { await show(h.p, code, then); n++; (await h.ev(audit, portrait)).forEach(b => bad.push(`${w}×${x} ${name}: ${b}`)); } }
  check(!bad.length, bad.length + ' findings\n' + bad.join('\n')); return n + ' screens measured';
}];
const colours = theme => ['L' + (theme === 'day' ? 8 : 9), 'Text contrast on every screen, ' + theme, async h => {
  await h.open({ theme }); const bad = new Set(); let n = 0, min = 99; for (const [name, code, then] of STATES) { await show(h.p, code, then); const r = await h.ev(contrast); n += r.n; min = Math.min(min, r.min); r.out.forEach(x => bad.add(name + ': ' + x)); } check(!bad.size, bad.size + ' findings\n' + [...bad].slice(0, 40).join('\n')); return n + ' texts, lowest ' + min.toFixed(2);
}];
await suite('layout', [
  sizes('L1', 'Small Android tablet and iPad in Safari', LAND.slice(0, 3)), sizes('L2', 'iPad 10.9 and Android 10.1', LAND.slice(3, 6)), sizes('L3', 'Android full screen, iPad Pro', LAND.slice(6, 8)), sizes('L4', 'Laptops and a desktop monitor', LAND.slice(8)), sizes('L5', 'Tablets held upright', PORT, true),
  sizes('L7', 'Laptops with an enlarged display, old projectors, browser bars showing', LOW),
  sizes('L12', 'Tablets set to larger text, small Android tablets with the bars of Chrome', ODD),
  sizes('L13', 'Windows below the size of a tablet: the whole page is shown smaller, nothing is squeezed', TINY),
  ['L6', 'Submit never appears where Review was, both hands, all landscape sizes', async h => {
    await h.open(); const at = Object.fromEntries(STATES), bad = []; for (const side of ['right', 'left']) for (const [w, x] of LAND.concat(LOW)) { await h.p.setViewportSize({ width: w, height: x }); await show(h.p, at['05-review'].replace('review/', 'record/') + `;PC.S.prefs.pad['H-017']='${side}';PC.commit()`); const a = await h.p.locator('[data-act="toreview"]').boundingBox(); await h.ev(() => PC.go('review/' + location.hash.split('/')[2])); await h.settle(); const b = await h.p.locator('[data-act="submit"]').boundingBox(); if (Math.min(a.x + a.width, b.x + b.width) > Math.max(a.x, b.x) && Math.min(a.y + a.height, b.y + b.height) > Math.max(a.y, b.y)) bad.push(side + ' ' + w + '×' + x); } check(!bad.length, 'same place at ' + bad.join(', '));
  }],
  ['L11', 'Every button, key and row on every screen answers a real touch in its middle', async h => {
    await h.open(); await h.p.setViewportSize({ width: 1180, height: 820 }); const bad = []; let n = 0;
    await h.ev(() => { window.got = []; for (const t of ['pointerdown', 'click']) window.addEventListener(t, e => { if (!window.watch) return; got.push([t, e.target]); e.stopImmediatePropagation(); }, true); });
    for (const [name, code, then] of STATES.concat([['menu', at0('02-ward'), 'PC.mem.menu=true']])) {
      await h.ev(() => { window.watch = false; }); await show(h.p, code, then); await h.ev(() => PC.mem.guard = 0);
      const spots = await h.ev(() => { window.all = [...document.querySelectorAll('.app [data-act], .app .key, .strip [data-act]')].filter(e => !e.disabled).map(e => { e.scrollIntoViewIfNeeded && e.scrollIntoViewIfNeeded(); return e; }); window.watch = true; return all.map((e, i) => { const r = e.getBoundingClientRect(), x = Math.min(r.right, innerWidth) / 2 + Math.max(r.left, 0) / 2, y = Math.min(r.bottom, innerHeight) / 2 + Math.max(r.top, 0) / 2, t = r.width && document.elementFromPoint(x, y); return t && e.contains(t) ? [i, x, y] : null; }).filter(Boolean); });
      for (const [i, x, y] of spots) { await h.p.touchscreen.tap(x, y); n++; const miss = await h.ev(i => { const e = all[i], key = e.classList.contains('key'), ok = got.some(([t, el]) => t === (key ? 'pointerdown' : 'click') && e.contains(el)); got.length = 0; return ok ? '' : e.nodeName + ' ' + (e.dataset.act || e.dataset.key) + ' "' + e.textContent.trim().slice(0, 24) + '"'; }, i); if (miss) bad.push(name + ': ' + miss); }
    }
    check(!bad.length, bad.length + ' without an answer\n' + bad.join('\n')); return n + ' touches';
  }],
  ['L10', 'A message on the recording screen covers no button and no key, both hands, all landscape sizes', async h => {
    await h.open(); const at = Object.fromEntries(STATES), bad = []; for (const side of ['right', 'left']) for (const [w, x] of LAND.concat(LOW)) { await h.p.setViewportSize({ width: w, height: x }); await show(h.p, at['04-record'] + `;PC.S.prefs.pad['H-017']='${side}';PC.commit()`); await h.ev(() => PC.toast('Still empty: Resp. rate, SpO₂, Temperature. Type the value or choose Not obtained.')); await h.settle();
      const hit = await h.ev(() => { const t = document.querySelector('.toast').getBoundingClientRect(), v = document.querySelector('#view').getBoundingClientRect(); return [...document.querySelectorAll('.foot .btn, .pad .key')].filter(e => { const r = e.getBoundingClientRect(); return Math.min(r.right, t.right) - Math.max(r.left, t.left) > 1 && Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top) > 1; }).map(e => e.textContent.trim()).concat(t.left < v.left || t.right > v.right ? ['sticks out of the page'] : []); }); if (hit.length) bad.push(`${side} ${w}×${x}: ${hit.join(', ')}`); } check(!bad.length, bad.join('\n'));
  }],
  colours('day'), colours('night')
]);
