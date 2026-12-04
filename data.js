// Shared helpers: send a guess to the Google Form, read guesses from the published CSV.
window.StepData = (() => {
  const C = window.STEP_CONFIG;

  async function submit(name, guess) {
    const body = new URLSearchParams();
    body.append(C.entryName, name);
    body.append(C.entryGuess, String(guess));
    // no-cors: Google doesn't send CORS headers, so the response is opaque.
    // A thrown error means the network failed; otherwise it landed.
    await fetch(`https://docs.google.com/forms/d/e/${C.formId}/formResponse`, {
      method: 'POST', mode: 'no-cors', body
    });
  }

  function parseCsv(text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  // Columns from a Form sheet: Timestamp, Name, Guess (in question order)
  async function guesses() {
    if (!C.sheetCsvUrl) return null;
    const res = await fetch(C.sheetCsvUrl + (C.sheetCsvUrl.includes('?') ? '&' : '?') + 't=' + Date.now());
    if (!res.ok) throw new Error('Could not load the sheet');
    return parseCsv(await res.text()).slice(1)
      .map((r, i) => ({ order: i, time: (r[0] || '').trim(), name: (r[1] || '').trim(), guess: parseInt(String(r[2] || '').replace(/\D/g, ''), 10) }))
      .filter(g => g.name && g.guess);
  }

  return { submit, guesses };
})();
