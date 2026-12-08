// How to tell each AI site is "thinking". These sites change their HTML often:
// when a card stops showing on one site, fix its selectors here and nowhere else.
const SITES = [
  {
    id: 'chatgpt', host: /(^|\.)chatgpt\.com$|^chat\.openai\.com$/,
    stop: ['button[data-testid="stop-button"]', 'button[aria-label*="stop streaming" i]'],
    answer: '[data-message-author-role="assistant"]',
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
];
