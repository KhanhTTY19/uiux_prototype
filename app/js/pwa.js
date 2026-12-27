/* Real device state: offline copy, install mode, updates. The simulated ward Wi-Fi has nothing to do with this file. */
(function (root) {
  'use strict';
  const PC = root.PC, nav = root.navigator, dv = PC.mem.device = { copy: 'checking', mode: '' };
  const alone = nav.standalone === true || (root.matchMedia && root.matchMedia('(display-mode: standalone)').matches);
  dv.mode = root.location.protocol === 'file:' ? 'a file on this computer' : alone ? 'installed app' : 'web page';
  const set = (k, v) => { dv[k] = v; if (PC.S) PC.render(); };
  // "Never" under "Lock after no touch" is there for a talk. Then the device is asked to keep its screen lit as well; not every browser can.
  let lamp = null, asking = false;
  PC.stayOn = () => {
    if (PC.S.prefs.autolock) { if (lamp) lamp.release(); return; }
    if (lamp || asking || !nav.wakeLock || root.document.hidden) return;
    asking = true;
    nav.wakeLock.request('screen').then(l => { lamp = l; l.addEventListener('release', () => { lamp = null; set('lamp', false); }); set('lamp', true); }, () => {}).then(() => { asking = false; });
  };
  root.addEventListener('online', () => PC.render()); root.addEventListener('offline', () => PC.render());
  if (root.location.protocol === 'file:') return set('copy', 'not needed, the files are here');
  if (!('serviceWorker' in nav)) return set('copy', root.isSecureContext ? 'not supported by this browser' : 'needs an HTTPS address');
  let ask = false;
  nav.serviceWorker.addEventListener('controllerchange', () => { if (ask) root.location.reload(); });
  nav.serviceWorker.register('sw.js').then(reg => {
    const ready = () => set('copy', 'ready, works without internet');
    if (reg.active) ready(); else nav.serviceWorker.ready.then(ready);
    const watch = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && nav.serviceWorker.controller) { dv.next = w; set('update', true); } if (w.state === 'activated') ready(); });
    watch(reg.installing); if (reg.waiting && nav.serviceWorker.controller) { dv.next = reg.waiting; set('update', true); }
    reg.addEventListener('updatefound', () => watch(reg.installing));
  }).catch(e => set('copy', 'failed: ' + e.message));
  // Never replaces the running version by itself: nobody wants a reload in the middle of a demo.
  PC.applyUpdate = () => { if (dv.next) { ask = true; dv.next.postMessage('go'); } };
})(typeof globalThis !== 'undefined' ? globalThis : window);
