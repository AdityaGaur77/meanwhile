const $ = id => document.getElementById(id);
Themes.paintPage();
function h(tag, props = {}, ...kids) {
  const el = Object.assign(document.createElement(tag), props);
  for (const k of kids.flat()) if (k != null) el.append(k);
  return el;
}
const say = (id, text, err = false) => { $(id).textContent = text; $(id).className = 'msg' + (err ? ' err' : ''); };
const newId = () => Math.random().toString(36).slice(2, 10);
// A "you need Pro" message with a button that starts the free trial (or opens checkout if the trial was used).
async function upsell(msgId, text) {
  const { pro } = await Store.get('pro');
  say(msgId, text + ' ', true);
  const used = (pro?.trialEnds || 0) > 0;
  $(msgId).append(h('button', { className: 'main', type: 'button', textContent: used ? 'Get Pro' : `Try Pro free for ${Store.TRIAL_DAYS} days`,
    onclick: () => proAction(used ? 'pay' : 'trial') }));
}
const proAction = what => chrome.runtime.sendMessage({ type: 'pro', do: what });
const oneLine = s => s.replace(/[\t\n\r]+/g, ' ');

let state; // { decks, settings, pro }: a copy of storage, kept fresh by the listener below
let editing = null; // deck id
let pending = null; // { cards, name? } waiting in the preview
let search = '', hardOnly = false;

// Every change reads storage fresh, changes it, and writes it back. The bubble and popup write too,
// so writing an old copy would undo their changes (lost reviews, un-pausing).
async function editDecks(fn) {
  const { decks } = await Store.get('decks');
  fn(decks);
  state.decks = decks;
  await Store.set({ decks });
}
async function patchSettings(patch) {
  const { settings } = await Store.get('settings');
  state.settings = { ...settings, ...patch };
  await Store.set({ settings: state.settings });
}
const findDeck = (decks, id) => decks.find(d => d.id === id);

chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== 'local') return;
  if (ch.pendingText?.newValue) takePending();
  if (ch.settings?.newValue) state.settings = { ...Store.DEFAULTS().settings, ...ch.settings.newValue };
  if (ch.decks?.newValue) {
    state.decks = ch.decks.newValue;
    if (!$('editor').contains(document.activeElement)) { renderDecks(); renderTargets(); }
  }
  if (ch.stats || ch.decks) renderStats();
  if (ch.pro) { renderPro(); renderThemes(); renderStats(); }
});

async function load() {
  state = await Store.get('decks', 'settings', 'pro');
  renderDecks(); renderTargets(); renderLibrary(); renderLeagues(); renderProviders(); renderBubble(); renderPro(); renderStats(); renderWelcome();
}
function download(name, text, type = 'text/plain') {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function canAddDeck(msgId) {
  if (state.decks.length < Store.FREE.decks || (await Store.isPro())) return true;
  upsell(msgId, `Free has ${Store.FREE.decks} decks. Unlimited decks come with Pro.`);
  return false;
}

// ---------- welcome checklist ----------
async function renderWelcome() {
  const { stats } = await Store.get('stats');
  const steps = [
    ['Add your own cards (or a ready-made deck)', state.decks.some(d => d.id !== 'starter' && d.cards.length)],
    ['Pick your sports for Sports Corner', state.settings.leagues.some(k => k !== 'f1') || Object.values(state.settings.teams).some(t => t.length)],
    ['Ask ChatGPT, Claude or Gemini something and answer the card that pops up', (stats.history && Object.keys(stats.history).length > 0)],
  ];
  $('welcome').hidden = steps.every(s => s[1]) || localStorage.welcomeClosed === '1';
  $('welcomeList').replaceChildren(...steps.map(([t, ok]) => h('li', { className: ok ? 'ok' : '' }, (ok ? '✓ ' : '') + t)));
}
$('welcomeClose').onclick = () => { localStorage.welcomeClosed = '1'; $('welcome').hidden = true; };

// ---------- decks ----------
function renderDecks() {
  $('decks').replaceChildren(...state.decks.map(d => {
    const hard = d.cards.filter(Store.isHard).length;
    const exam = Store.examSoon(d, Date.now());
    return h('div', { className: 'deck' },
      h('input', { type: 'checkbox', checked: d.on !== false, title: 'Use this deck', onchange: e => editDecks(ds => { findDeck(ds, d.id).on = e.target.checked; }) }),
      h('span', { className: 'name' }, d.name, exam ? h('span', { className: 'tag', textContent: 'test soon' }) : null),
      h('span', { className: 'n', textContent: `${d.cards.length} cards, ${SRS.dueCount(d.cards)} due${hard ? `, ${hard} hard` : ''}` }),
      h('button', { textContent: editing === d.id ? 'Close' : 'Edit', onclick: () => { editing = editing === d.id ? null : d.id; renderDecks(); } }),
    );
  }));
  renderEditor();
  renderWelcome();
}

const withText = (c, tr) => { tr.dataset.text = (c.q + ' ' + c.a).toLowerCase(); return tr; };
function renderEditor() {
  const d = state.decks.find(x => x.id === editing);
  if (!d) return $('editor').replaceChildren();
  const q = h('input', { type: 'text', placeholder: 'Question', size: 28 });
  const a = h('input', { type: 'text', placeholder: 'Answer', size: 28 });
  const add = async () => {
    if (!q.value.trim() || !a.value.trim()) return;
    const card = SRS.newCard(q.value, a.value);
    q.value = ''; a.value = '';
    await editDecks(ds => findDeck(ds, d.id)?.cards.push(card));
    renderDecks();
    $('editor').querySelector('input').focus();
  };
  a.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  const filter = () => {
    for (const tr of $('editor').querySelectorAll('tr[data-text]')) tr.hidden = (!!search && !tr.dataset.text.includes(search)) || (hardOnly && tr.dataset.hard !== '1');
  };
  const editCell = (c, field) => e => {
    const v = e.target.textContent.trim();
    if (!v || v === c[field]) return;
    editDecks(ds => { const x = findDeck(ds, d.id)?.cards.find(y => y.id === c.id); if (x) x[field] = v; });
  };
  const hardCount = d.cards.filter(Store.isHard).length;
  $('editor').replaceChildren(
    h('h2', { textContent: d.name, style: 'margin-top:18px' }),
    h('div', { className: 'row' },
      h('label', { title: 'Sometimes show the answer side first' },
        h('input', { type: 'checkbox', checked: !!d.reverse, onchange: e => editDecks(ds => { findDeck(ds, d.id).reverse = e.target.checked; }) }), ' Ask both ways'),
      h('label', { title: 'In the 7 days before, cards you have not learned yet come up more' }, 'Test date ',
        h('input', { type: 'date', value: d.examDate || '', onchange: e => editDecks(ds => { findDeck(ds, d.id).examDate = e.target.value; }).then(renderDecks) })),
    ),
    h('div', { className: 'row' },
      h('button', { textContent: 'Rename', onclick: () => { const n = prompt('New name', d.name)?.trim(); if (n) editDecks(ds => { findDeck(ds, d.id).name = n.slice(0, 80); }).then(() => { renderDecks(); renderTargets(); }); } }),
      h('button', { textContent: 'Export file', title: 'Tab-separated, works with Quizlet and Anki import',
        onclick: () => download(`${d.name}.txt`, d.cards.map(c => `${oneLine(c.q)}\t${oneLine(c.a)}`).join('\n')) }),
      h('button', { textContent: 'Copy share code', title: 'A friend pastes it into "Add cards" to get this deck', onclick: async e => {
        await navigator.clipboard.writeText(await Share.encode(d));
        e.target.textContent = 'Copied! Send it to a friend';
        setTimeout(() => { e.target.textContent = 'Copy share code'; }, 2500);
      } }),
      h('button', { textContent: 'Reset progress', onclick: () => {
        if (confirm(`Start "${d.name}" over? All its cards go back to box 1.`)) editDecks(ds => { for (const c of findDeck(ds, d.id).cards) Object.assign(c, { box: 0, due: 0, lapses: 0 }); }).then(renderDecks);
      } }),
      h('button', { textContent: 'Delete deck', onclick: () => {
        if (!confirm(`Delete "${d.name}" and its ${d.cards.length} cards? This cannot be undone.`)) return;
        editing = null;
        editDecks(ds => { const i = ds.findIndex(x => x.id === d.id); if (i >= 0) ds.splice(i, 1); }).then(() => { renderDecks(); renderTargets(); });
      } }),
    ),
    h('div', { className: 'row' }, q, a, h('button', { textContent: 'Add card', onclick: add })),
    h('div', { className: 'row' },
      h('input', { type: 'search', placeholder: 'Search cards', value: search, size: 20, oninput: e => { search = e.target.value.toLowerCase(); filter(); } }),
      hardCount ? h('label', {}, h('input', { type: 'checkbox', checked: hardOnly, onchange: e => { hardOnly = e.target.checked; filter(); } }), ` Only hard cards (${hardCount})`) : null),
    h('table', {},
      h('tr', {}, h('th', { textContent: 'Question' }), h('th', { textContent: 'Answer' }), h('th', { textContent: 'Box' }), h('th')),
      d.cards.map(c => {
        const tr = withText(c, h('tr', {},
          h('td', { textContent: c.q, contentEditable: 'plaintext-only', onblur: editCell(c, 'q') }),
          h('td', { textContent: c.a, contentEditable: 'plaintext-only', onblur: editCell(c, 'a') }),
          h('td', { textContent: (c.box + 1) + (Store.isHard(c) ? ', hard' : '') }),
          h('td', {}, h('button', { textContent: '×', title: 'Delete card', 'aria-label': 'Delete card',
            onclick: () => editDecks(ds => { const x = findDeck(ds, d.id); if (x) x.cards = x.cards.filter(y => y.id !== c.id); }).then(renderDecks) })),
        ));
        tr.dataset.hard = Store.isHard(c) ? '1' : '0';
        return tr;
      })));
  filter();
}

$('addDeck').onclick = async () => {
  const name = $('deckName').value.trim().slice(0, 80);
  if (!name || !(await canAddDeck('deckMsg'))) return;
  const d = { id: newId(), name, on: true, cards: [] };
  await editDecks(ds => ds.push(d));
  editing = d.id; $('deckName').value = '';
  say('deckMsg', ''); renderDecks(); renderTargets();
};

function renderTargets() {
  const sel = $('target'), keep = sel.value;
  sel.replaceChildren(...state.decks.map(d => h('option', { value: d.id, textContent: d.name })), h('option', { value: '__new', textContent: 'A new deck' }));
  sel.value = state.decks.some(d => d.id === keep) ? keep : (state.decks[0]?.id || '__new');
}

// ---------- ready-made decks ----------
function renderLibrary() {
  $('library').replaceChildren(...LIBRARY.map(l => h('option', { value: l.id, textContent: `${l.name} (${l.cards.length})` })));
}
$('addLibrary').onclick = async () => {
  const l = LIBRARY.find(x => x.id === $('library').value);
  if (!l) return;
  if (state.decks.some(d => d.libraryId === l.id)) return say('deckMsg', `You already have "${l.name}".`, true);
  if (!(await canAddDeck('deckMsg'))) return;
  await editDecks(ds => ds.push({ id: newId(), libraryId: l.id, name: l.name, on: true, cards: l.cards.map(([q, a]) => SRS.newCard(q, a)) }));
  say('deckMsg', `Added "${l.name}".`); renderDecks(); renderTargets();
};

// ---------- add cards: import / share code / AI / copy prompt ----------
function showPreview(cards, source, name) {
  pending = { cards, name };
  if (!cards.length) { $('preview').replaceChildren(); return say('makeMsg', 'No cards found. Use one card per line: question, then a Tab or comma, then the answer. Or "The {{answer}} in a sentence".', true); }
  say('makeMsg', `${cards.length} cards from ${source}. Untick any you don't want.`);
  if (name) $('target').value = '__new'; // a shared deck gets its own deck by default
  const boxes = cards.map(() => h('input', { type: 'checkbox', checked: true }));
  $('preview').replaceChildren(
    ...cards.map((c, i) => h('label', {}, boxes[i], h('span', {}, h('b', { textContent: c.q }), ' ', h('span', { className: 'a', textContent: '= ' + c.a })))),
    h('div', { className: 'row' }, h('button', { className: 'main', textContent: 'Save cards', onclick: async () => {
      const keep = pending.cards.filter((_, i) => boxes[i].checked).map(c => SRS.newCard(c.q, c.a));
      let target = $('target').value, deckName;
      if (target === '__new' || !state.decks.some(d => d.id === target)) {
        if (!(await canAddDeck('makeMsg'))) return;
        let nm = (pending.name || prompt('Name for the new deck', 'My cards') || 'My cards').slice(0, 76);
        if (state.decks.some(d => d.name === nm)) nm += ' (2)';
        const nd = { id: newId(), name: nm, on: true, cards: [] };
        await editDecks(ds => ds.push(nd));
        target = nd.id;
      }
      await editDecks(ds => { const d = findDeck(ds, target); d.cards.push(...keep); deckName = d.name; });
      renderDecks(); renderTargets();
      $('target').value = target;
      $('preview').replaceChildren(); $('text').value = ''; pending = null;
      say('makeMsg', `Saved ${keep.length} cards to "${deckName}".`);
    } }), h('button', { textContent: 'Cancel', onclick: () => { $('preview').replaceChildren(); say('makeMsg', ''); } })));
}

$('import').onclick = async () => {
  const text = $('text').value;
  if (Share.isCode(text)) {
    try { const d = await Share.decode(text); return showPreview(d.cards, `the shared deck "${d.name}"`, d.name); }
    catch (e) { return say('makeMsg', e.message.startsWith('Not') || e.message.startsWith('Broken') ? e.message : 'That share code is broken or cut off.', true); }
  }
  showPreview(Importers.parse(text), 'your paste');
};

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
  if (!(await Store.isPro())) return upsell('makeMsg', 'The one-click AI card maker comes with Pro. "Copy prompt for my own chat" is free.');
  say('makeMsg', 'Making cards…');
  $('ai').disabled = true;
  try { showPreview(await AI.makeCards(text, state.settings), AI.PROVIDERS[state.settings.provider].name); }
  catch (e) { say('makeMsg', e.message, true); }
  finally { $('ai').disabled = false; }
};

// "Make cards from this answer" (bubble) and right-click "Make Wait Cards" put text here.
async function takePending() {
  const { pendingText } = await chrome.storage.local.get('pendingText');
  if (!pendingText) return;
  await chrome.storage.local.remove('pendingText');
  $('text').value = pendingText;
  $('make').scrollIntoView();
  const parsed = Importers.parse(pendingText);
  if (parsed.length) showPreview(parsed, 'the text you sent');
  else if (state.settings.provider !== 'copy' && (await Store.isPro())) $('ai').click(); // Pro: one click from the AI site to cards
  else say('makeMsg', 'Got your text. Click "Make cards with AI", or "Copy prompt for my own chat".');
}

// ---------- sports ----------
async function renderLeagues() {
  $('showScores').checked = state.settings.showScores;
  const pro = await Store.isPro();
  const groups = Object.groupBy(Object.entries(Scores.LEAGUES), ([, L]) => L.sport);
  $('leagues').replaceChildren(...Object.entries(groups).map(([sport, list]) => h('div', { className: 'sport' }, h('b', { textContent: sport + ': ' }), ...list.map(([k, L]) => h('label', {},
    h('input', { type: 'checkbox', checked: state.settings.leagues.includes(k), onchange: async e => {
      const on = e.target.checked;
      const others = state.settings.leagues.filter(x => x !== 'f1' && x !== k).length;
      if (on && k !== 'f1' && others >= Store.FREE.extraLeagues && !pro) {
        e.target.checked = false;
        return upsell('sportMsg', 'Free has F1 plus one more league. All 18 leagues come with Pro.');
      }
      say('sportMsg', '');
      await patchSettings({ leagues: on ? [...new Set([...state.settings.leagues, k])] : state.settings.leagues.filter(x => x !== k) });
      renderTeamPickers(); renderWelcome();
    } }), ' ', L.name)))));
  renderTeamPickers();
}

const teamCache = {};
let pickerRun = 0;
async function renderTeamPickers() {
  const run = ++pickerRun; // a newer render wins; stops doubled lists when boxes are clicked fast
  const wrap = $('teamPickers');
  wrap.replaceChildren();
  for (const k of state.settings.leagues) {
    const L = Scores.LEAGUES[k];
    if (!L) continue;
    const chosen = state.settings.teams[k] || [];
    const set = list => patchSettings({ teams: { ...state.settings.teams, [k]: list } }).then(renderWelcome);
    if (L.kind === 'race') { wrap.append(h('p', { className: 'note', textContent: `${L.name}: shows the current or next session, with the top 3.` })); continue; }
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
      if (run !== pickerRun) return;
      box.replaceChildren(...teamCache[k].map(t => h('label', {},
        h('input', { type: 'checkbox', checked: chosen.includes(t.id), onchange: e => {
          const now = state.settings.teams[k] || [];
          set(e.target.checked ? [...new Set([...now, t.id])] : now.filter(x => x !== t.id));
        } }), ' ', t.name)));
    } catch { box.textContent = 'Could not load teams. Check your internet and reopen this page.'; }
  }
}
$('showScores').onchange = e => patchSettings({ showScores: e.target.checked });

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
    gemini: 'Get a free key at aistudio.google.com: click "Get API key".',
    ollama: 'Start Ollama with OLLAMA_ORIGINS=chrome-extension://* so the extension can reach it.',
  }[k] || 'Your key stays in this browser and is sent only to this provider.';
}
$('saveAi').onclick = async () => {
  const k = chosenProvider(), p = AI.PROVIDERS[k];
  if (p.origin && !(await chrome.permissions.request({ origins: [p.origin] }))) return say('aiMsg', 'Chrome permission was not given, so this AI cannot be used.', true);
  const patch = { provider: k };
  if (p.key) patch.keys = { ...state.settings.keys, [k]: $('key').value.trim() };
  if (p.model) patch.models = { ...state.settings.models, [k]: $('model').value.trim() || p.model };
  await patchSettings(patch);
  say('aiMsg', 'Saved.');
};

// ---------- bubble, reminders, pro ----------
function renderBubble() {
  const st = state.settings;
  $('paused').checked = st.paused; $('stay').checked = st.stay; $('typeAnswer').checked = st.typeAnswer;
  $('dailyGoal').value = st.dailyGoal; $('corner').value = st.corner;
  $('showCards').checked = st.showCards; $('size').value = st.size; $('delay').value = String(st.delay); $('hideAfter').value = String(st.hideAfter);
  $('hideAfterRow').hidden = st.stay;
  $('maxGames').value = String(st.maxGames); $('gameFilter').value = st.gameFilter; $('fullNames').value = st.fullNames ? '1' : ''; $('scoresBelow').value = st.scoresBelow ? '1' : '';
  renderThemes();
  $('spoilerSafe').checked = st.spoilerSafe;
  $('alertsOn').checked = st.alerts.on;
  for (const el of document.querySelectorAll('[data-alert]')) el.checked = st.alerts[el.dataset.alert];
  $('remindOn').checked = st.remind.on; $('remindHour').value = st.remind.hour;
  $('snoozed').textContent = st.pausedUntil > Date.now() ? `Snoozed until ${new Date(st.pausedUntil).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.` : '';
  $('unsnooze').hidden = !(st.pausedUntil > Date.now());
  $('sites').replaceChildren(...SITES.map(s => h('label', {},
    h('input', { type: 'checkbox', checked: st.sites[s.id] !== false, onchange: e => patchSettings({ sites: { ...state.settings.sites, [s.id]: e.target.checked } }) }),
    ' ', s.name)));
}
const bindSetting = (id, key, read = el => el.checked) => { $(id).onchange = e => patchSettings({ [key]: read(e.target) }); };
bindSetting('paused', 'paused'); bindSetting('stay', 'stay'); bindSetting('typeAnswer', 'typeAnswer'); bindSetting('spoilerSafe', 'spoilerSafe');
bindSetting('dailyGoal', 'dailyGoal', el => Math.max(0, Math.min(500, parseInt(el.value, 10) || 0)));
bindSetting('corner', 'corner', el => el.value);
$('stay').addEventListener('change', e => { $('hideAfterRow').hidden = e.target.checked; });
bindSetting('showCards', 'showCards'); bindSetting('size', 'size', el => el.value); bindSetting('gameFilter', 'gameFilter', el => el.value);
const pickNum = (id, key, lo, hi) => bindSetting(id, key, el => Math.max(lo, Math.min(hi, Number(el.value) || lo)));
pickNum('delay', 'delay', 0, 5); pickNum('hideAfter', 'hideAfter', 2, 15); pickNum('maxGames', 'maxGames', 1, 5);
bindSetting('fullNames', 'fullNames', el => !!el.value); bindSetting('scoresBelow', 'scoresBelow', el => !!el.value);
$('unsnooze').onclick = () => patchSettings({ pausedUntil: 0 }).then(renderBubble);
// Each choice is a small sample drawn in its own colors. Pro ones show but do not save without Pro.
async function renderThemes() {
  const pro = await Store.isPro(), cur = state.settings.theme;
  $('customRow').hidden = !(cur === 'custom' && pro);
  $('customBg').value = state.settings.customColors.bg; $('customAccent').value = state.settings.customColors.accent;
  $('themes').replaceChildren(...Themes.CHOICES.map(id => {
    const t = Themes.themeOf(Themes.effective(id, true, Themes.prefersDark()), state.settings.customColors), v = t.v, locked = Themes.isPro(id) && !pro;
    const b = h('button', { type: 'button', role: 'radio', ariaChecked: String(id === cur), title: locked ? 'Comes with Pro' : '',
      style: `background:${v.bg};color:${v.ink};font-family:${t.font}`, onclick: () => pickTheme(id, locked) },
      h('span', { className: 'nm' }, Themes.nameOf(id)),
      h('span', { className: 'sw', style: `background:linear-gradient(90deg,${v.card} 0 55%,${v.btn} 55% 80%,${v.accent} 80%)` }),
      h('span', { className: 'tg' }, locked ? 'Pro' : id === 'auto' ? 'Light or dark' : id === 'custom' ? 'Pick your own' : Themes.isPro(id) ? 'Pro ✓' : 'Free'));
    return b;
  }));
}
function pickTheme(id, locked) {
  if (locked) return upsell('bubbleMsg', `${Themes.nameOf(id)} comes with Pro.`);
  say('bubbleMsg', ''); patchSettings({ theme: id }).then(renderThemes);
}
const saveRemind = () => patchSettings({ remind: { on: $('remindOn').checked, hour: Math.max(0, Math.min(23, parseInt($('remindHour').value, 10) || 0)) } });
$('remindOn').onchange = saveRemind; $('remindHour').onchange = saveRemind;
$('remindHour').replaceChildren(...Array.from({ length: 24 }, (_, i) => h('option', { value: i, textContent: new Date(2000, 0, 1, i).toLocaleTimeString([], { hour: 'numeric' }) })));
async function setAlert(key, on) {
  if (on && !(await Store.isPro())) { renderBubble(); return upsell('sportMsg', 'Score alerts come with Pro.'); }
  patchSettings({ alerts: { ...state.settings.alerts, [key]: on } });
}
$('alertsOn').onchange = e => setAlert('on', e.target.checked);
for (const el of document.querySelectorAll('[data-alert]')) el.onchange = e => patchSettings({ alerts: { ...state.settings.alerts, [el.dataset.alert]: e.target.checked } });

// ---------- stats ----------
const minutes = ms => { const m = Math.round(ms / 60000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
async function renderStats() {
  const { stats, decks } = await Store.get('stats', 'decks');
  const pro = await Store.isPro();
  const w = SRS.summarize(stats.history, 7), m = SRS.summarize(stats.history, 30);
  const all = Store.activeCards(decks, () => 1);
  const learned = all.filter(c => c.box >= 3).length;
  $('stats').textContent = `You have studied ${minutes(stats.waitMs || 0)} of AI wait time. ` +
    `Last 7 days: ${w.n} cards, ${w.pct}% right. ` +
    (pro ? `Last 30 days: ${m.n} cards, ${m.pct}% right, on ${m.active} days. ` : '') +
    `Streak: ${Store.shownStreak(stats, pro)} days (best ${stats.best || stats.streak})${pro ? ', streak freeze on' : ''}. Well learned: ${learned} of ${all.length} cards.`;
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
    if (file.size > 50e6) throw new Error('too big');
    const b = JSON.parse(await file.text());
    if (!Store.validBackup(b)) throw new Error('bad');
    if (!confirm(`Replace your decks with the ${b.decks.length} decks in this backup? Your current decks will be gone.`)) return;
    const box = v => Math.max(0, Math.min(SRS.BOX_WAIT.length - 1, Math.floor(Number(v)) || 0));
    const decks = b.decks.map(d => ({ id: String(d.id || newId()), name: d.name.slice(0, 80), on: d.on !== false, reverse: !!d.reverse,
      examDate: /^\d{4}-\d{2}-\d{2}$/.test(d.examDate || '') ? d.examDate : '', libraryId: typeof d.libraryId === 'string' ? d.libraryId : undefined,
      cards: d.cards.map(c => ({ ...SRS.newCard(c.q, c.a), id: String(c.id || newId()), box: box(c.box), due: Number.isFinite(+c.due) ? +c.due : 0, lapses: Math.max(0, +c.lapses || 0) })) }));
    await editDecks(ds => ds.splice(0, ds.length, ...decks));
    if (b.stats) await Store.set({ stats: Store.cleanStats(b.stats) });
    editing = null;
    renderDecks(); renderTargets(); renderStats();
    say('backupMsg', `Restored ${decks.length} decks.`);
  } catch { say('backupMsg', 'That file is not a Wait Cards backup.', true); }
};

async function renderPro() {
  const { pro: p } = await Store.get('pro'), now = Date.now();
  const day = t => new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' });
  const trialOn = !p.paid && p.trialEnds > now, trialUsed = p.trialEnds > 0;
  $('proStatus').textContent = p.paid ? `You have Pro${p.plan ? ` (${p.plan === 'once' ? 'lifetime' : p.plan + 'ly'})` : ''}. Thank you!${p.cancelAt ? ` It ends on ${day(p.cancelAt)}.` : ''}`
    : trialOn ? `Free trial: ${Math.ceil((p.trialEnds - now) / 864e5)} days left (ends ${day(p.trialEnds)}). Everything in Pro is on.`
    : trialUsed ? 'Your free trial has ended. Your decks and cards stay, free limits are back.'
    : `Try every Pro feature free for ${Store.TRIAL_DAYS} days. Just an email, no card.`;
  const b = (text, what, main) => h('button', { type: 'button', className: main ? 'main' : '', textContent: text, onclick: () => proAction(what) });
  $('proButtons').replaceChildren(...(p.paid ? [b('Manage my Pro', 'pay')]
    : [trialUsed ? null : b(`Start free trial`, 'trial', true), b('Get Pro', 'pay', trialUsed), b('I already paid: log in', 'login'), b('Check again', 'refresh')]).filter(Boolean));
}
for (const id of ['customBg', 'customAccent']) $(id).onchange = () => patchSettings({ customColors: { bg: $('customBg').value, accent: $('customAccent').value } }).then(renderThemes);

load().then(takePending);
