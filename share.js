// Share a deck as a text code ("WC1:...") that a friend pastes into Import. No server needed.
const Share = (() => {
  const PREFIX = 'WC1:';
  const MAX_CODE = 2_000_000;
  const MAX_JSON = 20_000_000; // a tiny code can unzip to gigabytes: stop early

  const toB64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const fromB64 = str => Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

  async function encode(deck) {
    const data = { n: deck.name, c: deck.cards.map(c => [c.q, c.a]) };
    return PREFIX + toB64(await pipe(new TextEncoder().encode(JSON.stringify(data)), new CompressionStream('gzip')));
  }

  const isCode = text => String(text).trim().startsWith(PREFIX);

  // Returns { name, cards: [{q, a}] } or throws. The code comes from a stranger: check everything.
  async function decode(text) {
    const code = String(text).trim();
    if (!code.startsWith(PREFIX) || code.length > MAX_CODE) throw new Error('Not a Wait Cards share code.');
    const reader = new Blob([fromB64(code.slice(PREFIX.length))]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const parts = []; let size = 0;
    for (let r; !(r = await reader.read()).done;) {
      size += r.value.length;
      if (size > MAX_JSON) { reader.cancel(); throw new Error('That share code is too big.'); }
      parts.push(r.value);
    }
    const json = await new Blob(parts).text();
    const d = JSON.parse(json);
    if (!d || typeof d.n !== 'string' || !Array.isArray(d.c)) throw new Error('Broken share code.');
    const cards = d.c.filter(x => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string' && x[0].trim() && x[1].trim())
      .slice(0, 5000).map(([q, a]) => ({ q: q.slice(0, 2000), a: a.slice(0, 2000) }));
    return { name: d.n.slice(0, 80) || 'Shared deck', cards };
  }

  return { encode, decode, isCode };
})();
if (typeof module !== 'undefined') module.exports = Share;
