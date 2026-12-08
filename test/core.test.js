const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const SRS = require('../srs.js');
const Importers = require('../importers.js');
const Scores = require('../scores.js');
const fx = name => require(path.join(__dirname, 'fixtures', name));

test('srs: got it moves up a box, again resets', () => {
  const now = 1_000_000;
  let c = SRS.newCard('2+2', '4');
  c = SRS.review(c, true, now);
  assert.equal(c.box, 1);
  assert.equal(c.due, now + SRS.BOX_WAIT[1]);
  c = SRS.review(SRS.review(SRS.review(SRS.review(c, true, now), true, now), true, now), true, now);
  assert.equal(c.box, 4, 'caps at last box');
  c = SRS.review(c, false, now);
  assert.equal(c.box, 0);
});

test('srs: next card is most overdue, skips current, never null when cards exist', () => {
  const cards = [{ id: 'a', due: 50 }, { id: 'b', due: 10 }, { id: 'c', due: 999 }];
  assert.equal(SRS.nextCard(cards, 100).id, 'b');
  assert.equal(SRS.nextCard(cards, 100, 'b').id, 'a');
  assert.equal(SRS.nextCard([{ id: 'x', due: 5 }], 0, 'x').id, 'x');
  assert.equal(SRS.nextCard([], 0), null);
  assert.equal(SRS.dueCount(cards, 100), 2);
});

test('importers: quizlet tab export', () => {
  assert.deepEqual(Importers.parse('mitosis\tcell division\nATP\tenergy molecule\n'), [
    { q: 'mitosis', a: 'cell division' }, { q: 'ATP', a: 'energy molecule' }]);
});

test('importers: anki export with headers and html', () => {
  const t = '#separator:tab\n#html:true\n<b>Capital of France</b>\tParis&nbsp;\n';
  assert.deepEqual(Importers.parse(t), [{ q: 'Capital of France', a: 'Paris' }]);
});

test('importers: csv with quotes', () => {
  assert.deepEqual(Importers.parse('"Hello, world",greeting\nF=ma,"Newton\'s ""second"" law"'), [
    { q: 'Hello, world', a: 'greeting' }, { q: 'F=ma', a: 'Newton\'s "second" law' }]);
});

test('importers: Q/A blocks and dash lines', () => {
  assert.deepEqual(Importers.parse('Q: What is H2O?\nA: Water\n\nQ: Speed of light?\nA: 3e8 m/s'), [
    { q: 'What is H2O?', a: 'Water' }, { q: 'Speed of light?', a: '3e8 m/s' }]);
  assert.deepEqual(Importers.parse('photosynthesis - plants make sugar'), [{ q: 'photosynthesis', a: 'plants make sugar' }]);
  assert.deepEqual(Importers.parse('just some words'), []);
});

test('scores: nfl normalizes to home/away with scores', () => {
  const g = Scores.normalize('nfl', fx('football_nfl.json'));
  assert.ok(g.length > 0);
  for (const x of g) {
    assert.ok(['pre', 'in', 'post'].includes(x.state));
    assert.ok(x.home.abbr && x.away.abbr);
  }
});

test('scores: soccer and cricket normalize', () => {
  assert.ok(Scores.normalize('epl', fx('soccer_eng_1.json')).every(x => x.home.name && x.league === 'epl'));
  const c = Scores.normalize('cricket', fx('cricket.json'));
  assert.ok(c.length > 0 && c.every(x => x.league === 'cricket' && x.leagueName));
});

test('scores: f1 gives race name, session and top 3', () => {
  const [g] = Scores.normalize('f1', fx('racing_f1.json'));
  assert.match(g.name, /Grand Prix/);
  assert.equal(g.top.length, 3);
  assert.ok(g.session);
});

test('scores: following filters by league and team, live first', () => {
  const games = [
    { league: 'nfl', state: 'post', start: 1, home: { id: '1', name: 'A' }, away: { id: '2', name: 'B' } },
    { league: 'nfl', state: 'in', start: 2, home: { id: '26', name: 'Seattle Seahawks' }, away: { id: '6', name: 'Dallas' } },
    { league: 'nba', state: 'in', start: 2, home: { id: '9', name: 'X' }, away: { id: '8', name: 'Y' } },
    { league: 'cricket', state: 'pre', start: 3, home: { id: '5', name: 'India' }, away: { id: '7', name: 'Australia' } },
  ];
  const s = { leagues: ['nfl', 'cricket'], teams: { nfl: ['26'], cricket: ['india'] } };
  const picked = Scores.pickForTile(games, s, 10);
  assert.deepEqual(picked.map(g => g.league), ['nfl', 'cricket']);
  assert.equal(Scores.needsFastPoll(games, s, 10), true);
  assert.equal(Scores.needsFastPoll(games, { leagues: ['epl'] }, 10), false);
});

test('scores: one broken league does not break the others', async () => {
  const fake = async url => (url.includes('nfl') ? { ok: false, status: 500 } : { ok: true, json: async () => fx('racing_f1.json') });
  const r = await Scores.fetchAll({ leagues: ['f1', 'nfl'] }, fake);
  assert.equal(r.games.length, 1);
  assert.equal(r.errors.length, 1);
});

test('srs: typed answers match loosely', () => {
  assert.ok(SRS.matches('Mitochondria', 'mitochondria'));
  assert.ok(SRS.matches('the mitochondria!', 'Mitochondria'));
  assert.ok(SRS.matches('cafe', 'Café'));
  assert.ok(SRS.matches('cell division process', 'Cell division into two process'));
  assert.ok(!SRS.matches('', 'x'));
  assert.ok(!SRS.matches('ribosome', 'mitochondria'));
});

test('srs: summarize history over days', () => {
  const now = new Date(2026, 11, 7, 12).getTime();
  const h = { [SRS.dayKey(now)]: { n: 10, right: 8 }, [SRS.dayKey(now - 864e5)]: { n: 10, right: 6 }, '2020-01-01': { n: 99, right: 0 } };
  assert.deepEqual(SRS.summarize(h, 7, now), { n: 20, right: 14, pct: 70, active: 2 });
});

test('store: reverse decks flip display, backups are checked', () => {
  const Store = (global.SRS = SRS, require('../store.js'));
  const decks = [{ on: true, reverse: true, cards: [{ id: '1', q: 'Q', a: 'A' }] }, { on: false, cards: [{ id: '2', q: 'x', a: 'y' }] }];
  const [c] = Store.activeCards(decks, () => 0);
  assert.deepEqual(Store.face(c), { q: 'A', a: 'Q' });
  assert.equal(Store.activeCards(decks, () => 0.9)[0].flipped, undefined);
  assert.ok(Store.validBackup({ decks: [{ name: 'd', cards: [{ q: 'a', a: 'b' }] }] }));
  assert.ok(!Store.validBackup({ decks: [{ name: 'd', cards: [{ q: 1 }] }] }));
  assert.ok(!Store.validBackup(null));
});

test('scores: alerts for start, score and final only when on', () => {
  const t = (state, hs, as) => ({ league: 'nfl', leagueName: 'NFL', id: '9', state, start: 0, detail: 'Q1', home: { id: '26', abbr: 'SEA', name: 'Seattle', score: hs }, away: { id: '6', abbr: 'DAL', name: 'Dallas', score: as } });
  const s = { leagues: ['nfl', 'f1'], teams: {}, alerts: { on: true, starts: true, scores: true, finals: true } };
  assert.match(Scores.diff([t('pre', '0', '0')], [t('in', '0', '0')], s)[0].title, /started/);
  assert.match(Scores.diff([t('in', '0', '0')], [t('in', '7', '0')], s)[0].title, /score/);
  assert.match(Scores.diff([t('in', '7', '0')], [t('post', '7', '0')], s)[0].title, /final/);
  assert.equal(Scores.diff([t('pre', '0', '0')], [t('in', '0', '0')], { ...s, alerts: { on: false } }).length, 0);
  assert.equal(Scores.diff([], [t('in', '0', '0')], s).length, 0, 'no alert the first time');
  const f = (session, state) => ({ league: 'f1', id: '1', name: 'Abu Dhabi GP', session, state, detail: session, top: [], start: 0 });
  assert.match(Scores.diff([f('FP3', 'post')], [f('Qual', 'in')], s)[0].title, /started/);
});
