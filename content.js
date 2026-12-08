// Watches the AI site. While the AI is writing, shows one flashcard (and scores) in a small bubble.
(() => {
  const site = SITES.find(s => s.host.test(location.hostname));
  if (!site) return;

  let thinking = false, shown = false, hovering = false, hideTimer = 0, current = null, cards = [];
  const alive = () => { try { return !!chrome.runtime?.id; } catch { return false; } };

  const isThinking = () => site.stop.some(sel => { try { return !!document.querySelector(sel); } catch { return false; } });

  // ---- bubble UI (Shadow DOM so the site's CSS cannot touch it) ----
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;right:20px;bottom:110px;z-index:2147483646;';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `
  <style>
    :host { all: initial; }
    .wc { width: 300px; font: 14px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; color: #1d1f23;
      background: #fff; border: 1px solid #d9dce1; border-radius: 12px; box-shadow: 0 6px 24px rgba(0,0,0,.14);
      overflow: hidden; opacity: 0; transform: translateY(8px); transition: opacity .18s, transform .18s; }
    .wc.on { opacity: 1; transform: none; }
    .top { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px 0; font-size: 12px; color: #6a707a; }
    .x { border: 0; background: none; font-size: 18px; line-height: 1; color: #6a707a; cursor: pointer; padding: 2px 4px; }
    .scores { padding: 6px 12px 0; display: grid; gap: 4px; }
    .row { display: grid; grid-template-columns: 1fr auto; gap: 2px 8px; font-size: 12.5px; padding: 6px 8px; background: #f3f4f6; border-radius: 8px; }
    .row b { font-weight: 600; } .row .d { color: #6a707a; font-size: 11.5px; text-align: right; }
    .row .t { color: #6a707a; font-size: 11.5px; } .live { color: #c2261b; font-weight: 600; }
    .card { margin: 8px 12px; padding: 14px; min-height: 64px; border-radius: 10px; background: #f8f8fa; cursor: pointer; outline: none; }
    .card:focus-visible { box-shadow: 0 0 0 2px #2f6fed; }
    .q { font-weight: 600; } .a { margin-top: 8px; padding-top: 8px; border-top: 1px dashed #cfd3d9; }
    .hint { margin-top: 6px; font-size: 11.5px; color: #8a9099; }
    .grade { display: flex; gap: 8px; padding: 0 12px 12px; }
    .grade button, .make { flex: 1; border: 1px solid #d9dce1; background: #fff; border-radius: 8px; padding: 7px; font: inherit; cursor: pointer; }
    .grade .got { background: #1d1f23; color: #fff; border-color: #1d1f23; }
    .make { display: block; width: calc(100% - 24px); margin: 0 12px 12px; font-size: 12.5px; }
    [hidden] { display: none !important; }
    @media (prefers-color-scheme: dark) {
      .wc { background: #202226; color: #eceef1; border-color: #3a3e45; }
      .card, .row { background: #2a2d33; } .grade button, .make { background: #2a2d33; color: #eceef1; border-color: #3a3e45; }
      .grade .got { background: #eceef1; color: #1d1f23; } .a { border-color: #4a4f57; }
    }
  </style>
  <div class="wc" role="dialog" aria-label="Wait Cards">
    <div class="top"><span class="tag">While you wait</span><button class="x" aria-label="Close">×</button></div>
    <div class="scores"></div>
    <div class="card" tabindex="0" role="button" aria-label="Flip card">
      <div class="q"></div><div class="a" hidden></div><div class="hint">Click to flip</div>
    </div>
    <div class="grade" hidden><button class="again">Again</button><button class="got">Got it</button></div>
    <button class="make" hidden>Make cards from this answer</button>
  </div>`;
  const $ = s => root.querySelector(s);
  const wc = $('.wc');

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
    if (!current) return;
    $('.q').textContent = current.q;
    $('.a').textContent = current.a;
    $('.a').hidden = true;
    $('.hint').hidden = false;
  }
  function flip() {
    if (!current || !$('.a').hidden) return;
    $('.a').hidden = false; $('.hint').hidden = true; $('.grade').hidden = false;
  }

  function renderScores(scores, settings) {
    const box = $('.scores');
    box.textContent = '';
    if (!settings.showScores) return;
    for (const g of Scores.pickForTile(scores.games || [], settings)) {
      const l = Scores.label(g);
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = '<span class="t"></span><span class="d"></span><b></b><span></span>';
      row.children[0].textContent = l.title;
      row.children[1].textContent = g.state === 'in' ? 'LIVE' : '';
      row.children[1].className = g.state === 'in' ? 'd live' : 'd';
      row.children[2].textContent = l.line;
      row.children[3].textContent = l.detail;
      row.children[3].className = 'd';
      box.appendChild(row);
    }
  }

  async function onStart() {
    if (!alive()) return stop();
    const { decks, settings, scores } = await Store.get('decks', 'settings', 'scores');
    if (settings.paused) return;
    chrome.runtime.sendMessage({ type: 'refreshScores' }).catch(() => {});
    cards = Store.activeCards(decks);
    current = SRS.nextCard(cards);
    $('.make').hidden = true;
    renderCard();
    renderScores(scores, settings);
    if (!current && !$('.scores').children.length) return;
    show();
  }

  async function onEnd() {
    if (!shown) return;
    if (!alive()) return stop();
    $('.make').hidden = !document.querySelector(site.answer);
    const { settings } = await Store.get('settings');
    if (!settings.stay) hideSoon(4000);
  }

  async function grade(gotIt) {
    if (!current || !alive()) return;
    const done = await Store.saveReview(current, gotIt);
    cards = cards.map(c => (c.id === done.id ? done : c));
    current = thinking ? SRS.nextCard(cards, Date.now(), done.id) : null;
    renderCard();
    if (!thinking) hideSoon(1200);
  }

  $('.card').addEventListener('click', flip);
  $('.card').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  $('.got').addEventListener('click', () => grade(true));
  $('.again').addEventListener('click', () => grade(false));
  $('.x').addEventListener('click', hide);
  $('.make').addEventListener('click', () => {
    const all = document.querySelectorAll(site.answer);
    const text = (all[all.length - 1]?.innerText || '').slice(0, 12000);
    if (text && alive()) chrome.runtime.sendMessage({ type: 'makeCards', text });
    hide();
  });
  wc.addEventListener('mouseenter', () => { hovering = true; });
  wc.addEventListener('mouseleave', () => { hovering = false; });

  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === 'local' && ch.scores && shown) Store.get('settings').then(({ settings }) => renderScores(ch.scores.newValue, settings));
  });

  // ---- watch the page; check at most once per frame ----
  let queued = false;
  function check() {
    queued = false;
    const t = isThinking();
    if (t === thinking) return;
    thinking = t;
    (t ? onStart : onEnd)().catch(() => {});
  }
  const mo = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(check); } });
  mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-testid', 'aria-label', 'data-is-streaming', 'class'] });
  function stop() { mo.disconnect(); host.remove(); } // extension was reloaded or removed
})();
