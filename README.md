# Liwa Basket سلة ليوا

**Tatweer Hackathon · Track 2: Community**

For three weeks of Liwa International Festival (11 Dec 2026 to 2 Jan 2027), home producers from Liwa and Mezaira'a meet more new customers than in months of normal trading. Then the visitors drive home to Abu Dhabi and Dubai, and most of that value leaves with them: many products carry no contact details, few producers have an online shop, and delivery from Liwa is hard to arrange.

Liwa Basket keeps the link alive after 2 January, using tools every visitor already has: a phone camera and WhatsApp.

## How it works

```
 STALL                         HOME (Abu Dhabi, Dubai…)             LIWA HUB (young people of Liwa)
 ─────                         ────────────────────────             ───────────────────────────────
 QR card on the stall    ──►   producer page, saved                 paste WhatsApp chat into the inbox
 QR sticker on products        "Order again" any time         ──►   confirm with producer
 scan → save → WhatsApp        order sent on WhatsApp               weekly Liwa Run: packing list,
 hub gets name + number        pay on delivery                      drops per emirate, youth pay
```

1. **Connect at the stall.** Each producer gets a printed QR card and small QR stickers for their packs. Scanning opens the producer's page (story, products, prices). The visitor taps **Save** and WhatsApp opens with a short message to the Liwa Basket hub. Pressing send gives the hub their name, emirate and number. No app, no account, no password. Visitors who prefer not to scan can be added by the stall helper.
2. **Reorder from home.** The page stays on the visitor's phone under **My producers**. They choose quantities and send the order on WhatsApp. The delivery fee, total and the date the next run leaves Liwa are shown before they send. Payment is on delivery. Products that would spoil on the trip (fresh luqaimat, khameer bread) are hidden automatically using each product's shelf life.
3. **The weekly Liwa Run.** A small team of young people from Liwa runs the hub phone. Every message ends with a machine-readable line (`#LB1|O|LB-7K2QX|P02|…`), so the hub selects the chat, pastes it into the **Inbox** and the orders appear. Importing the same messages twice adds nothing. The **Liwa Run** screen gives the packing list per producer, drops grouped by emirate with the cash to collect, and what each packer and runner earns. One consolidated trip a week makes delivery from Liwa affordable.

### Why WhatsApp is the backend

Visitors in the UAE already use WhatsApp, so it adds no friction. It also means the pilot needs **no server, no database and no payment gateway**: the app is static files on GitHub Pages, and every connection and order is a message the hub can read, search and answer. Order references carry a check symbol, so a corrupted or hand-edited reference is rejected on import.

## What we measure

The **Results** screen computes the pilot metrics from real orders:

| Metric | Meaning |
|---|---|
| Visitors connected | Unique visitors who saved a producer at a stall or from a pack sticker (`?src=stall` / `?src=pack`) |
| Customers ordering after 2 Jan | Repeat customers, the headline number |
| Repeat orders and AED value | Orders placed after the festival closed, product value only (delivery fees excluded) |
| Reorder rate | Share of connected visitors who ordered again |
| Ordered 2+ times | Customers who came back more than once |
| Paid to Liwa youth | Packing and delivery pay from completed runs |

Also shown: orders per week with the festival close marked, results per producer, and where connections came from (stall card, pack sticker, stall helper).

Targets for the pilot: 300 visitors connected, 40 repeat orders, AED 4,000 of repeat sales, 3+ completed runs. See [docs/pilot-plan.md](docs/pilot-plan.md).

## Run it

No build step and no dependencies.

```sh
cd app && python3 -m http.server 8000
# open http://localhost:8000
```

- Visitor view: **Producers** → pick one → **Save** or **Order**.
- Team view: **Inbox**, **Liwa Run**, **Stall cards** (printable), **Results**.
- Sample data: **Data → Load demo hub data**. Demo data and the sample catalogue are labelled on every screen.
- On one device, orders you send as a visitor can be pulled into the hub with **Import message(s) sent from this device (demo)**.

Tests (Node 18+): `npm test`

## Setting up the real pilot

Edit `app/catalog.js`: set `hubWhatsApp` to the hub's number, replace the sample producers with the real ones (names, Arabic names, WhatsApp, products, prices, shelf life) and set `sample: false`. Deploy the `app/` folder to GitHub Pages, open **Stall cards** and print. The QR codes point at wherever the app is hosted.

## Files

```
app/index.html      shell and navigation
app/app.js          screens: producers, producer page, order, my producers, inbox, run, cards, results, data
app/core.js         pure logic: pricing, shelf life, run dates, WhatsApp messages, import, run lists, metrics
app/qr.js           QR encoder (byte mode, level M, versions 1–10), no dependencies
app/catalog.js      producers, products, delivery fees, youth pay rates
test/core.test.js   tests for core.js and qr.js
docs/pilot-plan.md  pilot plan, roles, economics, privacy
PLAN.md             plan as submitted for check-in 2
```

The QR encoder was checked by rendering codes for versions 1–10 (including Arabic text) and decoding them with an independent decoder.

## Status

Prototype complete. Producer sign-up starts 11 Dec 2026. Real results will be added here.
