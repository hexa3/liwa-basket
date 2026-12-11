# Pilot plan: Liwa Basket at Liwa Village

Goal: show real repeat orders from real customers, placed from home after their visit, **before the final submission on 19 December 2026**, and more by demo day on 26 December.

Why not wait for the festival to end? Judging happens 21 to 23 December, before the festival closes on 2 January. Most visitors come for a weekend and drive home, so a visitor met on Friday 11 December who orders from Abu Dhabi on Tuesday 15 December is exactly the repeat customer the challenge is about. A **repeat order** is therefore an order from a visitor we met at a stall, placed at least 24 hours after that visit.

## Who

| Role | People | Does |
|---|---|---|
| Producers | 6–8 home businesses from Liwa and Mezaira'a in Liwa Village market: dates, honey, bakhoor and perfume, traditional food, crafts | Show the card, confirm orders, bring stock to the hub before each run |
| Stall helpers | 1–2 of the team on the busiest evenings | Help visitors scan, add those who prefer not to |
| Hub team | 3–4 young people from Liwa | Run the hub WhatsApp, import orders, confirm with producers, pack, deliver or hand over to a courier |
| Coordinator | Our team | Catalogue, printing, results |

## Timeline

Official dates: Milestone 3 (working core tested with at least 2 real people) **15 Dec**; final submission (working MVP and all proof) **19 Dec**; Track 2 demo day **26 Dec** in Mezaira'a.

| Dates | Step |
|---|---|
| Fri 11 – Sat 12 Dec | Walk Liwa Village, sign up 6–8 producers who agree. Record products, prices, shelf life, and an Arabic name for each. Fill in `catalog.js`, set the hub WhatsApp number, deploy. Print stall cards and stickers. |
| Fri 11 – Sun 13 Dec | First weekend at the stalls: cards out, stall helpers on in the evenings. Run user tests with at least 2 visitors and 2 producers (see [testing-guide.md](testing-guide.md)). Import connections every night. |
| Mon 14 Dec | Message every connected visitor once: "Liwa Basket now delivers, here is your producer's page". |
| **Tue 15 Dec** | **Milestone 3**: working core plus the user test log. |
| Thu 17 Dec | **Liwa Run 1**: collect from producers in the morning, deliver to Abu Dhabi, Al Ain and Dubai. |
| Fri 18 – Sat 19 Dec | Second weekend at the stalls. More connections, more tests. |
| **Sat 19 Dec** | **Final submission**: print the evidence report from the app (Results → Evidence report), export CSVs, add photos. |
| Thu 24 Dec | **Liwa Run 2**. |
| **Sat 26 Dec** | **Demo day**: updated report, a producer and a runner on stage, a live order sent from the audience. |

## Economics of one run

Example run, 30 orders to 25 doors across Abu Dhabi, Al Ain and Dubai:

| | AED |
|---|---|
| Delivery fees collected (20–30 per order, free over 300) | about 600 |
| Packer pay: 30 parcels × 5 | 150 |
| Runner pay: 25 drops × 10 | 250 |
| Fuel, Liwa → Abu Dhabi → Dubai and back (about 650 km) | about 200 |
| **Balance** | about 0 |

The run is designed to break even on delivery fees alone, so the producers keep the full price of their products. If a run is too small, orders can be handed to a courier from Mezaira'a instead; the drop list works for both. All rates live in `catalog.js` and can change after the first runs.

## What is measured, and how

Everything comes from the hub's imported WhatsApp messages, which carry a timestamp and a source tag:

- **Connections**: unique visitor and producer pairs, by source (stall card, pack sticker, stall helper).
- **Repeat orders**: orders from a stall-connected visitor placed at least 24 hours after their first stall visit, not cancelled. Orders after the festival closes (2 Jan) are reported separately for the record.
- **Repeat value**: product value of those orders, delivery excluded.
- **Reorder rate**: connected visitors who placed a repeat order, divided by all connected visitors.
- **Time to reorder**: median days from stall visit to repeat order.
- **Youth earnings**: pay recorded for each completed run.

Each order is confirmed by WhatsApp with the customer and delivered, so every number on the Results screen can be traced to a real chat.

## Privacy and consent

- Visitors tick a consent box before their details are sent, and they send the message themselves.
- Details are used only for their orders and one message when delivery starts and one per new season.
- Phone numbers stay in the hub's WhatsApp and the hub device. Nothing is sold or shared beyond the producer they ordered from.
- Anyone can ask to be removed; **Data → Forget my visitor details** clears a visitor's own phone.

## Risks

| Risk | Plan |
|---|---|
| Visitors scan but never order | Pack stickers bring them back when the product runs out; one message on 14 Dec when deliveries start. |
| Producer runs out of stock | Hub confirms each order with the producer before the run; customers told the same day. |
| Too few orders for a run | Courier handover from Mezaira'a, or two-weekly runs to farther emirates. |
| Food safety | Only sealed, shelf-stable products travel; anything with a short shelf life is stall-only automatically. |
