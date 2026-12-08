const $ = id => document.getElementById(id);
function h(tag, props = {}, ...kids) {
  const el = Object.assign(document.createElement(tag), props);
  for (const k of kids.flat()) if (k != null) el.append(k);
  return el;
}
const say = (id, text, err = false) => { $(id).textContent = text; $(id).className = 'msg' + (err ? ' err' : ''); };

let state; // { decks, settings, pro }
let editing = null; // deck id
let pending = []; // cards waiting in the preview

async function load() {
  state = await Store.get('decks', 'settings', 'pro');
  renderDecks(); renderTargets(); renderLeagues(); renderProviders(); renderBubble(); renderPro(); renderStats();
}
function download(name, text, type = 'text/plain') {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
let search = '';
const oneLine = s => s.replace(/[\t\n\r]+/g, ' ');
const saveDecks = () => Store.set({ decks: state.decks });
const saveSettings = () => Store.set({ settings: state.settings });

// ---------- decks ----------
function renderDecks() {
  $('decks').replaceChildren(...state.decks.map(d => h('div', { className: 'deck' },
    h('input', { type: 'checkbox', checked: d.on !== false, title: 'Use this deck', onchange: e => { d.on = e.target.checked; saveDecks(); } }),
    h('span', { className: 'name', textContent: d.name }),
    h('span', { className: 'n', textContent: `${d.cards.length} cards · ${SRS.dueCount(d.cards)} due` }),
    h('label', { className: 'n', title: 'Sometimes show the answer side first' },
      h('input', { type: 'checkbox', checked: !!d.reverse, onchange: e => { d.reverse = e.target.checked; saveDecks(); } }), ' both ways'),
    h('button', { textContent: 'Export', title: 'Download as a Tab-separated file (works with Quizlet and Anki import)',
      onclick: () => download(`${d.name}.txt`, d.cards.map(c => `${oneLine(c.q)}\t${oneLine(c.a)}`).join('\n')) }),
    h('button', { textContent: editing === d.id ? 'Close' : 'Edit', onclick: () => { editing = editing === d.id ? null : d.id; renderDecks(); } }),
    h('button', { textContent: 'Delete', onclick: () => {
      if (!confirm(`Delete "${d.name}" and its ${d.cards.length} cards?`)) return;
      state.decks = state.decks.filter(x => x !== d); if (editing === d.id) editing = null;
      saveDecks(); renderDecks(); renderTargets();
    } }),
  )));
  renderEditor();
}

const withText = (c, tr) => { tr.dataset.text = (c.q + ' ' + c.a).toLowerCase(); return tr; };
function renderEditor() {
  const d = state.decks.find(x => x.id === editing);
  if (!d) return $('editor').replaceChildren();
  const q = h('input', { type: 'text', placeholder: 'Question', size: 28 });
  const a = h('input', { type: 'text', placeholder: 'Answer', size: 28 });
  const add = () => {
    if (!q.value.trim() || !a.value.trim()) return;
    d.cards.push(SRS.newCard(q.value, a.value)); saveDecks(); renderDecks();
    setTimeout(() => document.querySelector('#editor input')?.focus());
  };
  a.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  const find = h('input', { type: 'search', placeholder: 'Search cards', value: search, size: 20, oninput: e => {
    search = e.target.value.toLowerCase();
    for (const tr of $('editor').querySelectorAll('tr[data-text]')) tr.hidden = !!search && !tr.dataset.text.includes(search);
  } });
  $('editor').replaceChildren(
    h('h2', { textContent: d.name, style: 'margin-top:18px' }),
    h('div', { className: 'row' }, q, a, h('button', { textContent: 'Add card', onclick: add })),
    h('div', { className: 'row' }, find),
    h('table', {},
      h('tr', {}, h('th', { textContent: 'Question' }), h('th', { textContent: 'Answer' }), h('th', { textContent: 'Box' }), h('th')),
      d.cards.map(c => withText(c, h('tr', { hidden: !!search && !(c.q + ' ' + c.a).toLowerCase().includes(search) },
        h('td', { textContent: c.q, contentEditable: 'plaintext-only', onblur: e => { c.q = e.target.textContent.trim() || c.q; saveDecks(); } }),
        h('td', { textContent: c.a, contentEditable: 'plaintext-only', onblur: e => { c.a = e.target.textContent.trim() || c.a; saveDecks(); } }),
        h('td', { textContent: c.box + 1 }),
        h('td', {}, h('button', { textContent: '×', title: 'Delete card', onclick: () => { d.cards = d.cards.filter(x => x !== c); saveDecks(); renderDecks(); } })),
      )))));
}

$('addDeck').onclick = async () => {
  const name = $('deckName').value.trim();
  if (!name) return;
  if (state.decks.length >= Store.FREE.decks && !(await Store.isPro())) return say('deckMsg', `Free has ${Store.FREE.decks} decks. Pro has unlimited decks.`, true);
  const d = { id: Math.random().toString(36).slice(2, 10), name, on: true, cards: [] };
  state.decks.push(d); editing = d.id; $('deckName').value = '';
  say('deckMsg', ''); await saveDecks(); renderDecks(); renderTargets();
};

function renderTargets() {
  const sel = $('target'), keep = sel.value;
  sel.replaceChildren(...state.decks.map(d => h('option', { value: d.id, textContent: d.name })));
  if (state.decks.some(d => d.id === keep)) sel.value = keep;
}

// ---------- add cards: import / AI / copy prompt ----------
function showPreview(cards, source) {
  pending = cards;
  if (!cards.length) { $('preview').replaceChildren(); return say('makeMsg', `No cards found. Use one card per line: question, then a Tab or comma, then the answer.`, true); }
  say('makeMsg', `${cards.length} cards from ${source}. Untick any you don't want.`);
  const boxes = cards.map(() => h('input', { type: 'checkbox', checked: true }));
  $('preview').replaceChildren(
    ...cards.map((c, i) => h('label', {}, boxes[i], h('span', {}, h('b', { textContent: c.q }), ' ', h('span', { className: 'a', textContent: '— ' + c.a })))),
    h('div', { className: 'row' }, h('button', { className: 'main', textContent: 'Save cards', onclick: async () => {
      if (!state.decks.length) state.decks.push({ id: 'main', name: 'My cards', on: true, cards: [] });
      const deck = state.decks.find(d => d.id === $('target').value) || state.decks[0];
      const keep = pending.filter((_, i) => boxes[i].checked).map(c => SRS.newCard(c.q, c.a));
      deck.cards.push(...keep);
      await saveDecks(); renderDecks(); renderTargets();
      $('preview').replaceChildren(); $('text').value = ''; pending = [];
      say('makeMsg', `Saved ${keep.length} cards to "${deck.name}".`);
    } }), h('button', { textContent: 'Cancel', onclick: () => { $('preview').replaceChildren(); say('makeMsg', ''); } })));
}

$('import').onclick = () => showPreview(Importers.parse($('text').value), 'your paste');

$('copy').onclick = async () => {
  const text = $('text').value.trim();
  if (!text) return say('makeMsg', 'Paste your notes first.', true);
  await navigator.clipboard.writeText(AI.prompt(text));
  say('makeMsg', 'Copied. Paste it into ChatGPT, Claude or Gemini. Then copy the answer, paste it in the box above (replace your notes), and click "Import as cards".');
};

$('ai').onclick = async () => {
  const text = $('text').value.trim();
  if (!text) return say('makeMsg', 'Paste your notes first.', true);
  if (state.settings.provider === 'copy') return say('makeMsg', 'Pick an AI under "AI for making cards" first, or use "Copy prompt for my own chat".', true);
  if (!(await Store.isPro())) return say('makeMsg', 'The AI card maker is part of Pro. "Copy prompt for my own chat" is free.', true);
  say('makeMsg', 'Making cards…');
  $('ai').disabled = true;
  try { showPreview(await AI.makeCards(text, state.settings), AI.PROVIDERS[state.settings.provider].name); }
  catch (e) { say('makeMsg', e.message, true); }
  finally { $('ai').disabled = false; }
};

// "Make cards from this answer" in the bubble puts the answer here.
async function takePending() {
  const { pendingText } = await chrome.storage.local.get('pendingText');
  if (!pendingText) return;
  await chrome.storage.local.remove('pendingText');
  $('text').value = pendingText;
  $('make').scrollIntoView();
  say('makeMsg', 'Got the AI answer. Click "Make cards with AI", or "Copy prompt for my own chat".');
}
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.pendingText?.newValue) takePending(); });

// ---------- sports ----------
async function renderLeagues() {
  $('showScores').checked = state.settings.showScores;
  const pro = await Store.isPro();
  $('leagues').replaceChildren(...Object.entries(Scores.LEAGUES).map(([k, L]) => h('label', {},
    h('input', { type: 'checkbox', checked: state.settings.leagues.includes(k), onchange: e => {
      const on = e.target.checked;
      const others = state.settings.leagues.filter(x => x !== 'f1' && x !== k).length;
      if (on && k !== 'f1' && others >= Store.FREE.extraLeagues && !pro) {
        e.target.checked = false;
        return say('sportMsg', 'Free has F1 plus one more league. Pro has all of them.', true);
      }
      say('sportMsg', '');
      state.settings.leagues = on ? [...state.settings.leagues, k] : state.settings.leagues.filter(x => x !== k);
      saveSettings(); renderTeamPickers();
    } }), ' ', L.name)));
  renderTeamPickers();
}

const teamCache = {};
async function renderTeamPickers() {
  const wrap = $('teamPickers');
  wrap.replaceChildren();
  for (const k of state.settings.leagues) {
    const L = Scores.LEAGUES[k];
    if (!L) continue;
    const chosen = state.settings.teams[k] || [];
    const set = list => { state.settings.teams = { ...state.settings.teams, [k]: list }; saveSettings(); };
    if (k === 'f1') { wrap.append(h('p', { className: 'note', textContent: 'F1: shows the current or next session, with the top 3.' })); continue; }
    if (L.kind === 'cricket') {
      wrap.append(h('div', { className: 'row' }, h('span', { textContent: 'Cricket teams (comma-separated, empty = all):' }),
        h('input', { type: 'text', value: chosen.join(', '), placeholder: 'India, Mumbai Indians', size: 30,
          onchange: e => set(e.target.value.split(',').map(s => s.trim()).filter(Boolean)) })));
      continue;
    }
    const box = h('div', { className: 'teams', textContent: 'Loading teams…' });
    wrap.append(h('div', { className: 'note', textContent: `${L.name}: pick teams (none = every game)` }), box);
    try {
      teamCache[k] ||= await Scores.fetchTeams(k);
      box.replaceChildren(...teamCache[k].map(t => h('label', {},
        h('input', { type: 'checkbox', checked: chosen.includes(t.id), onchange: e => {
          const now = state.settings.teams[k] || [];
          set(e.target.checked ? [...now, t.id] : now.filter(x => x !== t.id));
        } }), ' ', t.name)));
    } catch { box.textContent = 'Could not load teams. Check your internet and reopen this page.'; }
  }
}
$('showScores').onchange = e => { state.settings.showScores = e.target.checked; saveSettings(); };

// ---------- AI settings ----------
function renderProviders() {
  $('providers').replaceChildren(...Object.entries(AI.PROVIDERS).map(([k, p]) => h('label', {},
    h('input', { type: 'radio', name: 'provider', value: k, checked: state.settings.provider === k, onchange: renderKeyRow }), ' ', p.name)));
  renderKeyRow();
}
const chosenProvider = () => document.querySelector('input[name=provider]:checked')?.value || 'copy';
function renderKeyRow() {
  const k = chosenProvider(), p = AI.PROVIDERS[k];
  $('keyRow').hidden = !p.model;
  $('key').hidden = !p.key;
  $('key').value = state.settings.keys[k] || '';
  $('model').value = state.settings.models[k] || p.model || '';
  $('providerNote').textContent = {
    copy: 'No key needed. You paste a prompt into your own AI chat and paste the answer back.',
    builtin: 'Free, no key. Chrome downloads a small model the first time. Not every computer supports it.',
    gemini: 'Get a free key at aistudio.google.com → Get API key.',
    ollama: 'Start Ollama with OLLAMA_ORIGINS=chrome-extension://* so the extension can reach it.',
  }[k] || 'Your key stays in this browser and is sent only to this provider.';
}
$('saveAi').onclick = async () => {
  const k = chosenProvider(), p = AI.PROVIDERS[k];
  if (p.origin && !(await chrome.permissions.request({ origins: [p.origin] }))) return say('aiMsg', 'Chrome permission was not given, so this AI cannot be used.', true);
  state.settings.provider = k;
  if (p.key) state.settings.keys = { ...state.settings.keys, [k]: $('key').value.trim() };
  if (p.model) state.settings.models = { ...state.settings.models, [k]: $('model').value.trim() || p.model };
  await saveSettings();
  say('aiMsg', 'Saved.');
};

// ---------- bubble + pro ----------
function renderBubble() {
  const st = state.settings;
  $('paused').checked = st.paused; $('stay').checked = st.stay; $('typeAnswer').checked = st.typeAnswer;
  $('dailyGoal').value = st.dailyGoal; $('corner').value = st.corner; $('theme').value = st.theme;
  $('spoilerSafe').checked = st.spoilerSafe;
  $('alertsOn').checked = st.alerts.on;
  for (const el of document.querySelectorAll('[data-alert]')) el.checked = st.alerts[el.dataset.alert];
  $('sites').replaceChildren(...SITES.map(s => h('label', {},
    h('input', { type: 'checkbox', checked: st.sites[s.id] !== false, onchange: e => { state.settings.sites = { ...st.sites, [s.id]: e.target.checked }; saveSettings(); } }),
    ' ', s.name)));
}
const bindSetting = (id, key, read = el => el.checked) => { $(id).onchange = e => { state.settings[key] = read(e.target); saveSettings(); }; };
bindSetting('paused', 'paused'); bindSetting('stay', 'stay'); bindSetting('typeAnswer', 'typeAnswer'); bindSetting('spoilerSafe', 'spoilerSafe');
bindSetting('dailyGoal', 'dailyGoal', el => Math.max(0, Math.min(500, parseInt(el.value, 10) || 0)));
bindSetting('corner', 'corner', el => el.value);
$('theme').onchange = async e => {
  if (['chalk', 'court', 'night'].includes(e.target.value) && !(await Store.isPro())) {
    e.target.value = state.settings.theme; return say('bubbleMsg', 'That theme is part of Pro.', true);
  }
  say('bubbleMsg', ''); state.settings.theme = e.target.value; saveSettings();
};
async function setAlert(key, on) {
  if (on && !(await Store.isPro())) { renderBubble(); return say('sportMsg', 'Score alerts are part of Pro.', true); }
  state.settings.alerts = { ...state.settings.alerts, [key]: on }; saveSettings();
}
$('alertsOn').onchange = e => setAlert('on', e.target.checked);
for (const el of document.querySelectorAll('[data-alert]')) el.onchange = e => { state.settings.alerts = { ...state.settings.alerts, [el.dataset.alert]: e.target.checked }; saveSettings(); };

// ---------- stats ----------
async function renderStats() {
  const { stats, decks } = await Store.get('stats', 'decks');
  const pro = await Store.isPro();
  const w = SRS.summarize(stats.history, 7), m = SRS.summarize(stats.history, 30);
  const all = Store.activeCards(decks, () => 1);
  const learned = all.filter(c => c.box >= 3).length;
  $('stats').textContent = `Last 7 days: ${w.n} cards, ${w.pct}% right. ` +
    (pro ? `Last 30 days: ${m.n} cards, ${m.pct}% right, on ${m.active} days. ` : '') +
    `Streak: ${stats.streak} days (best ${stats.best || stats.streak}). Well learned: ${learned} of ${all.length} cards.`;
}
$('study').onclick = () => chrome.runtime.sendMessage({ type: 'openStudy' });

// ---------- backup ----------
$('backup').onclick = async () => {
  const { decks, stats } = await Store.get('decks', 'stats');
  download(`wait-cards-backup-${SRS.dayKey()}.json`, JSON.stringify({ app: 'wait-cards', version: 1, decks, stats }, null, 1), 'application/json');
};
$('restoreBtn').onclick = e => { e.preventDefault(); $('restore').click(); };
$('restore').onchange = async e => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  try {
    const b = JSON.parse(await file.text());
    if (!Store.validBackup(b)) throw new Error('bad');
    if (!confirm(`Replace your decks with the ${b.decks.length} decks in this backup?`)) return;
    const decks = b.decks.map(d => ({ id: d.id || Math.random().toString(36).slice(2, 10), name: d.name, on: d.on !== false, reverse: !!d.reverse,
      cards: d.cards.map(c => ({ ...SRS.newCard(c.q, c.a), id: c.id || SRS.newCard('', '').id, box: Number(c.box) || 0, due: Number(c.due) || 0 })) }));
    state.decks = decks; await saveDecks();
    if (b.stats && typeof b.stats === 'object') await Store.set({ stats: { ...Store.DEFAULTS().stats, ...b.stats } });
    renderDecks(); renderTargets(); renderStats();
    say('backupMsg', `Restored ${decks.length} decks.`);
  } catch { say('backupMsg', 'That file is not a Wait Cards backup.', true); }
};

function renderPro() {
  $('proStatus').textContent = state.pro ? 'Pro is on.' : 'You are on the free plan.';
  $('devPro').checked = state.pro;
}
$('devPro').onchange = async e => { state.pro = e.target.checked; await Store.set({ pro: state.pro }); renderPro(); renderLeagues(); renderStats(); };

load().then(takePending);
