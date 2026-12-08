// Storage shape and helpers. Everything lives in chrome.storage.local.
const Store = (() => {
  const FREE = { decks: 3, extraLeagues: 1 }; // free: F1 + one more league

  const starter = () => [
    ['How do I add my own cards?', 'Click the Wait Cards icon, then "Manage cards". You can type, import from Quizlet/Anki, or let AI make them.'],
    ['When does a Wait Card show up?', 'While ChatGPT, Claude or Gemini is writing an answer.'],
    ['What does "Again" do?', 'The card comes back in 10 minutes. "Got it" pushes it to 1, 3, 7, then 21 days.'],
    ['Powerhouse of the cell?', 'Mitochondria'],
  ].map(([q, a]) => SRS.newCard(q, a));

  const DEFAULTS = () => ({
    decks: [{ id: 'starter', name: 'Starter deck', on: true, cards: starter() }],
    settings: {
      paused: false, stay: false, showScores: true,
      leagues: ['f1'], teams: {},
      provider: 'copy', keys: {}, models: {},
    },
    stats: { day: '', reviewedToday: 0, streak: 0 },
    scores: { updated: 0, games: [], errors: [] },
    pro: false,
  });

  async function get(...keys) {
    const d = DEFAULTS();
    const got = await chrome.storage.local.get(keys.length ? keys : null);
    const out = {};
    for (const k of (keys.length ? keys : Object.keys(d))) out[k] = got[k] ?? d[k];
    if (out.settings) out.settings = { ...d.settings, ...out.settings };
    return out;
  }
  const set = obj => chrome.storage.local.set(obj);

  async function init() {
    const have = await chrome.storage.local.get(null);
    const d = DEFAULTS(), missing = {};
    for (const k of Object.keys(d)) if (have[k] === undefined) missing[k] = d[k];
    if (Object.keys(missing).length) await set(missing);
  }

  const activeCards = decks => decks.filter(d => d.on !== false).flatMap(d => d.cards);

  async function saveReview(card, gotIt) {
    const { decks, stats } = await get('decks', 'stats');
    const next = SRS.review(card, gotIt);
    for (const d of decks) d.cards = d.cards.map(c => (c.id === card.id ? next : c));
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 864e5).toDateString();
    if (stats.day !== today) {
      stats.streak = stats.day === yesterday ? stats.streak + 1 : 1;
      stats.day = today; stats.reviewedToday = 0;
    }
    stats.reviewedToday++;
    await set({ decks, stats });
    return next;
  }

  // shortcut: Pro is a stored flag. Swap for ExtensionPay's user.paid check before store release.
  const isPro = async () => (await get('pro')).pro === true;

  return { FREE, DEFAULTS, get, set, init, activeCards, saveReview, isPro };
})();
if (typeof module !== 'undefined') module.exports = Store;
