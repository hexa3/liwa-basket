# End-to-end order test on the live app, 19 December 2026

**This is a test order, not a real one.** No real producer has signed up yet, no message was sent on WhatsApp, nothing was paid and nothing was delivered. The producer is one of the demo's sample producers, and the customer is a test name with the number 050 000 0000. This page records exactly what we tried, what worked, and what could not be done.

The test was run by Claude (Anthropic's AI assistant, see [ai-tools.md](ai-tools.md)) driving two phone-sized browsers against the live app at https://hexa3.github.io/liwa-basket/app/ on Saturday 19 December 2026 at 11:13 UAE time.

## What we set out to do

Place one order the way a real one would travel, on the live app and not on a copy:

1. the hub team prints a producer's stall card,
2. a visitor scans it with a phone that has never opened the app, saves the producer and orders from home,
3. the order goes to the hub's WhatsApp,
4. the hub imports it, confirms it, packs it and puts it on the next Liwa Run,
5. then the run delivers it and the customer pays.

The two phones were two separate browser profiles that shared nothing, so the only things passing between them were the stall card's QR code and the WhatsApp messages, as on real phones.

## What happened, step by step

| # | Step | Result |
|---|---|---|
| 1 | **Hub phone**: open the live app, pick the team role, press **Try the demo**, open **Stall cards**. | Worked. The first card is for *Liwa Date Farm*, a sample producer. ![Stall card](order-test/1-stall-card.png) |
| 2 | Read the card's QR code, as a phone camera would. | Worked. It decodes to `https://hexa3.github.io/liwa-basket/app/?demo#/p/P01?src=stall`. |
| 3 | **Customer phone** (fresh, no account, no session): open that address. | Worked. The producer's page opened straight away in demo mode, with no sign-in. |
| 4 | Fill in name, WhatsApp number and emirate, tick consent, press **Save**. | Worked. The app opened a WhatsApp message to the hub number **+971 56 123 0200** with the contact line (message 1 below). |
| 5 | **Order**: 2 × Khalas dates (1 kg) and 1 × Date paste (1 kg), deliver to Khalifa City A, Abu Dhabi. | Worked. The form showed products AED 105, delivery AED 20, **total AED 125**, and the run leaving Liwa on Thursday 24 December. |
| 6 | Press **Send order on WhatsApp**. | Worked. The app opened a WhatsApp message to the hub with order **LB-ZU9FD** (message 2 below) and showed the "Order LB-ZU9FD" screen. |
| 7 | **My producers → My orders → Repeat this order**. | Worked. The order page opened with 2 × Khalas dates and 1 × Date paste filled in and the note "Your last order is filled in. Check it, then send." Nothing was sent. |
| 8 | **Hub phone**: export the WhatsApp chat (we wrote the two messages into a file in WhatsApp's Android export format, [whatsapp-chat-export.txt](order-test/whatsapp-chat-export.txt)) and open it with **Open a chat export** in the Inbox. | Worked: "Imported 1 order(s), 1 new connection(s), 1 new customer(s)." The order appeared as *LB-ZU9FD · Liwa Date Farm · 2× Khalas dates, 1× Date paste · Abu Dhabi city, Khalifa City A · AED 125 · new*. |
| 9 | Press **Confirm**, then **Mark packed**. | Worked. The order's status went new → confirmed → packed. |
| 10 | Open **Liwa Run**. | Worked. The order is on the drop list for the run on Thursday 24 December, under Abu Dhabi city: *Claude test (not a real customer) · Khalifa City A · LB-ZU9FD · AED 125*, along with the demo's sample orders. |
| 11 | Deliver the order and collect AED 125. | **Not done.** See below. |

No errors appeared on either phone.

### The two WhatsApp messages, exactly as the app wrote them

The app opened `https://wa.me/971561230200?text=…` both times. In the demo, every message starts with "(Demo, not a real order or contact)", so a demo message that does get sent can't be mistaken for a real one.

Message 1, when the visitor saved the producer:

```
(Demo, not a real order or contact)
Salam! I met Liwa Date Farm at Liwa festival and want to order again later.
السلام عليكم، أحب أطلب مرة ثانية بعد المهرجان.
#LB1|C|P01|Claude test (not a real customer)|971500000000|AUH|stall|1797664392756
```

Message 2, the order:

```
(Demo, not a real order or contact)
Liwa Basket order LB-ZU9FD
From: Liwa Date Farm
2 × Khalas dates (1 kg) = AED 80
1 × Date paste (1 kg) = AED 25
Delivery to Abu Dhabi city, Khalifa City A: AED 20
Total: AED 125 (pay on delivery)
Name: Claude test (not a real customer)
#LB1|O|LB-ZU9FD|P01|Claude test (not a real customer)|971500000000|AUH|Khalifa City A|k1:2,k2:1|1797664394464
```

### Screens

| Customer: producer page | Customer: order | Customer: sent | Customer: My orders |
|---|---|---|---|
| ![](order-test/2-producer-page.png) | ![](order-test/3-order-form.png) | ![](order-test/4-order-sent.png) | ![](order-test/5-my-orders.png) |

| Hub: chat export imported | Hub: Liwa Run | Hub: the order on the drop list |
|---|---|---|
| ![](order-test/6-hub-import.png) | ![](order-test/7-liwa-run.png) | ![](order-test/8-liwa-run-drop.png) |

## Later the same evening: a real WhatsApp send and a real chat export

The steps above recorded the WhatsApp links instead of sending them. On 19 December 2026, in the evening, the team closed that gap with a second test order from the live app (demo mode, sample producer *Liwa Date Farm*):

1. The live app wrote two messages to the hub number, +971 56 123 0200: a contact message and order **LB-EUBF4** (1 × Khalas dates, AED 60 with delivery, name "Hub check (test, not a customer)"). Both start with "(Demo, not a real order or contact)".
2. A team member sent both from their own WhatsApp account. They **arrived on the hub phone**.
3. On the hub phone, the team exported that chat with WhatsApp's **Export chat** and opened the file in the live app's **Inbox → Open a chat export**. The import **worked**.

This was checked by the team on their own phones, not by Claude; the exported chat file is not in the repo. It is still a test: a sample producer, a test name, nothing paid or delivered.

## What we could not do, and why

- **Send the messages on WhatsApp, in this first run.** The test browser has no WhatsApp account, so the app's WhatsApp links were recorded instead of opened. The team later sent a second test order from a real WhatsApp account and imported the real chat export (see above).
- **Use a real producer.** None has signed up yet, so the order went to a sample producer in the demo. A real producer would set up their shop under **My shop** and send it to the team, or the team would add them in **Setup**. Their stall card would then point to the live app without `?demo`.
- **Sign in as a real customer.** Google sign-in needs a person, so the customer used the demo, which opens without an account when a demo stall card is scanned.
- **Deliver and get paid.** There is no driver, no stock and no customer. The Liwa Run would leave on Thursday 24 December. Delivery and payment can only be shown once a real producer and a real customer take part.
- **Count it as a repeat order.** The app counts a repeat order only when it is placed at least 24 hours after the stall visit. This test order was placed two seconds after the visit, so by that rule (`metrics()` in `app/core.js`) it is not counted as one.

## What this shows, and what it doesn't

It shows that the live app carries one order through every step the team controls. A stall card's QR code opens the producer's page on a phone with nothing installed. The order is priced with delivery and the run day, and written into a WhatsApp message addressed to the hub number. Repeat this order refills it. The hub turns a WhatsApp chat export into the order and plans the run around it.

With the evening check, it also shows a real WhatsApp message reaching the hub number and a real chat export importing. It does not show a real producer, a real customer, a delivery or a payment. Those are still the next step: [user-tests.md](user-tests.md) and the README say plainly that no real producer has signed up yet.
