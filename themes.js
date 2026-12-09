// Color schemes for the bubble, popup, study page and settings page. Each one sets CSS variables.
// Pro themes are shown in the picker but locked until Pro works.
const Themes = (() => {
  const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
  const T = (name, pro, v, font = SANS) => ({ name, pro, font, v });
  const LIST = {
    light: T('Light', false, { bg: '#ffffff', ink: '#1d1f23', soft: '#5f6670', line: '#d9dce1', panel: '#f3f4f6', card: '#f8f8fa', btn: '#1d1f23', btnInk: '#ffffff', ok: '#1a7f45', bad: '#c2261b', accent: '#2f6fed' }),
    dark: T('Dark', false, { bg: '#202226', ink: '#eceef1', soft: '#a3aab4', line: '#3a3e45', panel: '#2a2d33', card: '#2a2d33', btn: '#eceef1', btnInk: '#1d1f23', ok: '#4cc38a', bad: '#ff7a6e', accent: '#7aa2ff' }),
    pitch: T('Pitch', false, { bg: '#14532d', ink: '#f0fdf4', soft: '#bfe3cb', line: '#2f6f46', panel: '#1b6337', card: '#1b6337', btn: '#f0fdf4', btnInk: '#14532d', ok: '#bbf7d0', bad: '#fecaca', accent: '#fde047' }),
    highlighter: T('Highlighter', false, { bg: '#fff59a', ink: '#26231a', soft: '#57512a', line: '#e3d65a', panel: '#ffef6b', card: '#fffbd1', btn: '#26231a', btnInk: '#fff59a', ok: '#166534', bad: '#b91c1c', accent: '#be185d' }),
    chalk: T('Chalkboard', true, { bg: '#2b3530', ink: '#f1efe6', soft: '#bcc6bf', line: '#46534c', panel: '#35413a', card: '#35413a', btn: '#f1efe6', btnInk: '#2b3530', ok: '#9be0b4', bad: '#ffb4a8', accent: '#f6d365' }, '"Comic Sans MS", "Segoe Print", ' + SANS),
    court: T('Court', true, { bg: '#fff7ed', ink: '#3b2412', soft: '#74533b', line: '#f0d6bd', panel: '#fde8d4', card: '#fdeedd', btn: '#b93a0a', btnInk: '#ffffff', ok: '#15803d', bad: '#b91c1c', accent: '#c2410c' }),
    night: T('Night game', true, { bg: '#0f1a33', ink: '#e7ecf7', soft: '#a3b1cc', line: '#233457', panel: '#17264a', card: '#17264a', btn: '#7aa2ff', btnInk: '#0f1a33', ok: '#6ee7a8', bad: '#ff8f8f', accent: '#ffd166' }),
    fastest: T('Fastest lap', true, { bg: '#0b0b0f', ink: '#f4f4f6', soft: '#a3a3b0', line: '#2a2a33', panel: '#17171d', card: '#17171d', btn: '#b57bff', btnInk: '#0b0b0f', ok: '#4ade80', bad: '#f87171', accent: '#b57bff' }),
    rink: T('Ice rink', true, { bg: '#eef6fb', ink: '#0f2a3d', soft: '#44606f', line: '#c9dfeb', panel: '#dcecf6', card: '#f7fbfe', btn: '#b4152b', btnInk: '#ffffff', ok: '#0f766e', bad: '#b4152b', accent: '#1d4ed8' }),
    blueprint: T('Blueprint', true, { bg: '#1d4e89', ink: '#f0f6ff', soft: '#c3d5ec', line: '#3a6ba8', panel: '#235a9a', card: '#235a9a', btn: '#f0f6ff', btnInk: '#1d4e89', ok: '#a7f3d0', bad: '#fecaca', accent: '#fde68a' }, 'ui-monospace, "Cascadia Mono", Consolas, monospace'),
    terminal: T('Terminal', true, { bg: '#050805', ink: '#6bff8f', soft: '#46b663', line: '#143d1f', panel: '#0b140d', card: '#0b140d', btn: '#6bff8f', btnInk: '#050805', ok: '#6bff8f', bad: '#ff6b6b', accent: '#6bff8f' }, 'ui-monospace, "Cascadia Mono", Consolas, monospace'),
    redpen: T('Red pen', true, { bg: '#ffffff', ink: '#1f2937', soft: '#5b6472', line: '#e5e7eb', panel: '#fef2f2', card: '#fffafa', btn: '#c81e1e', btnInk: '#ffffff', ok: '#15803d', bad: '#c81e1e', accent: '#c81e1e' }, 'Georgia, "Times New Roman", serif'),
  };
  // "auto" is not a scheme of its own: it follows the computer's light/dark setting.
  // "custom" (Pro): the user picks a background and an accent; the rest is worked out so text stays readable.
  const CHOICES = ['auto', ...Object.keys(LIST), 'custom'];
  const nameOf = id => (id === 'auto' ? 'Match my computer' : id === 'custom' ? 'My colors' : LIST[id]?.name || id);
  const isPro = id => id === 'custom' || !!LIST[id]?.pro;

  const rgb = h => h.slice(1).match(/../g).map(x => parseInt(x, 16));
  const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  const lum = h => { const c = rgb(h).map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const textOn = bg => (contrast('#ffffff', bg) >= contrast('#000000', bg) ? '#ffffff' : '#000000');
  const okHex = h => (/^#[0-9a-f]{6}$/i.test(h || '') ? h.toLowerCase() : null);
  function custom(c = {}) {
    const bg = okHex(c.bg) || '#ffffff', accent = okHex(c.accent) || '#2f6fed', ink = textOn(bg), dark = ink === '#ffffff';
    return T('My colors', true, { bg, ink, soft: mix(ink, bg, 0.2), line: mix(ink, bg, 0.78), panel: mix(ink, bg, 0.9), card: mix(ink, bg, 0.94),
      btn: accent, btnInk: textOn(accent), ok: dark ? '#86efac' : '#166534', bad: dark ? '#fca5a5' : '#b91c1c', accent });
  }
  const themeOf = (id, c) => (id === 'custom' ? custom(c) : LIST[id]);

  // The theme to really use: unknown ids and locked Pro themes fall back to auto.
  function effective(id, pro, prefersDark = false) {
    let t = (LIST[id] || id === 'custom') && (!isPro(id) || pro) ? id : 'auto';
    if (t === 'auto') t = prefersDark ? 'dark' : 'light';
    return t;
  }
  const kebab = k => k.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
  // Sets --bg, --ink, ... and --font on an element (a page root or the bubble).
  function apply(el, id, pro, prefersDark, customColors) {
    const t = themeOf(effective(id, pro, prefersDark), customColors);
    for (const [k, v] of Object.entries(t.v)) el.style.setProperty('--' + kebab(k), v);
    el.style.setProperty('--font', t.font);
    return t;
  }
  const prefersDark = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;

  // For the extension's own pages (popup, study, settings): paint now and again when the theme changes.
  async function paintPage() {
    const paint = async () => { const { settings: s } = await Store.get('settings'); apply(document.documentElement, s.theme, await Store.isPro(), prefersDark(), s.customColors); };
    await paint();
    chrome.storage.onChanged.addListener(ch => { if (ch.settings || ch.pro) paint(); });
  }

  return { LIST, CHOICES, nameOf, isPro, effective, apply, themeOf, custom, contrast, prefersDark, paintPage };
})();
if (typeof module !== 'undefined') module.exports = Themes;
