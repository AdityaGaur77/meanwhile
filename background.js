importScripts('srs.js', 'store.js', 'scores.js', 'ExtPay.js');

// Payments: ExtensionPay (Stripe). This id must match the extension registered at extensionpay.com.
const EXTPAY_ID = 'wait-cards';
ExtPay(EXTPAY_ID).startBackground();
const pay = () => ExtPay(EXTPAY_ID); // a fresh handle inside callbacks, as ExtPay's docs say for service workers

// Copy "paid / trial" from ExtensionPay into storage, where every page reads it.
// If the check fails (offline), the last known answer stays, so paid users keep Pro.
async function syncPro() {
  try {
    const u = await pay().getUser();
    const trialEnds = u.trialStartedAt ? new Date(u.trialStartedAt).getTime() + Store.TRIAL_DAYS * 864e5 : 0;
    await Store.set({ pro: { paid: !!u.paid, trialEnds, plan: u.plan?.interval || '', cancelAt: u.subscriptionCancelAt ? new Date(u.subscriptionCancelAt).getTime() : 0, checked: Date.now() } });
  } catch { /* keep the last answer */ }
}
pay().onPaid.addListener(syncPro);
pay().onTrialStarted.addListener(syncPro);

const FAST = 1, SLOW = 15; // minutes between score checks
const links = new Map(); // notification id -> page to open on click

let inFlight = null; // one refresh at a time, or two could both send the same alert
function refreshScores(force = false) {
  return (inFlight ||= doRefresh(force).finally(() => { inFlight = null; }));
}
async function doRefresh(force) {
  const { settings, scores } = await Store.get('settings', 'scores');
  const pro = await Store.isPro();
  if (!settings.showScores || !settings.leagues.length) return;
  if (!force && Date.now() - scores.updated < 55 * 1000) return;
  const fresh = await Scores.fetchAll({ ...settings, leagues: Store.allowedLeagues(settings.leagues, pro) });
  // A league that failed this time keeps its last games instead of vanishing.
  const failed = new Set(fresh.errors.map(e => e.split(':')[0]));
  fresh.games.push(...(scores.games || []).filter(g => failed.has(g.league)));
  await Store.set({ scores: fresh });
  if (pro) for (const a of Scores.diff(scores.games, fresh.games, settings)) {
    const id = `wc-${a.id}-${Date.now()}`;
    if (a.link) links.set(id, a.link);
    chrome.notifications.create(id, { type: 'basic', iconUrl: 'icons/icon128.png', title: a.title, message: a.message });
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
  chrome.action.setBadgeText({ text: Store.isPaused(settings) ? 'off' : n ? String(Math.min(n, 999)) : '' });
}

// Daily "cards are due" reminder at the hour the user picked.
async function scheduleReminder() {
  const { settings } = await Store.get('settings');
  await chrome.alarms.clear('remind');
  if (!settings.remind?.on) return;
  const t = new Date(); t.setHours(settings.remind.hour, 0, 0, 0);
  if (t.getTime() <= Date.now()) t.setDate(t.getDate() + 1);
  chrome.alarms.create('remind', { when: t.getTime(), periodInMinutes: 24 * 60 });
}
async function remind() {
  const { decks, stats, settings } = await Store.get('decks', 'stats', 'settings');
  const n = SRS.dueCount(Store.activeCards(decks));
  const doneToday = stats.day === new Date().toDateString() ? stats.reviewedToday : 0;
  if (!n || (settings.dailyGoal && doneToday >= settings.dailyGoal)) return;
  chrome.notifications.create('wc-remind', { type: 'basic', iconUrl: 'icons/icon128.png',
    title: `${n} card${n === 1 ? '' : 's'} due`, message: `About ${Math.max(1, Math.round(n * 8 / 60))} min. Click to study now.` });
}

async function togglePause() {
  const { settings } = await Store.get('settings');
  await Store.set({ settings: { ...settings, paused: !settings.paused } });
}

const openStudy = () => chrome.tabs.create({ url: chrome.runtime.getURL('study.html') });

// After uninstall, Chrome opens a short page that asks why (and links to the bug tracker).
chrome.runtime.setUninstallURL('https://adityagaur77.github.io/wait-cards/bye.html');

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  await Store.init();
  chrome.alarms.create('scores', { periodInMinutes: SLOW });
  chrome.alarms.create('badge', { periodInMinutes: 10 });
  chrome.alarms.create('pro', { periodInMinutes: 360 });
  syncPro();
  chrome.contextMenus.removeAll(() => chrome.contextMenus.create({ id: 'add-selection', title: 'Make Wait Cards from "%s"', contexts: ['selection'] }));
  refreshScores(true); updateBadge(); scheduleReminder();
  if (reason === 'install') chrome.runtime.openOptionsPage();
});
chrome.runtime.onStartup.addListener(() => { updateBadge(); syncPro(); });

chrome.alarms.onAlarm.addListener(a => {
  if (a.name === 'scores') refreshScores();
  if (a.name === 'badge') updateBadge();
  if (a.name === 'remind') remind();
  if (a.name === 'pro') syncPro();
});

chrome.notifications.onClicked.addListener(id => {
  if (id === 'wc-remind') openStudy();
  else if (links.has(id)) chrome.tabs.create({ url: links.get(id) });
  chrome.notifications.clear(id);
});

chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== 'local') return;
  if (ch.decks || ch.settings) updateBadge();
  if (!ch.settings) return;
  const o = ch.settings.oldValue || {}, n = ch.settings.newValue || {};
  if (JSON.stringify([o.leagues, o.teams, o.showScores]) !== JSON.stringify([n.leagues, n.teams, n.showScores])) refreshScores(true);
  if (JSON.stringify(o.remind) !== JSON.stringify(n.remind)) scheduleReminder();
});

const sendToMaker = text => Store.set({ pendingText: String(text).slice(0, 12000) }).then(() => chrome.runtime.openOptionsPage());

chrome.contextMenus.onClicked.addListener(info => { if (info.menuItemId === 'add-selection' && info.selectionText) sendToMaker(info.selectionText); });

chrome.commands.onCommand.addListener(cmd => {
  if (cmd === 'toggle-pause') togglePause();
  if (cmd === 'open-study') openStudy();
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (sender.id !== chrome.runtime.id || !msg || typeof msg !== 'object') return; // only our own pages and scripts
  if (msg.type === 'refreshScores') refreshScores();
  if (msg.type === 'makeCards' && typeof msg.text === 'string') sendToMaker(msg.text);
  if (msg.type === 'openStudy') openStudy();
  if (msg.type === 'wait' && typeof msg.ms === 'number') Store.addWait(msg.ms);
  if (msg.type === 'pro') {
    if (msg.do === 'pay') pay().openPaymentPage(); // also where paid users manage or cancel
    if (msg.do === 'trial') pay().openTrialPage(`${Store.TRIAL_DAYS}-day`);
    if (msg.do === 'login') pay().openLoginPage();
    if (msg.do === 'refresh') syncPro();
  }
});
