importScripts('srs.js', 'store.js', 'scores.js');

const FAST = 1, SLOW = 30; // minutes between score checks

async function refreshScores(force = false) {
  const { settings, scores, pro } = await Store.get('settings', 'scores', 'pro');
  if (!settings.showScores || !settings.leagues.length) return;
  if (!force && Date.now() - scores.updated < 55 * 1000) return;
  const fresh = await Scores.fetchAll(settings);
  await Store.set({ scores: fresh });
  if (pro) for (const a of Scores.diff(scores.games, fresh.games, settings)) {
    chrome.notifications.create(`wc-${a.id}-${Date.now()}`, { type: 'basic', iconUrl: 'icons/icon128.png', title: a.title, message: a.message, silent: false });
  }
  const period = Scores.needsFastPoll(fresh.games, settings) ? FAST : SLOW;
  const alarm = await chrome.alarms.get('scores');
  if (!alarm || alarm.periodInMinutes !== period) chrome.alarms.create('scores', { periodInMinutes: period });
}

// Due-card count on the toolbar icon.
async function updateBadge() {
  const { decks, settings } = await Store.get('decks', 'settings');
  const n = SRS.dueCount(Store.activeCards(decks));
  chrome.action.setBadgeBackgroundColor({ color: '#2f6fed' });
  chrome.action.setBadgeText({ text: settings.paused ? 'off' : n ? String(Math.min(n, 999)) : '' });
}

async function togglePause() {
  const { settings } = await Store.get('settings');
  await Store.set({ settings: { ...settings, paused: !settings.paused } });
}

const openStudy = () => chrome.tabs.create({ url: chrome.runtime.getURL('study.html') });

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  await Store.init();
  chrome.alarms.create('scores', { periodInMinutes: SLOW });
  chrome.alarms.create('badge', { periodInMinutes: 10 });
  chrome.contextMenus.create({ id: 'add-selection', title: 'Make Wait Cards from "%s"', contexts: ['selection'] });
  refreshScores(true); updateBadge();
  if (reason === 'install') chrome.runtime.openOptionsPage();
});
chrome.runtime.onStartup.addListener(updateBadge);

chrome.alarms.onAlarm.addListener(a => {
  if (a.name === 'scores') refreshScores();
  if (a.name === 'badge') updateBadge();
});

chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== 'local') return;
  if (ch.decks || ch.settings) updateBadge();
  if (!ch.settings) return;
  const o = ch.settings.oldValue || {}, n = ch.settings.newValue || {};
  if (JSON.stringify([o.leagues, o.teams, o.showScores]) !== JSON.stringify([n.leagues, n.teams, n.showScores])) refreshScores(true);
});

const sendToMaker = text => Store.set({ pendingText: String(text).slice(0, 12000) }).then(() => chrome.runtime.openOptionsPage());

chrome.contextMenus.onClicked.addListener(info => { if (info.menuItemId === 'add-selection' && info.selectionText) sendToMaker(info.selectionText); });

chrome.commands.onCommand.addListener(cmd => {
  if (cmd === 'toggle-pause') togglePause();
  if (cmd === 'open-study') openStudy();
});

chrome.runtime.onMessage.addListener(msg => {
  if (msg.type === 'refreshScores') refreshScores();
  if (msg.type === 'makeCards' && typeof msg.text === 'string') sendToMaker(msg.text);
  if (msg.type === 'openStudy') openStudy();
});
