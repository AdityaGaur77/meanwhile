// How to tell each AI site is "thinking". These sites change their HTML often:
// when a card stops showing on one site, fix its selectors here and nowhere else.
const SITES = [
  {
    id: 'chatgpt', host: /(^|\.)chatgpt\.com$|^chat\.openai\.com$/,
    // Checked live on Dec 7 2026: a turn is data-talvt-turn-state="in_progress" and the button is "Stop".
    stop: ['[data-talvt-turn-state="in_progress"]', 'button[aria-label="Stop"]', 'button[data-testid="stop-button"]', 'button[aria-label*="stop streaming" i]'],
    answer: '[data-conversation-role="assistant"], [data-message-author-role="assistant"]',
  },
  {
    id: 'claude', host: /(^|\.)claude\.ai$/,
    stop: ['[data-is-streaming="true"]', 'button[aria-label="Stop response"]', 'button[aria-label*="stop" i][aria-label*="response" i]'],
    answer: '.font-claude-response, .font-claude-message, [data-is-streaming]',
  },
  {
    id: 'gemini', host: /(^|\.)gemini\.google\.com$/,
    stop: ['button[aria-label*="Stop response" i]', 'button.send-button.stop', 'mat-icon[fonticon="stop"]'],
    answer: 'model-response message-content, model-response',
  },
  // Below: checked by hand on Dec 7 2026 (card shows). Copilot needs a recheck on copilot.com.
  {
    id: 'perplexity', name: 'Perplexity', host: /(^|\.)perplexity\.ai$/,
    stop: ['button[aria-label*="Stop" i]', 'button[data-testid*="stop" i]'],
    answer: '.prose',
  },
  {
    id: 'copilot', name: 'Microsoft Copilot', host: /^copilot\.microsoft\.com$|(^|\.)copilot\.com$/, // moved to copilot.com in 2026
    stop: ['button[aria-label*="Stop" i]', 'button[data-testid*="stop" i]'],
    answer: '[data-content="ai-message"], [class*="ai-message"]',
  },
  {
    id: 'deepseek', name: 'DeepSeek', host: /^chat\.deepseek\.com$/,
    stop: ['button[aria-label*="Stop" i]', 'div[role="button"][aria-label*="stop" i]'],
    answer: '.ds-markdown',
  },
  {
    id: 'grok', name: 'Grok', host: /(^|\.)grok\.com$/,
    stop: ['button[aria-label*="Stop" i]'],
    answer: '.message-bubble',
  },
  {
    id: 'mistral', name: 'Le Chat (Mistral)', host: /^chat\.mistral\.ai$/,
    stop: ['button[aria-label*="Stop" i]'],
    answer: '[data-message-author-role="assistant"], .prose',
  },
];
for (const s of SITES) s.name ||= { chatgpt: 'ChatGPT', claude: 'Claude', gemini: 'Gemini' }[s.id];

