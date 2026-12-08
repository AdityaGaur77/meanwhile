const $ = id => document.getElementById(id);

(async () => {
  const { decks, settings, stats, scores } = await Store.get('decks', 'settings', 'stats', 'scores');
  const today = new Date().toDateString(), yesterday = new Date(Date.now() - 864e5).toDateString();
  $('due').textContent = SRS.dueCount(Store.activeCards(decks));
  $('today').textContent = stats.day === today ? stats.reviewedToday : 0;
  $('streak').textContent = stats.day === today || stats.day === yesterday ? stats.streak : 0;
  $('paused').checked = settings.paused;

  const games = settings.showScores ? Scores.pickForTile(scores.games || [], settings, Date.now(), 5) : [];
  if (!games.length) $('games').innerHTML = '<div class="empty">No games right now. Pick teams in "Manage".</div>';
  for (const g of games) {
    const l = Scores.label(g);
    const row = document.createElement('div');
    row.className = 'game';
    row.innerHTML = '<span class="t"></span><span class="d"></span><b></b><span class="d"></span>';
    row.children[0].textContent = l.title;
    row.children[1].textContent = g.state === 'in' ? 'LIVE' : '';
    if (g.state === 'in') row.children[1].classList.add('live');
    row.children[2].textContent = l.line;
    row.children[3].textContent = l.detail;
    $('games').appendChild(row);
  }
  chrome.runtime.sendMessage({ type: 'refreshScores' }).catch(() => {});
})();

$('paused').onchange = async e => {
  const { settings } = await Store.get('settings');
  await Store.set({ settings: { ...settings, paused: e.target.checked } });
};
$('manage').onclick = () => chrome.runtime.openOptionsPage();
