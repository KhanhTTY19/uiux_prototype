/* What happens when something goes wrong: wrong bed, wrong PIN, wet gloves, no network, absent colleague, closed admission. */
import { suite, check, same, NotRun } from './lib.mjs';
const MAI = 'ICU-14089', ANH = 'ICU-14106', SET = '1187674' + '1697368';
const raw = h => h.ev(() => Object.values(PC.tab().drafts)[0].raw), now = h => h.ev(() => { const d = Object.values(PC.tab().drafts)[0]; return [d.raw, d.active]; });
// What stands in the form after these keys: [key, ms after the key before]. Waits inside the page, from landing to landing. When a busy computer comes too late, it starts again.
const landed = async (h, list, pointerType = 'touch') => {
  for (let i = 0; i < 12; i++) {
    await h.ev(() => PC.act.restart()); await h.p.waitForTimeout(150);
    const late = await h.ev(([list, pointerType]) => { let at = performance.now(), late = 0; for (const [k, gap] of list) { const due = at + gap; while (performance.now() < due); at = performance.now(); late = Math.max(late, at - due); document.querySelector(`.key[data-key="${k}"]`).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType })); } return late; }, [list, pointerType]);
    await h.settle(); if (late < 8) return raw(h);
  }
  throw new NotRun('this computer is too busy to measure milliseconds');
};
const spot = async (h, sel) => { const b = await h.p.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };

await suite('edge', [
  ['E01', 'Wrong wristband: nothing starts, the right bed is one tap away', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI, ANH); await h.sees('ICU-14106 is Nguyen Thi Mai Anh in Bed 06', 'Nothing has been recorded'); same(await h.ev(() => Object.keys(PC.tab().drafts).length), 0, 'drafts');
    await h.act('openbed', `[data-id="${ANH}"]`); same(await h.route(), 'bed/' + ANH, 'opened bed'); await h.act('wrist', '[data-id=""]'); await h.sees('Stop. Do not record on this bed'); same(await h.ev(() => Object.keys(PC.tab().drafts).length), 0, 'drafts');
  }],
  ['E02', 'Three wrong PINs: 30 s wait, keys do nothing, then it works again', async h => {
    await h.open({ clock: true }); await h.act('pickuser', '[data-v="H-017"]'); await h.type('1111'); await h.p.waitForTimeout(300); await h.sees('Wrong PIN. 2 tries left'); await h.type('2222'); await h.p.waitForTimeout(300); await h.sees('1 try left'); await h.type('3333'); await h.p.waitForTimeout(300); await h.sees('Three wrong PINs');
    await h.type('0017'); same(await h.ev(() => [PC.mem.pin, !!PC.user()]), ['', false], 'locked out'); await h.p.clock.fastForward(31000); await h.type('0017'); await h.p.waitForFunction(() => PC.user());
  }],
  ['E03', 'Auto-lock: warns 20 s before, typing keeps it open, the draft survives', async h => {
    await h.open({ clock: true, lock: 120 }); await h.signIn('H-017'); await h.openBed(MAI); await h.type('1187'); await h.p.clock.fastForward(90000); await h.type('6'); await h.p.clock.fastForward(90000); same(await h.ev(() => !!PC.user()), true, 'still open 90 s after the last key');
    await h.p.clock.fastForward(15000); await h.p.waitForTimeout(600); await h.sees(/Locking in \d+ s/, 'Your draft is kept'); await h.p.clock.fastForward(20000); await h.p.waitForTimeout(500); same(await h.ev(() => !!PC.user()), false, 'locked'); await h.sees('1 unfinished draft'); await h.not('Nguyen Thi Mai');
    same(await raw(h), { sbp: '118', dbp: '76' }, 'draft');
  }],
  ['E04', 'Auto-lock: a touch during the warning keeps the session', async h => {
    await h.open({ clock: true, lock: 120 }); await h.signIn('H-017'); await h.p.clock.fastForward(105000); await h.p.waitForTimeout(600); await h.sees(/Locking in \d+ s/); await h.p.touchscreen.tap(540, 700); await h.p.waitForTimeout(400); await h.not('Locking in'); await h.p.clock.fastForward(60000); same(await h.ev(() => !!PC.user()), true, 'open');
  }],
  ['E05', 'Double tap: the second touch never reaches the next screen', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.type(SET); const twice = async (sel, gap) => { await h.ready(); const b = await h.p.locator(sel).first().boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await h.p.touchscreen.tap(x, y); await h.p.waitForTimeout(gap); await h.p.touchscreen.tap(x, y); await h.p.waitForTimeout(80); };
    await twice('[data-act="toreview"]', 60); same((await h.route()).split('/')[0], 'review', 'after two taps on Review'); await h.act('editfield', '[data-v=""]'); await twice('[data-act="toreview"]', 250); same((await h.route()).split('/')[0], 'review', 'after two slower taps on Review');
    await twice('[data-act="submit"]', 60); same(await h.route(), 'status/T3-214', 'after two taps on Submit'); same(await h.ev(() => PC.tab().outbox.length), 1, 'records');
  }],
  ['E06', 'Keypad: bounces are dropped, quick typing is not, a sliding finger counts', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.ready(); same(await landed(h, [['1', 0], ['1', 60]]), { sbp: '1' }, 'same key after 60 ms'); same(await landed(h, [['1', 0], ['1', 95], ['8', 25]]), { sbp: '11' }, 'neighbour key hit 25 ms later');
    same(await landed(h, [['1', 0], ['1', 95], ['8', 95], ['7', 60], ['6', 60]]), { sbp: '118', dbp: '76' }, 'fast typing, press without lifting'); same(await landed(h, [['1', 0], ['1', 55], ['8', 55]], 'mouse'), { sbp: '118' }, 'a mouse does not bounce');
  }],
  ['E07', 'Keypad: no dead spot between the keys', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.ready(); const r = await h.ev(() => { const g = document.querySelector('.pad .keys').getBoundingClientRect(); let n = 0, hit = 0; for (let x = g.left + 1; x < g.right; x += 4) for (let y = g.top + 1; y < g.bottom; y += 4) { n++; if (document.elementFromPoint(x, y).closest('.key')) hit++; } return [n, hit]; }); same(r[1], r[0], 'points that belong to a key'); return r[0] + ' points checked';
  }],
  ['E08', 'Next field: 74 moves on, 29 waits, impossible numbers are refused', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.type('1187629'); same(await h.ev(() => Object.values(PC.tab().drafts)[0].active), 'hr', '29 may still become 290'); await h.key('next'); same(await h.ev(() => Object.values(PC.tab().drafts)[0].active), 'rr', 'Next moves on');
    await h.act('field', '[data-v="hr"]'); await h.type('301'); await h.sees('Only 20 to 300'); await h.key('next'); await h.sees('Heart rate 301 is outside the accepted range'); same(await h.ev(() => Object.values(PC.tab().drafts)[0].active), 'hr', 'stays on the wrong number');
    await h.act('field', '[data-v="temp"]'); await h.type('37'); await h.key('next'); await h.sees('37.0'); await h.act('field', '[data-v="dbp"]'); await h.type('076'); same((await now(h))[0].dbp, '76', '076 written as on paper');
    await h.act('field', '[data-v="dbp"]'); await h.type('130'); await h.sees('Must be below systolic'); await h.act('toreview'); check((await h.route()).startsWith('record/'), 'Review stays closed'); await h.act('time', '[data-v="1"]'); await h.sees('cannot be later than now');
  }],
  ['E09', 'Undo within 5 s gives the draft back, the ID stays the same', async h => {
    await h.open({ real: true }); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.quick(SET); await h.act('toreview'); await h.act('submit'); await h.act('takeback'); await h.sees('Back to draft'); same(await raw(h), { sbp: '118', dbp: '76', hr: '74', rr: '16', spo2: '97', temp: '368' }, 'values'); same(await h.ev(() => [PC.tab().outbox.length, !!PC.S.obs['T3-214']]), [0, false], 'nothing sent');
    await h.act('toreview'); await h.act('submit'); same(await h.route(), 'status/T3-214', 'ID after sending again'); await h.shared('T3-214'); await h.settle(); check(!await h.has('[data-act="takeback"]'), 'no Undo once shared'); await h.sees('Request a correction');
  }],
  ['E10', 'Not obtained: needs a reason, counts as Incomplete, a colleague can fill it', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.quick('11876741697'); await h.act('toreview'); await h.sees('Still empty: Temperature'); await h.key('no'); await h.sees('Why is Temperature not obtained?'); await h.act('reason', '[data-v="Device not available"]'); await h.act('toreview'); await h.sees('Incomplete', 'Device not available'); await h.act('submit'); await h.shared('T3-214');
    same(await h.ev(id => PC.roundState(PC.view(PC.S, 'T3', PC.now()), id, PC.t.at(22)).key, MAI), 'incomplete', 'round'); await h.hold('T3', 'L-024'); await h.act('openbed', `[data-id="${MAI}"]`); await h.sees('Add Temperature'); await h.act('wrist', `[data-id="${MAI}"]`); await h.type('368'); await h.act('toreview'); await h.act('submit'); await h.shared('T3-215'); same(await h.ev(id => PC.roundState(PC.view(PC.S, 'T3', PC.now()), id, PC.t.at(22)).key, MAI), 'complete', 'round after the colleague'); 
  }],
  ['E11', 'Absent nurse: a newer reading stops the old draft before it can be sent', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.quick('11876741697'); await h.ev(() => { PC.shiftClock(2 * 60e3); PC.act.devent({ v: 'other' }); }); await h.settle(); await h.sees('Long recorded this patient at 22:14'); await h.type('368'); await h.act('toreview'); same((await h.route()).split('/')[0], 'compare', 'Review leads to the comparison');
    await h.sees('Long recorded this bed after you started', '121', '118'); await h.act('keepearlier'); await h.act('toreview'); same((await h.route()).split('/')[0], 'review', 'kept on purpose'); await h.act('submit'); await h.shared('T3-214'); same(await h.ev(id => PC.view(PC.S, 'T3', PC.now()).byPid[id].slice(-2).map(e => e.by), MAI), ['H-017', 'L-024'], 'both readings, in the order they were measured');
  }],
  ['E12', 'Absent nurse: somebody records between Review and Submit', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.quick(SET); await h.act('toreview'); await h.ev(() => { PC.shiftClock(2 * 60e3); PC.act.devent({ v: 'other' }); }); await h.act('submit'); same((await h.route()).split('/')[0], 'compare', 'Submit leads to the comparison'); same(await h.ev(() => PC.tab().outbox.length), 0, 'nothing sent'); await h.act('askdiscard'); await h.act('discard'); same(await h.ev(() => [Object.keys(PC.tab().drafts).length, location.hash]), [0, '#/ward'], 'old draft dropped');
  }],
  ['E13', 'Discharged while the reading waited: held, the head nurse decides', async h => {
    await h.open({ scene: 'offline' }); await h.ev(() => PC.act.devent({ v: 'out' })); await h.act('dnet'); await h.p.waitForFunction(() => PC.S.held && PC.S.held['T3-214'], null, { timeout: 12000 }); same(await h.ev(() => !!PC.S.obs['T3-214']), false, 'not stored by itself'); await h.to('status/T3-214'); await h.sees('Held for the head nurse');
    await h.hold('T1', 'N-002'); await h.act('go', '[data-to="approvals"]'); await h.sees('Held reading T3-214', 'admission was closed'); await h.act('heldyes'); same(await h.ev(() => !!PC.S.obs['T3-214']), true, 'kept by the head nurse');
  }],
  ['E14', 'Two patients swap beds: the draft follows the patient', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.type('118'); await h.act('locknow'); await h.ev(() => PC.act.devent({ v: 'swap' })); await h.signIn('H-017'); await h.sees('Bed 06, Nguyen Thi Mai.'); await h.act('resume'); await h.sees('moved from Bed 05 to Bed 06', 'follows the patient'); await h.act('wrist', `[data-id="${MAI}"]`); same(await raw(h), { sbp: '118' }, 'draft');
  }],
  ['E15', 'Old draft: asks whether the time is still right', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.type('118'); await h.ev(() => { PC.shiftClock(20 * 60e3); PC.commit(); }); await h.settle(); await h.sees('Measured 22:12', '20 min ago', 'Still right?'); await h.act('restart'); same(await h.ev(() => { const d = Object.values(PC.tab().drafts)[0]; return [d.raw, PC.t.hm(d.at)]; }), [{}, '22:32'], 'cleared, new time');
  }],
  ['E16', 'Battery: 14 % asks for the charger, 4 % sends to paper, the draft stays', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.type('118'); await h.ev(() => PC.act.dbat({ v: 14 })); await h.settle(); await h.sees('Battery 14 %', 'on the charger'); await h.ev(() => PC.act.dbat({ v: 4 })); await h.settle(); await h.sees('Finish on paper', 'saved on T-03'); await h.type('76'); same(await raw(h), { sbp: '118', dbp: '76' }, 'typing still works');
  }],
  ['E17', 'Roles: typed addresses lead home, IT never sees a patient', async h => {
    await h.open({ scene: 'shift' }); for (const [u, home, no] of [['T-008', 'ward', ['record/d1', 'review/d1', 'bed/' + MAI, 'correct/T3-212', 'export', 'sync', 'sheet', 'approvals', 'diag']], ['K-011', 'diag', ['ward', 'history/' + MAI, 'obs/T3-212', 'alerts', 'export', 'sheet']], ['N-002', 'sheet', ['record/d1', 'bed/' + MAI, 'correct/T3-212', 'sync', 'diag']], ['H-017', 'ward', ['sheet', 'approvals', 'diag']]]) { await h.hold('T1', u); for (const r of no) { await h.ev(r => { location.hash = '#/' + r; }, r); await h.p.waitForFunction(x => location.hash === '#/' + x, home); } }
    await h.hold('T1', 'T-008'); for (const r of ['%', 'history/%E0%A4%A', 'history/nobody', 'obs/T9-999']) { await h.ev(r => { location.hash = '#/' + r; }, r); await h.settle(); check((await h.text('#view')).length > 40, 'an empty page for the address ' + r); }
    await h.hold('T1', 'K-011'); await h.ev(() => { PC.scene('offline'); }); await h.hold('T3', 'K-011'); await h.settle(); const t = await h.text('.app'), names = await h.ev(() => Object.values(PC.S.patients).map(p => p.name).concat(Object.keys(PC.S.patients))); check(!names.some(n => t.includes(n)), 'IT must not see names or IDs of patients'); await h.sees('T3-214', 'hidden from IT');
  }],
  ['E18', 'Two nurses record the same bed: both records stay', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.quick(SET); await h.act('toreview'); await h.act('submit'); await h.shared('T3-214'); await h.ev(() => { PC.shiftClock(60e3); PC.act.devent({ v: 'other' }); }); same(await h.ev(id => PC.view(PC.S, 'T3', PC.now()).byPid[id].filter(e => e.at >= PC.t.at(22, 5)).map(e => e.by), MAI), ['H-017', 'L-024'], 'authors');
  }],
  ['E19', 'Weak Wi-Fi: tries time out, the reading waits, the ID stays', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.ev(() => PC.act.dnet({ v: 'weak' })); await h.openBed(MAI); await h.quick(SET); await h.act('toreview'); await h.act('submit'); await h.p.waitForFunction(() => PC.tab().outbox[0].tries === 1 && PC.tab().outbox[0].state === 'waiting', null, { timeout: 12000 }); await h.settle(); await h.sees('Saved on this tablet only'); await h.ev(() => PC.act.dnet({ v: 'online' })); await h.shared('T3-214'); same(await h.ev(() => PC.tab().outbox.length), 0, 'queue');
  }],
  ['E20', 'Correction of the patient: struck out here, copied there, both linked', async h => {
    await h.open({ scene: 'spo2' }); await h.to('correct/T3-212?k=hr'); await h.act('fixwhy', '[data-v="patient"]'); await h.act('fixto', `[data-v="${ANH}"]`); await h.act('fixsend'); await h.p.waitForFunction(() => PC.S.corrections['C3-01']); await h.hold('T1', 'N-002'); await h.to('approvals/C3-01'); await h.sees('Bed 06, Nguyen Thi Mai Anh'); await h.act('approve');
    const r = await h.ev(([a, b]) => { const v = PC.view(PC.S, 'T1', PC.now()), c = PC.S.corrections['C3-01']; return [v.byPid[a].some(e => e.id === 'T3-212'), v.byPid[b].some(e => e.id === c.copy), PC.S.obs[c.copy].movedFrom, !!PC.S.obs['T3-212']]; }, [MAI, ANH]); same(r, [false, true, 'T3-212', true], 'moved, copied, linked, original kept'); await h.to('obs/T3-212?k=hr'); await h.sees('Recorded on the wrong patient');
  }],
  ['E21', 'Correction of the time', async h => {
    await h.open({ scene: 'spo2' }); await h.to('correct/T3-212?k=hr'); await h.act('fixwhy', '[data-v="time"]'); await h.act('fixsend').catch(() => {}); await h.act('why').catch(() => {}); await h.act('fixtime', '[data-v="-10"]'); await h.act('fixsend'); await h.p.waitForFunction(() => PC.S.corrections['C3-01']); await h.hold('T1', 'N-002'); await h.to('approvals/C3-01'); await h.act('approve'); same(await h.ev(() => [PC.t.hm(PC.S.obs['T3-212'].at), PC.t.hm(PC.view(PC.S, 'T1', PC.now()).byId['T3-212'].at)]), ['21:54', '21:44'], 'original and corrected time');
  }],
  ['E22', 'Clean the screen: nothing can be pressed for 20 s', async h => {
    await h.open({ clock: true }); await h.act('wipe'); await h.sees('Touch is off'); await h.p.touchscreen.tap(700, 400); await h.p.touchscreen.tap(300, 300); same(await h.ev(() => [PC.mem.pin, PC.mem.pickUser || null]), ['', null], 'touches while wiping'); await h.p.clock.fastForward(21000); await h.p.waitForTimeout(500); await h.not('Touch is off'); await h.signIn('L-024');
  }],
  ['E23', 'Storage is full: the page says so and keeps working', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.ev(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; }); await h.type('11876'); await h.sees('Storage is full: use paper'); same(await raw(h), { sbp: '118', dbp: '76' }, 'typing');
  }],
  ['E24', 'Damaged storage: starts with clean demo data instead of a blank page', async h => {
    await h.open(); for (const bad of ['{broken', '{"v":1}', 'null', '""']) { await h.ev(b => localStorage.setItem('pulsecare.v1', b), bad); await h.p.evaluate(() => { PC.save = () => {}; }); await h.ev(b => { window.addEventListener('pagehide', () => localStorage.setItem('pulsecare.v1', b)); }, bad); await h.p.reload(); await h.p.waitForFunction(() => window.PC && document.querySelector('.person')); same(await h.ev(() => Object.keys(PC.S.patients).length), 12, 'patients after ' + bad); }
  }],
  ['E25', 'Colours: automatic night at 22:12, day at 08:00, fixed choice stays', async h => {
    await h.open({ theme: 'auto' }); same(await h.ev(() => document.documentElement.dataset.theme), 'night', '22:12'); await h.ev(() => { PC.setClock(PC.t.at(8)); PC.commit(); }); await h.settle(); same(await h.ev(() => document.documentElement.dataset.theme), 'day', '08:00'); await h.act('flip'); await h.p.reload(); await h.p.waitForFunction(() => window.PC && document.querySelector('.app')); same(await h.ev(() => document.documentElement.dataset.theme), 'night', 'choice after reload');
  }],
  ['E26', 'Demo tools: hide and bring back, reset, every scene opens', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.type('118'); await h.act('dpanel', '[data-v="demo"]'); await h.act('dhide'); check(!await h.has('.strip'), 'strip hidden'); const c = await h.p.locator('.clock').boundingBox(); await h.p.mouse.move(c.x + 10, c.y + 20); await h.p.mouse.down(); await h.p.waitForTimeout(1700); await h.p.mouse.up(); await h.settle(); check(await h.has('.strip'), 'strip back');
    await h.act('dpanel', '[data-v="demo"]'); await h.act('dhide'); check(!await h.has('.strip'), 'strip hidden again'); await h.p.reload(); await h.p.waitForFunction(() => window.PC && document.querySelector('.app')); check(await h.has('.strip'), 'strip back after a restart');
    await h.act('dpanel', '[data-v="demo"]'); await h.act('dreset'); await h.act('dreset'); same(await h.ev(() => [Object.keys(PC.tab().drafts).length, !!PC.user(), PC.t.hm(PC.now())]), [0, false, '22:12'], 'reset'); same(await h.ev(() => [PC.S.prefs.theme, PC.S.prefs.autolock]), ['day', 0], 'colours and lock stay as the presenter chose them'); for (const [s, r] of [['start', ''], ['resume', ''], ['offline', 'sync'], ['spo2', 'alerts'], ['shift', 'sheet']]) { await h.act('dpanel', '[data-v="demo"]'); await h.act('dscene', `[data-v="${s}"]`); same(await h.route(), r, 'scene ' + s); }
  }, { mouse: true }],
  ['E27', 'Every screen has design notes, and Escape closes what is open', async h => {
    await h.open({ scene: 'spo2' }); same(await h.ev(() => Object.keys(PC.screens).filter(k => !PC.notes[k])), [], 'screens without notes'); await h.act('dpanel', '[data-v="why"]'); await h.sees('Flagged, repeated or corrected').catch(() => {}); check((await h.text('.demo')).includes('Why is it like this?'), 'notes open'); await h.p.keyboard.press('Escape'); await h.settle(); check(!await h.has('.demo'), 'closed'); await h.act('menu'); check(await h.has('.menu'), 'menu'); await h.p.keyboard.press('Escape'); await h.settle(); check(!await h.has('.menu'), 'menu closed');
  }],
  ['E29', 'A long press on a key does not press what appears under the finger', async (h, { cx, which }) => {
    if (which !== 'chrome') throw new NotRun('only Chrome lets a test hold a finger down'); await h.open(); const dev = await cx.newCDPSession(h.p), long = async k => { const b = await h.p.locator(`.key[data-key="${k}"]`).boundingBox(), at = [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }]; await dev.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at }); await h.p.waitForTimeout(900); await dev.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await h.p.waitForTimeout(150); };
    await h.act('pickuser', '[data-v="H-017"]'); await h.type('001'); await long('7'); same(await h.route(), 'ward', 'after holding the last PIN digit'); await h.openBed(MAI); await h.ready(); await long('no'); await h.sees('Why is Systolic BP not obtained?'); same(await h.ev(() => Object.values(PC.tab().drafts)[0].no), {}, 'no reason chosen by accident');
  }],
  ['E30', 'Back button of the tablet after Submit: no dead page', async h => {
    await h.open(); await h.signIn('H-017'); await h.openBed(MAI); await h.quick(SET); await h.act('toreview'); await h.act('submit'); await h.shared('T3-214'); await h.act('go', '[data-to="ward"]'); for (let i = 0; i < 4; i++) { await h.p.goBack(); await h.settle(); await h.not('This page is not available'); check((await h.text('#view')).length > 40, 'an empty page after Back ' + (i + 1)); } same(await h.ev(() => Object.keys(PC.S.obs).filter(k => k === 'T3-214').length + PC.tab().outbox.length), 1, 'still one record');
  }],
  ['E31', 'The app is open twice: both show the same, nothing runs in circles', async (h, { cx }) => {
    await h.open(); await h.hold('T3', 'H-017'); const p2 = await cx.newPage(); await p2.goto(h.url + 'index.html'); await p2.waitForFunction(() => window.PC && document.querySelector('.beds')); for (const p of [h.p, p2]) await p.evaluate(() => { window.n = 0; const f = Storage.prototype.setItem; Storage.prototype.setItem = function (...a) { window.n++; return f.apply(this, a); }; });
    await h.p.bringToFront(); await h.openBed(MAI); await h.quick('118' + '76'); await h.p.waitForTimeout(900); same(await p2.evaluate(() => Object.values(PC.tab().drafts)[0].raw), { sbp: '118', dbp: '76' }, 'second tab'); const n = [await h.ev(() => window.n), await p2.evaluate(() => window.n)]; check(n[0] < 30 && n[1] < 6, 'too many writes: ' + n);
  }],
  ['E32', 'Throwing a draft away is asked everywhere, and keeping it is the filled button', async h => {
    const asked = async where => { await h.act('askdiscard'); await h.sees('Discard this draft?', 'cannot be brought back'); check((await h.text('.dialog .btn.main')).includes('Keep the draft'), where + ': filled button'); await h.act('closedialog'); same(await h.ev(() => Object.keys(PC.tab().drafts).length), 1, where + ': draft after Keep'); };
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.quick('118'); await h.act('go', '[data-to="ward"]'); await h.to('sync'); await asked('Drafts and sync'); await h.ev(() => { PC.shiftClock(2 * 60e3); PC.act.devent({ v: 'other' }); }); await h.act('resume'); same((await h.route()).split('/')[0], 'compare', 'newer reading'); await asked('Comparison');
    await h.ev(() => PC.act.devent({ v: 'out' })); await h.to('bed/' + MAI); await h.sees('was discharged at'); await asked('Discharged'); await h.act('askdiscard'); await h.act('discard'); same(await h.ev(() => [Object.keys(PC.tab().drafts).length, location.hash]), [0, '#/ward'], 'after Discard');
  }],
  ['E33', 'Table of one bed: no number is ever cut in half, whatever the width', async h => {
    await h.open({ scene: 'spo2' }); await h.hold('T1', 'T-008'); await h.to('history/' + MAI); await h.act('hview', '[data-v="table"]'); const out = [];
    for (const [w, hgt] of [[1080, 786], [1180, 796], [1024, 744], [1366, 1000], [820, 1100], [768, 1000]]) for (const hours of ['12', '24']) {
      await h.p.setViewportSize({ width: w, height: hgt }); await h.act('hours', `[data-v="${hours}"]`); await h.settle();
      for (const to of ['end', 260, 90, 0]) { await h.ev(to => { document.querySelector('.steps-x').scrollLeft = to === 'end' ? 1e5 : to; }, to); await h.p.waitForTimeout(120); const cut = await h.ev(() => { const w = document.querySelector('.steps-x').getBoundingClientRect(), l = document.querySelector('.steps-x th').getBoundingClientRect().right; return [...document.querySelectorAll('.steps-x tbody tr:first-child td + td .nowrap')].map(x => x.getBoundingClientRect()).filter(r => (r.left < l - 1 && r.right > l + 1) || (r.left < w.right - 1 && r.right > w.right + 1)).length; }); if (cut) out.push(w + ' px, ' + hours + ' h, scrolled to ' + to + ': ' + cut); }
    }
    same(out, [], 'numbers cut by an edge');
  }],
  ['E34', 'Telephone or tiny window: one clear sentence, and the app is back when there is room', async h => {
    await h.open({ scene: 'spo2' }); await h.hold('T1', 'T-008'); await h.to('history/ICU-14094'); const seen = () => h.ev(() => [document.querySelector('#root').getClientRects().length > 0, document.querySelector('.toosmall').getClientRects().length > 0]);
    for (const [w, x] of [[390, 844], [844, 390], [600, 900]]) { await h.p.setViewportSize({ width: w, height: x }); await h.settle(); same(await seen(), [false, true], w + '×' + x); } await h.p.setViewportSize({ width: 1180, height: 820 }); await h.settle(); same(await seen(), [true, false], 'after enlarging'); check(await h.ev(() => document.querySelector('#chart svg').getBoundingClientRect().width > 600), 'chart drawn again');
  }],
  ['E35', 'Browser translation is switched off: it would rewrite the page under the app', async h => {
    for (const f of ['index.html', 'design-system.html', 'touch-test.html']) { await h.p.goto(h.url + f); same(await h.ev(() => [document.documentElement.getAttribute('translate'), !!document.querySelector('meta[name="google"][content="notranslate"]')]), ['no', true], f); }
  }],
  ['E36', 'Browser that blocks storage: the app works and says that nothing is kept', async h => {
    await h.p.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } })); await h.open(); await h.signIn('H-017'); await h.openBed(MAI); await h.quick(SET); await h.act('toreview'); await h.act('submit'); await h.shared('T3-214'); await h.act('dpanel', '[data-v="demo"]'); check((await h.text('.demo')).includes('Storage: blocked'), 'the panel says so');
    await h.p.goto(h.url + 'touch-test.html'); check((await h.p.locator('body').innerText()).length > 200, 'touch test opens');
  }],
  ['E37', 'A message never stands in the way of the next touch', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.type('1187674' + '1697'); await h.act('toreview'); await h.sees('Still empty: Temperature'); await h.act('toreview'); await h.sees('Still empty: Temperature'); await h.type('368'); await h.act('toreview'); same((await h.route()).split('/')[0], 'review', 'Review right after the missing value');
    await h.act('submit'); await h.act('takeback'); await h.sees('Back to draft'); await h.act('toreview'); same((await h.route()).split('/')[0], 'review', 'Review right after Undo'); await h.act('editfield', '[data-v=""]'); await h.act('time', '[data-v="1"]'); await h.sees('cannot be later than now'); await h.p.waitForTimeout(800); await h.act('field', '[data-v="hr"]'); await h.not('cannot be later than now');
  }],
  ['E38', 'Answering the lock warning presses nothing else, the next touch works again', async h => {
    await h.open({ clock: true, lock: 120 }); await h.signIn('H-017'); await h.p.clock.fastForward(105000); await h.p.waitForTimeout(600); await h.sees(/Locking in \d+ s/); const b = await h.p.locator(`[data-act="openbed"][data-id="${MAI}"]`).boundingBox(); await h.p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await h.p.waitForTimeout(150); await h.not('Locking in'); same([await h.route(), await h.ev(() => !!PC.user())], ['ward', true], 'after the first touch');
    await h.act('openbed', `[data-id="${MAI}"]`); same(await h.route(), 'bed/' + MAI, 'after the second touch');
    await h.act('wrist', `[data-id="${MAI}"]`); await h.type('11'); await h.p.clock.fastForward(105000); await h.p.waitForTimeout(600); await h.sees(/Locking in \d+ s/); await h.key('8'); same(await raw(h), { sbp: '118' }, 'a digit typed during the warning counts');
  }],
  ['E39', 'The first digit typed right after the wristband check is not lost, the second landing of a double tap is', async h => {
    const LAN = 'ICU-14077', go = (side, pid = MAI) => h.ev(async ([id, side]) => {
      PC.scene('start'); PC.S.prefs.pad['H-017'] = side; PC.S.tablets.T3.session = { uid: 'H-017', since: PC.now(), touch: Date.now(), checked: {} }; PC.commit(); PC.go('bed/' + id); const wait = ms => new Promise(r => setTimeout(r, ms)); await wait(600);
      const at = (x, y) => ({ bubbles: true, cancelable: true, pointerType: 'touch', clientX: x, clientY: y, detail: 1 }), mid = e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, w = document.querySelector(`[data-act="wrist"][data-id="${id}"]`), [x, y] = mid(w);
      w.dispatchEvent(new PointerEvent('pointerdown', at(x, y))); w.dispatchEvent(new MouseEvent('click', at(x, y))); await wait(60); const again = document.elementFromPoint(x, y); again.dispatchEvent(new PointerEvent('pointerdown', at(x, y))); again.dispatchEvent(new MouseEvent('click', at(x, y))); await wait(60); const d = Object.values(PC.tab().drafts)[0], twice = [JSON.stringify(d.raw), d.active];
      for (const k of '118') { const e = document.querySelector(`.key[data-key="${k}"]`); e.dispatchEvent(new PointerEvent('pointerdown', at(...mid(e)))); await wait(125); }
      return { onKey: !!again.closest('.key'), twice, raw: d.raw };
    }, [pid, side]);
    await h.open(); const r = await go('right'); same(r.twice, ['{}', 'sbp'], 'second landing'); same(r.raw, { sbp: '118' }, 'digits typed 0.12 s after the wristband');
    await h.p.setViewportSize({ width: 1180, height: 820 }); const l = await go('left', LAN); check(l.onKey, 'with the keypad on the left the second landing should hit a key, otherwise this test proves nothing'); same(l.twice, ['{}', 'sbp'], 'second landing on a key'); same(l.raw, { sbp: '118' }, 'digits typed with the left hand');
  }],
  ['E40', 'Menu behind the name: closes with its cross and by a touch beside it', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.act('menu'); await h.sees('Switch staff', 'Keypad side'); await h.act('closemenu', '.close'); check(!await h.has('.menu'), 'closed by the cross'); await h.act('menu'); await h.p.touchscreen.tap(300, 600); await h.settle(); check(!await h.has('.menu'), 'closed by a touch beside it'); same(await h.route(), 'ward', 'nothing under the shade was opened');
  }],
  ['E43', 'Table rows answer a touch and the Enter key', async h => {
    await h.open({ scene: 'spo2' }); await h.ready(); await h.touch(h.p.locator('.flags tr[data-act="go"] td').first()); await h.settle(); check((await h.route()).startsWith('obs/'), 'a flagged reading opens by touching its row'); await h.ev(() => PC.scene('shift')); await h.settle(); await h.to('approvals'); const row = async (sel, i) => { await h.ready(); await h.touch(h.p.locator(sel).nth(i)); await h.settle(); }; await row('tr[data-act="go"]', 1); check((await h.route()).startsWith('approvals/C-007'), 'second request opened'); await h.p.locator('tr[data-act="go"]').first().focus(); await h.ready(); await h.p.keyboard.press('Enter'); await h.settle(); same(await h.route(), 'approvals/C3-01', 'first request opened by keyboard');
    await h.hold('T1', 'T-008'); await h.to('history/ICU-14094'); await h.act('plot', '[data-v="hr"]'); await row('tr[data-act="pick"]', 3); same(await h.p.locator('tr[data-act="pick"]').nth(3).getAttribute('class'), 'pick', 'fourth reading picked'); await h.hold('T1', 'K-011'); await row('tr[data-act="diagpick"]', 1); check((await h.text('.card')).startsWith('T-02 queue'), 'second tablet opened');
  }],
  ['E41', 'Turning the tablet in the middle of a number: same field, same digits', async h => {
    await h.open(); await h.p.setViewportSize({ width: 1180, height: 820 }); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.type('1187'); await h.p.setViewportSize({ width: 820, height: 1180 }); await h.settle(); same(await raw(h), { sbp: '118', dbp: '7' }, 'held upright'); await h.type('6'); await h.type('7'); await h.p.setViewportSize({ width: 1180, height: 820 }); await h.settle(); await h.type('4'); same(await h.ev(() => { const d = Object.values(PC.tab().drafts)[0]; return [d.raw, d.active]; }), [{ sbp: '118', dbp: '76', hr: '74' }, 'rr'], 'turned back');
  }],
  ['E42', 'Wi-Fi drops right after a colleague’s reading: what was seen does not vanish', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.ev(() => PC.act.devent({ v: 'other' })); await h.settle(); const seen = () => h.ev(id => PC.view(PC.S, 'T3', PC.now()).byPid[id].slice(-1)[0].values.sbp, MAI); same(await seen(), 121, 'before'); await h.act('dnet'); await h.sees('Offline'); same(await seen(), 121, 'after'); await h.act('openbed', `[data-id="${MAI}"]`); await h.sees('121'); same(await h.ev(() => { const o = Object.values(PC.S.obs).sort((a, b) => b.submittedAt - a.submittedAt)[0]; return o.submittedAt <= PC.now() && o.sharedAt <= PC.now(); }), true, 'no time in the future');
  }],
  ['E44', 'Swiping with a finger scrolls what is long, also when it starts on a button or a row, and opens nothing', async (h, { cx, which }) => {
    if (which !== 'chrome') throw new NotRun('only Chrome lets a test drag a finger'); await h.open({ scene: 'shift' }); await h.p.setViewportSize({ width: 1180, height: 820 }); const dev = await cx.newCDPSession(h.p), send = (type, touchPoints) => dev.send('Input.dispatchTouchEvent', { type, touchPoints });
    const swipe = async (what, sel, dx, dy, start = sel) => {
      const r = await h.p.locator(start).first().boundingBox(), x = r.x + r.width / 2, y = Math.min(r.y + r.height / 2, h.p.viewportSize().height - 120), pos = () => h.ev(s => { const e = document.querySelector(s); return [e.scrollLeft, e.scrollTop].map(Math.round); }, sel), a = await pos(), route = await h.route();
      await send('touchStart', [{ x, y }]); for (let i = 1; i <= 12; i++) { await send('touchMove', [{ x: x + dx * i / 12, y: y + dy * i / 12 }]); await h.p.waitForTimeout(16); } await send('touchEnd', []); await h.p.waitForTimeout(400);
      const b = await pos(); check(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 40, what + ' did not move: ' + a + ' to ' + b); same(await h.route(), route, what + ' opened something');
    };
    await h.act('dpanel', '[data-v="demo"]'); await swipe('demo panel', '.demo', 0, -300, '.demo [data-act="devent"]'); await h.act('dpanel', '[data-v="why"]'); await swipe('design notes', '.demo', 0, -200); await h.act('dpanel', '[data-v=""]');
    await h.to('export'); await h.act('expperiod', '[data-v="shift"]'); await swipe('paper', '.paperscroll', 0, -300); await h.hold('T1', 'T-008'); await h.to('history/ICU-14094'); await h.act('plot', '[data-v="hr"]'); await swipe('list beside the chart', '.side', 0, -90, 'tr[data-act="pick"]:nth-child(6)');
    await h.act('hours', '[data-v="24"]'); await h.act('hview', '[data-v="table"]'); await swipe('wide table', '.steps-x', 300, 0); await h.p.setViewportSize({ width: 820, height: 900 }); await h.hold('T3', 'H-017'); await h.openBed(MAI); await swipe('recording, held upright', '#view', 0, -200, '.field');
  }],
  ['E45', 'Something unforeseen breaks: back to the start page with what was typed, never a dead page', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.type('11876'); await h.act('go', '[data-to="ward"]'); await h.ev(() => { window.kept = PC.screens.sync.html; PC.screens.sync.html = () => { throw new Error('broken on purpose'); }; });
    await h.act('go', '[data-to="sync"]'); same(await h.route(), 'ward', 'a broken page'); await h.sees('Something went wrong', 'Draft 2 of 6'); await h.ev(() => { PC.screens.sync.html = kept; PC.act.filter = () => { throw new Error('broken on purpose'); }; }); await h.act('go', '[data-to="sync"]'); same(await h.route(), 'sync', 'works again');
    await h.act('go', '[data-to="ward"]'); await h.act('filter', '[data-v="mine"]'); await h.sees('Something went wrong'); await h.act('resume'); same([(await h.route()).split('/')[0], await raw(h)], ['record', { sbp: '118', dbp: '76' }], 'after a broken button');
    await h.ev(() => { document.querySelector('.view').textContent = ''; document.querySelector('.app').innerHTML = '<font>something else rewrote the page</font>'; PC.render(); }); await h.settle(); await h.sees('Systolic BP', '118');
    await h.ev(() => { PC.S.patients = null; PC.render(); }); await h.settle(); await h.sees('Sign in', 'damaged'); await h.signIn('H-017'); await h.sees('Nguyen Thi Mai');
    for (const t of ['{"v":4}', '{"v":4,"demo":{},"tablets":{}}', 'null', '[]']) { await h.ev(t => { PC.save = () => {}; localStorage.setItem('pulsecare.v1', t); }, t); await h.p.addInitScript(t => { if (!window.once) { window.once = 1; localStorage.setItem('pulsecare.v1', t); } }, t); await h.p.reload(); await h.p.waitForFunction(() => document.querySelector('.signin')); await h.sees('Sign in', 'Huong'); }
  }, { errors: true }],
  ['E46', 'Small laptop with an enlarged display: the page gets smaller, keys and chart still answer under the pointer', async h => {
    await h.open(); await h.p.setViewportSize({ width: 1093, height: 487 }); await h.settle(); check(await h.ev(() => { const r = document.querySelector('#root').getBoundingClientRect(); return Math.abs(r.width - innerWidth) < 1 && Math.abs(r.height - innerHeight) < 1 && document.querySelector('.app').offsetWidth > 1200; }), 'fills the window'); await h.signIn('H-017'); await h.openBed(MAI); await h.type(SET); await h.act('toreview'); await h.act('submit'); await h.shared('T3-214');
    await h.hold('T1', 'T-008'); await h.to('history/ICU-14094'); await h.act('plot', '[data-v="hr"]'); const dots = await h.ev(() => [...document.querySelectorAll('#chart circle')].map(c => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })), ids = (await h.ev(() => [...document.querySelectorAll('.side tr[data-id]')].map(r => r.dataset.id))).reverse(); check(ids.length > 5 && dots.length >= ids.length, 'enough readings: ' + ids.length + ' rows, ' + dots.length + ' dots'); dots.splice(0, dots.length - ids.length);      // readings before the period are drawn too, but clipped
    for (const [i, [x, y]] of dots.entries()) { await h.p.mouse.move(x, y); await h.settle(); same(await h.ev(() => PC.mem.pick), ids[i], 'reading under the pointer, dot ' + (i + 1)); }
    await h.p.setViewportSize({ width: 1180, height: 820 }); await h.settle(); same(await h.ev(() => document.querySelector('#root').style.transform), '', 'normal size again'); return dots.length + ' dots pointed at';
  }, { mouse: true }],
  ['E47', 'Double click, mouse and finger: counts once, whatever appears under the finger. Only minus and plus count twice', async h => {
    await h.open({ scene: 'start' }); const wait = ms => h.p.waitForTimeout(ms), draft = () => h.ev(() => { const d = Object.values(PC.tab().drafts)[0]; return [d.raw, d.no]; });
    for (const kind of ['mouse', 'touchscreen']) {
      const hit = async xy => { if (kind === 'mouse') await h.p.mouse.click(...xy); else await h.p.touchscreen.tap(...xy); }, twice = async sel => { await h.ready(); await wait(560); const xy = await spot(h, sel); await hit(xy); await wait(170); await hit(xy); await wait(120); await h.settle(); };
      await h.ev(() => PC.scene('start')); await h.settle(); const theme = () => h.ev(() => document.documentElement.dataset.theme), before = await theme(); await twice('[data-act="flip"]'); check(await theme() !== before, kind + ': colours'); await h.hold('T3', 'H-017');
      await twice('.strip [data-act="dnet"]'); await h.sees('Offline'); await twice('.strip [data-act="dnet"]'); await h.sees('Online'); await twice('.strip [data-v="why"]'); check(await h.has('.demo'), kind + ': notes stay open'); await twice('.demo [data-act="dpanel"]'); same([await h.has('.demo'), await h.route(), await h.ev(() => PC.mem.filter)], [false, 'ward', 'all'], kind + ': notes closed and nothing behind them pressed');
      await twice('[data-act="menu"]'); check(await h.has('.menu'), kind + ': menu stays open'); await twice('.menu .close'); check(!await h.has('.menu'), kind + ': menu closed');
      await h.openBed(MAI); await h.type('1187674'); await twice('.key[data-key="no"]'); check(await h.has('.reasons'), kind + ': reasons stay open'); same(await draft(), [{ sbp: '118', dbp: '76', hr: '74' }, {}], kind + ': no reason chosen by itself');
      await twice('[data-act="reason"][data-v="Patient away from bed"]'); same(await draft(), [{ sbp: '118', dbp: '76', hr: '74', rr: '' }, { rr: 'Patient away from bed' }], kind + ': one reason and no digit'); await twice('.key[data-key="no"]'); await twice('[data-act="noreason"]'); same((await draft())[0], { sbp: '118', dbp: '76', hr: '74', rr: '' }, kind + ': Cancel types nothing');
      const at = await h.ev(() => Object.values(PC.tab().drafts)[0].at); await twice('[data-act="time"][data-v="-1"]'); same(await h.ev(at => (at - Object.values(PC.tab().drafts)[0].at) / 6e4, at), 2, kind + ': minutes earlier'); await h.type('97368'); await twice('[data-act="toreview"]'); same((await h.route()).split('/')[0], 'review', kind + ': review'); await twice('[data-act="notepick"]'); same(await h.ev(() => Object.values(PC.tab().drafts)[0].note), 'Patient moving', kind + ': note stays chosen');
      await h.ev(() => { PC.scene('spo2'); PC.go('correct/T3-212?k=hr'); }); await h.settle(); await h.ready(); await wait(560); for (const v of ['time', 'other', 'slip']) { await hit(await spot(h, `[data-act="fixwhy"][data-v="${v}"]`)); await wait(90); same(await h.ev(() => PC.mem.fix.why), v, kind + ': neighbours pressed quickly one after the other'); }
      await twice('[data-act="fixwhy"][data-v="patient"]'); same(await h.ev(() => PC.mem.fix.why), 'patient', kind + ': kind of mistake');
    }
  }],
  ['E48', 'Habits at a laptop: Enter after the PIN, Enter or a space after every number, a key held down, other number rows', async h => {
    const { p } = h, k = p.keyboard, ALL = [{ sbp: '118', dbp: '76', hr: '74', rr: '16', spo2: '97', temp: '368' }, null], form = async () => { await h.ev(() => PC.scene('start')); await h.settle(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.ready(); };
    await h.open(); for (const how of ['Enter', '0 held']) { await h.act('pickuser', '[data-v="H-017"]'); if (how === 'Enter') { await k.type('0017', { delay: 60 }); await p.waitForTimeout(60); await k.press('Enter'); } else { for (let i = 0; i < 4; i++) await k.down('0'); await k.up('0'); await k.type('017', { delay: 60 }); } await p.waitForFunction(() => PC.user(), null, { timeout: 3000 }).catch(() => check(false, 'not signed in, PIN with ' + how)); await h.settle(); await h.act('locknow'); }
    for (const between of ['Enter', ' ', 'ArrowRight']) for (const field of [false, true]) { await form(); if (field) await h.act('field', '[data-v="sbp"]'); for (const v of ['118', '76', '74', '16', '97', '36.8']) { await k.type(v, { delay: 30 }); await p.waitForTimeout(60); await k.press(between); await p.waitForTimeout(60); } await h.settle(); same(await now(h), ALL, JSON.stringify(between) + ' after every number' + (field ? ', first field chosen by mouse' : '')); }
    await form(); await k.type('29'); await k.press('Enter'); await h.settle(); same(await now(h), [{ sbp: '29' }, 'sbp'], 'Enter after a number that cannot be right yet stays there');
    await form(); await h.ev(() => { for (const [key, code] of [['ă', 'Digit1'], ['&', 'Digit1'], ['Dead', 'Digit8'], ['Home', 'Numpad7'], ['ArrowRight', 'Numpad6']]) document.body.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true })); }); await h.settle(); same(await now(h), [{ sbp: '118', dbp: '76' }, 'hr'], 'number row with other characters, number pad without Num Lock');
    await h.act('go', '[data-to="ward"]'); await h.act('menu'); await h.act('wipe'); await h.sees('Touch is off'); await k.press('Escape'); await h.settle(); await h.not('Touch is off');
  }, { mouse: true }],
  ['E49', 'After the app has moved on by itself, Next field skips nothing and Delete goes back to the digit typed last', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); for (const v of ['118', '76', '74']) { await h.type(v); await h.key('next'); await h.sees('is open already'); } same(await now(h), [{ sbp: '118', dbp: '76', hr: '74' }, 'rr'], 'Next field after every number');
    await h.p.waitForTimeout(600); await h.key('next'); same((await now(h))[1], 'spo2', 'a second, deliberate press leaves the field empty'); await h.key('prev'); await h.type('16'); await h.key('del'); same(await now(h), [{ sbp: '118', dbp: '76', hr: '74', rr: '1' }, 'rr'], 'Delete right after 16'); await h.type('7'); await h.type('97'); await h.type('369'); same((await now(h))[1], null, 'all entered'); await h.key('del'); await h.type('8'); same(await now(h), [{ sbp: '118', dbp: '76', hr: '74', rr: '17', spo2: '97', temp: '368' }, null], 'last digit corrected after all six');
    await h.act('field', '[data-v="hr"]'); await h.key('no'); await h.act('reason', '[data-v="Patient refused"]'); same(await h.ev(() => Object.values(PC.tab().drafts)[0].no), { hr: 'Patient refused' }, 'reason'); await h.key('del'); same([await h.ev(() => Object.values(PC.tab().drafts)[0].no), (await now(h))[1]], [{}, 'hr'], 'Delete takes the reason back'); await h.type('74'); await h.act('toreview'); same((await h.route()).split('/')[0], 'review', 'complete');
    await h.act('editfield', '[data-v=""]'); await h.act('field', '[data-v="rr"]'); await h.key('del'); same((await now(h))[0].hr, '74', 'Delete in a field that was chosen by hand stays in that field');
  }],
  ['E50', 'A talk without touching: with “Never” nothing locks, and the device is asked to keep its screen lit', async h => {
    await h.p.addInitScript(() => { window.lit = 0; const lock = () => { const l = new EventTarget(); lit++; l.release = async () => { lit--; l.dispatchEvent(new Event('release')); }; return l; }; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => lock() } }); });
    const panel = async words => { const t = await h.text('.demo'); check(t.includes(words), 'the demo panel should show "' + words + '"'); };
    await h.open({ lock: 120 }); await h.signIn('H-017'); same(await h.ev(() => lit), 0, 'not asked while the tablet locks itself'); await h.act('dpanel', '[data-v="demo"]'); await panel('Screen: follows the settings of this device'); await h.act('dlock', '[data-v="0"]'); await h.p.waitForTimeout(100); same(await h.ev(() => lit), 1, 'asked once'); await panel('Screen: kept on by the app'); await h.act('dpanel', '[data-v=""]'); await h.act('filter', '[data-v="mine"]'); same(await h.ev(() => lit), 1, 'still once');
    await h.act('dpanel', '[data-v="demo"]'); await h.act('dlock', '[data-v="120"]'); await h.p.waitForTimeout(100); same(await h.ev(() => lit), 0, 'given back');
    await h.p.addInitScript(() => Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { throw new DOMException('no', 'NotAllowedError'); } } })); await h.p.reload(); await h.p.waitForFunction(() => window.PC && PC.S && document.querySelector('.app')); await h.settle(); await h.act('dpanel', '[data-v="demo"]'); await h.act('dlock', '[data-v="0"]'); await panel('Screen: follows the settings of this device');
  }],
  ['E51', 'A tablet that hangs 0.6 s at every change: a double click still counts once, nothing is pressed on a screen nobody has seen yet, no digit is lost', async h => {
    const p = h.p, form = async () => { await h.openBed(MAI); await h.quick('1187674'); }, draft = () => h.ev(() => { const d = Object.values(PC.tab().drafts)[0]; return [d.raw, d.no, d.active]; }), HR = { sbp: '118', dbp: '76', hr: '74' };
    await h.open({ scene: 'start' }); await h.hold('T3', 'H-017'); await form(); await h.quick('1697368'); await h.act('toreview'); const submit = await spot(h, '[data-act="submit"]');
    await h.ev(() => { window.downs = []; document.addEventListener('pointerdown', e => downs.push(e.timeStamp), true); const paint = PC.paint; window.hang = 0; PC.paint = (...a) => { paint(...a); const t = performance.now(); while (performance.now() - t < hang); }; });
    // The hand does not wait for the tablet: the next press is on its way while the page is still busy with the one before.
    const hands = async (kind, prepare, list) => {
      await h.ev(() => PC.scene('start')); await h.settle(); await h.hold('T3', 'H-017'); await prepare(); await h.ready(); await p.waitForTimeout(560); const at = []; for (const x of list) at.push(typeof x === 'string' ? await spot(h, x) : x);
      await h.ev(() => { downs.length = 0; hang = 600; }); const sent = []; for (const [x, y] of at) { sent.push(kind === 'mouse' ? p.mouse.click(x, y) : p.touchscreen.tap(x, y)); await p.waitForTimeout(170); }
      await Promise.all(sent); await p.waitForTimeout(700); await h.ev(() => { hang = 0; }); await h.settle(); const gaps = await h.ev(() => downs.slice(1).map((t, i) => Math.round(t - downs[i]))); if (gaps.length < at.length - 1 || gaps.some(g => g < 90 || g > 450)) throw new NotRun('presses cannot be sent to a busy page in this browser (' + gaps.join(', ') + ' ms apart)');
    };
    const REASON = '[data-act="reason"][data-v="Patient away from bed"]', NEXT = '.key[data-key="next"]', BED = `[data-act="openbed"][data-id="${MAI}"]`;
    for (const kind of ['mouse', 'finger']) {
      await hands(kind, async () => { await form(); await h.key('no'); }, [REASON, REASON]); same(await draft(), [{ ...HR, rr: '' }, { rr: 'Patient away from bed' }, 'spo2'], kind + ': one reason and no digit');
      await hands(kind, async () => { await form(); await h.quick('1697368'); }, ['[data-act="toreview"]', submit]); same(await h.ev(() => [location.hash.split('/')[1], PC.tab().outbox.length]), ['review', 0], kind + ': Submit is not pressed before it can be seen');
    }
    await hands('mouse', form, [NEXT, NEXT]); same(await draft(), [HR, {}, 'rr'], 'Next field, double click after the app has moved on'); await hands('finger', async () => {}, [BED, BED]); same(await h.ev(() => [location.hash.slice(2), !!PC.mem.wrong]), ['bed/' + MAI, false], 'no wristband chosen by itself');
    await hands('mouse', async () => {}, ['[data-act="menu"]', '[data-act="menu"]']); check(await h.has('.menu'), 'menu stays open'); await hands('finger', () => h.openBed(MAI), [...'1187674'].map(k => `.key[data-key="${k}"]`)); same((await draft())[0], HR, 'digits typed while it hangs');
  }],
  ['E52', 'Clicks that come late, in a bunch or not at all, and browsers with a strange clock: no digit is doubled, no touch is dead', async (h, { browser }) => {
    const p = h.p, raws = () => h.ev(() => Object.values(PC.tab().drafts)[0].raw), HR = { sbp: '118', dbp: '76', hr: '74' }, fresh = async () => { await h.ev(() => PC.scene('start')); await h.settle(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.ready(); await p.waitForTimeout(560); };
    await h.open({ scene: 'start' });
    // Two quick fingers, or a tablet that falls behind: the order of landings (digit) and clicks (c + number of the landing) as Chrome sends them.
    for (const order of ['1 1 8 7 6 7 4 c0 c1 c2 c3 c4 c5 c6', '1 1 c0 8 c1 7 c2 6 c3 7 c4 4 c5 c6', '1 c0 1 8 7 c1 c2 c3 6 7 4 c4 c5 c6', '1 1 8 c1 7 c3 6 7 c4 4 c6']) {
      await fresh(); await h.ev(async order => {
        const spots = [], send = (type, Kind, x, y, more) => document.elementFromPoint(x, y).dispatchEvent(new Kind(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, detail: type === 'click' ? 1 : 0, ...more }));
        for (const o of order.split(' ')) {
          if (o[0] === 'c') { const [x, y] = spots[o.slice(1)]; send('click', MouseEvent, x, y); await new Promise(r => setTimeout(r, 25)); }
          else { const b = document.querySelector(`.key[data-key="${o}"]`).getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; spots.push([x, y]); send('pointerdown', PointerEvent, x, y, { pointerId: spots.length + 1, pointerType: 'touch' }); await new Promise(r => setTimeout(r, 100)); }
        }
      }, order); await h.settle(); same(await raws(), HR, 'order ' + order);
    }
    // A finger that slides on gel: the key counts, no click follows. The next touch on the same place must work all the same.
    const [x, y] = await spot(h, '.key[data-key="no"]'); await h.ev(([x, y]) => document.elementFromPoint(x, y).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 77, pointerType: 'touch' })), [x, y]); await h.settle(); check(await h.has('.reasons'), 'reasons are open');
    const dy = await h.ev(([x, y]) => [0, 12, -12, 24, -24, 36, -36, 48, -48].find(d => document.elementFromPoint(x, y + d).closest('[data-act="reason"]')), [x, y]); check(dy != null, 'a reason lies there'); await p.waitForTimeout(600); await p.touchscreen.tap(x, y + dy); await h.settle(); check(!await h.has('.reasons'), 'the touch after a slide is not dead');
    // A mouse button held down, a mouse that leaves the key before it is let go, a click without any landing (screen reader).
    const m = await (await browser.newContext({ viewport: { width: 1080, height: 786 } })).newPage(), w = new h.constructor(m, h.url, true), active = () => w.ev(() => Object.values(PC.tab().drafts)[0].active), typed = () => w.ev(() => Object.values(PC.tab().drafts)[0].raw);
    await w.open({ scene: 'start' }); await w.hold('T3', 'H-017'); await w.openBed(MAI); await w.ready(); await m.waitForTimeout(560); const [kx, ky] = await spot(w, '.key[data-key="1"]'), out = await spot(w, '[data-act="field"][data-v="temp"]');
    await m.mouse.move(kx, ky); await m.mouse.down(); await m.waitForTimeout(1300); await m.mouse.up(); await w.settle(); same(await typed(), { sbp: '1' }, 'held for 1.3 s'); await m.mouse.down(); await m.mouse.move(...out, { steps: 4 }); await m.mouse.up(); await w.settle(); same([await typed(), await active()], [{ sbp: '11' }, 'sbp'], 'let go over another value: not chosen');
    await m.waitForTimeout(1100); await w.ev(() => document.querySelector('.key[data-key="8"]').click()); await w.settle(); same(await typed(), { sbp: '118' }, 'click only'); await m.mouse.click(...out); await w.settle(); same(await active(), 'temp', 'the next click works'); await m.context().close();
    // Browsers that stamp their events by another clock, or not at all.
    for (const kind of ['always 0', 'two clocks']) {
      const q = await h.p.context().newPage(), g = new h.constructor(q, h.url); await q.addInitScript(kind => { const get = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp').get; Object.defineProperty(Event.prototype, 'timeStamp', { configurable: true, get() { return kind === 'always 0' ? 0 : get.call(this) + (this.type === 'click' ? -1e7 : 1e7); } }); }, kind);
      await g.open({ scene: 'start' }); await g.signIn('H-017'); await g.openBed(MAI); await g.type('1187674'); same(await g.ev(() => Object.values(PC.tab().drafts)[0].raw), HR, kind + ': digits'); await q.waitForTimeout(600); const at = await spot(g, '.key[data-key="no"]'); await q.touchscreen.tap(...at); await q.waitForTimeout(170); await q.touchscreen.tap(...at); await g.settle();
      check(await g.has('.reasons'), kind + ': a double tap opens the reasons and chooses none'); await g.act('reason', '[data-v="Patient refused"]'); await g.type('97368'); await g.act('toreview'); await g.act('submit'); check((await g.route()).startsWith('status/'), kind + ': submitted'); await q.close();
    }
  }],
  ['E28', 'Keyboard only: sign in, open a bed, type, submit', async h => {
    await h.open(); const k = async (...ks) => { for (const x of ks) { await h.p.keyboard.press(x); await h.p.waitForTimeout(130); } }, on = async (sel) => { await h.ready(); await h.p.locator(sel).first().focus(); await k('Enter'); await h.settle(); }; await on('[data-act="pickuser"][data-v="H-017"]'); await k('0', '0', '1', '7'); await h.p.waitForFunction(() => PC.user()); await on(`[data-act="openbed"][data-id="${MAI}"]`); await on(`[data-act="wrist"][data-id="${MAI}"]`); await h.ready(); await k(...SET); await on('[data-act="toreview"]'); await on('[data-act="submit"]'); same(await h.route(), 'status/T3-214', 'submitted');
  }]
]);
