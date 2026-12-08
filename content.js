// Watches the AI site. While the AI is writing, shows one flashcard (and scores) in a small bubble.
(() => {
  const site = SITES.find(s => s.host.test(location.hostname));
  if (!site) return;

  let waitStart = 0;
  let thinking = false, shown = false, hovering = false, hideTimer = 0, current = null, cards = [], settings = null;
  const revealed = new Set(); // spoiler-safe: games the user tapped to see
  const alive = () => { try { return !!chrome.runtime?.id; } catch { return false; } };

  const isThinking = () => site.stop.some(sel => { try { return !!document.querySelector(sel); } catch { return false; } });

  // ---- bubble UI (Shadow DOM so the site's CSS cannot touch it) ----
  const host = document.createElement('div');
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `
  <style>
    :host { all: initial; }
    .wc { --bg:#fff; --ink:#1d1f23; --soft:#6a707a; --line:#d9dce1; --panel:#f3f4f6; --card:#f8f8fa; --btn:#1d1f23; --btnInk:#fff; --ok:#1a7f45; --bad:#c2261b;
      width: 300px; font: 14px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--ink);
      background: var(--bg); border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 6px 24px rgba(0,0,0,.14);
      overflow: hidden; opacity: 0; transform: translateY(8px); transition: opacity .18s, transform .18s; }
    .wc.dark { --bg:#202226; --ink:#eceef1; --soft:#9aa1ab; --line:#3a3e45; --panel:#2a2d33; --card:#2a2d33; --btn:#eceef1; --btnInk:#1d1f23; --ok:#4cc38a; --bad:#ff7a6e; }
    .wc.chalk { --bg:#1f3a2e; --ink:#f1efe6; --soft:#b9c7bd; --line:#35574a; --panel:#284a3b; --card:#284a3b; --btn:#f1efe6; --btnInk:#1f3a2e; --ok:#9be0b4; --bad:#ffb4a8; }
    .wc.court { --bg:#fff7ed; --ink:#3b2412; --soft:#8a6a52; --line:#f0d6bd; --panel:#fde8d4; --card:#fdeedd; --btn:#c2410c; --btnInk:#fff; --ok:#15803d; --bad:#b91c1c; }
    .wc.night { --bg:#0f1a33; --ink:#e7ecf7; --soft:#93a1bf; --line:#233457; --panel:#17264a; --card:#17264a; --btn:#7aa2ff; --btnInk:#0f1a33; --ok:#6ee7a8; --bad:#ff8f8f; }
    .wc.on { opacity: 1; transform: none; }
    .top { display: flex; align-items: center; gap: 8px; padding: 8px 12px 0; font-size: 12px; color: var(--soft); }
    .top .goal { margin-left: auto; }
    .x { border: 0; background: none; font-size: 18px; line-height: 1; color: var(--soft); cursor: pointer; padding: 2px 4px; }
    .scores { padding: 6px 12px 0; display: grid; gap: 4px; }
    .row { display: grid; grid-template-columns: 1fr auto; gap: 2px 8px; font-size: 12.5px; padding: 6px 8px; background: var(--panel); border-radius: 8px; }
    .row b { font-weight: 600; } .row .d { color: var(--soft); font-size: 11.5px; text-align: right; }
    .row .t { color: var(--soft); font-size: 11.5px; } .live { color: var(--bad) !important; font-weight: 600; }
    .row.hidden b { cursor: pointer; color: var(--soft); font-weight: 500; }
    .card { margin: 8px 12px; padding: 14px; min-height: 64px; border-radius: 10px; background: var(--card); cursor: pointer; outline: none; }
    .card:focus-visible, input:focus-visible, button:focus-visible { box-shadow: 0 0 0 2px #2f6fed; outline: none; }
    .q { font-weight: 600; white-space: pre-wrap; } .a { margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--line); white-space: pre-wrap; }
    .hint { margin-top: 6px; font-size: 11.5px; color: var(--soft); }
    .typed { margin-top: 6px; font-size: 12.5px; } .typed.ok { color: var(--ok); } .typed.no { color: var(--bad); }
    .type { display: flex; gap: 6px; padding: 0 12px 8px; }
    .type input { flex: 1; min-width: 0; font: inherit; font-size: 13.5px; color: var(--ink); background: var(--bg); border: 1px solid var(--line); border-radius: 8px; padding: 6px 8px; }
    .grade { display: flex; gap: 8px; padding: 0 12px 12px; }
    button.b { flex: 1; border: 1px solid var(--line); background: var(--bg); color: var(--ink); border-radius: 8px; padding: 7px; font: inherit; cursor: pointer; }
    .grade .got { background: var(--btn); color: var(--btnInk); border-color: var(--btn); }
    .make { display: block; width: calc(100% - 24px); margin: 0 12px 12px; font-size: 12.5px; }
    .skip { border: 0; background: none; color: var(--soft); font: inherit; font-size: 12px; cursor: pointer; padding: 0; }
    [hidden] { display: none !important; }
  </style>
  <div class="wc" role="dialog" aria-label="Wait Cards">
    <div class="top"><button class="skip" title="Show another card">Skip</button><span class="goal"></span><button class="skip snooze" title="Hide cards for 1 hour">Snooze 1h</button><button class="x" aria-label="Close">×</button></div>
    <div class="scores"></div>
    <div class="card" tabindex="0" role="button" aria-label="Flip card">
      <div class="q"></div><div class="typed" hidden></div><div class="a" hidden></div><div class="hint">Click to flip</div>
    </div>
    <form class="type" hidden><input placeholder="Type your answer, press Enter" aria-label="Your answer" autocomplete="off"><button class="b" style="flex:0 0 auto">Check</button></form>
    <div class="grade" hidden><button class="b again">Again</button><button class="b got">Got it</button></div>
    <button class="b make" hidden>Make cards from this answer</button>
  </div>`;
  const $ = s => root.querySelector(s);
  const wc = $('.wc');

  function place() {
    const c = settings?.corner || 'br';
    host.style.cssText = `position:fixed;z-index:2147483646;${c[0] === 't' ? 'top:72px' : 'bottom:110px'};${c[1] === 'l' ? 'left:20px' : 'right:20px'};`;
    const t = settings?.theme || 'auto';
    const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    wc.className = 'wc' + (dark ? ' dark' : '') + (['chalk', 'court', 'night'].includes(t) ? ' ' + t : '') + (shown ? ' on' : '');
  }

  function show() {
    if (!host.isConnected) document.documentElement.appendChild(host);
    clearTimeout(hideTimer);
    shown = true;
    requestAnimationFrame(() => wc.classList.add('on'));
  }
  function hide() {
    shown = false; wc.classList.remove('on');
    setTimeout(() => { if (!shown) host.remove(); }, 200);
  }
  function hideSoon(ms) {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { if (!hovering && !thinking) hide(); else hideSoon(1500); }, ms);
  }

  function renderCard() {
    $('.card').hidden = !current;
    $('.grade').hidden = true;
    $('.typed').hidden = true;
    $('.skip').hidden = cards.length < 2;
    const typing = !!(current && settings?.typeAnswer);
    $('.type').hidden = !typing;
    $('.type input').value = '';
    if (!current) return;
    const f = Store.face(current);
    $('.q').textContent = f.q;
    $('.a').textContent = f.a;
    $('.a').hidden = true;
    $('.hint').hidden = typing;
  }
  function flip() {
    if (!current || !$('.a').hidden) return;
    $('.a').hidden = false; $('.hint').hidden = true; $('.grade').hidden = false; $('.type').hidden = true;
  }
  function check() {
    const typed = $('.type input').value;
    if (!typed.trim()) return flip();
    const ok = SRS.matches(typed, Store.face(current).a);
    $('.typed').hidden = false;
    $('.typed').className = 'typed ' + (ok ? 'ok' : 'no');
    $('.typed').textContent = (ok ? 'Right: ' : 'You typed: ') + typed;
    flip();
    (ok ? $('.got') : $('.again')).focus();
  }

  function renderGoal(stats) {
    const today = stats.day === new Date().toDateString() ? stats.reviewedToday : 0;
    $('.goal').textContent = settings?.dailyGoal ? `${today}/${settings.dailyGoal} today` : '';
  }

  function renderScores(scores) {
    const box = $('.scores');
    box.textContent = '';
    if (!settings?.showScores) return;
    for (const g of Scores.pickForTile(scores.games || [], settings)) {
      const l = Scores.label(g);
      const hidden = settings.spoilerSafe && g.state !== 'pre' && !revealed.has(g.league + g.id);
      const row = document.createElement('div');
      row.className = 'row' + (hidden ? ' hidden' : '');
      row.innerHTML = '<span class="t"></span><span class="d"></span><b></b><span class="d"></span>';
      row.children[0].textContent = l.title;
      row.children[1].textContent = g.state === 'in' ? 'LIVE' : '';
      row.children[1].className = g.state === 'in' ? 'd live' : 'd';
      row.children[2].textContent = hidden ? 'Tap to show score' : l.line;
      row.children[3].textContent = hidden ? '' : l.detail;
      if (hidden) row.children[2].addEventListener('click', () => { revealed.add(g.league + g.id); renderScores(scores); });
      box.appendChild(row);
    }
  }

  async function onStart() {
    if (!alive()) return stop();
    const st = await Store.get('decks', 'settings', 'scores', 'stats');
    settings = st.settings;
    if (Store.isPaused(settings) || settings.sites?.[site.id] === false) return;
    chrome.runtime.sendMessage({ type: 'refreshScores' }).catch(() => {});
    cards = Store.activeCards(st.decks);
    current = SRS.nextCard(cards);
    $('.make').hidden = true;
    place(); renderCard(); renderScores(st.scores); renderGoal(st.stats);
    if (!current && !$('.scores').children.length) return;
    waitStart = Date.now();
    show();
  }

  async function onEnd() {
    if (!alive()) return stop();
    if (waitStart) chrome.runtime.sendMessage({ type: 'wait', ms: Date.now() - waitStart }).catch(() => {});
    waitStart = 0; // counted even if the bubble was closed early: the card was still shown
    if (!shown) return;
    $('.make').hidden = !document.querySelector(site.answer);
    if (!settings?.stay) hideSoon(4000);
  }

  let grading = false;
  async function grade(gotIt) {
    if (!current || grading || !alive()) return;
    grading = true; // a double click must not count twice
    const was = current;
    const done = await Store.saveReview(was, gotIt).finally(() => { grading = false; });
    cards = done ? cards.map(c => (c.id === done.id ? done : c)) : cards.filter(c => c.id !== was.id);
    current = thinking ? SRS.nextCard(cards, Date.now(), was.id) : null;
    renderCard();
    renderGoal((await Store.get('stats')).stats);
    if (!thinking) hideSoon(1200);
  }

  $('.card').addEventListener('click', () => { if (!settings?.typeAnswer || !$('.a').hidden) flip(); else $('.type input').focus(); });
  $('.card').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  $('.type').addEventListener('submit', e => { e.preventDefault(); check(); });
  // Keep the AI site's own shortcuts from eating what you type in the bubble.
  for (const ev of ['keydown', 'keyup', 'keypress']) $('.type input').addEventListener(ev, e => e.stopPropagation());
  $('.got').addEventListener('click', () => grade(true));
  $('.again').addEventListener('click', () => grade(false));
  $('.skip').addEventListener('click', () => { if (current) { current = SRS.nextCard(cards, Date.now(), current.id); renderCard(); } });
  $('.x').addEventListener('click', hide);
  $('.snooze').addEventListener('click', async () => {
    hide();
    if (!alive()) return;
    const { settings: st } = await Store.get('settings');
    await Store.set({ settings: { ...st, pausedUntil: Date.now() + 3600e3 } });
  });
  $('.make').addEventListener('click', () => {
    const all = document.querySelectorAll(site.answer);
    const text = (all[all.length - 1]?.innerText || '').slice(0, 12000);
    if (text && alive()) chrome.runtime.sendMessage({ type: 'makeCards', text });
    hide();
  });
  wc.addEventListener('mouseenter', () => { hovering = true; });
  wc.addEventListener('mouseleave', () => { hovering = false; });

  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== 'local' || !shown) return;
    if (ch.settings) { settings = { ...settings, ...ch.settings.newValue }; place(); }
    if (ch.scores) renderScores(ch.scores.newValue);
  });

  // ---- watch the page; check at most once per frame ----
  let queued = false;
  function tick() {
    queued = false;
    const t = isThinking();
    if (t === thinking) return;
    thinking = t;
    (t ? onStart : onEnd)().catch(() => {});
  }
  const mo = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(tick); } });
  mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-testid', 'aria-label', 'data-is-streaming', 'class', 'disabled'] });
  function stop() { mo.disconnect(); host.remove(); } // extension was reloaded or removed
})();
