// Spaced repetition: 5 Leitner boxes. Pure functions, shared by content script, pages and tests.
const SRS = (() => {
  const MIN = 60 * 1000, DAY = 24 * 60 * MIN;
  const BOX_WAIT = [10 * MIN, 1 * DAY, 3 * DAY, 7 * DAY, 21 * DAY];

  function newCard(q, a) {
    return { id: Math.random().toString(36).slice(2, 10), q: String(q).trim(), a: String(a).trim(), box: 0, due: 0 };
  }

  function review(card, gotIt, now = Date.now()) {
    const box = gotIt ? Math.min(card.box + 1, BOX_WAIT.length - 1) : 0;
    return { ...card, box, due: now + BOX_WAIT[box] };
  }

  // Most overdue card; if none is due, the one due soonest, so a wait always has a card.
  function nextCard(cards, now = Date.now(), skipId = null) {
    const pool = cards.filter(c => c.id !== skipId);
    if (!pool.length) return cards[0] || null;
    return pool.reduce((best, c) => (c.due < best.due ? c : best));
  }

  const dueCount = (cards, now = Date.now()) => cards.filter(c => c.due <= now).length;

  return { newCard, review, nextCard, dueCount, BOX_WAIT };
})();
if (typeof module !== 'undefined') module.exports = SRS;
