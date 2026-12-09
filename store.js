// Storage shape and helpers. Everything lives in chrome.storage.local.
const Store = (() => {
  const FREE = { decks: 3, extraLeagues: 1 }; // free: F1 + one more league

  const starter = () => [
    ['How do I add my own cards?', 'Click the Wait Cards icon, then "Manage cards and teams". Type cards in, import them from Quizlet or Anki, or have AI make them.'],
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
      pausedUntil: 0, // snooze
      remind: { on: false, hour: 16 },
      // more ways to set it up
      showCards: true, // false = scores only
      maxGames: 3, gameFilter: 'all', fullNames: false, scoresBelow: false,
      size: 'm', delay: 0, hideAfter: 4,
      customColors: { bg: '#1b1f3b', accent: '#ff8a3d' }, // used by the "My colors" theme (Pro)
    },
    stats: { day: '', reviewedToday: 0, streak: 0, best: 0, waitMs: 0, history: {}, freezeAt: 0 },
    scores: { updated: 0, games: [], errors: [] },
    pro: { paid: false, trialEnds: 0, checked: 0 }, // written by background.js from ExtensionPay
  });

  async function get(...keys) {
    const d = DEFAULTS();
    const got = await chrome.storage.local.get(keys.length ? keys : null);
    const out = {};
    for (const k of (keys.length ? keys : Object.keys(d))) out[k] = got[k] ?? d[k];
    if (out.settings) out.settings = { ...d.settings, ...out.settings, alerts: { ...d.settings.alerts, ...out.settings.alerts }, remind: { ...d.settings.remind, ...out.settings.remind } };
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
  // A deck with a test in the next 7 days: its not-yet-learned cards count as due now (cram).
  const WEEK = 7 * 864e5;
  const examSoon = (d, now) => { const t = Date.parse(d.examDate || ''); return t && t + 864e5 > now && t - now < WEEK; };
  const activeCards = (decks, rnd = Math.random, now = Date.now()) => decks.filter(d => d.on !== false)
    .flatMap(d => d.cards.map(c => {
      let x = d.reverse && rnd() < 0.5 ? { ...c, flipped: true } : c;
      if (examSoon(d, now) && x.box < 3 && x.due > now) x = { ...x, due: now - 1 };
      return x;
    }));
  const isPaused = (st, now = Date.now()) => !!st.paused || (st.pausedUntil || 0) > now;
  const isHard = c => (c.lapses || 0) >= 3;
  const face = c => (c.flipped ? { q: c.a, a: c.q } : { q: c.q, a: c.a });

  // Backup restore: accept only the shape we write.
  function validBackup(b) {
    return b && Array.isArray(b.decks) && b.decks.every(d => d && typeof d.name === 'string' && Array.isArray(d.cards)
      && d.cards.every(c => c && typeof c.q === 'string' && typeof c.a === 'string'));
  }

  // One write at a time in this page, so a fast double click cannot lose a review.
  let queue = Promise.resolve();
  const serial = fn => (queue = queue.then(fn, fn));

  const saveReview = (card, gotIt) => serial(async () => {
    const { decks, stats } = await get('decks', 'stats');
    // Review the stored copy, not the shown one: it may be newer (edited, or reviewed in another tab).
    const stored = decks.flatMap(d => d.cards).find(c => c.id === card.id);
    if (!stored) return null; // card was deleted meanwhile
    const next = SRS.review(stored, gotIt);
    for (const d of decks) d.cards = d.cards.map(c => (c.id === card.id ? next : c));
    const today = new Date().toDateString();
    if (stats.day !== today) {
      const s = nextStreak(stats, await isPro());
      stats.streak = s.streak; stats.freezeAt = s.freezeAt;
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
  });

  // Seconds of AI wait time (the marketing number: "you studied 23 minutes while waiting").
  const addWait = ms => serial(async () => {
    if (!(ms > 0 && ms < 10 * 60 * 1000)) return; // ignore junk and stuck tabs
    const { stats } = await get('stats');
    await set({ stats: { ...stats, waitMs: (stats.waitMs || 0) + ms } });
  });

  // Keep only clean numbers from a backup's stats.
  function cleanStats(s) {
    const d = DEFAULTS().stats, num = v => (Number.isFinite(+v) && +v >= 0 ? +v : 0);
    if (!s || typeof s !== 'object') return d;
    const history = {};
    for (const [k, v] of Object.entries(s.history || {})) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v) history[k] = { n: num(v.n), right: Math.min(num(v.right), num(v.n)) };
    return { day: typeof s.day === 'string' ? s.day : '', reviewedToday: num(s.reviewedToday), streak: num(s.streak), best: num(s.best), waitMs: num(s.waitMs), history, freezeAt: num(s.freezeAt) };
  }

  // Days between two dates' calendar days (not 24-hour blocks, so daylight saving cannot break it).
  const daysBetween = (a, b) => Math.round((Date.parse(new Date(b).toDateString()) - Date.parse(new Date(a).toDateString())) / 864e5);

  // Streak after a first review today. Pro: one missed day a week is forgiven (a "streak freeze").
  function nextStreak(stats, pro, now = Date.now()) {
    const gap = stats.day ? daysBetween(stats.day, now) : 99;
    const freezeReady = pro && !(stats.freezeAt && daysBetween(stats.freezeAt, now) < 7);
    if (gap <= 1) return { streak: gap === 1 ? stats.streak + 1 : stats.streak, freezeAt: stats.freezeAt || 0 };
    if (gap === 2 && freezeReady) return { streak: stats.streak + 1, freezeAt: now };
    return { streak: 1, freezeAt: stats.freezeAt || 0 };
  }
  // The streak to show now: 0 if it is already broken (and a freeze cannot save it).
  const shownStreak = (stats, pro, now = Date.now()) => {
    const gap = stats.day ? daysBetween(stats.day, now) : 99;
    return gap <= 1 || (gap === 2 && nextStreak(stats, pro, now).freezeAt === now) ? stats.streak : 0;
  };

  // Pro = paid, or inside the 7-day free trial. background.js keeps this up to date from ExtensionPay.
  // shortcut: the flag is in local storage, so someone handy with DevTools can fake it; fine for a $3 add-on.
  const TRIAL_DAYS = 7;
  const proActive = (p, now = Date.now()) => !!p && (p.paid === true || (p.trialEnds || 0) > now);
  const isPro = async () => proActive((await get('pro')).pro);
  // Free keeps F1 plus one other league; after a trial ends the extra leagues stop updating (they stay picked).
  const allowedLeagues = (leagues, pro) => pro ? leagues : leagues.filter(k => k === 'f1' || leagues.filter(x => x !== 'f1').indexOf(k) < FREE.extraLeagues);

  return { FREE, DEFAULTS, get, set, init, activeCards, examSoon, isHard, isPaused, face, validBackup, cleanStats, saveReview, addWait, isPro, proActive, TRIAL_DAYS, nextStreak, shownStreak, allowedLeagues };
})();
if (typeof module !== 'undefined') module.exports = Store;
