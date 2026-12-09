# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Anyone who uses an AI chatbot many times a day: students doing homework and test prep, and workers who
ask ChatGPT, Claude or Gemini questions all day. Each answer makes them wait a few seconds while the AI
writes. Some of them also follow sports and want their teams' scores during that wait.

## Product Purpose
Wait Cards is a Chrome extension. While an AI chatbot is writing an answer, it shows one flashcard in the
corner of the page (and, if the user wants, live scores for their teams). The wait turns into short
spaced-repetition review. Success: people answer cards every day without opening a separate study app.

## Positioning
It fills the dead seconds inside the AI chat itself. Other flashcard tools need you to open them; Wait Cards
shows up where you already are, at the moment you are waiting anyway.

## Operating Context
- Runs on ChatGPT, Claude, Gemini, Perplexity, Copilot, DeepSeek, Grok and Le Chat.
- Cards come from typing, Quizlet/Anki/CSV import, share codes ("WC1:..."), ready decks, or an AI card maker.
- Study page (Alt+Shift+S), toolbar badge with due cards, daily reminder.
- Sports Corner: 18 leagues from ESPN's public feed, spoiler-safe mode, scores-only mode.
- The landing page lives in `docs/` and is served by GitHub Pages at https://adityagaur77.github.io/wait-cards/.

## Capabilities and Constraints
- Free: 3 decks, F1 plus one league, copy-prompt AI path, 4 color schemes, 7-day stats.
- Pro: unlimited decks, all 18 leagues, one-click AI card maker with the user's own AI, score alerts,
  12 color schemes plus "My colors", streak freeze, 30-day stats. 7-day free trial (email only).
- Payments: ExtensionPay with Stripe. Prices are set on the ExtensionPay dashboard; the site currently
  shows $2.99/month or $19.99/year (suggested, not yet confirmed live).
- No account, no server of its own. Cards stay in the browser.
- Not yet on the Chrome Web Store; install buttons point to GitHub until `STORE_URL` is set in `docs/index.html`.
- Static HTML/CSS/JS, no build step.

## Brand Commitments
- Name: Wait Cards. Tagline in use: "Study while the AI thinks."
- Voice: plain and friendly. Short, clear sentences, like a classmate explaining it. A little humor is fine.
- Icon: `icons/icon128.png`.

## Evidence on Hand
- The working in-page demo (card pops up while a fake chat "thinks").
- Real feature list, real share code, real color schemes from `themes.js`.
- No users, ratings, reviews, testimonials, download counts or press yet. Do not invent any.

## Product Principles
- Show, do not claim: the demo is the proof.
- The wait is short, so every surface is quick to understand.
- Respect the user's chat: never read, store or send their conversations.
- Free must be useful on its own; Pro adds more, it does not unlock basics.

## Accessibility & Inclusion
Readable contrast (4.5:1 for text), keyboard use for every control, reduced-motion support.
