'use strict';

// The stable activity numbers are shared by the introduction and full course.
// Only keys that have a "Mark as practiced" button belong in a transfer file.
window.PracticeMarks = (() => {
  const format = 'piano-course-practice-marks';
  const maxBytes = 64 * 1024;
  const filename = 'Piano-practice-marks.json';
  const sizeMessage = 'This file is too large. Choose a practice marks file of 64 KiB or less.';
  let lastMessage = '';

  function activityKeys() {
    return Object.entries(dest).flatMap(([kind, items]) => items.map(item => kind + '/' + item.number));
  }

  function markValue(value) {
    if (value === true) return true; // A completion flag has no recorded date.
    return Number.isSafeInteger(value) && value > 0 && value <= 8640000000000000 ? value : null;
  }

  function exportText() {
    const marks = {};
    for (const key of activityKeys()) {
      const value = markValue(progress[key]);
      if (value) marks[key] = value;
    }
    return JSON.stringify({format, version: 1, marks}, null, 2) + '\n';
  }

  function importText(text) {
    if (text.length > maxBytes || new Blob([text]).size > maxBytes) return sizeMessage;
    let record;
    try { record = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { /* Report invalid files below. */ }
    if (record?.format !== format || record.version !== 1 || !record.marks ||
        typeof record.marks !== 'object' || Array.isArray(record.marks)) {
      return 'This file could not be imported. Choose a JSON file saved with Export practice marks.';
    }
    const known = new Set(activityKeys());
    const entries = Object.entries(record.marks);
    let added = 0, updated = 0, skipped = 0;
    // A second tab may have recorded new work while the picker was open.
    refreshSavedProgress();
    for (const [key, value] of entries) {
      const incoming = markValue(value);
      if (!known.has(key) || !incoming) { skipped++; continue; }
      const local = markValue(progress[key]);
      if (!local || (incoming !== true && (local === true || incoming > local))) {
        progress[key] = incoming;
        if (local) updated++; else added++;
      }
    }
    if (!entries.length) return 'This file contains no practice marks.';
    if (entries.length === skipped) return 'This file has no valid marks for activities in this edition.';
    save();
    if (window.Introduction) Introduction.refreshStart();
    const count = (n, noun) => n + ' ' + noun + (n === 1 ? '' : 's');
    const result = added || updated
      ? [added ? count(added, 'new mark') + ' added' : '', updated ? count(updated, 'practice date') + ' updated' : ''].filter(Boolean).join(' and ') + '.'
      : 'These marks are already here.';
    return result + (skipped ? ' Skipped ' + skipped + ' unavailable or invalid ' + (skipped === 1 ? 'entry.' : 'entries.') : '') +
      (saved ? '' : ' Storage is unavailable. These marks last for this session only. Export a copy to keep them.');
  }

  function status(message) {
    lastMessage = message;
    const output = document.querySelector('#marksStatus');
    if (output) output.textContent = message;
  }

  function receive(action, text) {
    if (action === 'import') status(importText(text));
    else if (action === 'exported') status('Practice marks saved to the file you chose.');
    else if (action === 'canceled') status('File selection canceled.');
    else if (action === 'large') status(sizeMessage);
    else if (action === 'pickerMissing') status('A system file picker is needed to open or save practice marks.');
    else if (action === 'writeError') status('Could not save this file. Check the available space or choose another folder.');
    else status('Could not read this file. Choose an available practice marks file and try again.');
    return true;
  }

  function download() {
    refreshSavedProgress();
    const text = exportText();
    if (window.PianoAndroid) { PianoAndroid.exportMarks(text); return; }
    const url = URL.createObjectURL(new Blob([text], {type: 'application/json'}));
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    status('Practice marks sent to your browser’s downloads.');
  }

  async function readFile(input) {
    const file = input.files[0];
    input.value = ''; // The same file can be selected again.
    if (!file) { receive('canceled'); return; }
    if (file.size > maxBytes) { receive('large'); return; }
    try { receive('import', await file.text()); }
    catch { receive('readError'); }
  }

  function panelHTML() {
    return panel('Move your practice marks',
      '<p>Use a small JSON file to move practice marks between devices or from the introduction to the full course. It carries marked lessons, studies, songs and checkpoints with their dates when recorded. Import adds the activities available in this edition and keeps the latest date for each. Your last page, keyboard settings and sound settings stay here.</p>' +
      '<div class="actions"><button id="exportMarks">Export practice marks</button><button id="importMarks">Import practice marks</button></div>' +
      '<input id="marksFile" type="file" accept=".json,application/json" hidden><p id="marksStatus" class="muted" role="status" aria-live="polite"></p>');
  }

  function bind() {
    const input = document.querySelector('#marksFile');
    if (!input) return;
    status(lastMessage);
    document.querySelector('#exportMarks').onclick = () => {
      try { download(); } catch { receive('writeError'); }
    };
    document.querySelector('#importMarks').onclick = () => {
      if (window.PianoAndroid) PianoAndroid.importMarks();
      else input.click();
    };
    input.onchange = () => readFile(input);
    input.addEventListener('cancel', () => receive('canceled'));
  }
  return {panelHTML, bind, receive};
})();
