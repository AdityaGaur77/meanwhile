# Wait Cards

A Chrome extension that turns AI wait time into study time. While ChatGPT, Claude or Gemini is writing,
a flashcard pops up in the corner. **Sports Corner** shows live scores for your teams in the same bubble
(F1, NBA, NFL, Premier League, Champions League, MLS, cricket).

## Try it
1. Open `chrome://extensions`, turn on **Developer mode**.
2. Click **Load unpacked** and pick this folder.
3. The settings page opens. Pick your sports and teams.
4. Go to chatgpt.com, claude.ai or gemini.google.com and ask something long. A card shows while it writes.

## Features
- Card bubble on ChatGPT, Claude, Gemini, Perplexity, Copilot, DeepSeek, Grok and Le Chat (turn each on/off).
- Type-the-answer mode, Skip, daily goal ("7/20 today"), 4 corners, 6 themes (3 are Pro).
- "Both ways" decks: sometimes the answer side shows first.
- Study page (Alt+Shift+S): due cards without waiting, Space flips, 1 = Again, 2 = Got it.
- Due-card count on the toolbar icon. Alt+Shift+W pauses.
- Right-click selected text on any page → "Make Wait Cards from …".
- Sports Corner: spoiler-safe mode (tap to see a score). Pro: Chrome alerts when a game or F1 session starts,
  someone scores, or a game ends.
- Stats: 7-day count and % right, streak and best streak (Pro: 30 days).
- Export a deck (Tab-separated, works with Quizlet/Anki), full backup and restore.
- Share a deck with a friend as a code ("WC1:…") they paste into Add cards. No server.
- Ready-made decks: sports rules, world capitals, periodic table, Spanish, SAT words.
- Cloze cards: "The {{mitochondria}} makes ATP" becomes a fill-in-the-blank card.
- Test date per deck: in the last 7 days, cards you have not learned yet come up first.
- Hard cards: forgotten 3+ times after learning; filter them in the deck editor.
- Snooze 1h from the bubble; daily reminder notification; "minutes of AI wait turned into study".
- Read aloud on the study page (R).
- Get-started checklist on the settings page.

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
| `study.html/js` | Study page |
| `store.js` | Saved data, free limits, `isPro()` |
| `background.js` | Score refresh (1 min while your game is live, else 30 min) |

## Release
`powershell -File pack.ps1` makes `dist\wait-cards-<version>.zip` for the Chrome Web Store.
`STORE.md` has the listing text and permission reasons. `PRIVACY.md` is the privacy policy (host it and link it).

## Tests
`npm test` (Node 18+, no installs, 25 tests). `test/harness.html` is a fake AI page for checking the bubble:
run `python -m http.server 8765` here and open `http://127.0.0.1:8765/test/harness.html`.

## Before the Chrome Web Store
- Pro is locked as "coming soon" (`PRO_READY = false` in `store.js`). To sell it: set up ExtensionPay
  (needs an adult's Stripe account), make `isPro()` use its paid check, and remove "coming soon" from the texts.
- Check the selectors in `sites.js` on every site while signed in. Perplexity, Copilot, DeepSeek, Grok and
  Le Chat are not checked yet.
