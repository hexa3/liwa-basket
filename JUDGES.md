# Liwa Basket سلة ليوا: guide for judges

## Start here

**Live app:** https://hexa3.github.io/liwa-basket/app/

**In one line:** a festival visitor scans a Liwa producer's QR card at the stall, then reorders from home on WhatsApp, and young people of Liwa deliver every producer's orders in one shared weekly run.

**The 3-minute path** (works on a phone or a laptop, nothing to install):

1. Open the live app, pick **I'm a customer**, then press **Try the demo**. The app fills with five sample producers and a sample week of orders, and a "Demo mode: sample data" bar stays at the top. Skip or click through the short tour.
2. **Producers → Liwa Date Farm**: the page a visitor sees after scanning a stall card. Press **عربي** at the top right to see it in Arabic, then switch back.
3. Fill in a name and number, tick the box and press **Save**. Then **Order**: press + on a product and watch the delivery fee, total and next run day update. **Send order on WhatsApp** opens WhatsApp addressed to the hub number, with the order written out and a first line saying it is from the demo. You do not need to send it.
4. **My producers → My orders → Repeat this order** fills the same order in again for you to check.
5. **Switch role → Liwa Basket team** (you stay in the demo). **Inbox → Import messages sent from this device** brings in the order you just made. Press **Confirm**, then open **Liwa Run** for the packing list, drops by emirate and what the young packers and runners earn.
6. **Results** shows the funnel from stall visit to repeat order, and **Evidence report** puts it on one page. The numbers on both are sample data.
7. Optional: **Switch role → I'm a producer**, then **Stall card** for a producer's printable QR card.

**Continue with Google** is for real customers and producers. No real producer has joined yet, so signed in, the list is empty.

A test order we carried through every step on the live app, from a scanned stall card to the Liwa Run drop list, is written up in [docs/order-test.md](docs/order-test.md). It is a test: nothing was paid or delivered. A second test order was later sent on real WhatsApp to the hub number and imported from a real chat export.

## Proof it works

Liwa Basket is software, not hardware: there is no device, and everything below is the live app.

These screenshots were taken from the live app at https://hexa3.github.io/liwa-basket/app/ on 19 December 2026, on a phone-sized screen (390 × 844), in demo mode. Every producer, order and number in them is **sample data**. The demo video (2:45) walks through the same screens: [watch on Google Drive](https://drive.google.com/file/d/1Ug6JamRGvBljyKEtFt0xK9DFqWxHNlzW/view?usp=sharing). The step-by-step test order has its own screenshots in [docs/order-test/](docs/order-test/).

| 1. Who are you? | 2. Try the demo | 3. Producer page from a stall card |
|:---:|:---:|:---:|
| <img src="docs/judges/1-start-role.png" width="240" alt="First screen: I'm a customer, I'm a producer, Liwa Basket team"> | <img src="docs/judges/2-start-demo.png" width="240" alt="Try the demo or Continue with Google"> | <img src="docs/judges/3-producer-page.png" width="240" alt="Producer page for the sample producer Liwa Date Farm, with the save form"> |
| Customer, producer or team. | **Try the demo** or **Continue with Google**. | What a visitor sees after scanning a stall card. **Save** sends their contact to the hub on WhatsApp. The producer is a sample. |

| 4. Order from home | 5. Repeat this order | 6. Producer's stall card |
|:---:|:---:|:---:|
| <img src="docs/judges/4-order.png" width="240" alt="Order form with quantities and totals"> | <img src="docs/judges/5-repeat-order.png" width="240" alt="My producers with My orders and Repeat this order"> | <img src="docs/judges/6-stall-card.png" width="240" alt="Printable stall card with QR code, Arabic and English"> |
| Quantities with + and −; fee, total and next run day update as you go. | The order just sent, under **My orders**, with one-tap **Repeat this order**. | Printable A5/A6 card with the producer's QR code, in Arabic and English. |

| 7. Hub inbox | 8. Liwa Run | 9. Results |
|:---:|:---:|:---:|
| <img src="docs/judges/7-hub-inbox.png" width="240" alt="Hub inbox: paste messages, open a chat export, import messages sent from this device"> | <img src="docs/judges/8-liwa-run.png" width="240" alt="Liwa Run for Thursday 24 December: parcels, drops, youth pay"> | <img src="docs/judges/9-results.png" width="240" alt="Results screen with sample numbers"> |
| Paste WhatsApp messages, open WhatsApp's chat export (.txt or .zip), or import messages sent from this device. | The weekly run: parcels, drops, money to producers, youth pay, delivery fees, then the packing list. Sample orders. | The funnel from stall to repeat order. **All numbers here are sample data** (120 visitors, 38 repeat orders, AED 5,005 are not results). |

| 10. Arabic | 11. AI: an order from a free-text message | 12. Search and filter |
|:---:|:---:|:---:|
| <img src="docs/judges/10-arabic.png" width="240" alt="A producer page in Arabic, right to left"> | <img src="docs/judges/11-ai-order-draft.png" width="240" alt="AI drafted an order from an Arabic WhatsApp message"> | <img src="docs/judges/12-search.png" width="240" alt="Producers list filtered by a search for honey"> |
| Every screen in Arabic, right to left. | A real AI answer on the live app: an Arabic message with no order code becomes a draft order (Liwa Date Farm, فاطمة, her number, Al Ain, 2 × Khalas dates), and it asks how much date syrup, since the message didn't say. Staff check it and press **Add this order**. Sample producer. | Built on 19 December because a tester asked: search producers by name, category, village or product, in English or Arabic, or pick a category. Here, "honey". |

## How it works

```mermaid
flowchart LR
  subgraph STALL["At the festival stall"]
    CARD["Printed QR stall card<br/>(made in the app)"]
  end
  subgraph VPHONE["Visitor's phone"]
    VAPP["Liwa Basket web app<br/>producer page, order form"]
    VLS[("localStorage<br/>lb.visitor: saved producers, sent orders")]
    VAPP <--> VLS
  end
  subgraph HPHONE["Hub team's phone (young people of Liwa)"]
    HAPP["Liwa Basket web app<br/>Inbox, Liwa Run, Results"]
    HLS[("localStorage<br/>lb.hub: customers, connections, orders, runs<br/>lb.catalog: producers, prices, fees")]
    HAPP <--> HLS
  end
  GH["GitHub Pages<br/>static files + app/catalog.js"] --> VAPP
  GH --> HAPP
  CARD -->|scan: #/p/producer| VAPP
  VAPP -->|wa.me link: message with a #LB1 line| WA["WhatsApp<br/>chat with the hub number"]
  WA -->|Export chat .txt / .zip, or paste| HAPP
  HAPP -->|packing list, drops| RUN["Weekly Liwa Run<br/>producers → hub → homes"]
  VAPP -->|sign-in button| G["Google Identity Services"]
  HAPP -->|AI: a message with no order code| PX["Team proxy<br/>Cloudflare Worker, proxy/worker.js<br/>holds the key"]
  PX --> GQ["Groq API<br/>openai/gpt-oss-120b: draft order + reply"]
```

There is no backend and no payment gateway. WhatsApp carries the data: every contact and order the app writes ends in one machine-readable line, and the hub imports those lines from WhatsApp's chat export. Each phone keeps its own records in `localStorage`; real and demo records are kept under separate keys.

**How the data is structured**, from [app/app.js](app/app.js#L36) and [app/core.js](app/core.js#L85):

| Object | Where | Key fields |
|---|---|---|
| Catalogue | `app/catalog.js`, or `lb.catalog` once the hub edits it in **Setup** | `settings`: `hubWhatsApp`, `runDay`, `cutoffHours`, `deliveryFees` per emirate, `freeDeliveryOver`, `payPerParcel`, `payPerStop`. `producers[]`: `code` (e.g. `P01`), `name`/`nameAr`, `village`, `category`, `story`, `colour`, `whatsapp` (optional), `example: true` for the demo's sample producers, and `products[]`: `id`, `name`/`nameAr`, `unit`, `price`, `shelfDays`, `shippable` |
| Visitor | `lb.visitor` on the visitor's phone | `name`, `phone`, `emirate`, `area`, `saved` (producer codes), `sent[]`: `ref`, `producer`, `total`, `items`, `at`, `text` |
| Contact message | WhatsApp | `#LB1\|C\|producer\|name\|phone\|emirate\|source\|time` |
| Order message | WhatsApp | `#LB1\|O\|ref\|producer\|name\|phone\|emirate\|area\|items\|time`, where `ref` is like `LB-ZU9FD` with a check symbol and `items` is `k1:2,k3:1` |
| Hub records | `lb.hub` on the hub's phone | `customers[]`: `id`, `name`, `phone`, `emirate`, `firstSeen`. `connections[]`: `customer`, `producer`, `source` (`stall`, `pack` for a product sticker, `stall-helper`, or `order`), `at`. `orders[]`: `ref`, `customer`, `producer`, `emirate`, `area`, `items`, `subtotal`, `delivery`, `total`, `status` (new, confirmed, packed, delivered, cancelled), `at`, `runAt`, `via` (`ai-draft` if the AI drafted it). `runs[]`: `at`, `refs`, `stops`, `value`, `pay`. `tests[]`: user-test notes |

A **repeat order** is an order placed at least 24 hours after that customer's first stall contact ([`metrics` in app/core.js](app/core.js#L223)).

## Technical notes

**Stack:** plain HTML, CSS and JavaScript, no framework and no build step. Static hosting on GitHub Pages. WhatsApp click-to-chat links (`wa.me`) for every message. Google Identity Services for sign-in. AI assistant: an open model (openai/gpt-oss-120b) on Groq, through a Cloudflare Worker that holds the key. Tests use Node's built-in test runner with jsdom and jsQR. Optional AI: Claude API.

**How the code is organised**

| File | What it does |
|---|---|
| [app/index.html](app/index.html) | Page shell, navigation, script order |
| [app/app.js](app/app.js) | Every screen (hash routes): visitor (producer page, my producers, order), producer (my shop, stall card, my orders), team (inbox, Liwa Run, stall cards, results, user tests, report, setup, data) |
| [app/core.js](app/core.js) | Pure logic: order references and check symbol, pricing, shelf life, run dates, WhatsApp messages, parsing and importing them, packing and drop lists, youth pay, metrics |
| [app/catalog.js](app/catalog.js) | Published catalogue: hub number, fees, and the demo's five sample producers (`example: true`) |
| [app/qr.js](app/qr.js) | QR code encoder written for this project |
| [app/account.js](app/account.js) | First screen: role, then Continue with Google or Try the demo; keeps real and demo records apart |
| [app/i18n.js](app/i18n.js) | Arabic for the producer and team screens (visitor screens carry theirs in app.js) |
| [app/tour.js](app/tour.js) | Guided tour per role |
| [app/ai.js](app/ai.js) | AI assistant client: schema-constrained answers through the team proxy |
| [app/toons.js](app/toons.js) | Cartoon cut-outs as inline SVG |
| [app/sw.js](app/sw.js) | Service worker: offline cache |
| [app/privacy.html](app/privacy.html) | Privacy page |
| [proxy/](proxy/) | Cloudflare Worker, deployed at https://liwa-basket-ai.chimesufu.workers.dev: keeps the Groq key off phones and turns the app's request into a Groq call |
| [test/](test/) | `core.test.js` (9), `ui.test.js` (20, the real page in jsdom, including scanning every stall card QR code with jsQR), `ai.test.js` (5, AI replies mocked); `fixtures/catalog.js` |

**Run it locally** (Python 3 for the static server):

```sh
git clone https://github.com/hexa3/liwa-basket.git
cd liwa-basket/app
python3 -m http.server 8000
# open http://localhost:8000, pick a role and press Try the demo
```

**Run the tests** (Node 18 or newer):

```sh
cd liwa-basket
npm install
npm test
```

We ran exactly these steps from a fresh clone on 19 December 2026 (Node 24.18): `npm install` finished with 0 vulnerabilities, the local server served the app, and **34 tests ran, 34 passed, 0 failed**.

## Novelty

What is new is the combination no existing channel offers a Liwa home producer: it starts at the festival stall, keeps selling after the festival closes, asks nothing of the producer to set up or run, and shares one delivery run from Liwa. Side by side with what exists: [docs/existing-solutions.md, "Side by side"](docs/existing-solutions.md#side-by-side).

Where to see it in the code:

- **WhatsApp as the backend.** Every message carries one machine-readable line after the readable text: [`connectMessage` and `orderMessage` in app/core.js](app/core.js#L85). The hub pulls those lines out of any pasted or exported chat: [`parseMessages`](app/core.js#L113), and [`ingest`](app/core.js#L145) adds them without duplicates (importing the same chat twice adds nothing).
- **Order references that catch corruption.** A check symbol on each `LB-` reference, so a damaged one is rejected: [`orderRef` and `validRef` in app/core.js](app/core.js#L26).
- **Opens WhatsApp's own chat export,** a `.txt` from Android or a `.zip` from iPhone, unzipped in the browser with no library: [`readChatFile` and `unzipTexts` in app/app.js](app/app.js#L416).
- **Only what survives the trip is offered.** Products that would spoil before the run arrives are hidden by shelf life: [`canShip`](app/core.js#L45) and [`nextRun`](app/core.js#L52).
- **One shared run, with youth pay worked out.** Packing list per producer, drops grouped by emirate, and pay per parcel and per drop: [`packingList`, `dropList`, `runnerPay` in app/core.js](app/core.js#L178).
- **Counting what the challenge asks for.** Repeat orders from customers first met at a stall, at least a day later: [`metrics` in app/core.js](app/core.js#L223).

## What is real

| Part | Status | Notes |
|---|---|---|
| Live app on GitHub Pages | Live | https://hexa3.github.io/liwa-basket/app/ |
| Producer page, Save, order form, Send order on WhatsApp | Live | Opens WhatsApp addressed to the hub number +971 56 123 0200. In the demo every message starts "(Demo, not a real order or contact)". No real customer has saved a producer or ordered. |
| Repeat this order | Live | Works on orders sent from that phone. |
| Search box and category filter on the Producers list | Live | Built on 19 December 2026 after a tester asked for it. |
| Producers in the demo (Liwa Date Farm and four others) | Sample data | Five sample producers marked `example: true` in `app/catalog.js`, shown only after **Try the demo**. They are not real businesses and have no WhatsApp numbers. |
| Orders, customers and runs in the demo | Sample data | A sample week, kept apart from real records. |
| Real producers | Planned | None has signed up. Signed in, the producer list is empty. |
| Producer screens: My shop, Stall card, My orders | Live | Work in the demo and signed in. No real producer has used them. |
| Hub inbox: paste, chat export (.txt / .zip), import from this device | Live | Tested with a real WhatsApp chat export from the hub phone on 19 December 2026 (test order LB-EUBF4, checked by the team), and earlier with a file we wrote in WhatsApp's Android format: [docs/order-test.md](docs/order-test.md). |
| Test order LB-ZU9FD, stall card to Liwa Run drop list | Simulated or replayed | A test on the live app on 19 December 2026, two browser profiles, test customer name. No WhatsApp message was sent, nothing was paid or delivered: [docs/order-test.md](docs/order-test.md). |
| Liwa Run: packing list, drops by emirate, youth pay | Live (code), Sample data (orders) | Computed from the sample orders. No run has happened. |
| Delivery and payment on delivery | Planned | No order has been delivered or paid. |
| Break-even of a 30-order run | Planned | Our estimate, not measured: [docs/how-we-measure.md](docs/how-we-measure.md). |
| Results and Evidence report | Sample data | The code is live; every number shown comes from sample data. |
| Estimated impact (AED 4,000 in repeat sales) | Planned | A projection, not measured: [docs/estimated-impact.md](docs/estimated-impact.md). |
| Hub WhatsApp number | Live | +971 56 123 0200 is in `app/catalog.js`. A test order (LB-EUBF4) sent from another WhatsApp account arrived on it on 19 December 2026. No real customer order has been received. |
| Setup: hub edits producers, prices, fees, number | Live | Shares by link or a new `catalog.js`. |
| Google sign-in | Live | Tested by the team. Signed-in users see only real producers (none yet). |
| Arabic version, guided tour per role | Live | Every screen. |
| Works offline | Live | Service worker cache; tested with the browser set to offline. |
| AI assistant (draft orders from free-text messages) | Live | On for every visitor through the team proxy on Groq (openai/gpt-oss-120b). Tried on the live app on 19 December 2026 with a real Arabic message (screen 11). Staff check every draft before it is added. The automated tests mock the AI so they run offline and free; the live AI was tested by hand on 19 December 2026. |
| Malayalam and Filipino visitor pages | Planned | Asked for by a tester; not built. |
| User tests | Live | Four people outside the team, on their own phones: a regular December visitor to Liwa and a university student new to the UAE in recorded video calls on 14 December 2026, and two people in person on 19 December 2026 who asked not to be named. Their words and what we changed: [docs/user-tests.md](docs/user-tests.md). |
| Automated tests | Live | 34 tests, all passing on 19 December 2026. |

## Partnership

No confirmed partnership at submission.

For context only, not a partnership: on 17 December 2026 we emailed Liwa Dates Co and Al Ghadeer UAE Crafts asking for support. Neither has confirmed working with us.
