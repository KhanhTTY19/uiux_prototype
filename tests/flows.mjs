/* The seven user flows of Assignment 2, from the first tap to the stored record. */
import { suite, check, same } from './lib.mjs';
const MAI = 'ICU-14089', ANH = 'ICU-14106', SET = '118' + '76' + '74' + '16' + '97' + '368';

await suite('flows', [
  ['F1.1', 'Routine: sign in, wristband, 14 digits, review, submit, shared', async h => {
    await h.open({ real: true }); await h.signIn('H-017'); same(await h.route(), 'ward', 'home of a nurse');
    const before = await h.ev(() => Object.keys(PC.S.obs).length); h.taps = 0;
    await h.act('openbed', `[data-id="${MAI}"]`); check(!(await h.text('.idcard')).split('Tap the ID')[0].includes(MAI), 'the ID must not be given away before the check');
    await h.act('wrist', `[data-id="${MAI}"]`); await h.type(SET);
    same(await h.ev(() => { const d = Object.values(PC.tab().drafts)[0]; return [PC.draftCount(d), d.active]; }), [6, null], 'six values without pressing Next');
    await h.act('toreview'); await h.sees('Was 47 at 21:54 (+27)', 'Submit observation'); await h.act('submit'); const taps = h.taps;
    await h.sees(/Saved, sending in \d s/, 'Undo'); await h.shared('T3-214'); await h.settle(); await h.sees('Shared with the ward', '118/76', 'Next: Bed 06');
    const o = await h.ev(() => PC.S.obs['T3-214']); same(o.values, { sbp: 118, dbp: 76, hr: 74, rr: 16, spo2: 97, temp: 36.8 }, 'stored values'); same([o.by, o.pid, o.source, o.kind], ['H-017', MAI, 'monitor', 'round'], 'author, patient, source');
    same(await h.ev(() => Object.keys(PC.S.obs).length), before + 1, 'number of records'); same(taps, 18, 'touches for one bed');
    await h.act('go', '[data-to="ward"]'); check((await h.text(`[data-k="bed-${MAI}"]`)).includes('Complete'), 'Bed 05 is complete'); return '18 touches: bed, wristband, 14 digits, Review, Submit';
  }],
  ['F1.2', 'Routine: a physician on another tablet sees it after sharing', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.quick(SET); await h.act('toreview'); await h.act('submit');
    same(await h.ev(() => PC.view(PC.S, 'T1', PC.now()).byId['T3-214'] === undefined), true, 'not visible on T-01 before sharing');
    await h.shared('T3-214'); await h.hold('T1', 'T-008'); await h.to('history/' + MAI); await h.sees('118', '76', 'Huong');
  }],
  ['F2.1', 'Interrupted: Save draft and lock, colleague cannot see values, author resumes', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.type('118' + '76' + '7'); await h.act('locknow'); await h.sees('Kept on this tablet: 1 unfinished draft'); await h.not('118', 'Nguyen Thi Mai');
    await h.signIn('L-024'); check((await h.text(`[data-k="bed-${MAI}"]`)).includes('Draft by Huong'), 'colleague sees that a draft exists'); await h.not('118');
    await h.act('openbed', `[data-id="${MAI}"]`); await h.sees('Huong started a draft here', 'measure again'); await h.not('118'); await h.to('record/d1'); await h.sees('This draft is no longer open'); same(await h.route(), 'ward', 'address of a colleague’s draft'); await h.not('118');
    await h.act('locknow'); await h.signIn('H-017'); await h.sees('Your draft has 2 of 6 values'); await h.act('resume'); await h.sees('Resume your draft', 'Tap the ID you read on the wristband');
    await h.act('wrist', `[data-id="${MAI}"]`); same(await h.ev(() => { const d = PC.tab().drafts.d1; return [d.raw, d.active]; }), [{ sbp: '118', dbp: '76', hr: '7' }, 'hr'], 'typed digits and place are kept');
  }],
  ['F2.2', 'Interrupted: the page is closed in the middle of a number', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.type('1187'); await h.p.reload(); await h.p.waitForFunction(() => window.PC && document.querySelector('.fields'));
    same(await h.ev(() => PC.tab().drafts.d1.raw), { sbp: '118', dbp: '7' }, 'every digit survived'); await h.type('6'); same(await h.ev(() => PC.tab().drafts.d1.active), 'hr', 'typing goes on where it stopped');
  }],
  ['F3.1', 'Offline: saved on the tablet, edited, sent once with the same ID', async h => {
    await h.open({ real: true }); await h.hold('T3', 'H-017'); await h.act('dnet'); await h.sees('Offline'); await h.openBed(MAI); await h.quick(SET); await h.act('toreview'); await h.sees('Save on this tablet', 'keeps this reading and sends it later'); await h.not('Submit observation');
    await h.act('submit'); await h.sees('Saved on this tablet only', 'Other tablets cannot see this reading yet'); await h.p.waitForFunction(() => PC.tab().outbox[0].state === 'waiting', null, { timeout: 9000 }); await h.settle();
    await h.act('takeback'); await h.act('field', '[data-v="hr"]'); await h.type('75'); await h.act('toreview'); await h.act('submit');
    same(await h.ev(() => PC.tab().outbox.map(x => [x.id, x.data.values.hr])), [['T3-214', 75]], 'one waiting record, same ID, new value');
    await h.p.reload(); await h.p.waitForFunction(() => window.PC && PC.tab().outbox.length === 1); await h.act('dnet'); await h.shared('T3-214', 14000);
    same(await h.ev(() => [Object.values(PC.S.obs).filter(o => o.pid === 'ICU-14089' && o.at >= PC.t.at(22, 5)).length, PC.S.obs['T3-214'].values.hr, PC.tab().outbox.length]), [1, 75, 0], 'stored once, queue empty');
    await h.ev(() => PC.ops.retry('T3', 'T3-214')); same(await h.ev(() => [Object.keys(PC.S.obs).filter(k => k === 'T3-214').length, PC.tab().log.slice(-1)[0].ev]), [1, 'Sent again: already stored, nothing added'], 'sending again adds nothing');
  }],
  ['F3.2', 'Offline: another tablet says Unknown, not Missing, and shows no value', async h => {
    await h.open({ scene: 'offline' }); await h.ev(() => { PC.setClock(PC.t.at(22, 40)); PC.commit(); }); await h.hold('T1', 'N-002'); await h.act('scope', '[data-v="round"]'); await h.act('cell', `[data-id="${MAI}"]`);
    await h.sees('Unknown', 'No contact with T-03 since 22:13'); same(await h.ev(id => PC.roundState(PC.view(PC.S, 'T1', PC.now()), id, PC.t.at(22)).key, MAI), 'unknown', 'state on T-01'); await h.not('118/76');
  }],
  ['F4.1', 'Abnormal: 82 % is accepted, flagged in the page, measured again and linked', async h => {
    await h.open({ scene: 'spo2' }); await h.sees('No repeat yet', 'SpO₂ 82'); await h.act('go', '[data-to^="obs/T3-216"]'); await h.sees('Below 90', 'Look at the patient first'); await h.act('go', '[data-to*="do=repeat"]');
    await h.act('wrist', `[data-id="${MAI}"]`); same(await h.ev(() => Object.values(PC.tab().drafts)[0].fields), ['spo2'], 'only the doubted value is asked again');
    await h.type('96'); await h.act('toreview'); await h.act('notepick', '[data-v="Probe repositioned"]'); await h.act('submit'); await h.shared('T3-217'); await h.to('obs/T3-216?k=spo2'); await h.sees('82', '96', 'Repeat', 'Probe repositioned');
    same(await h.ev(() => [PC.S.obs['T3-216'].values.spo2, PC.S.obs['T3-217'].repeatOf, PC.view(PC.S, 'T3', PC.now()).alerts.find(a => a.e.id === 'T3-216').state]), [82, 'T3-216', 'repeat'], 'original kept, repeat linked');
  }],
  ['F4.2', 'Abnormal: a flagged value in a normal round needs no extra tap', async h => {
    await h.open(); await h.hold('T3', 'H-017'); await h.openBed(MAI); await h.quick('11876741682368'); await h.sees('Below 90'); check(!await h.has('.dialog'), 'no pop-up'); await h.act('toreview'); await h.act('submit'); await h.shared('T3-214'); await h.settle(); await h.sees('SpO₂ 82', 'Measure again');
  }],
  ['F5.1', 'Correction: request, approve, original kept, visible on the print', async h => {
    await h.open({ scene: 'spo2' }); await h.to('obs/T3-212?k=hr'); await h.act('go', '[data-to^="correct/"]'); await h.type('74'); await h.sees('Same digits in another order'); await h.act('fixsend'); await h.p.waitForFunction(() => PC.S.corrections['C3-01']);
    await h.settle(); await h.sees('Correction requested', 'The value changes only after the head nurse approves'); same(await h.ev(() => PC.view(PC.S, 'T3', PC.now()).byId['T3-212'].values.hr), 47, 'value before approval');
    await h.hold('T1', 'N-002'); await h.act('go', '[data-to="approvals"]'); await h.sees('Typing slip, digits swapped', 'Nearby values'); await h.act('approve'); await h.sees('Approved');
    same(await h.ev(() => [PC.S.obs['T3-212'].values.hr, PC.view(PC.S, 'T1', PC.now()).byId['T3-212'].values.hr]), [47, 74], 'original stored, corrected value used'); await h.to('obs/T3-212?k=hr'); await h.sees('47', '74', 'Corrected value', 'Loan');
    await h.to('export'); await h.act('expperiod', '[data-v="shift"]'); await h.sees('Heart rate was 47, approved by Loan');
  }],
  ['F5.2', 'Correction: declined with a reason the nurse can read', async h => {
    await h.open({ scene: 'shift' }); await h.act('go', '[data-to="approvals"]'); await h.act('declineask'); await h.act('decline', '[data-v="Please measure again instead"]'); await h.sees('Declined');
    await h.hold('T3', 'L-024'); await h.to('sync'); await h.sees('Declined'); await h.to('obs/T3-212?k=hr'); await h.sees('Correction declined by Loan', 'Please measure again instead'); same(await h.ev(() => PC.view(PC.S, 'T3', PC.now()).byId['T3-212'].values.hr), 47, 'value unchanged');
  }],
  ['F6.1', 'History: trends, gap, exact values; a physician has nothing to edit with', async h => {
    await h.open({ scene: 'spo2' }); await h.hold('T1', 'T-008'); await h.act('openbed', `[data-id="${MAI}"]`); await h.sees('BP', 'HR', 'RR', 'SpO₂', 'Temp'); await h.act('plot', '[data-v="spo2"]'); await h.act('hours', '[data-v="3"]');
    const chart = await h.p.locator('#chart svg').textContent(); check(chart.includes('No record') && chart.includes('20:02 to 21:54') && chart.includes('demo lower limit'), 'gap and limit in the chart'); await h.sees('82', 'Monitor', 'Long');
    const box = await h.p.locator('#chart').boundingBox(); await h.p.touchscreen.tap(box.x + 70, box.y + box.height / 2); await h.settle(); check((await h.text('tr.pick')).startsWith('20:02'), 'a touch far from the dot picks the nearest reading');
    await h.act('hview', '[data-v="table"]'); await h.sees('Every reading and every gap'); await h.to('obs/T3-216?k=spo2'); const all = await h.p.locator('.app button').allInnerTexts(); check(!all.some(t => /Measure|Request|Resume|Record|Submit|Edit/.test(t)), 'no button that changes data: ' + all.join(', '));
  }],
  ['F7.1', 'Ward review: whole shift, gaps, ask a nurse, read the answer', async h => {
    await h.open({ scene: 'shift' }); same(await h.p.locator('.sheet tbody tr').count(), 12, 'beds'); same(await h.p.locator('.sheet thead th').count(), 9, 'bed column and eight rounds'); await h.sees('To follow up', '9 of 11 complete');
    same(await h.p.locator('.linelist button').allInnerTexts().then(l => l.map(t => t.replace(/\s+/g, ' ').trim())), ['Bed 06, 22:00 Missing', 'Bed 10, 19:00 5 of 6', 'Bed 02, 18:00 Missing'], 'list of gaps');
    await h.act('cell', `[data-id="${ANH}"][data-r]`); await h.act('cell', '[data-id=""]'); await h.p.locator('.linelist button').first().tap(); await h.settle(); await h.act('asknurse'); await h.sees('Asked Huong'); await h.hold('T3', 'H-017'); await h.sees('Loan asks about Bed 06'); await h.act('askreply'); await h.act('reply', '[data-v="Written on paper only"]'); await h.hold('T1', 'N-002'); await h.sees('Written on paper only');
  }],
  ['F7.2', 'Export: gaps, repeats and corrections are printed, Print opens the print dialog', async h => {
    await h.open({ scene: 'shift' }); await h.act('go', '[data-to="export"]'); same(await h.p.locator('.paper tbody tr').count() >= 12, true, 'twelve beds'); await h.sees('NOT RECORDED', 'not due this round'); await h.act('expperiod', '[data-v="shift"]'); await h.sees('3 gaps', '1 amended', 'Temperature was 39.6, approved by Loan 19:20', 'NOT REC.');
    await h.ev(() => { window.print = () => { window.printed = true; }; }); await h.act('print'); same(await h.ev(() => window.printed), true, 'print called');
  }]
]);
