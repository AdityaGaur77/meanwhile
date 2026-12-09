const test = require('node:test');
const assert = require('node:assert');
const Themes = require('../themes.js');

const lum = hex => {
  const c = hex.slice(1).match(/../g).map(x => parseInt(x, 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const KEYS = ['bg', 'ink', 'soft', 'line', 'panel', 'card', 'btn', 'btnInk', 'ok', 'bad', 'accent'];

test('every theme has every color and is easy to read', () => {
  for (const [id, t] of Object.entries(Themes.LIST)) {
    assert.deepStrictEqual(Object.keys(t.v).sort(), [...KEYS].sort(), id);
    for (const k of KEYS) assert.match(t.v[k], /^#[0-9a-f]{6}$/, `${id}.${k}`);
    assert.ok(ratio(t.v.ink, t.v.bg) >= 4.5, `${id} ink/bg ${ratio(t.v.ink, t.v.bg).toFixed(2)}`);
    assert.ok(ratio(t.v.ink, t.v.card) >= 4.5, `${id} ink/card ${ratio(t.v.ink, t.v.card).toFixed(2)}`);
    assert.ok(ratio(t.v.btnInk, t.v.btn) >= 4.5, `${id} btnInk/btn ${ratio(t.v.btnInk, t.v.btn).toFixed(2)}`);
    assert.ok(ratio(t.v.soft, t.v.bg) >= 3, `${id} soft/bg ${ratio(t.v.soft, t.v.bg).toFixed(2)}`);
    assert.ok(ratio(t.v.bad, t.v.panel) >= 3, `${id} bad/panel ${ratio(t.v.bad, t.v.panel).toFixed(2)}`);
  }
});

test('old saved choices still work, free ones stay free', () => {
  for (const id of ['auto', 'light', 'dark', 'chalk', 'court', 'night']) assert.ok(Themes.CHOICES.includes(id));
  for (const id of ['light', 'dark', 'pitch', 'highlighter']) assert.strictEqual(Themes.isPro(id), false);
  assert.ok(Object.values(Themes.LIST).filter(t => t.pro).length >= 5);
});

test('locked and unknown themes fall back to auto', () => {
  assert.strictEqual(Themes.effective('night', false, false), 'light');
  assert.strictEqual(Themes.effective('night', false, true), 'dark');
  assert.strictEqual(Themes.effective('night', true, false), 'night');
  assert.strictEqual(Themes.effective('pitch', false, true), 'pitch');
  assert.strictEqual(Themes.effective('nope', true, false), 'light');
});

test('apply sets the CSS variables', () => {
  const set = {}; const el = { style: { setProperty: (k, v) => { set[k] = v; } } };
  Themes.apply(el, 'terminal', true, false);
  assert.strictEqual(set['--bg'], '#050805');
  assert.strictEqual(set['--btn-ink'], '#050805');
  assert.ok(set['--font'].includes('monospace'));
});

test('"My colors" is Pro and always readable', () => {
  assert.strictEqual(Themes.isPro('custom'), true);
  assert.strictEqual(Themes.effective('custom', false, false), 'light');
  assert.strictEqual(Themes.effective('custom', true, false), 'custom');
  for (let i = 0; i < 4096; i += 7) {
    const hex = '#' + [i >> 8, (i >> 4) & 15, i & 15].map(x => (x * 17).toString(16).padStart(2, '0')).join('');
    const v = Themes.custom({ bg: hex, accent: hex }).v;
    assert.ok(ratio(v.ink, v.bg) >= 4.5 && ratio(v.btnInk, v.btn) >= 4.5 && ratio(v.soft, v.bg) >= 3, hex);
  }
  assert.strictEqual(Themes.custom({ bg: 'red;}', accent: 'x' }).v.bg, '#ffffff'); // junk is not put into CSS
});
