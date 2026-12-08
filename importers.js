// Turns pasted text into [{q, a}]. Handles Quizlet export (tab), Anki text export,
// CSV, "Q: / A:" blocks, and the "question<TAB>answer" lines the AI prompt asks for.
const Importers = (() => {
  const clean = s => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

  function parseCsvLine(line) {
    const out = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') q = false;
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out;
  }

  function parseQA(lines) {
    const cards = []; let q = null;
    for (const line of lines) {
      const m = line.match(/^\s*(Q|A|Question|Answer)\s*[:.)]\s*(.*)$/i);
      if (!m) { if (q && cards.length && cards[cards.length - 1].q === q) cards[cards.length - 1].a += ' ' + line.trim(); continue; }
      if (/^q/i.test(m[1])) q = m[2];
      else if (q !== null) { cards.push({ q, a: m[2] }); }
    }
    return cards;
  }

  function parse(text) {
    let lines = String(text).replace(/\r/g, '').split('\n')
      .filter(l => l.trim() && !/^#\w+:/.test(l)); // Anki export headers look like "#separator:tab"
    // Cloze lines: "The {{mitochondria}} makes ATP" -> one card per {{blank}}.
    const cloze = [];
    lines = lines.filter(l => {
      const blanks = [...l.matchAll(/\{\{(?:c\d+::)?(.+?)\}\}/g)];
      if (!blanks.length) return true;
      for (const b of blanks) cloze.push({ q: l.replace(b[0], '_____').replace(/\{\{(?:c\d+::)?(.+?)\}\}/g, '$1'), a: b[1] });
      return false;
    });
    const tabRow = l => { const cols = l.split('\t'); return { q: cols[0], a: cols.slice(1).find(x => x.trim()) || '' }; };
    let cards;
    if (lines.some(l => /^\s*(Q|Question)\s*[:.)]/i.test(l))) cards = [...parseQA(lines.filter(l => !l.includes('\t'))), ...lines.filter(l => l.includes('\t')).map(tabRow)];
    else if (lines.some(l => l.includes('\t'))) cards = lines.filter(l => l.includes('\t')).map(tabRow);
    else if (lines.some(l => l.includes(','))) cards = lines.map(parseCsvLine).filter(c => c.length >= 2).map(([q, ...rest]) => ({ q, a: rest.join(', ') }));
    else if (lines.some(l => / [-–] /.test(l))) cards = lines.filter(l => / [-–] /.test(l)).map(l => { const i = l.search(/ [-–] /); return { q: l.slice(0, i), a: l.slice(i + 3) }; });
    else cards = [];
    return [...cloze, ...cards].map(c => ({ q: clean(c.q), a: clean(c.a) })).filter(c => c.q && c.a);
  }

  return { parse };
})();
if (typeof module !== 'undefined') module.exports = Importers;
