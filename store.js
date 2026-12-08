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
      typeAnswer: false, dailyGoal: 20, theme: 'auto', corner: 'br', spoilerSafe: false,
      alerts: { on: false, starts: true, scores: true, finals: true },
      sites: {}, // site id -> false to turn a site off
    },
    stats: { day: '', reviewedToday: 0, streak: 0, best: 0, history: {} },
    scores: { updated: 0, games: [], errors: [] },
    pro: false,
  });

  async function get(...keys) {
    const d = DEFAULTS();
    const got = await chrome.storage.local.get(keys.length ? keys : null);
    const out = {};
    for (const k of (keys.length ? keys : Object.keys(d))) out[k] = got[k] ?? d[k];
    if (out.settings) out.settings = { ...d.settings, ...out.settings, alerts: { ...d.settings.alerts, ...out.settings.alerts } };
    if (out.stats) out.stats = { ...d.stats, ...out.stats };
    return out;
  }
  const set = obj => chrome.storage.local.set(obj);

  async function init() {
    const have = await chrome.storage.local.get(null);
    const d = DEFAULTS(), missing = {};
    for (const k of Object.keys(d)) if (have[k] === undefined) missing[k] = d[k];
    if (Object.keys(missing).length) await set(missing);
  }

  // Cards from decks that are on. Reverse decks show the answer side first, half the time.
  const activeCards = (decks, rnd = Math.random) => decks.filter(d => d.on !== false)
    .flatMap(d => d.cards.map(c => (d.reverse && rnd() < 0.5 ? { ...c, flipped: true } : c)));
  const face = c => (c.flipped ? { q: c.a, a: c.q } : { q: c.q, a: c.a });

  // Backup restore: accept only the shape we write.
  function validBackup(b) {
    return b && Array.isArray(b.decks) && b.decks.every(d => d && typeof d.name === 'string' && Array.isArray(d.cards)
      && d.cards.every(c => c && typeof c.q === 'string' && typeof c.a === 'string'));
  }

  async function saveReview(card, gotIt) {
    const { decks, stats } = await get('decks', 'stats');
    const { flipped, ...base } = card; // "flipped" is display-only, never saved
    const next = SRS.review(base, gotIt);
    for (const d of decks) d.cards = d.cards.map(c => (c.id === card.id ? next : c));
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 864e5).toDateString();
    if (stats.day !== today) {
      stats.streak = stats.day === yesterday ? stats.streak + 1 : 1;
      stats.day = today; stats.reviewedToday = 0;
    }
    stats.reviewedToday++;
    stats.best = Math.max(stats.best || 0, stats.streak);
    const key = SRS.dayKey(), hist = stats.history || {};
    hist[key] = { n: (hist[key]?.n || 0) + 1, right: (hist[key]?.right || 0) + (gotIt ? 1 : 0) };
    for (const k of Object.keys(hist).sort().slice(0, -90)) delete hist[k]; // keep 90 days
    stats.history = hist;
    await set({ decks, stats });
    return next;
  }

  // shortcut: Pro is a stored flag. Swap for ExtensionPay's user.paid check before store release.
  const isPro = async () => (await get('pro')).pro === true;

  return { FREE, DEFAULTS, get, set, init, activeCards, face, validBackup, saveReview, isPro };
})();
if (typeof module !== 'undefined') module.exports = Store;
