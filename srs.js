// Spaced repetition: 5 Leitner boxes. Pure functions, shared by content script, pages and tests.
const SRS = (() => {
  const MIN = 60 * 1000, DAY = 24 * 60 * MIN;
  const BOX_WAIT = [10 * MIN, 1 * DAY, 3 * DAY, 7 * DAY, 21 * DAY];

  function newCard(q, a) {
    return { id: Math.random().toString(36).slice(2, 10), q: String(q).trim(), a: String(a).trim(), box: 0, due: 0 };
  }

  function review(card, gotIt, now = Date.now()) {
    const box = gotIt ? Math.min(card.box + 1, BOX_WAIT.length - 1) : 0;
    // lapses: times you forgot it after learning it once. 3+ = a "hard card".
    const lapses = (card.lapses || 0) + (!gotIt && card.box > 0 ? 1 : 0);
    return { ...card, box, due: now + BOX_WAIT[box], lapses };
  }

  // Most overdue card; if none is due, the one due soonest, so a wait always has a card.
  function nextCard(cards, now = Date.now(), skipId = null) {
    const pool = cards.filter(c => c.id !== skipId);
    if (!pool.length) return cards[0] || null;
    return pool.reduce((best, c) => (c.due < best.due ? c : best));
  }

  const dueCount = (cards, now = Date.now()) => cards.filter(c => c.due <= now).length;

  // Typed-answer check: ignores case, punctuation, extra spaces and a leading "a/an/the".
  const norm = s => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/^\s*(a|an|the)\s+/, '').replace(/\s+/g, ' ').trim();
  function matches(typed, answer) {
    const t = norm(typed), a = norm(answer);
    if (!t) return false;
    if (t === a) return true;
    // Long answers: accept when every typed word is in the answer and it covers most of it.
    const aw = a.split(' '), tw = t.split(' ');
    return aw.length > 2 && tw.every(w => aw.includes(w)) && tw.length >= Math.ceil(aw.length * 0.6);
  }

  // Local-date key like 2026-12-07, for the stats history.
  const dayKey = (ts = Date.now()) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  function summarize(history = {}, days = 7, now = Date.now()) {
    let n = 0, right = 0, active = 0;
    for (let i = 0; i < days; i++) {
      const h = history[dayKey(now - i * DAY)];
      if (h) { n += h.n; right += h.right; if (h.n) active++; }
    }
    return { n, right, pct: n ? Math.round((right / n) * 100) : 0, active };
  }

  return { newCard, review, nextCard, dueCount, matches, dayKey, summarize, BOX_WAIT };
})();
if (typeof module !== 'undefined') module.exports = SRS;
