# How to launch Wait Cards

Do the parts in order. Each one needs the one before it.

Plan for about 2 hours of setup, then a wait of a few days to 3 weeks for Google's review.

## Part 1: test it on your own computer (15 min)

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the folder `C:\Users\adity\Projects\wait-cards`.
   If it is already loaded, click the round reload arrow on its card.
4. Go to chatgpt.com and ask something long. A card shows in the bottom right while it writes.
5. Do the same on copilot.com. This is the one site that is not checked yet.
6. Click the toolbar icon, then **Manage cards and teams**. Try one new league and one color.

If a site shows no card, tell Claude the site name. The fix is one line in `sites.js`.

## Part 2: set up payments with ExtensionPay (30 min)

ExtensionPay takes the payment, and Stripe moves the money to your bank.
Stripe needs an adult, so do this part with your dad, on his Stripe account.

1. Go to https://extensionpay.com and sign up.
2. Click **Add extension**. For the extension id, type `wait-cards` exactly.
   - If that id is taken, pick another one (for example `wait-cards-app`).
     Then open `background.js`, find `const EXTPAY_ID = 'wait-cards';` and change it to the new id.
3. Connect Stripe when ExtensionPay asks. Your dad signs in to Stripe, or makes a Stripe account
   (it asks for his name, birthday, bank account and tax number).
4. Add the prices. Suggested:
   - Monthly: $2.99
   - Yearly: $19.99
   If you pick other prices, change the line `$2.99 a month, or $19.99 a year` in `docs/index.html` too.
5. Turn on the **free trial** in the ExtensionPay settings for the extension. The extension counts
   7 days from the day the trial starts.
6. Test it before going live:
   - Reload the extension (Part 1, step 3).
   - Open its settings, scroll to **Wait Cards Pro** and click **Start free trial**.
   - Enter your email on the ExtensionPay page. Back in settings, the Pro box should say
     "Free trial: 7 days left". If it does not, click **Check again**.
   - For a test payment, use ExtensionPay's test mode with Stripe's test card `4242 4242 4242 4242`
     (any future date, any 3 numbers). Type the card in yourself.

## Part 3: make a Chrome Web Store developer account (15 min)

1. Go to https://chrome.google.com/webstore/devconsole
2. Sign in with a Google account. You must be 18 or older to accept the developer agreement,
   so if you are younger, use your dad's account (he can add you later).
3. Pay the one-time fee of $5.
4. Turn on 2-step verification for that Google account. The store asks for it.
5. Fill in the account page: publisher name (for example "Wait Cards") and a contact email.
6. Because Pro costs money, the store asks if you are a **trader**. Pick yes. It then asks for
   an address and a phone number, which the store shows on the listing in some countries.

## Part 4: upload the extension (45 min)

1. In PowerShell, make a fresh zip:

   ```powershell
   cd C:\Users\adity\Projects\wait-cards; powershell -File pack.ps1
   ```

   It makes `dist\wait-cards-1.3.0.zip`.
2. In the developer console, click **New item** and upload that zip.
3. **Store listing** tab. Copy the text from `STORE.md`:
   - Name, short description, long description.
   - Category: Education. Language: English.
   - Icon: it comes from the zip.
   - Screenshots: at least 1, best 3 to 5, at **1280x800**. Take them in Chrome with the window at that size:
     the card on ChatGPT, the card with scores, the color picker in settings, the study page, the popup.
     Windows: press `Win+Shift+S` to cut a screenshot.
   - Small promo tile (440x280): `store-art\promo-small-440x280.png`
   - Marquee (1400x560, optional): `store-art\promo-marquee-1400x560.png`
   - Website: https://adityagaur77.github.io/wait-cards/
4. **Privacy** tab:
   - Single purpose: copy it from `STORE.md`.
   - Permission reasons: copy them from `STORE.md`, one per permission.
   - Remote code: **No**.
   - Data use: tick **Personally identifiable information** (the email for the trial and payments)
     and **Financial and payment information** (taken by ExtensionPay and Stripe, not stored by Wait Cards).
     Leave the rest unticked.
   - Tick the three statements (no selling data, no unrelated use, no credit checks).
   - Privacy policy URL: https://adityagaur77.github.io/wait-cards/privacy.html
5. **Distribution** tab: Public, all regions. The item itself is free in the store (Pro is sold
   inside the extension).
6. Click **Submit for review**.

Review usually takes a few days. It can take up to about 3 weeks, because the extension runs on
many sites and takes payments. If Google rejects it, the email says why. Send the email to Claude.

## Part 5: after it is approved (10 min)

1. Copy the store link (it looks like `https://chromewebstore.google.com/detail/wait-cards/abc...`).
2. Open `docs/index.html`, find `const STORE_URL = '';` and put the link between the quotes.
   Every "Install" button on the website then says "Add to Chrome" and goes to the store.
3. In ExtensionPay, add the store link to the extension's settings if it asks.
4. Push the change:

   ```powershell
   cd C:\Users\adity\Projects\wait-cards; git add -A; git commit -m "Store link"; git push
   ```

## Part 6: get the first users

- Send the website link to friends and classmates. The share picture shows in iMessage, Discord and X.
- Post in study communities (for example r/GetStudying, r/college, r/ApStudents) and sports ones
  (r/formula1 on a race weekend). Show the card on ChatGPT in a short screen recording. Read each
  community's rules on self-promotion first.
- Share a deck as a code with a study group. They need the extension to use it.
- After 50 answered cards, the popup asks people once for a store review.

## Part 7: keeping it working

- AI sites change their page code. When cards stop showing on one site, update its line in `sites.js`.
- The ESPN score feed is not official. If a league stops loading, its URL is in `scores.js`.
- To ship an update: raise `"version"` in `manifest.json`, run `pack.ps1`, then upload the new zip
  in the developer console (Package tab, **Upload new package**). Each update is reviewed again.
- When someone uninstalls, Chrome opens https://adityagaur77.github.io/wait-cards/bye.html, which asks
  why and links to GitHub issues. Check https://github.com/AdityaGaur77/wait-cards/issues now and then.
- See who paid and how much in the ExtensionPay dashboard. Stripe pays out to the bank on its own schedule.
