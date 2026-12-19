# User tests

People outside the team who used Liwa Basket themselves, on their own phones. Roles only, no names: four people so far.

## Sessions

| Date | Who | How | What they told us |
|---|---|---|---|
| 14 Dec 2026 | A regular visitor who goes to Liwa every December | Recorded video call, own phone | Simple, nothing confusing or slow. Would use it on their next trip to Liwa. |
| 14 Dec 2026 | A university student who recently moved to the UAE | Recorded video call, own phone | Simple, nothing confusing or slow. |
| 19 Dec 2026 | Tester 3 (anonymous; in their words, "a more senior individual"; tried both Liwa Basket and Athar) | In person, on their own phone | Clean layout, easy to understand right away; loved the tutorial. Would use it on their next visit to the Liwa festival. |
| 19 Dec 2026 | Tester 4 (anonymous; has been to the Liwa festival many times) | In person, on their own phone | Saving a stall and checking its products from home solves the problem of remembering small stalls after the festival. Asked for a search bar or category filter. |

The first two sessions were recorded, and each of those testers wrote their own feedback for Milestone 3. Testers 3 and 4 asked not to be identified, so they are numbered, not named. They were reached through a friend of a friend, used the live app in person on their own phones on 19 December 2026, and agreed to be quoted here. These sessions were not recorded.

## In their own words, 19 December 2026

Quoted exactly as written, with their permission.

**Tester 3** (tried both Liwa Basket and Athar; this is their note on both)

> As a more senior individual, I really hate it when new technology is so convoluted..... However, your clean layout is easy to understand right away...... I Love the intuitive tutorial for learning the layout and features of the website.... Very accessible to all people and I can see myself using this my next I visit the Liwa festival!

**Tester 4**

> I have been on trips to Liwa festival many times over the years and I find Liwa basket a really useful idea! It is very annoying trying to remember the name of small stalls and keeping track of their contacts after the festival ends, so having a simple way to save the stall and check their items later when I'm back at home makes it very convenient.  One small thing I Would suggest is adding a search bar or category filter. This would make it even easier to browse.

## What we changed because of them

| They said | We changed |
|---|---|
| A frequent buyer wants more to do in the app. | **Repeat this order** on **My producers → My orders**: one tap fills in an earlier order, leaving out anything that can no longer ship, and the customer checks it and sends it on WhatsApp as usual. |
| Tester 4, 19 December: a search bar or category filter, to make browsing easier. | Built the same day ([commit cf3a4dd](https://github.com/hexa3/liwa-basket/commit/cf3a4dd)): the **Producers** list has a search box and category buttons. Search finds producers by name, category, village or product, in English or Arabic. |

## What comes next because of them

This is not built yet.

| They said | What comes next |
|---|---|
| Many visitors speak neither Arabic nor English. | Visitor pages in Malayalam and Filipino, each checked by a native speaker before it goes live. |

## Not tested yet

We have not signed up real producers yet. **Try the demo** shows five sample producers so the flow can be tried. Real producers set up their shop in the app and send it to the team, or the team adds them in **Setup**. Contacts and orders go to the hub WhatsApp, +971 56 123 0200.

## Adding a session

Add one row per person to the table above: date, role (no names), how they used it, and what they said in their own words. Add a row under "What we changed" when a session leads to a change, or under "What comes next" when the change is not built yet. The app's **User tests** screen keeps the same notes on the phone, for the evidence report.
