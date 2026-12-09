---
name: Wait Cards
description: Study while the AI thinks. A take-a-number counter where the ticket in your hand is a flashcard.
colors:
  dispenser-red: "#c8201a"
  dispenser-red-deep: "#8e130e"
  red-ink: "#ffe3de"
  red-ink-rule: "rgba(255, 227, 222, .3)"
  signage-white: "#ffffff"
  led-red: "#ff3b2f"
  led-off: "#3a1614"
  led-board: "#141112"
  board-rim: "#241e1f"
  board-rule: "#2f2728"
  board-number: "#8a7c7a"
  board-muted: "#bfb2b0"
  board-body: "#e4d8d6"
  board-text: "#f3e9e7"
  ticket-white: "#fffaf0"
  ticket-yellow: "#ffd84a"
  ticket-pink: "#ffc6d3"
  ticket-blue: "#c4e2ff"
  chat-dot: "#e2d6c6"
  chat-rule: "#e7ddd0"
  chat-bubble: "#efe6d8"
  answer-paper: "#f3ead9"
  code-wash: "rgba(255, 255, 255, .55)"
  ink: "#1a1717"
  ink-soft: "#4d4545"
  ink-faded: "#5f5656"
  ink-perforation: "rgba(26, 23, 23, .45)"
  ink-perforation-ticket: "rgba(26, 23, 23, .4)"
  ink-keyline-bubble: "rgba(26, 23, 23, .3)"
  ink-keyline-ticket: "rgba(26, 23, 23, .28)"
  ink-keyline-stub: "rgba(26, 23, 23, .25)"
  ink-rule: "rgba(26, 23, 23, .18)"
  ink-rule-table: "rgba(26, 23, 23, .16)"
typography:
  display:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "clamp(64px, 8.4vw, 96px)"
    fontWeight: 800
    lineHeight: 0.88
    letterSpacing: "-0.01em"
  headline-close:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "clamp(52px, 7vw, 96px)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  headline-doc:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "clamp(48px, 7vw, 80px)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "clamp(44px, 6vw, 80px)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  numeral:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "54px"
    fontWeight: 800
    lineHeight: 0.85
  title-lg:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1
  title:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 0.95
  title-sm:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1
  label-xl:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1
  label-lg:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1
  label-md-mobile:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 0.9
  label-md:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1
  label-board-mobile:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.1
  label-sm:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: 1
  label-xs:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "19px"
    fontWeight: 800
    lineHeight: 1
  label-2xs:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "17px"
    fontWeight: 800
    lineHeight: 1
  label-3xs:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.02em"
  lede:
    fontFamily: "Atkinson, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Atkinson, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: "tnum"
  body-sm:
    fontFamily: "Atkinson, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
  body-xs:
    fontFamily: "Atkinson, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  caption:
    fontFamily: "Atkinson, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.3
  caption-sm:
    fontFamily: "Atkinson, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.3
  micro:
    fontFamily: "Atkinson, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.55
  hand:
    fontFamily: "Kalam, cursive"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1.1
  hand-sm:
    fontFamily: "Kalam, cursive"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.2
  mono:
    fontFamily: "ui-monospace, Consolas, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  keyline: "4px"
  chip: "5px"
  button: "6px"
  stub: "8px"
  ticket: "10px"
  slot: "12px"
  board: "14px"
spacing:
  xs: "8px"
  sm: "14px"
  md: "22px"
  lg: "28px"
  xl: "48px"
  2xl: "56px"
components:
  button-ticket:
    backgroundColor: "{colors.ticket-yellow}"
    textColor: "{colors.ink}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.button}"
    padding: "17px 22px"
  button-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ticket-yellow}"
    typography: "{typography.label-md}"
    rounded: "{rounded.button}"
    padding: "13px 18px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label-xs}"
    rounded: "{rounded.button}"
    padding: "10px"
  button-ghost:
    textColor: "{colors.red-ink}"
    padding: "10px 4px"
  ticket-section:
    backgroundColor: "{colors.ticket-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.ticket}"
    padding: "52px 56px 48px"
  stub-card:
    backgroundColor: "{colors.ticket-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.stub}"
    padding: "28px 26px 26px"
  led-sign:
    backgroundColor: "{colors.led-board}"
    textColor: "{colors.led-red}"
    rounded: "{rounded.board}"
    padding: "18px 26px"
  scoreboard:
    backgroundColor: "{colors.led-board}"
    textColor: "{colors.board-text}"
    rounded: "{rounded.board}"
    padding: "48px 52px"
  made-card:
    backgroundColor: "{colors.ticket-yellow}"
    textColor: "{colors.ink}"
    typography: "{typography.body-xs}"
    rounded: "{rounded.chip}"
    padding: "10px 14px"
  key-cap:
    backgroundColor: "{colors.ticket-white}"
    textColor: "{colors.ink}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.button}"
    padding: "8px 10px"
---

# Design System: Wait Cards

## Overview

**Creative North Star: "The Take-a-Number Counter"**

The site is a deli counter. The ground is red dispenser plastic, the hanging sign is a black LED board with seven-segment digits, and every piece of content is a paper ticket pulled from the roll. Waiting for an AI is waiting for your number; the ticket in your hand is a flashcard.

Density is low and the type is loud. Condensed signage headlines sit straight on the red; reading text lives on paper. Depth comes from paper lifting off plastic: soft red-tinted drop shadows, slight rotations, perforations and keylines. Motion is mechanical: tickets print out of a slot (clip reveal from the top), stubs tear away, digits light up.

The same sheet serves the landing page, privacy and bye pages, so the plain pages are one ticket on red with the same header.

**Key Characteristics:**
- Full-bleed red ground; content sits on paper tickets in four stocks.
- Black LED boards with authored seven-segment SVG digits.
- Condensed signage display, hyperlegible body, handwriting only for call-outs.
- Dashed perforations and inset 1px keylines on every paper surface.
- Tickets print in from the top; nothing fades or slides in from the side.

## Colors

Three materials, each with its own colors: red plastic, black LED board, paper stock. Every tint belongs to one of them.

### Primary
- **Dispenser Red**: the page ground on every page and the browser theme color. On paper it marks step numerals and the demo call-outs. It is a surface, not an accent.
- **Dispenser Red Deep**: the dispenser slot, scrollbar thumb, links inside paper on plain pages, and the handwritten tags on stub cards.
- **LED Red**: lit segments, the NOW SERVING label, "live" status. Only on the black board.

### Secondary
- **Ticket Yellow**: the primary stock. Install buttons, the demo flashcard, made cards, the Pro column, selection highlight and the focus ring on red.
- **Ticket Pink** and **Ticket Blue**: alternate stocks for section tickets and stub cards.

### Neutral: on red
- **Red Ink**: body text on red (4.7:1 on Dispenser Red). **Red Ink Rule** is the footer's top line.
- **Signage White**: headlines, brand and the sites strip on red.

### Neutral: board greys
Lightest to darkest: **Board Text** (status, scores), **Board Body** (paragraphs on the scoreboard), **Board Muted** (league names, non-live status, the board note), **Board Number** (the scoreboard's ticket number), **Board Rule** (row dividers), **Board Rim** (the 6px inset frame), **LED Off** (unlit segments), on **LED Board**.

### Neutral: paper and chat tints
- **Ticket White**: the default warm paper stock, the chat window and key caps.
- **Answer Paper**: the sample AI answer block inside a ticket.
- **Chat Bubble**: the user's message in the demo chat. **Chat Rule** is the chat bar's divider; **Chat Dot** the three window dots.
- **Code Wash**: translucent white behind the share code, so it takes the ticket's stock.

### Neutral: inks
- **Ink**, **Ink Soft** and **Ink Faded**: text on paper. Ink Soft for ticket numbers, stubs and secondary copy; Ink Faded for "No" in the plans table.
- **Perforations**: Ink at 45% for stub and button tag lines, 40% for the section ticket's line.
- **Keylines**: Ink at 30% on the demo bubble, 28% on section tickets, 25% on stub cards.
- **Rules**: Ink at 18% for FAQ dividers and swatch borders, 16% for plan table rows.

### Named Rules
**The Red Light Rule.** LED Red means now, live or your turn. Use it only on the black board, for something happening now.

**The Material Rule.** Each color belongs to a material. Red is the counter, black is the sign, pastels are paper. Do not paint paper colors onto the board or LED red onto paper.

## Typography

**Display Font:** Big Shoulders (with Arial Narrow), self-hosted variable 100-900, used at 700-800.
**Body Font:** Atkinson Hyperlegible (with system-ui), 400 and 700.
**Hand Font:** Kalam (with cursive), 700.
**Mono:** ui-monospace, Consolas, only for the share code.

**Character:** Shop signage over plain, easy reading. Handwriting is the pen note someone left on the counter.

### Hierarchy
Big Shoulders, largest first:
- **Display**: the hero headline, white on red.
- **Headline**: section titles; **Headline Close** for the closing line; **Headline Doc** for plain-page titles.
- **Numeral** (54px): step numbers on paper.
- **Title Lg** (34px): vertical ticket numbers, plain-page subheads. **Title** (30px): card titles, the NOW SERVING label, plan headers. **Title Sm** (28px): the brand and step titles.
- **Label Xl** (32px): the dispenser's install ticket. **Label Lg** (26px): button faces, FAQ questions, sign status, score rows, the sites strip, the board number. **Label Md** (22px): the dark button, footer brand. **Label Sm** (20px): key caps. **Label Xs** (19px): grade buttons. **Label 2xs** (17px): the flashcard header. **Label 3xs** (15px): the mini scoreline on the flashcard.
- Mobile steps: **Label Md Mobile** (24px) for the sign label; **Label Board Mobile** (21px) for score rows; the ticket number drops to 22px, plan headers to 22px and sign status to 20px.

Atkinson:
- **Lede** (21px): hero intro, 34ch. **Body** (18px): all reading text, tabular numbers on; 52ch in splits, 64-66ch on long text. Card questions and answers are Body at 700.
- **Body Sm** (17px): the plans table. **Body Xs** (16px): nav links, chat messages, stub-card text, made cards, league names.
- **Caption** (15px): the install note, button tags, plan prices, the footer. **Caption Sm** (14px): the chat bar and the board note. **Micro** (13px): color-scheme swatches.

Kalam:
- **Hand** (19px): demo call-outs and stub-card tags. **Hand Sm** (18px): the "tear here" stub and the "Shows up on" lead-in.

### Named Rules
**The Pen Note Rule.** Kalam is only for short notes written on or next to a ticket. Never for headlines, body or buttons.

**The Signage Rule.** Every heading, button face and number is Big Shoulders at 700-800, line height 1.1 or less.

## Layout

One centered column, `min(1200px, 100% - 40px)`. Sections are full-width tickets stacked with 56px between them. Inside a ticket, content uses a two-column split (1fr 1fr, 48px gap) or a single column; the hero is 1.02fr / 1fr with 56px gap. Shortcut rows on the study ticket share one `max-content 1fr` grid (12px row gap, 14px column gap), so the key caps line up and every label starts after the widest cap.

Spacing steps that repeat: 8, 14, 22, 28, 48, 56px. Ticket bodies pad 52px 56px 48px.

Breakpoints: at 1080px the call-outs hide; at 900px the nav links hide (the nav LED stays), splits and the hero stack, the ticket stub narrows from 88px to 46px, ticket padding drops to 36px 24px 32px, and stub cards stop overlapping; at 440px the demo bubble goes full width.

## Elevation & Depth

Depth is paper lifting off plastic. Shadows are soft, large and tinted dark red, never grey or hard offset. Paper uses `filter: drop-shadow` so shadows follow masked and clipped shapes. LED boards carry a 6px inset rim plus a drop shadow below.

### Shadow Vocabulary
- **Ticket lift** (`drop-shadow(0 22px 22px rgba(60, 0, 0, .35))`): section tickets.
- **Button lift** (`drop-shadow(0 10px 12px rgba(60, 0, 0, .35))`, hover `0 16px 16px rgba(60, 0, 0, .4)`): ticket buttons.
- **Stub lift** (`0 18px 26px -16px rgba(60, 0, 0, .55)`): stub cards. The demo flashcard uses `drop-shadow(0 14px 16px rgba(60, 0, 0, .35))`.
- **Chat lift** (`0 30px 50px -28px rgba(40, 0, 0, .9)`): the demo chat window.
- **Board** (`inset 0 0 0 6px #241e1f, 0 24px 40px -24px rgba(40, 0, 0, .8)`): the LED sign and scoreboard.
- **Slot** (`inset 0 6px 8px rgba(0, 0, 0, .45)`): the dispenser slot only.

### Named Rules
**The Red Shadow Rule.** Every shadow is tinted dark red (rgba 40-60, 0, 0) and soft. No hard offset shadows.

## Shapes

Gently rounded corners scaled to the object: 4px keylines, the mini scoreline and small chips; 5px made cards and swatch cards; 6px buttons, key caps and the code block; 8px stubs, the flashcard and the answer block; 10px section tickets; 12px the dispenser slot; 14px boards and the demo chat. Window dots and the thinking dots are circles. The user's chat message is 14px with a 4px tail corner.

Paper carries a 1px keyline inset 8-10px, and 2px dashed perforations separate a stub from its ticket. On section tickets the perforation is the left edge of the body, with half-circle punches (14px radius) top and bottom on that line, cut with a CSS mask. Stub cards sit at small rotations (-2.2deg to 1.4deg) and overlap.

## Components

### Buttons
Tickets you pull.
- **Ticket button (primary):** yellow stock, Ink text, a dashed perforation before a small Atkinson tag ("Free"). Button lift shadow.
- **Hover / Active:** lifts 3px and tips -1deg with a deeper shadow over .25s on the house ease; returns flat on press.
- **In the dispenser:** Label Xl, square top, 8px bottom corners, tucked 8px under the red-deep slot.
- **Dark button:** Ink with yellow text; hover goes to pure black.
- **Outline button:** 2px Ink border, transparent; its filled pair is Ink with yellow text (Again / Got it).
- **Ghost:** bold link in Red Ink on red, no box.
- **Focus:** 3px yellow outline offset 3px on red; Ink outline inside tickets.

### Section Ticket (signature)
- **Shape:** 10px corners, an 88px stub column with the ticket number set vertically in Ink Soft, a dashed perforation on the body's left edge, half-circle punches, inset keyline.
- **Stocks:** white by default, yellow, pink or blue per section.
- **Entry:** prints from the top (clip-path inset over 1s on the house ease) the first time it enters view, only when motion is allowed.

### LED Sign and Scoreboard
- Near-black board, 14px corners, 6px rim. Seven-segment SVG digits, skewed -6deg, unlit segments in LED Off, lit in LED Red with a .15s fill change.
- The nav carries a small three-digit LED that shows the number of the section in view.
- Score rows: Label Lg, league in Body Xs Board Muted, live status in LED Red, Board Rule between rows.
- The scoreboard has its ticket number in the top right corner in Board Number, and a Caption Sm note in Board Muted under the text.

### Stub Cards
Paper stubs off the roll: 8px corners, stub lift, inset keyline, rotated and overlapping in a row of three; stacked flat on narrow screens. Each ends with a handwritten tag after the paragraph, in Dispenser Red Deep, tipped -2deg.

### Demo Flashcard
A yellow ticket on the warm paper chat window. A mini board shows the score; the hint is a handwritten stub that tears away (translate and rotate 7deg, fade, .45s) to show the answer. The bubble prints in with a .7s clip reveal. Two handwritten call-outs in Dispenser Red sit on the chat paper to its left, inside the bubble so they print with it, with leader lines pointing at the score and the question.

### Made Cards
Yellow strips, 5px corners, question left and answer right in bold, printed in one after another (.6s, .14s stagger).

### Key Caps
White stock, 2px Ink border, 6px corners, Label Sm, min 46px wide, in a shared max-content column.

### Navigation
Brand in Title Sm white with the icon; links Body Xs 700 with a 2px underline bar on hover and on the current section.

## Do's and Don'ts

### Do:
- **Do** put every block of reading text on a paper ticket; leave only headlines, the lede and short notes on red.
- **Do** use the house ease `cubic-bezier(.16, 1, .3, 1)` for prints, tears and lifts.
- **Do** reveal things by printing from the top (clip-path inset from 100% bottom to 0).
- **Do** turn off every transition and animation and skip the print-in under reduced motion or `?still`.
- **Do** keep text contrast at 4.5:1; Red Ink on Dispenser Red is the lightest allowed pairing.

### Don't:
- **Don't** use LED Red off the black board.
- **Don't** use grey or hard offset shadows; shadows are soft and red-tinted.
- **Don't** set headlines, body or buttons in Kalam.
- **Don't** add glyph icons; numbers are drawn as seven-segment SVG and arrows are CSS.
- **Don't** add uppercase tracked kickers above headlines; the ticket number is the section marker.
