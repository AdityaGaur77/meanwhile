# Wait Cards

A Chrome extension that turns AI wait time into study time. While ChatGPT, Claude or Gemini is writing,
a flashcard pops up in the corner. **Sports Corner** shows live scores for your teams in the same bubble
(F1, NBA, NFL, Premier League, Champions League, MLS, cricket).

## Try it
1. Open `chrome://extensions`, turn on **Developer mode**.
2. Click **Load unpacked** and pick this folder.
3. The settings page opens. Pick your sports and teams.
4. Go to chatgpt.com, claude.ai or gemini.google.com and ask something long. A card shows while it writes.

## Making cards
- Type them (Decks → Edit), or paste a Quizlet / Anki export, CSV, or `Q: / A:` lines → **Import as cards**.
- **Copy prompt for my own chat**: free, no key. Paste the prompt into your own AI chat, paste its answer back, import.
- **Make cards with AI** (Pro): Chrome built-in AI, Gemini key (free tier), OpenAI key, Anthropic key, or Ollama.
- The bubble has **Make cards from this answer** after the AI finishes.

## Files
| File | What it does |
|---|---|
| `sites.js` | How each AI site shows it is "thinking". **Fix here when a site changes.** |
| `content.js` | Watches the site, shows the bubble |
| `srs.js` | Spaced repetition (5 boxes: 10 min, 1, 3, 7, 21 days) |
| `importers.js` | Paste → cards |
| `scores.js` | ESPN score feed (free, unofficial) and team filters |
| `ai.js` | AI providers for making cards |
| `store.js` | Saved data, free limits, `isPro()` |
| `background.js` | Score refresh (1 min while your game is live, else 30 min) |

## Tests
`npm test` (Node 18+, no installs). `test/harness.html` is a fake AI page for checking the bubble:
run `python -m http.server 8765` here and open `http://127.0.0.1:8765/test/harness.html`.

## Before the Chrome Web Store
- Replace the `isPro()` stored flag with ExtensionPay (needs an adult's Stripe account) and remove the
  Developer "Turn on Pro" switch in `options.html`.
- Check the selectors in `sites.js` on all three sites while signed in.
