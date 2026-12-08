// Sports Corner data. ESPN's public scoreboard feed: free, no key, but unofficial,
// so every URL lives here and a broken league fails alone.
const Scores = (() => {
  const API = 'https://site.api.espn.com/apis/site/v2/sports/';
  const LEAGUES = {
    f1: { name: 'F1', path: 'racing/f1', kind: 'race' },
    nba: { name: 'NBA', path: 'basketball/nba' },
    nfl: { name: 'NFL', path: 'football/nfl' },
    epl: { name: 'Premier League', path: 'soccer/eng.1' },
    ucl: { name: 'Champions League', path: 'soccer/uefa.champions' },
    mls: { name: 'MLS', path: 'soccer/usa.1' },
    cricket: { name: 'Cricket', kind: 'cricket', url: 'https://site.web.api.espn.com/apis/site/v2/sports/cricket/scorepanel' },
  };
  const ORDER = { in: 0, pre: 1, post: 2 };

  const scoreboardUrl = key => LEAGUES[key].url || API + LEAGUES[key].path + '/scoreboard';
  const teamsUrl = key => (LEAGUES[key].path && LEAGUES[key].kind !== 'race' ? API + LEAGUES[key].path + '/teams' : null);

  const side = c => ({
    id: String(c.team?.id ?? ''), abbr: c.team?.abbreviation || '', name: c.team?.displayName || c.team?.name || '',
    score: typeof c.score === 'object' ? c.score?.displayValue ?? '' : c.score ?? '',
  });
  const statusOf = s => ({ state: s?.type?.state || 'pre', detail: s?.type?.shortDetail || s?.summary || s?.type?.description || '' });

  // ESPN page for the game; only https espn.com links are kept.
  const linkOf = e => { const h = (e.links || []).find(l => /^https:\/\/(www\.)?espn\.com\//.test(l?.href || ''))?.href; return h || ''; };

  function teamGame(league, e, leagueName) {
    const comp = e.competitions?.[0];
    const cs = comp?.competitors || [];
    const home = cs.find(c => c.homeAway === 'home') || cs[0];
    const away = cs.find(c => c.homeAway === 'away') || cs[1];
    if (!home || !away) return null;
    return { league, leagueName, id: String(e.id), link: linkOf(e), start: Date.parse(e.date) || 0, ...statusOf(e.status || comp.status), home: side(home), away: side(away) };
  }

  function raceGame(e) {
    const comps = e.competitions || [];
    // The live session, else the last finished one, else the next one.
    const pick = comps.find(c => c.status?.type?.state === 'in')
      || [...comps].reverse().find(c => c.status?.type?.state === 'post')
      || comps[0];
    const st = statusOf(pick?.status || e.status);
    const top = (pick?.competitors || []).slice().sort((a, b) => (a.order ?? 99) - (b.order ?? 99)).slice(0, 3)
      .map(c => (c.athlete?.shortName || c.athlete?.displayName || '?'));
    const session = pick?.type?.abbreviation || '';
    return { league: 'f1', leagueName: 'F1', id: String(e.id), link: linkOf(e), name: e.name || e.shortName || 'F1', session,
      start: Date.parse(pick?.date || e.date) || 0, state: st.state, detail: [session, st.detail].filter(Boolean).join(' · '), top };
  }

  function normalize(key, json) {
    if (!json) return [];
    if (LEAGUES[key]?.kind === 'race') return (json.events || []).map(raceGame);
    if (LEAGUES[key]?.kind === 'cricket') {
      return (json.scores || []).flatMap(s => (s.events || []).map(e => teamGame('cricket', e, s.leagues?.[0]?.name || 'Cricket'))).filter(Boolean);
    }
    return (json.events || []).map(e => teamGame(key, e, LEAGUES[key]?.name || key)).filter(Boolean);
  }

  // settings.leagues: ['f1','nfl']; settings.teams: { nfl: ['26'], cricket: ['india'] } (ids, or name text for cricket)
  function followed(game, settings) {
    if (!(settings.leagues || []).includes(game.league)) return false;
    const want = (settings.teams || {})[game.league] || [];
    if (!want.length || game.league === 'f1') return true;
    return [game.home, game.away].some(t => want.some(w => w === t.id || (w.length > 1 && t.name.toLowerCase().includes(String(w).toLowerCase()))));
  }

  function pickForTile(games, settings, now = Date.now(), max = 3) {
    return games.filter(g => followed(g, settings))
      .sort((a, b) => ORDER[a.state] - ORDER[b.state] || (a.state === 'post' ? b.start - a.start : a.start - b.start))
      .filter(g => g.state !== 'post' || now - g.start < 2 * 24 * 3600 * 1000)
      .slice(0, max);
  }

  // Poll every minute when something we follow is live or starts within 15 min.
  const needsFastPoll = (games, settings, now = Date.now()) =>
    games.some(g => followed(g, settings) && (g.state === 'in' || (g.state === 'pre' && g.start - now < 15 * 60 * 1000 && g.start > now - 3600 * 1000)));

  async function fetchAll(settings, fetchFn = fetch) {
    const games = [], errors = [];
    await Promise.all((settings.leagues || []).filter(k => LEAGUES[k]).map(async k => {
      try {
        const r = await fetchFn(scoreboardUrl(k));
        if (!r.ok) throw new Error('HTTP ' + r.status);
        games.push(...normalize(k, await r.json()));
      } catch (e) { errors.push(k + ': ' + e.message); }
    }));
    return { updated: Date.now(), games, errors };
  }

  async function fetchTeams(key, fetchFn = fetch) {
    const url = teamsUrl(key);
    if (!url) return [];
    const j = await (await fetchFn(url)).json();
    return (j.sports?.[0]?.leagues?.[0]?.teams || []).map(t => ({ id: String(t.team.id), name: t.team.displayName, abbr: t.team.abbreviation }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  function label(g) {
    if (g.league === 'f1') return { title: g.name, line: g.top.length ? g.top.map((n, i) => `${i + 1}. ${n}`).join('  ') : 'Starts ' + new Date(g.start).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }), detail: g.detail };
    const when = g.state === 'pre' ? new Date(g.start).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : g.detail;
    const s = (t) => `${t.abbr || t.name}${g.state === 'pre' || t.score === '' ? '' : ' ' + t.score}`;
    return { title: g.leagueName, line: `${s(g.away)}  @  ${s(g.home)}`, detail: when };
  }

  // Alerts for followed games: started, score changed, finished. F1 per session.
  function diff(oldGames, newGames, settings) {
    const a = settings.alerts || {};
    if (!a.on) return [];
    const before = new Map((oldGames || []).map(g => [g.league + g.id, g]));
    const out = [];
    for (const g of newGames) {
      if (!followed(g, settings)) continue;
      const o = before.get(g.league + g.id);
      if (!o) continue; // first time we see it: no alert
      const l = label(g);
      const started = g.state === 'in' && (o.state !== 'in' || o.session !== g.session); // F1 moves session to session
      if (a.starts && started) out.push({ id: g.id, link: g.link, title: `${l.title}: started`, message: g.league === 'f1' ? g.detail : l.line });
      else if (a.finals && o.state === 'in' && g.state === 'post') out.push({ id: g.id, link: g.link, title: `${l.title}: final`, message: l.line });
      else if (a.scores && g.state === 'in' && g.league !== 'f1' && (o.home.score !== g.home.score || o.away.score !== g.away.score))
        out.push({ id: g.id, link: g.link, title: `${l.title}: score`, message: `${l.line} · ${l.detail}` });
    }
    return out;
  }

  return { LEAGUES, diff, normalize, followed, pickForTile, needsFastPoll, fetchAll, fetchTeams, label, scoreboardUrl };
})();
if (typeof module !== 'undefined') module.exports = Scores;
