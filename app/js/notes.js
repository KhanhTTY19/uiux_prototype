/* "Why is it like this?" One list per screen, shown in the demo panel. Each entry: decision, evidence, reason, kind.
   Turn numbers refer to the official 20-turn interview log of 8 November 2026. */
(function (root) {
  'use strict';
  const R = 'Requirement', D = 'Design decision', A = 'Assumption to confirm';
  root.PC.notes = {
    lock: [
      ['Pick your name, then four digits', 'Tablets may be shared and it must be clear who entered what (Loan, turn 19). Nurses wear gloves (Huong, turn 1).', 'Recognition instead of recall: nobody types a user name. Large keys follow Fitts’s law.', D],
      ['A 4-digit PIN', 'No answer in the interviews. The hospital has to approve the real sign-in.', 'Chosen for speed with gloves. This is a simulated PIN, not hospital security policy.', A],
      ['Clean the screen for 20 s', 'Gel on the hands makes touches fail or jump (Huong, turn 1).', 'Forcing function: wiping the glass cannot press anything.', D],
      ['The lock screen shows counts only', 'Several people pass by a shared tablet.', 'Drafts and patients stay private until someone signs in.', D]
    ],
    ward: [
      ['Twelve beds on one screen, in the order of the room', 'Loan has to see the whole ward (turn 16). Beds 5 and 6 were mixed up because they stand side by side (Long, turns 10 and 11).', 'Overview first, details on demand. Beds never move, filters only fade the others, so position can be remembered.', R],
      ['Strong amber only for work to do', 'Too many false alarms make people stop looking (Trung, turn 15). The room is dark and silent (Huong turn 2, Khoi turn 6).', 'Visual hierarchy: every label is pale except Due now and Missing. Status is always an icon and a word, never colour alone.', D],
      ['The draft calls you back', 'Interrupted almost every time, then unsure what was already typed (Huong, turns 3 and 4).', 'Visibility of system status. One tap to go on.', R]
    ],
    bed: [
      ['Tap the ID you read on the wristband', 'Long once wrote Bed 5 on Bed 6 (turn 10).', 'Forcing function: a Confirm button can be tapped without looking, a matching ID cannot. IDs do not contain the bed number.', D],
      ['A wrong ID says whose it is', 'Same slip as above.', 'Errors are explained and lead to the right bed in one tap. Nothing has been recorded yet.', D],
      ['The similar name is announced', 'Beds 05 and 06 hold Nguyen Thi Mai and Nguyen Thi Mai Anh.', 'Error prevention before the slip, not a message after it.', D],
      ['No barcode scanner', 'Nobody mentioned one in the interviews.', 'A scan would be faster. If the ward has scanners it replaces this step.', A]
    ],
    record: [
      ['Keys answer when the finger lands', 'Touches are missed or jump with gloves and gel (Huong, turn 1).', 'Ordinary buttons wait for a clean lift. Here a sliding finger still counts, the gaps between keys belong to a key, and a second contact on the same key within 0.08 s is ignored.', D],
      ['The next field opens by itself', 'Every bed should take under 10 seconds (Huong, turn 5).', 'Fewer taps in the keystroke-level model. It moves on only when no further digit could be valid: 74 moves on, 29 waits because it could be 290. Next field pressed out of habit right after that skips nothing, and Delete goes back to the last digit.', R],
      ['Every digit is saved at once', 'She comes back and does not know how far she got (Huong, turns 3 and 4).', 'No Save button to forget. The draft belongs to the patient and to the person who typed it.', R],
      ['A flag is shown quietly, never in a pop-up', 'Long and Trung do not trust 82 % at first sight, they look at the patient and measure again (turns 12 to 14).', 'The number is recorded, the nurse decides. Only a number outside the accepted input range cannot be submitted.', D],
      ['Not obtained needs a reason', 'Management wants complete data, nurses want to type little (Trung, turn 15).', 'Conflict X1: nurses may leave a value out in two taps, and the round then shows as Incomplete, not Complete.', D],
      ['The keypad can move to the left', 'The nurse stands on either side of the bed. Not asked in the interviews.', 'Flexibility of use, set once under your name. Review moves with it, so it always lies next to the keypad.', A]
    ],
    review: [
      ['Old value and difference beside the new one', 'She types again from the start because she fears a wrong number (Huong, turn 4).', 'Bridges the gulf of evaluation: 47 to 74 is visible before it is sent.', D],
      ['Submit is not where Review was', 'A wet glove can land twice (turn 1).', 'After any change of screen buttons ignore touches for 0.42 s, and the spot under the finger is not the committing button, with the keypad on either side.', D],
      ['The button says what will really happen', 'Wi-Fi is uneven (Khoi, turn 20).', 'Offline it reads “Save on this tablet”, because that is all it can do.', D]
    ],
    status: [
      ['Three steps: draft, this tablet, shared', 'Nobody could say what nurses do when Wi-Fi drops (Khoi, turn 20).', 'Visibility of status. “Saved” and “shared” are different facts and get different words.', R],
      ['Undo for five seconds, edit until it is shared', 'Nurses are afraid of being blamed for a slip (Loan, turn 17).', 'Conflict X2: before anyone else has seen the value its author may change it freely. Afterwards a second person checks and the original is kept. One rule for every kind of record.', D],
      ['Values in the order of the paper chart', 'Paper stays mandatory, everything is written twice (Khoi turn 7, Long turn 8).', 'The app cannot remove paper, so it makes copying quick. The order has to be checked against the real sheet.', A]
    ],
    compare: [
      ['An old draft cannot be sent by mistake', 'The nurse is called away and a colleague may take over (Huong, turns 3 and 4).', 'As soon as this tablet knows of a newer reading, Resume, Review and Submit all lead here first.', D],
      ['Nothing is written over', 'Two nurses may record the same bed. A test case from Assignment 3, not an interview answer.', 'The old draft can be dropped or kept as an earlier reading. The newer one stays as it is.', D]
    ],
    sync: [
      ['My drafts and the tablet’s queue are two lists', 'A draft is unfinished. A waiting reading is finished but not shared.', 'Two states, two places. Drafts are visible to their author only.', D],
      ['It sends by itself, with the same ID', 'Wi-Fi comes and goes (Khoi, turn 20).', 'The nurse has nothing to do. Sending twice cannot create two records.', D]
    ],
    alerts: [
      ['Flagged, repeated or corrected', 'They measure again before they believe it (Long turn 12, Trung turn 14).', 'The list says what has been recorded, never “handled”. That judgement is not the tablet’s.', D],
      ['No sound, no pop-up', 'Rooms are silent at night (turns 2 and 6). False alarms make people numb (turn 15).', 'A count and a word. The limits are demo values and need approval by the ward.', D]
    ],
    obs: [
      ['Original and repeat side by side', 'The first number may be wrong, or it may be the patient (turns 12 to 14).', 'Nothing is overwritten. Reader and auditor see the same two facts.', R],
      ['A request is visible at once', 'A physician could act on a typing slip while the head nurse is busy.', 'The value changes only after approval, but every reader already sees that it is doubted.', D]
    ],
    history: [
      ['Five vital signs on one time axis', 'One look must tell whether the patient goes up or down (Trung, turn 15).', 'Small multiples: Bed 07 drifts for hours without crossing any limit, and only the shape shows it.', R],
      ['A gap stays a gap', 'Some rounds stay unrecorded, that is why Loan turns every sheet (turn 16).', 'The line stops and says “No record”. Joining the dots would invent stability.', D],
      ['No arrow, no score, no “worsening”', 'The interviews name no rule for it.', 'The tablet shows, the physician interprets.', D]
    ],
    correct: [
      ['The reason comes first', 'Long once wrote on the wrong bed (turn 10). A wrong digit and a wrong time are our own additions.', 'It decides whether the form asks for a value, a time or a patient. The nurse sees only what that case needs.', D],
      ['Same rule as everywhere', 'Hospital wants every change traceable, nurses fear blame (Loan, turn 17).', 'Conflict X2: neutral reasons such as “Typing slip”, the original stays, a second person approves because others may have acted on the value.', D]
    ],
    approvals: [
      ['Nearby values next to the request', 'She decides without having been at the bed.', 'The evidence is on the same screen. Who may approve was not settled in the interviews (turn 18).', A],
      ['After Approve the page stays where it is', 'A double tap would approve the next request unread.', 'The next request opens only when she chooses it.', D]
    ],
    sheet: [
      ['The whole sheet, not a score', '“One number or a list” does not reassure her, she needs the whole sheet (Loan, turn 16).', 'Twelve beds by eight rounds. A plain time means complete, so only gaps stand out; BP, HR and the others show the real values. Any cell opens its details.', R],
      ['This round or the whole shift', 'She comes in at the end of the shift to see who is complete and who is not (Loan, turns 16 to 18).', 'Overview first, details on demand. Cards answer “what is open now?”, the sheet answers “what did the shift miss?”.', D],
      ['Unknown is not Missing', 'A tablet without Wi-Fi may hold the reading (Khoi, turn 20).', 'Missing is a claim about a nurse. The app makes it only when it can know.', D],
      ['Ask a colleague instead of marking a fault', 'Nurses are afraid of being named (turn 17).', 'Conflict X2 again: the gap leads to a question and an answer, not to a mark.', D]
    ],
    export: [
      ['Made to be laid beside the paper', 'Paper is still required (turns 7 and 8).', 'Gaps, repeats and corrections are printed too, so the print is not cleaner than the truth. The layout needs approval.', A]
    ],
    diag: [
      ['IT sees records, not patients', 'Khoi answers for devices and network, not for patients (turns 6 and 20).', 'Least privilege: IDs, tries and times are enough to repair a queue.', D],
      ['Send the same ID again', 'The confirmation can get lost on weak Wi-Fi.', 'The ward system answers “already stored”. Nothing is added.', D]
    ]
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
