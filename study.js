// Study page: go through due cards without waiting for an AI.
const $ = id => document.getElementById(id);
Themes.paintPage();
let decks, settings, queue = [], current = null, done = 0, right = 0;

function build() {
  const pick = $('deck').value;
  const pool = pick === 'all' ? Store.activeCards(decks) : Store.activeCards(decks.filter(d => d.id === pick).map(d => ({ ...d, on: true })));
  const now = Date.now();
  queue = pool.filter(c => c.due <= now).sort((a, b) => a.due - b.due);
  if (!queue.length) queue = pool.slice().sort((a, b) => a.due - b.due).slice(0, 10); // nothing due: practice the next 10
  done = 0; right = 0;
  next();
}

function next() {
  current = queue.shift() || null;
  $('study').hidden = !current;
  $('done').hidden = !!current;
  if (!current) {
    $('doneTitle').textContent = done ? `${right}/${done} right` : 'No cards yet';
    $('doneText').textContent = done ? 'All done for now. New cards come due over the next days.' : 'Add cards on the settings page.';
    $('left').textContent = '';
    return;
  }
  const f = Store.face(current);
  $('q').textContent = f.q; $('a').textContent = f.a;
  $('a').hidden = true; $('grade').hidden = true; $('typed').hidden = true;
  $('type').hidden = !settings.typeAnswer; $('answer').value = '';
  $('left').textContent = `${queue.length + 1} left`;
  (settings.typeAnswer ? $('answer') : $('card')).focus();
}

function flip() {
  if (!current || !$('a').hidden) return;
  $('a').hidden = false; $('grade').hidden = false; $('type').hidden = true;
  $('got').focus();
}

let grading = false;
async function grade(gotIt) {
  if (!current || $('a').hidden || grading) return;
  grading = true; // a double key press must not count twice
  try { await Store.saveReview(current, gotIt); } finally { grading = false; }
  done++; if (gotIt) right++;
  if (!gotIt) queue.push({ ...current }); // see it again this session
  next();
}

function speak() {
  if (!current || !('speechSynthesis' in window)) return;
  const f = Store.face(current);
  speechSynthesis.cancel();
  speechSynthesis.speak(new SpeechSynthesisUtterance($('a').hidden ? f.q : `${f.q}. ${f.a}`));
}
$('speak').onclick = speak;
$('card').onclick = flip;
$('type').onsubmit = e => {
  e.preventDefault();
  const t = $('answer').value;
  if (t.trim()) {
    const ok = SRS.matches(t, Store.face(current).a);
    $('typed').hidden = false; $('typed').className = 'typed ' + (ok ? 'ok' : 'no');
    $('typed').textContent = (ok ? 'Right: ' : 'You typed: ') + t;
  }
  flip();
};
$('again').onclick = () => grade(false);
$('got').onclick = () => grade(true);
document.addEventListener('keydown', e => {
  if (e.target === $('answer')) return;
  if (e.key === ' ') { e.preventDefault(); flip(); }
  if (e.key === '1') grade(false);
  if (e.key === '2') grade(true);
  if (e.key === 'r' || e.key === 'R') speak();
});
$('deck').onchange = build;

(async () => {
  ({ decks, settings } = await Store.get('decks', 'settings'));
  $('deck').replaceChildren(new Option('All decks', 'all'), ...decks.map(d => new Option(d.name, d.id)));
  build();
})();
