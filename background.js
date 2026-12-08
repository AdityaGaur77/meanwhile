importScripts('srs.js', 'store.js', 'scores.js');

const FAST = 1, SLOW = 30; // minutes between score checks

async function refreshScores(force = false) {
  const { settings, scores } = await Store.get('settings', 'scores');
  if (!settings.showScores || !settings.leagues.length) return;
  if (!force && Date.now() - scores.updated < 55 * 1000) return;
  const fresh = await Scores.fetchAll(settings);
  await Store.set({ scores: fresh });
  const period = Scores.needsFastPoll(fresh.games, settings) ? FAST : SLOW;
  const alarm = await chrome.alarms.get('scores');
  if (!alarm || alarm.periodInMinutes !== period) chrome.alarms.create('scores', { periodInMinutes: period });
}

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  await Store.init();
  chrome.alarms.create('scores', { periodInMinutes: SLOW });
  refreshScores(true);
  if (reason === 'install') chrome.runtime.openOptionsPage();
});

chrome.alarms.onAlarm.addListener(a => { if (a.name === 'scores') refreshScores(); });

chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== 'local' || !ch.settings) return;
  const o = ch.settings.oldValue || {}, n = ch.settings.newValue || {};
  if (JSON.stringify([o.leagues, o.teams, o.showScores]) !== JSON.stringify([n.leagues, n.teams, n.showScores])) refreshScores(true);
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'refreshScores') refreshScores();
  if (msg.type === 'makeCards' && typeof msg.text === 'string') {
    Store.set({ pendingText: msg.text.slice(0, 12000) }).then(() => chrome.runtime.openOptionsPage());
  }
});
