/* Pictures of every screen for the report: installed app on a 10.9-inch iPad, without the demo strip. node tests/pictures.mjs [folder] [w] [h] */
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch, Hand, BASE } from './lib.mjs';
import { STATES, show } from './screens.mjs';
const dir = path.resolve(process.argv[2] || path.join(BASE, 'docs/screens')), w = +process.argv[3] || 1180, x = +process.argv[4] || 820, strip = process.argv.includes('--strip');
fs.mkdirSync(dir, { recursive: true }); const s = await serve(), b = await launch('chrome');
await Promise.all(['day', 'night'].map(async theme => {
  const p = await (await b.newContext({ viewport: { width: w, height: x }, deviceScaleFactor: strip ? 1 : 2, hasTouch: true })).newPage(), h = await new Hand(p, s.url).open({ theme });
  for (const [name, code, then] of STATES) { if (theme === 'night' && !process.argv.includes('--night') && !/^(02-ward|04-record|08-alerts|10-history-all)$/.test(name)) continue; await show(p, `${code};PC.S.demo.tab=${strip}`, then); await p.waitForTimeout(150); if (name === '06-status-undo') { await p.evaluate(() => { PC.tab().outbox[0].holdUntil = Date.now() + 4950; PC.render(); }); await p.waitForTimeout(40); } await p.screenshot({ path: path.join(dir, name + (theme === 'night' ? '-night' : '') + '.png') }); }
}));
await b.close(); await s.close(); console.log('pictures in ' + dir);
