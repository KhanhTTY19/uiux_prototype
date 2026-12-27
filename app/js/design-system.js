/* The design system page. Samples are drawn by the same functions and styles as the app, so the page cannot drift away from it. */
(function () {
  'use strict';
  const PC = window.PC, U = PC.ui, { st, btn, seg, note, ico, dots } = U, doc = document, { at } = PC.t;
  const page = doc.getElementById('page');

  /* ---------- colour: contrast is calculated from the live tokens, in both themes ---------- */
  const probe = {}; ['day', 'night'].forEach(t => { const d = doc.createElement('div'); d.dataset.theme = t; d.hidden = true; doc.body.appendChild(d); probe[t] = getComputedStyle(d); });
  const tok = (t, n) => probe[t].getPropertyValue('--' + n).trim();
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const COLOURS = [
    // name, text or line, on, needed, use
    ['Ink', 'ink', 'bg', 4.5, 'Values, names, headings'], ['Ink 2', 'ink-2', 'bg', 4.5, 'Labels, units, second line'], ['Ink 3', 'ink-3', 'tint', 4.5, 'Beds outside the current filter'],
    ['Action', 'on-primary', 'primary', 4.5, 'The one main action, and the current choice'], ['Tappable text', 'primary-ink', 'bg', 4.5, 'Every other button and link'],
    ['Work to do', 'on-due', 'due-solid', 4.5, 'Due now, Missing, Offline. The only strong status colour'], ['Unfinished', 'due', 'due-soft', 4.5, 'Draft, Incomplete, Waiting, warnings'],
    ['Outside limits', 'flag', 'flag-soft', 4.5, 'A value outside the demo limits, nothing else'], ['On one tablet', 'sync', 'sync-soft', 4.5, 'Pending sync, Sending'],
    ['Complete, shared', 'ok', 'ok-soft', 4.5, 'Finished and visible to the ward'], ['Repeat', 'link', 'link-soft', 4.5, 'A value measured again, linked to the first one'],
    ['Amended', 'amend', 'amend-soft', 4.5, 'Corrected after approval, original kept'], ['Unknown', 'unk', 'bg', 4.5, 'This tablet cannot know it'],
    ['Edge of a box', 'edge', 'bg', 3, 'Fields and buttons'], ['Focus ring', 'focus', 'bg', 3, 'Keyboard and switch control'], ['Trend line', 'series', 'bg', 3, 'Charts'], ['Limit line', 'limit', 'bg', 3, 'Dashed line in charts']
  ];
  const plate = (t, [name, a, b, need]) => { const r = ratio(tok(t, a), tok(t, b)), box = need < 4; return '<span class="plate" data-theme="' + t + '"><span class="chip" style="' + (box ? 'background:var(--' + b + ');box-shadow:inset 0 0 0 2px var(--' + a + ')' : 'color:var(--' + a + ');background:var(--' + b + ')') + '">' + (box ? '' : 'Aa 82') + '</span>' + r.toFixed(1) + (r < need ? ' <b class="flagged">too low</b>' : '') + '</span>'; };

  const table = (head, rows, cls) => '<div class="sheetwrap" style="flex:none"><table class="' + (cls || '') + '"><thead><tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  const area = (title, html, text) => '<div class="demoarea"><h3>' + title + '</h3><div class="static">' + html + '</div>' + (text ? '<p>' + text + '</p>' : '') + '</div>';
  const field = (name, state, body, unit, hint, cls) => '<div class="field ' + state + '"><span class="fl">' + name + (state.includes('ok') ? ico('check') : state === 'no' ? ico('skip') : '') + '</span><span class="fv">' + body + '<span class="unit">' + unit + '</span></span><span class="fs ' + (cls || '') + '">' + hint + '</span></div>';
  const key = (l, cls) => '<span class="key ' + (cls || '') + '">' + l + '</span>';
  const bed = (n, name, who, label, foot, cls) => '<div class="bed ' + (cls || '') + '"><span class="bed-top"><span class="bed-n">Bed ' + n + '</span>' + label + '</span><span class="bed-name">' + name + '</span><span class="bed-id">' + who + '</span><span class="bed-last">' + foot + '</span></div>';
  const PARTS = [
    ['principles', 'Principles', 'Each one is a decision that can be pointed at in the app.', () => table(['Principle', 'Rule in this app', 'Example'], [
      ['<b>Forcing function</b><br><span class="dim small">Norman, constraints</span>', 'Where a slip would be serious, the wrong action is not possible.', 'Recording starts only after the ID read on the wristband is tapped. The keypad has digits only, impossible numbers are refused.'],
      ['<b>Visibility of system status</b><br><span class="dim small">Norman, feedback</span>', 'Saved and shared are different facts and never share a word.', 'Draft, On T-03, Shared. “3 of 6” beside the form, “Offline, 1 waiting” in the top bar.'],
      ['<b>Easy reversal</b><br><span class="dim small">Shneiderman</span>', 'Free to change until somebody else could have seen it. After that a second person decides and the original stays.', 'Undo for 5 seconds, Edit before sending, Request a correction.'],
      ['<b>Overview first, details on demand</b><br><span class="dim small">Shneiderman</span>', 'Every list opens into the same detail, and Back names where it goes.', 'Shift sheet, then one cell, then the reading.'],
      ['<b>Recognition, not recall</b>', 'Nothing has to be remembered from the screen before.', 'Names instead of user names, the last value under each box, reasons as buttons.'],
      ['<b>Large, close targets</b><br><span class="dim small">Fitts’s law</span>', 'What is pressed most is largest and lies next to where the finger already is.', 'Keypad, Next field and Review lie side by side, on the hand the nurse prefers.'],
      ['<b>Quiet by default</b>', 'No sound, no pop-up over a value. Strong colour only for work to do.', 'A flag is a word, a number and a triangle beside the value.'],
      ['<b>Never colour alone</b>', 'Every status has an icon, a word and a colour.', 'See Status words.']
    ])],
    ['colour', 'Colour', 'The numbers are contrast ratios, calculated on this page from the live colours. Text needs 4.5 and lines need 3 (WCAG 2.2, level AA). Night colours are chosen one by one, not inverted.', () => table(['Role', 'Day', 'Night', 'Used for'], COLOURS.map(c => ['<b>' + c[0] + '</b>', plate('day', c), plate('night', c), c[4]]), 'swatches mid-cells')],
    ['type', 'Type', 'One family, Be Vietnam Pro, under the Open Font License. It is stored in the app, so it also works offline.', () => '<div class="demoarea specimen">' + [['48, one value', 'hero', '82 %', 600], ['33, typed number', 'num', '118', 600], ['23, screen title', 'xl', 'Ward review', 600], ['18, heading', 'l', 'Latest values', 600], ['16, text and buttons', 'm', 'Review &amp; submit', 600], ['15, second line', 's', 'Measured 21:54, monitor, Long', 400], ['14, labels and status', 'xs', 'Pending sync', 500], ['13, charts and shift sheet only', 'min', '22:00', 400]].map(r => '<div><span>' + r[0] + '</span><span style="font-size:var(--t-' + r[1] + ');font-weight:' + r[3] + ';line-height:1.25">' + r[2] + '</span></div>').join('') + '</div>'],
    ['size', 'Touch and space', 'Sizes in CSS pixels. On an iPad 132 of them are one inch, so 56 px are about 11 mm.', () => table(['What', 'Size', 'Why'], [
      ['Key on the keypad', 'at least 54 high, usually 77 × 110', 'Pressed 14 times per bed with a gloved finger'], ['Gap between keys', '10, and it belongs to the nearest key', 'No dead zone: a thick fingertip that lands on the gap still counts'],
      ['Button that closes a screen', '64 high, at least 54 on a low screen', 'Review, Submit, Save draft and lock'], ['Other buttons', '56 high, 48 inside tables', 'Kept above the usual 44'], ['Space', '4, 8, 12, 16, 20, 24', 'One scale for all gaps'], ['Corners', '8 labels, 12 controls, 14 cards', 'Soft, as in the wireframe'], ['Shadow', 'only menu, dialog and message', 'What floats has a shadow, nothing else']
    ])],
    ['status', 'Status words', 'The same word, icon and colour on every screen. No other word is used for the same state.', () => table(['Label', 'Means', 'Belongs to'], [
      [st('complete'), 'All six values are shared for this round', 'Round'], [st('incomplete'), 'Shared, but a value is missing or was not obtained', 'Round'], [st('due'), 'The round is open, nothing recorded yet', 'Round'], [st('missing'), 'The time has passed and no tablet can still hold it', 'Round'],
      [st('unknown'), 'This tablet cannot know: no contact, or no schedule yet', 'Round'], [st('notdue'), 'Nothing is expected for this round', 'Round'],
      [st('draft'), 'Unfinished, visible to its author only', 'Reading'], [st('pending'), 'Finished, but still on one tablet', 'Reading'], [st('sending'), 'On its way to the ward system', 'Reading'], [st('shared'), 'The ward system has confirmed it', 'Reading'],
      [st('flag'), 'Outside the demo limits when it was recorded', 'Value'], [st('repeat'), 'Measured again, linked to the first reading', 'Value'], [st('waiting'), 'Somebody has to decide', 'Request'], [st('amend'), 'Corrected after approval, original kept', 'Value']
    ], 'mid-cells')],
    ['parts', 'Components', 'Drawn with the code of the app.', () => '<div class="two">' +
      area('Buttons', '<div class="row wrap">' + btn('Submit observation', '', { cls: 'main big' }) + btn('Back to edit', '', { cls: 'big', ico: 'back' }) + btn('Discard', '', { cls: 'quiet' }) + btn('Patient moving', '', { cls: 'mini sel' }) + btn('Send request', '', { off: 'x' }) + '</div>', 'At most one filled button per screen, never the one that loses something. A button that cannot work yet looks pale, stays tappable and says why.') +
      area('Choice and stepper', '<div class="stack" style="align-items:flex-start">' + seg([['a', 'Monitor'], ['b', 'Manual']], 'a', '') + '<div class="step"><button type="button">−</button><output>22:12</output><button type="button">+</button></div></div>', 'The current choice is filled. The time moves one minute per tap and never past now.') +
      area('Field', '<div class="fields" style="max-height:none">' + field('Heart rate', '', '', 'bpm', 'Last 77 at 20:02') + field('Heart rate', 'on', '<span>7</span><i class="caret"></i>', 'bpm', 'Last 77 at 20:02') + field('Heart rate', 'ok', '<span>74</span>', 'bpm', 'Last 77 at 20:02') + field('SpO₂', 'ok', '<span>82</span>', '%', ico('flag') + ' Below 90', 'flag') + field('Heart rate', 'bad', '<span>301</span>', 'bpm', 'Only 20 to 300', 'bad') + field('Temperature', 'no', 'Not obtained', '', 'Patient refused') + '</div>', 'Empty, active, filled, flagged, refused, not obtained.') +
      area('Keypad', '<div class="keys" style="grid-auto-rows:66px">' + key('7') + key('8', 'hit') + key('9') + key(ico('skip') + 'Not obtained', 'word') + key('0') + key(ico('del') + 'Delete', 'word') + key(ico('back') + 'Previous', 'word') + key('<span>Next field</span>' + ico('next'), 'word wide') + '</div>', 'Answers when the finger lands. The pressed key is filled for 0.13 s.') +
      area('Notes', '<div class="stack">' + note('A draft stays on the tablet where you typed it.') + note('Bed 06: <b>Nguyen Thi Mai Anh</b>, similar name', 'warn') + note('<b>Stop. Do not record on this bed.</b>', 'stop') + '</div>', 'Information, warning, stop.') +
      area('Bed card', '<div class="beds" style="grid-template-columns:1fr 1fr">' + bed('05', 'Nguyen Thi Mai', 'F · 67 y', st('due'), '<span>Last <b>21:54</b></span>') + bed('08', 'Hoang Van Nam', 'M · 80 y', st('complete'), '<span>Last <b>22:01</b></span>') + bed('05', 'Nguyen Thi Mai', 'F · 67 y', st('due'), st('draft', 'Draft 3 of 6')) + bed('01', 'Tran Van Hai', 'M · 58 y', st('complete'), '', 'out') + '</div>', 'Due, complete, with a draft, outside the current filter. A bed never changes its place.') + '</div>' +
      '<div class="demoarea static" style="margin-top:16px"><h3>Patient strip</h3><div class="patient">' + U.back('Ward', '') + '<span class="bedtag">Bed 05</span><b class="name">Nguyen Thi Mai</b><span class="ids">' + dots('Female', '67 y', 'ID <b>ICU-14089</b>') + '</span><div class="right">' + st('complete', 'Wristband checked') + '</div></div><p>Same place on every screen that belongs to one patient.</p></div>'],
    ['chart', 'Charts', 'A gap stays a gap, one unit per axis, the newest value is written at the end of the line, limits are dashed. The exact numbers always stand in a table beside it.', () => '<div class="two"><div><div class="chartbox" id="c1" style="min-height:290px"></div><p class="dim small" style="margin-top:8px">Bed 07: rises for hours without crossing a limit</p></div><div><div class="chartbox" id="c2" style="min-height:290px"></div><p class="dim small" style="margin-top:8px">Bed 05: no record from 20:02 to 21:54, 47 is outside the limits</p></div></div>'],
    ['rules', 'Behaviour', 'The same situation is always handled in the same way.', () => table(['Situation', 'Rule'], [
      ['Leaving a screen', 'Back sits at the left and names where it goes. What was typed is already saved.'], ['Two taps from one wet touch', 'After a change of screen, buttons ignore touches for 0.42 s. Keys away from the last touch answer at once, so no digit is lost. A double click counts once, except on minus and plus. Submit does not appear where Review was.'], ['Changing a value', 'Before it is shared the author changes it freely. After that a request goes to the head nurse.'],
      ['Losing something for good', 'Only then a dialog asks, and the safe answer is the filled button.'], ['Several messages at once', 'One line below the top bar shows the most urgent: locking, battery, Wi-Fi.'], ['A short message', 'While recording it stands above the last row of buttons. Touches go through it, and the next one removes it.'], ['Something unforeseen breaks', 'Back to the start page with one sentence. What was typed is kept.'], ['Something the tablet cannot know', 'It says Unknown. It never turns silence into Missing or into a flat line.'], ['No ward Wi-Fi', 'Recording goes on. The button reads “Save on this tablet”, because that is all it can do.']
    ])],
    ['words', 'Words', 'Say what happened, then what to do. Short, no blame.', () => table(['Not this', 'But this'], [
      ['Invalid input', 'Only 20 to 300'], ['Submission successful', 'Shared with the ward'], ['Sync failed', 'Saved on this tablet only'], ['Wrong patient!', 'ICU-14106 is Nguyen Thi Mai Anh in Bed 06. You opened Bed 05. Nothing has been recorded.'], ['Error made by nurse Long', 'Reason: typing slip, digits swapped'], ['Alert handled', 'Repeat 22:33: 96']
    ])]
  ];

  function draw() {
    const theme = doc.documentElement.dataset.theme;
    doc.getElementById('theme').innerHTML = seg([['day', 'Day'], ['night', 'Night']], theme, 'theme', { label: 'Colours' });
    page.innerHTML = '<h1>PulseCare ICU design system</h1><p class="dim" style="margin-top:6px">Version ' + PC.VERSION + '. The samples on this page are the components of the prototype itself. All patients are fictional and all limits are demo values.</p><nav class="toc" aria-label="On this page">' + PARTS.map(p => '<a href="#' + p[0] + '">' + p[1] + '</a>').join('') + '</nav>' +
      PARTS.map(p => '<section class="part" id="' + p[0] + '"><h2>' + p[1] + '</h2><p>' + p[2] + '</p>' + p[3]() + '</section>').join('');
    page.querySelectorAll('.static button').forEach(b => { b.tabIndex = -1; });
    charts();
  }
  function charts() {
    const S = PC.seed(), v = PC.view(S, 'T3', at(22, 12)), P = S.patients;                    // sample data only, nothing is read from or written to the app
    PC.chart(doc.getElementById('c1'), v, P['ICU-14094'], ['hr'], 12); PC.chart(doc.getElementById('c2'), v, P['ICU-14089'], ['hr'], 6);
  }
  doc.addEventListener('click', ev => { const b = ev.target.closest('[data-act="theme"]'); if (b) { doc.documentElement.dataset.theme = b.dataset.v; const y = window.scrollY; draw(); window.scrollTo(0, y); } });
  window.addEventListener('resize', charts);
  draw(); if (doc.fonts) doc.fonts.ready.then(charts);
  if (window.location.hash) { const t = doc.querySelector(window.location.hash); if (t) t.scrollIntoView(); }
})();
