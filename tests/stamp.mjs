/* Writes a new version into sw.js, made from the contents of all files. Run it after every change, before uploading: node tests/stamp.mjs */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './lib.mjs';
const file = path.join(ROOT, 'sw.js'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
export const written = () => read('sw.js').match(/const VERSION = '([^']+)'/)[1];
export function expected() {
  const sw = read('sw.js'), sum = crypto.createHash('sha256');
  sw.match(/const FILES = \[([\s\S]*?)\];/)[1].match(/'[^']+'/g).map(s => s.slice(1, -1)).forEach(f => sum.update(fs.readFileSync(path.join(ROOT, f)))); sum.update(sw.replace(/const VERSION = .*/, ''));
  return `pulsecare-${read('js/config.js').match(/VERSION = '([^']+)'/)[1]}-${sum.digest('hex').slice(0, 8)}`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const v = expected(); fs.writeFileSync(file, read('sw.js').replace(/const VERSION = '[^']+'/, `const VERSION = '${v}'`)); console.log('sw.js is now ' + v); }
