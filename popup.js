const $ = id => document.getElementById(id);
Themes.paintPage();

(async () => {
  const { decks, settings, stats, scores } = await Store.get('decks', 'settings', 'stats', 'scores');
  const today = new Date().toDateString();
  $('due').textContent = SRS.dueCount(Store.activeCards(decks));
  const done = stats.day === today ? stats.reviewedToday : 0;
  $('today').textContent = settings.dailyGoal ? `${done}/${settings.dailyGoal}` : done;
  const w = SRS.summarize(stats.history, 7);
  const mins = Math.round((stats.waitMs || 0) / 60000);
  $('week').textContent = [w.n ? `Last 7 days: ${w.n} cards, ${w.pct}% right.` : '', mins ? `${mins} min of AI wait time turned into study.` : ''].join(' ');
  if (settings.pausedUntil > Date.now()) $('week').textContent += ` Snoozed until ${new Date(settings.pausedUntil).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.`;
  const pro = await Store.isPro();
  $('streak').textContent = Store.shownStreak(stats, pro);
  $('proLine').textContent = pro ? 'Pro is on.' : 'Get all 18 leagues, AI cards and more:';
  $('proBtn').hidden = pro;
  $('proBtn').onclick = () => { chrome.runtime.openOptionsPage(); window.close(); };
  $('paused').checked = settings.paused;

  // Ask once for a store review, after 50 answered cards. Only in a copy installed from the store.
  const answered = Object.values(stats.history || {}).reduce((n, d) => n + (d.n || 0), 0);
  const { rateAsked } = await chrome.storage.local.get('rateAsked');
  if (answered >= 50 && !rateAsked && 'update_url' in chrome.runtime.getManifest()) {
    $('rate').hidden = false;
    const done = () => chrome.storage.local.set({ rateAsked: true }).then(() => { $('rate').hidden = true; });
    $('rateYes').onclick = e => { e.preventDefault(); chrome.tabs.create({ url: `https://chromewebstore.google.com/detail/${chrome.runtime.id}/reviews` }); done(); };
    $('rateNo').onclick = e => { e.preventDefault(); done(); };
  }

  const games = settings.showScores ? Scores.pickForTile(scores.games || [], settings, Date.now(), 5) : [];
  if (!games.length) $('games').innerHTML = '<div class="empty">No games right now. Pick teams in "Manage".</div>';
  for (const g of games) {
    const l = Scores.label(g, settings.fullNames);
    const row = document.createElement('div');
    row.className = 'game';
    row.innerHTML = '<span class="t"></span><span class="d"></span><b></b><span class="d"></span>';
    row.children[0].textContent = l.title;
    row.children[1].textContent = g.state === 'in' ? 'LIVE' : '';
    if (g.state === 'in') row.children[1].classList.add('live');
    const hide = settings.spoilerSafe && g.state !== 'pre';
    row.children[2].textContent = hide ? 'Score hidden (spoiler-safe)' : l.line;
    row.children[3].textContent = hide ? '' : l.detail;
    $('games').appendChild(row);
  }
  chrome.runtime.sendMessage({ type: 'refreshScores' }).catch(() => {});
})();

$('paused').onchange = async e => {
  const { settings } = await Store.get('settings');
  await Store.set({ settings: { ...settings, paused: e.target.checked, pausedUntil: 0 } });
};
$('studyBtn').onclick = () => chrome.runtime.sendMessage({ type: 'openStudy' });
$('manage').onclick = () => chrome.runtime.openOptionsPage();
