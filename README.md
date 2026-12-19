<div align="center">

# Liwa Basket سلة ليوا

**The festival ends. The connection to Liwa's producers doesn't.**

Tatweer Hackathon · Track 2: Community · "From visitors to opportunity"

**Judges: start with [JUDGES.md](JUDGES.md)**, the 3-minute path, proof, how it works and what is real.

[**Open the live app**](https://hexa3.github.io/liwa-basket/app/) · [Demo video (2:45)](https://drive.google.com/file/d/1Ug6JamRGvBljyKEtFt0xK9DFqWxHNlzW/view?usp=sharing) · [Pitch deck](docs/pitch-deck.pdf) · [Test order, step by step](docs/order-test.md)

<img src="docs/screenshots/hero.png" alt="Liwa Basket on a phone: a producer's page opened from a stall card, the order form, Repeat this order, and the weekly Liwa Run" width="100%">

<sub>Screens from the live app in demo mode (sample producers), 19 December 2026. Press <b>Try the demo</b> to see the same.</sub>

</div>

For three weeks of Liwa International Festival (11 Dec 2026 to 2 Jan 2027), home producers from Liwa and Mezaira'a meet thousands of festival visitors. Then the visitors drive home to Abu Dhabi and Dubai, and most of that value leaves with them: many products carry no contact details, few producers have an online shop, and delivery from Liwa is hard to arrange.

That is our reading of the problem, from the festival's scale (274,440 visitors to Liwa Village at the last edition, [estimated-impact.md](docs/estimated-impact.md)) and from how producers sell today ([existing-solutions.md](docs/existing-solutions.md)). No producer has confirmed it to us yet, and it is the first thing we will ask the producers we sign up.

Liwa Basket keeps the link alive, using what every visitor already has: a phone camera and WhatsApp.

## Final submission

| | |
|---|---|
| Guide for judges | [JUDGES.md](JUDGES.md) |
| Live app | https://hexa3.github.io/liwa-basket/app/ |
| Demo video (2:45) | [Watch on Google Drive](https://drive.google.com/file/d/1Ug6JamRGvBljyKEtFt0xK9DFqWxHNlzW/view?usp=sharing) |
| Pitch deck (8 slides) | [docs/pitch-deck.pdf](docs/pitch-deck.pdf) |
| What already exists | [docs/existing-solutions.md](docs/existing-solutions.md), with a side-by-side of what each one does and what only Liwa Basket does |
| AI tools used | [docs/ai-tools.md](docs/ai-tools.md) |
| How we measure it | [docs/how-we-measure.md](docs/how-we-measure.md) |
| User tests | [docs/user-tests.md](docs/user-tests.md) |
| Estimated impact | [docs/estimated-impact.md](docs/estimated-impact.md) |
| Hub WhatsApp | +971 56 123 0200 |

## Where Liwa Basket stands

- **Working:** every screen in Arabic and English (customer, producer and team), save and reorder on WhatsApp, the hub inbox (it opens WhatsApp's chat export and imports every order at once), Liwa Run lists, results and the evidence report. The hub sets its own producers, products, prices and WhatsApp number in **Setup**. A guided tour opens on the first visit. 34 automated tests pass, including scanning every printed QR card.
- **Tested with real people:** four people outside the team used Liwa Basket on their own phones. Two, a regular visitor who goes to Liwa every December and a university student who recently moved to the UAE, did it in recorded video calls on 14 December: both found it simple, with nothing confusing or slow, and the regular visitor would use it on their next trip to Liwa. Two more tried it in person on 19 December and asked not to be named. A long-time festival visitor said saving a stall and checking its items from home "makes it very convenient", and another said the "clean layout is easy to understand right away" and loved the tutorial. Their words in full: [docs/user-tests.md](docs/user-tests.md#in-their-own-words-19-december-2026).
- **Changed because of them:** one wanted more to do in the app as a frequent buyer, so **My producers → My orders** now has a one-tap **Repeat this order**: it fills in the earlier order for the customer to check and send. The other pointed out that many visitors speak neither Arabic nor English, so pages in Malayalam and Filipino come next; they are not built yet. A tester on 19 December asked for a search bar or category filter, and we built both the same day ([commit cf3a4dd](https://github.com/hexa3/liwa-basket/commit/cf3a4dd)). Details: [docs/user-tests.md](docs/user-tests.md).
- **Not started yet:** we have not signed up real producers, so someone who signs in sees none yet. **Try the demo** shows five sample producers and a sample week of orders, with a "Demo mode" bar on every screen, so the whole flow can be tried. Orders are sent on WhatsApp to the hub number, +971 56 123 0200; no real order has come in yet, since no real producer has joined. A test order run through every step on the live app, from a scanned stall card to the Liwa Run drop list, is written up with what worked and what could not be done yet in [docs/order-test.md](docs/order-test.md).
- **Estimated impact:** AED 4,000 in repeat sales to Liwa producers in one season, **projected** (middle case, not measured). Sources and calculations: [docs/estimated-impact.md](docs/estimated-impact.md).

## Partnership

No confirmed partnership at submission.

Outreach sent, for context only (this is not a partnership): on 17 December 2026 we emailed Liwa Dates Co and Al Ghadeer UAE Crafts asking for their support. Neither has confirmed working with us.

## Two-minute tour for judges

1. Open the [live app](https://hexa3.github.io/liwa-basket/app/), pick **I'm a customer** (or **I'm a producer**), then press **Try the demo**, the big button. Every screen fills with sample producers and a sample week, a "Demo mode" bar sits at the top, and a short guided tour for your role opens (**Tour** at the top right replays it; **Switch role** next to it tries the other roles). **Continue with Google** is for real customers and producers: no real producers have joined yet, so it shows an empty list.
2. As a customer: **Producers → pick one**, then **عربي** at the top right to switch to Arabic. Save it, then **Order** and watch the total update. Sending opens WhatsApp to the hub, +971 56 123 0200, with the order ready to send.
3. As a producer: **My shop** (your products and prices; a new producer sends it to the team on WhatsApp in one tap), **Stall card** (your printable QR card) and **My orders**.
4. As the team (**Switch role**): **Inbox → Import messages sent from this device** brings in the order you just sent; **Confirm** it, and **Liwa Run** gives the packing list, the drops by emirate and the youth pay. **Results** and **Report** show the funnel from stall visit to reorder.
5. **Setup** is where the team adds producers, prices and the hub WhatsApp number, or adds a producer's shop from the link they sent.

## More screens

| Producer's stall card | Hub inbox | Arabic, right to left |
|:---:|:---:|:---:|
| <img src="docs/screenshots/4-stall-card.png" width="230" alt="A producer's printable stall card with QR code, in Arabic and English"> | <img src="docs/screenshots/5-hub.png" width="230" alt="Hub inbox with Open a chat export"> | <img src="docs/screenshots/7-arabic.png" width="230" alt="A producer's page in Arabic"> |
| Print it, put it on the stall, visitors scan it | Open WhatsApp's chat export: every order imported | Every screen in Arabic and English |

## Who in Al Dhafra gains, and what they gain

| Who | What they gain |
|---|---|
| **Producers** in Liwa and Mezaira'a | Sales after the visitor leaves, a customer list they keep, and no website, fees or delivery headaches. They receive the full product price. |
| **Young people of Liwa** | Paid work running the hub: AED 5 per parcel packed, AED 10 per drop delivered, plus a business they can keep running after the festival. |
| **The region** | Customers in Abu Dhabi, Dubai and Al Ain who keep buying from Al Dhafra all year. |

## How it works

```
 STALL                          HOME (Abu Dhabi, Dubai…)          LIWA HUB (young people of Liwa)
 QR card on the stall     ──►   producer page, saved              open the exported WhatsApp chat in the inbox
 QR sticker on products         "Order again" any time      ──►   confirm with the producer
 scan → save → WhatsApp         order sent on WhatsApp            weekly Liwa Run: packing list,
 hub gets name + number         pay on delivery                   drops per emirate, youth pay
```

1. **Connect at the stall.** Each producer gets a printed QR card and small QR stickers for their packs. Scanning opens the producer's page in Arabic or English. The visitor taps **Save**, WhatsApp opens with a short message to the hub, and pressing send gives the hub their name, emirate and number. No app, no account, no password. Visitors who'd rather not scan are added by a stall helper.
2. **Reorder from home.** The page stays on the visitor's phone under **My producers**. They pick quantities with + and − buttons, see the delivery fee, total and the day the next run leaves Liwa, and send the order on WhatsApp in their language. Payment is on delivery. Products that would spoil on the trip are hidden automatically, based on each product's shelf life.
3. **The weekly Liwa Run.** Every message ends with a machine-readable line (`#LB1|O|LB-7K2QX|P02|…`). The hub exports the chat from WhatsApp (**Export chat**, without media: a `.txt` on Android, a `.zip` on iPhone) and opens the file in the **Inbox**, and every order in it appears at once; selecting messages and pasting them works too. Importing the same messages twice adds nothing, and order references carry a check symbol, so corrupted ones are rejected. **Liwa Run** gives the packing list per producer, drops grouped by emirate with the cash to collect, and what each packer and runner earns.

### Why WhatsApp is the backend

Visitors in the UAE already use WhatsApp, so there's nothing new to learn. It also means Liwa Basket needs no server, no database and no payment gateway: the app is static files on GitHub Pages, and every connection and order is a real message the hub can read, search and answer. Every number on the Results screen traces back to a chat.

## How we will prove it works

The challenge asks for "real repeat orders from real customers", so that is exactly what the app counts.

**A repeat order is an order from a visitor we met at a stall, placed from home at least 24 hours after that visit.** Most visitors come for a weekend, so someone met on Friday who orders from Abu Dhabi on Tuesday is exactly the customer the challenge describes.

| Measure | Where |
|---|---|
| Visitors connected at stalls, by source (card, sticker, helper) | Results |
| Repeat orders, their AED value, and how many were delivered | Results, Report |
| Reorder rate and median days from visit to reorder | Results |
| Results per producer, and where orders went | Results |
| Paid to young people of Liwa, per run | Liwa Run, Report |

**Targets:** 300 visitors connected, 40 repeat orders, AED 4,000 in repeat sales, 2 completed Liwa Runs.

Full method: [docs/how-we-measure.md](docs/how-we-measure.md)

## Running Liwa Basket for real: who runs it, what it costs, who benefits

| | |
|---|---|
| **Who runs it** | A hub team of 3 to 4 young people from Liwa: they run the hub WhatsApp, import orders, confirm with producers, pack, and deliver or hand over to a courier. 1 or 2 stall helpers on the busiest evenings. Producers show the card and bring stock to the hub before each run; our team keeps the catalogue, printing and results ([how-we-measure.md](docs/how-we-measure.md)). This is our plan, not an agreement: no producer has signed up and no hub team has been recruited yet. We have contacted Liwa Dates Co and Al Ghadeer UAE Crafts (see "Partnership"). |
| **What the app costs** | Nothing to host: it is a static site on GitHub Pages and Netlify's free tier, with no server, no database and no payment gateway. Contacts and orders travel as ordinary WhatsApp messages to the hub number. The AI assistant runs through the team's proxy on Groq and is the only part with a running cost, billed to the team's Groq key. |
| **What it needs on the ground** | A phone with WhatsApp for the hub number, printed QR stall cards and pack stickers for each producer, and a car for the weekly Liwa Run, or a courier from Mezaira'a when a run is too small. Delivery fees, run day, order cutoff, free-delivery threshold and youth pay are all set in **Team → Setup**. |
| **Who pays** | The customer pays the product price plus a delivery fee (AED 20 to 30 per order, free over AED 300), cash or card on delivery. Liwa Basket takes no commission. In our example run of 30 orders to 25 doors, about AED 600 in delivery fees covers AED 150 packer pay, AED 250 runner pay and about AED 200 fuel ([how-we-measure.md](docs/how-we-measure.md)). That break-even is our estimate until the first run. |
| **Who benefits** | Producers in Liwa and Mezaira'a, who keep the full price and a list of customers they met at the stall; young people of Liwa, paid AED 5 per parcel packed and AED 10 per drop (about AED 530 in our middle case for one season, **projected**, [estimated-impact.md](docs/estimated-impact.md)); and customers in Abu Dhabi, Dubai and Al Ain, who can keep buying from Al Dhafra after they drive home. |
| **After the hackathon** | Liwa Basket is open source (MIT). Any hub can host its own copy for free and set its own producers, prices, fees and WhatsApp number in **Setup**, with no code changes. |

## AI assistant (optional)

Many customers will skip the app and just send a message: "السلام عليكم، أبي ٢ كيلو تمر خلاص… التوصيل العين". Salla the basket, Liwa Basket's assistant, reads such a message against the catalogue. On the live app it is **on for every visitor**: requests go through the team proxy (a Cloudflare Worker that holds the key) to an open model, openai/gpt-oss-120b, on Groq. We tried it on the live app on 19 December 2026 with a real Arabic message. The automated tests in this repo use mocked AI replies. It drafts the order (producer, products, quantities, emirate, name, number) and a WhatsApp reply in the customer's own language. Hub staff check and edit the draft and press **Add this order**. The order goes through the same import as every other order and is marked `via: ai-draft` in the data, so it can be counted separately.

Answers are constrained to a fixed JSON shape, products must come from the catalogue, and nothing is saved or sent without a person. Without AI the app works exactly as before, including offline.

The team proxy is set in `DEFAULT_PROXY` in `app/ai.js`. A device can also use its own Anthropic API key (Claude) instead, in **Data → AI assistant**. See [proxy/README.md](proxy/README.md).

## Run it locally

No build step and no runtime dependencies.

```sh
cd app && python3 -m http.server 8000
# open http://localhost:8000
```

Tests (Node 18+). `npm install` adds jsdom and jsQR, used only by the tests, to drive the real page in a simulated browser and scan the printed QR codes:

```sh
npm install
npm test
```

## Setting it up for your producers

Everything is set in the app, under **Team → Setup**:

- **Hub:** the WhatsApp number every contact and order is sent to, the Liwa Run day, the order cutoff, delivery fees per emirate, the free-delivery threshold and the youth pay rates.
- **Producers:** add, edit or remove them. Name, category, village and story in English, with optional Arabic. Their own WhatsApp number (shown to the hub on the Liwa Run), a card colour, and their products: name, unit, price, how many days it keeps, and whether it is stall only.

Changes save on that phone straight away. To get them onto other phones:

- **Copy setup link** (or a producer's **Copy link**) and send it on WhatsApp. Opening it loads the whole setup on that phone.
- **Download catalog.js** and replace `app/catalog.js` in this repository with it. Every phone that opens the app, and every stall card QR code, then gets your setup. Then open **Stall cards** and print.

The `app/catalog.js` in this repository has the hub number, the default fees and the demo's five sample producers (`example: true`, no WhatsApp numbers of their own). They appear only in **Try the demo**, never to someone who signed in. Real producers either set up their shop in the app (**My shop → Send my shop on WhatsApp**, which the team adds with one tap) or are added by the team in **Setup**.

## Files

```
app/index.html       shell and navigation
app/account.js       first screen: role, then Continue with Google or Try the demo; real and demo data kept apart
app/tour.js          guided tour for each role
app/app.js           screens: visitor, producer and team (inbox, run, cards, results, user tests, report, setup, data)
app/i18n.js          Arabic for the producer and team screens (visitor screens keep theirs in app.js)
app/core.js          pure logic: pricing, shelf life, run dates, WhatsApp messages, import, run lists, metrics
app/qr.js            QR encoder written for this project (byte mode, level M, versions 1–10)
app/catalog.js       the published catalogue (hub number, fees, producers); written by Setup → Download catalog.js
app/ai.js            AI assistant client, schema-constrained answers, through the team proxy
app/toons.js         cartoon cut-outs, inline SVG
proxy/               Cloudflare Worker that keeps the Groq key off phones (deployed)
test/core.test.js    unit tests for core.js and qr.js
test/ai.test.js      tests for the AI request and error handling
test/ui.test.js      end-to-end tests of the real page, including Setup and scanning every stall card QR code (AI replies mocked)
test/fixtures/       an example catalogue the tests order from
docs/                how we measure it, what already exists, AI tools used, pitch deck, screenshots
```

## Changes since Milestone 3

- Customers, producers and the hub team each get their own screens and guided tour, in English and Arabic.
- Sign in with Google, or press **Try the demo** to see five example producers kept apart from real data, with a Demo mode bar on every screen. A privacy page is linked from the first screen.
- Producers set up their own shop and stall card, and send it to the team in one tap.
- **Setup** screen: the hub sets its own producers, products, prices and WhatsApp number.
- Stall cards printed from the demo open the demo on any phone that scans them.
- **Repeat this order** on **My producers**, because a tester who buys often wanted more to do in the app.
- A search box and category filter on the **Producers** list, asked for by a tester on 19 December.
- The hub inbox opens WhatsApp's own **Export chat** file (`.txt` on Android, `.zip` on iPhone) and imports every order in it at once, instead of copying and pasting messages.
- "Running Liwa Basket for real": who runs it, what it costs and who benefits, in one table.
- [docs/existing-solutions.md](docs/existing-solutions.md): a side-by-side of what each existing channel does, and the four parts only Liwa Basket puts together.
- [docs/user-tests.md](docs/user-tests.md): four people outside the team, two in recorded calls on 14 December and two in person on 19 December, their words, and what changed or comes next because of them.
- [docs/estimated-impact.md](docs/estimated-impact.md): projected repeat sales, with sources and assumptions.
- Outreach emails to Liwa Dates Co and Al Ghadeer UAE Crafts on 17 December. No partnership: neither has confirmed working with us.
- A demo video (2:45), linked at the top of this README.
- [docs/order-test.md](docs/order-test.md): one test order carried through every step on the live app, labelled as a test.
- 34 automated tests, all passing.

## Changes since check-in 2

- Repeat orders now count from the day after the visit, not after 2 January.
- Visitor screens in Arabic and English, with Arabic WhatsApp orders. Producer and team screens followed: every screen now switches with **عربي** at the top right.
- One-page evidence report for judges.
- End-to-end tests of the real page.
- Pastel paper cut-out design with Salla the basket, and an optional AI assistant that turns free-text WhatsApp orders into draft orders and replies.
- Phone numbers typed in Arabic digits (٠٥٠…) are understood.
- **Setup** screen: the hub sets its own producers, products, prices and WhatsApp number, and shares them by link or as a new `catalog.js`.
- **Sign in with Google** or **Try the demo**; customers, producers and the team each see their own screens. The demo keeps its sample producers and orders apart from real data.
- Producers set up their own shop and stall card, and send it to the team in one tap.
- A guided tour for each role on the first visit, in English and Arabic.
