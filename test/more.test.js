const test = require('node:test');
const assert = require('node:assert');
global.SRS = require('../srs.js');
const Importers = require('../importers.js');
const Share = require('../share.js');
const LIBRARY = require('../library.js');

// In-memory chrome.storage so Store can run in Node.
const mem = {};
global.chrome = { storage: { local: {
  get: async keys => { const o = {}; for (const k of (keys || Object.keys(mem))) if (k in mem) o[k] = structuredClone(mem[k]); return o; },
  set: async obj => { for (const k in obj) mem[k] = structuredClone(obj[k]); },
} } };
const Store = require('../store.js');

test('importers: cloze lines make one card per blank', () => {
  assert.deepEqual(Importers.parse('The {{mitochondria}} makes {{c2::ATP}}.'), [
    { q: 'The _____ makes ATP.', a: 'mitochondria' }, { q: 'The mitochondria makes _____.', a: 'ATP' }]);
});

test('importers: "#" in a card is kept, Anki headers are not, mixed formats keep all', () => {
  assert.deepEqual(Importers.parse('#1 hit\tSong A'), [{ q: '#1 hit', a: 'Song A' }]);
  assert.deepEqual(Importers.parse('#separator:tab\nQ: x\nA: y\nmitosis\tcell division').length, 2);
  assert.deepEqual(Importers.parse('front\tback\ttag1 tag2'), [{ q: 'front', a: 'back' }], 'extra Anki columns ignored');
});

test('srs: forgetting a learned card counts a lapse', () => {
  let c = SRS.newCard('a', 'b');
  c = SRS.review(c, false); assert.equal(c.lapses, 0, 'never learned: not a lapse');
  c = SRS.review(c, true); c = SRS.review(c, false); assert.equal(c.lapses, 1);
  c.lapses = 3; assert.ok(Store.isHard(c));
});

test('store: test date within a week makes unlearned cards due', () => {
  const now = Date.parse('2026-12-07T12:00:00');
  const later = now + 5 * 864e5;
  const deck = (examDate) => [{ on: true, examDate, cards: [{ id: '1', q: 'q', a: 'a', box: 1, due: later }, { id: '2', q: 'q', a: 'a', box: 4, due: later }] }];
  const soon = Store.activeCards(deck('2026-12-10'), () => 1, now);
  assert.ok(soon[0].due <= now && soon[1].due === later, 'only box < 3 is pulled forward');
  assert.equal(Store.activeCards(deck('2027-01-30'), () => 1, now)[0].due, later, 'far test: no change');
  assert.equal(Store.activeCards(deck('2026-12-01'), () => 1, now)[0].due, later, 'past test: no change');
});

test('store: review uses the stored card, ignores deleted ones, and two at once both count', async () => {
  mem.decks = [{ id: 'd', on: true, cards: [{ id: 'c1', q: 'NEW TEXT', a: 'a', box: 2, due: 0 }, { id: 'c2', q: 'q', a: 'a', box: 0, due: 0 }] }];
  mem.stats = { day: '', reviewedToday: 0, streak: 0, history: {} };
  const stale = { id: 'c1', q: 'old text', a: 'a', box: 0, due: 0, flipped: true };
  const [r1, r2] = await Promise.all([Store.saveReview(stale, true), Store.saveReview({ id: 'c2', box: 0 }, true)]);
  assert.equal(r1.box, 3, 'built on stored box 2, not the stale 0');
  assert.equal(r1.q, 'NEW TEXT');
  assert.equal(r1.flipped, undefined);
  assert.equal(r2.box, 1);
  assert.equal(mem.stats.reviewedToday, 2, 'no lost write');
  assert.equal(await Store.saveReview({ id: 'gone' }, true), null);
});

test('store: wait time adds up and ignores junk', async () => {
  mem.stats = { waitMs: 1000 };
  await Store.addWait(5000); await Store.addWait(-5); await Store.addWait(99 * 60 * 1000);
  assert.equal(mem.stats.waitMs, 6000);
});

test('store: snooze and pause', () => {
  assert.ok(Store.isPaused({ paused: true }));
  assert.ok(Store.isPaused({ pausedUntil: Date.now() + 1000 }));
  assert.ok(!Store.isPaused({ pausedUntil: Date.now() - 1000 }));
});

test('store: backup stats are cleaned', () => {
  const s = Store.cleanStats({ streak: '5', best: -3, history: { '2026-12-01': { n: 4, right: 9 }, 'bad': { n: 1 } }, evil: 'x' });
  assert.equal(s.streak, 5); assert.equal(s.best, 0);
  assert.deepEqual(s.history, { '2026-12-01': { n: 4, right: 4 } });
  assert.equal(s.evil, undefined);
});

test('share: code round-trips, and junk is refused', async () => {
  const code = await Share.encode({ name: 'Bio', cards: [{ q: 'ATP?', a: 'energy' }, { q: 'Café', a: 'ü ✓' }] });
  assert.ok(Share.isCode(code));
  assert.deepEqual(await Share.decode(code), { name: 'Bio', cards: [{ q: 'ATP?', a: 'energy' }, { q: 'Café', a: 'ü ✓' }] });
  await assert.rejects(Share.decode('hello'));
  await assert.rejects(Share.decode('WC1:notgzip'));
});

test('library: decks are well formed', () => {
  const ids = new Set();
  for (const d of LIBRARY) {
    assert.ok(!ids.has(d.id)); ids.add(d.id);
    assert.ok(d.cards.length >= 10);
    for (const [q, a] of d.cards) assert.ok(q && a);
  }
});

test('share code that unzips too big is refused', async () => {
  const zlib = require('node:zlib');
  const bomb = 'WC1:' + zlib.gzipSync(Buffer.alloc(30_000_000, 32)).toString('base64url');
  await assert.rejects(Share.decode(bomb), /too big/);
});

test('more leagues, game filter, max games, full names', () => {
  const Scores = require('../scores.js');
  for (const k of ['indycar', 'mlb', 'nhl', 'wnba', 'laliga', 'ncaaf']) assert.ok(Scores.LEAGUES[k]?.sport, k);
  const race = Scores.normalize('indycar', { events: [{ id: '1', name: 'Monterey', competitions: [{ status: { type: { state: 'post' } }, competitors: [{ order: 1, athlete: { shortName: 'S. McLaughlin' } }] }] }] });
  assert.strictEqual(race[0].league, 'indycar'); assert.strictEqual(race[0].leagueName, 'IndyCar');
  const t = (id, state, start) => ({ league: 'nhl', leagueName: 'NHL', id, state, start, detail: '', home: { id: '1', abbr: 'BOS', name: 'Boston Bruins', score: '2' }, away: { id: '2', abbr: 'NYR', name: 'New York Rangers', score: '1' } });
  const now = Date.now(), games = [t('a', 'in', now), t('b', 'pre', now + 1e6), t('c', 'post', now - 1e6), t('d', 'pre', now + 2e6)];
  const base = { leagues: ['nhl'], teams: {} };
  assert.deepStrictEqual(Scores.pickForTile(games, base, now).map(g => g.id), ['a', 'b', 'd']);
  assert.deepStrictEqual(Scores.pickForTile(games, { ...base, maxGames: 5 }, now).map(g => g.id), ['a', 'b', 'd', 'c']);
  assert.deepStrictEqual(Scores.pickForTile(games, { ...base, gameFilter: 'live' }, now).map(g => g.id), ['a']);
  assert.deepStrictEqual(Scores.pickForTile(games, { ...base, gameFilter: 'noFinals', maxGames: 5 }, now).map(g => g.id), ['a', 'b', 'd']);
  assert.match(Scores.label(games[0], true).line, /New York Rangers 1 {2}@ {2}Boston Bruins 2/);
  assert.match(Scores.label(games[0]).line, /NYR 1/);
});

test('Pro: paid or in trial, league limit, streak freeze', () => {
  const Store = require('../store.js');
  const now = Date.parse('2026-12-08T12:00:00');
  assert.strictEqual(Store.proActive({ paid: true }, now), true);
  assert.strictEqual(Store.proActive({ paid: false, trialEnds: now + 1 }, now), true);
  assert.strictEqual(Store.proActive({ paid: false, trialEnds: now - 1 }, now), false);
  assert.strictEqual(Store.proActive(false, now), false);
  assert.deepStrictEqual(Store.allowedLeagues(['nba', 'f1', 'nfl', 'mlb'], false), ['nba', 'f1']);
  assert.deepStrictEqual(Store.allowedLeagues(['nba', 'f1', 'nfl'], true), ['nba', 'f1', 'nfl']);
  const day = d => new Date(Date.parse(`2026-12-0${d}T09:00:00`)).toDateString();
  const st = { day: day(6), streak: 5, freezeAt: 0 }; // missed Dec 7
  assert.deepStrictEqual(Store.nextStreak(st, false, now), { streak: 1, freezeAt: 0 });
  assert.deepStrictEqual(Store.nextStreak(st, true, now), { streak: 6, freezeAt: now });
  assert.strictEqual(Store.nextStreak({ ...st, freezeAt: now - 3 * 864e5 }, true, now).streak, 1); // freeze used this week
  assert.strictEqual(Store.nextStreak({ day: day(7), streak: 5 }, false, now).streak, 6);
  assert.strictEqual(Store.nextStreak({ day: day(8), streak: 5 }, false, now).streak, 5);
  assert.strictEqual(Store.shownStreak(st, false, now), 0);
  assert.strictEqual(Store.shownStreak(st, true, now), 5);
});
