# Wait Cards

A Chrome extension that turns AI wait time into study time. While ChatGPT, Claude or Gemini is writing,
a flashcard pops up in the corner. **Sports Corner** shows live scores for your teams in the same bubble
(F1, NBA, NFL, Premier League, Champions League, MLS, cricket).

No account, no server. Your cards stay in your browser. Plain JavaScript, Manifest V3, no build step.

## Install (from source)
1. Download this repo: **Code → Download ZIP** and unzip it, or
   `git clone https://github.com/AdityaGaur77/wait-cards.git`
2. Open `chrome://extensions`, turn on **Developer mode**.
3. Click **Load unpacked** and pick the `wait-cards` folder.
4. The settings page opens. Pick your sports and teams.
5. Go to chatgpt.com, claude.ai or gemini.google.com and ask something long. A card shows while it writes.

## Features
- Card bubble on ChatGPT, Claude, Gemini, Perplexity, Copilot, DeepSeek, Grok and Le Chat (turn each on/off).
  Checked by hand on Dec 7 2026 on all of them except Copilot, which moved to copilot.com and needs a recheck.
- Type-the-answer mode, Skip, daily goal ("7/20 today"), 4 corners, 12 color schemes plus "match my computer" (8 come with Pro). The colors apply to the card, popup, study page and settings.
- "Both ways" decks: sometimes the answer side shows first.
- Study page (Alt+Shift+S): due cards without waiting, Space flips, 1 = Again, 2 = Got it.
- Due-card count on the toolbar icon. Alt+Shift+W pauses.
- Right-click selected text on any page → "Make Wait Cards from …".
- Sports Corner: 18 leagues. Racing (F1, IndyCar), basketball (NBA, WNBA, college), football (NFL, college),
  soccer (Premier League, La Liga, Bundesliga, Serie A, Ligue 1, Champions League, MLS, NWSL), MLB, NHL, cricket.
  Pick teams, how many games (1–5), which games (live / next / recent results), short or full team names,
  scores above or below the card, and spoiler-safe mode (tap to see a score).
  Pro: Chrome alerts when a game or race session starts, someone scores, or a game ends.
- Bubble setup: size (small, normal, large), wait 0–5 seconds before showing (skips quick answers),
  close after 2–15 seconds or stay open, scores-only mode (turn flashcards off).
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
| `themes.js` | Color schemes (free and Pro) |
| `background.js` | Score refresh (1 min while your game is live, else 15 min), alerts, reminder, badge |
| `share.js` | Deck share codes |
| `library.js` | Ready-made decks |

## Release
`powershell -File pack.ps1` makes `dist\wait-cards-<version>.zip` for the Chrome Web Store.
`STORE.md` has the listing text and permission reasons. `PRIVACY.md` is the privacy policy (host it and link it).

## Tests
`npm test` (Node 18+, no installs, 25 tests). `test/harness.html` is a fake AI page for checking the bubble:
run `python -m http.server 8765` here and open `http://127.0.0.1:8765/test/harness.html`.

## Free and Pro
Everything above is free except the items marked Pro.

| | Free | Pro |
|---|---|---|
| Decks | 3 | Unlimited |
| AI card maker | Copy-prompt to your own chat | One click, with your own AI |
| Sports leagues | F1 + 1 | All 18 |
| Score and race alerts | – | ✓ |
| Color schemes | 4 | 12 + "My colors" (pick your own) |
| Streak freeze (miss 1 day a week, keep the streak) | – | ✓ |
| Stats | 7 days | 30 days |

Every user can start a **7-day free trial** (email only, no card).

### How payments work
Payments use [ExtensionPay](https://extensionpay.com) (Stripe underneath). There is no server of our own.
- `background.js` sets `EXTPAY_ID = 'wait-cards'`. This must match the extension id you register at extensionpay.com.
- `syncPro()` asks ExtensionPay "has this user paid / started a trial?" every 6 hours, on start, and right after
  a payment. It saves the answer in `chrome.storage.local` as `pro`. If the check fails (offline), the last answer stays.
- Every page calls `Store.isPro()`, which reads that saved answer.
- Prices and plans are set on the ExtensionPay dashboard, not in the code.
- `ExtPay.js` is the unchanged ExtensionPay library v3.1.3 (LGPL-3.0).

When a trial ends or a subscription is cancelled, nothing is deleted. Extra decks keep working, but new decks,
extra leagues, Pro themes, alerts and the AI maker go back to free limits.

## Privacy
Website: https://adityagaur77.github.io/wait-cards/ (files in `docs/`).

See [PRIVACY.md](PRIVACY.md). Short version: nothing is collected. Scores come from ESPN's public feed.
AI card making sends your chosen text only to the AI you pick, with your own key.

## When a site stops showing cards
AI sites change their page code often. Open the site, start a long answer, and find what marks
"still writing" (usually a **Stop** button). Put that selector in `sites.js`.
