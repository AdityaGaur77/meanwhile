// Turns text into flashcards with whatever AI the user picked. Runs only in the options page.
// Keys stay in chrome.storage.local and go only to the provider the user chose.
const AI = (() => {
  const PROVIDERS = {
    copy: { name: 'My own ChatGPT / Claude / Gemini chat (no key, uses your subscription)' },
    builtin: { name: "Chrome's built-in AI (free, runs on your computer)" },
    gemini: { name: 'Gemini API key (free tier at aistudio.google.com)', origin: 'https://generativelanguage.googleapis.com/*', model: 'gemini-2.5-flash', key: true },
    openai: { name: 'OpenAI API key', origin: 'https://api.openai.com/*', model: 'gpt-4.1-mini', key: true },
    anthropic: { name: 'Anthropic (Claude) API key', origin: 'https://api.anthropic.com/*', model: 'claude-haiku-5-5', key: true },
    ollama: { name: 'Ollama on this computer (free, local)', origin: 'http://localhost:11434/*', model: 'llama3.2' },
  };

  const prompt = (text, n = 12) =>
`Make up to ${n} flashcards that help a student remember the key facts in the text below.
Rules: one card per line, question, then a TAB character, then a short answer. No numbering, no extra text.

TEXT:
${text}`;

  async function post(url, headers, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.message || j.error || `HTTP ${r.status}`);
    return j;
  }

  async function run(provider, p, settings) {
    const key = settings.keys?.[provider] || '';
    const model = settings.models?.[provider] || PROVIDERS[provider]?.model;
    if (PROVIDERS[provider]?.key && !key) throw new Error('Add your API key first (AI settings below).');
    switch (provider) {
      case 'builtin': {
        if (!('LanguageModel' in self)) throw new Error("Chrome's built-in AI is not available in this Chrome. Pick another option.");
        if ((await LanguageModel.availability()) === 'unavailable') throw new Error("This computer can't run Chrome's built-in AI. Pick another option.");
        const s = await LanguageModel.create({ expectedOutputs: [{ type: 'text', languages: ['en'] }] });
        try { return await s.prompt(p); } finally { s.destroy(); }
      }
      case 'gemini': {
        const j = await post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          { 'x-goog-api-key': key }, { contents: [{ parts: [{ text: p }] }] });
        return j.candidates?.[0]?.content?.parts?.map(x => x.text).join('') || '';
      }
      case 'openai': {
        const j = await post('https://api.openai.com/v1/chat/completions', { authorization: `Bearer ${key}` },
          { model, messages: [{ role: 'user', content: p }] });
        return j.choices?.[0]?.message?.content || '';
      }
      case 'anthropic': {
        const j = await post('https://api.anthropic.com/v1/messages',
          { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
          { model, max_tokens: 2000, messages: [{ role: 'user', content: p }] });
        return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      }
      case 'ollama': {
        const j = await post('http://localhost:11434/api/generate', {}, { model, prompt: p, stream: false });
        return j.response || '';
      }
      default: throw new Error('Pick an AI option first.');
    }
  }

  async function makeCards(text, settings) {
    const out = await run(settings.provider, prompt(text), settings);
    const cards = Importers.parse(out);
    if (!cards.length) throw new Error('The AI answered, but not in card format. Try again or try another option.');
    return cards;
  }

  return { PROVIDERS, prompt, makeCards };
})();
