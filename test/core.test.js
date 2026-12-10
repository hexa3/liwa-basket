const test = require('node:test');
const assert = require('node:assert');
const C = require('../app/core.js');
const QR = require('../app/qr.js');

// load the browser catalogue file
global.window = {};
require('../app/catalog.js');
const CAT = global.window.LB_CATALOG;

function emptyHub() { return { customers: [], connections: [], orders: [], runs: [] }; }

test('order refs validate and catch typos', () => {
  for (let i = 0; i < 500; i++) assert.ok(C.validRef(C.orderRef()));
  const ref = C.orderRef(() => 0.5);
  const body = ref.slice(3);
  const swapped = 'LB-' + (body[0] === '2' ? '3' : '2') + body.slice(1);
  assert.ok(!C.validRef(swapped));
  assert.ok(!C.validRef('LB-0000A'));
});

test('UAE phone numbers normalise to international form', () => {
  assert.strictEqual(C.normPhone('050 123 4567'), '971501234567');
  assert.strictEqual(C.normPhone('+971 50 123 4567'), '971501234567');
  assert.strictEqual(C.normPhone('00971501234567'), '971501234567');
  assert.strictEqual(C.normPhone('501234567'), '971501234567');
});

test('next Liwa Run is the coming Thursday 15:00 UAE time, respecting the cutoff', () => {
  // Tue 15 Dec 2026 10:00 UAE = 06:00 UTC
  const tue = Date.UTC(2026, 11, 15, 6);
  const run = C.nextRun(tue, 4, 24);
  assert.strictEqual(new Date(run).toISOString(), '2026-12-17T11:00:00.000Z');
  // Thursday 10:00 UAE, cutoff 24 h: too late for today, goes next week
  const thu = Date.UTC(2026, 11, 17, 6);
  assert.strictEqual(new Date(C.nextRun(thu, 4, 24)).toISOString(), '2026-12-24T11:00:00.000Z');
  // no cutoff: today's run still counts
  assert.strictEqual(new Date(C.nextRun(thu, 4, 0)).toISOString(), '2026-12-17T11:00:00.000Z');
});

test('pricing applies delivery fees, free delivery and shelf life', () => {
  const p = C.priceOrder(CAT, 'P01', { k1: 2, k3: 1 }, 'DXB', 3);
  assert.strictEqual(p.subtotal, 110);
  assert.strictEqual(p.delivery, 25);
  assert.strictEqual(p.total, 135);
  const big = C.priceOrder(CAT, 'P02', { h1: 2 }, 'AUH', 3);
  assert.strictEqual(big.delivery, 0);
  const fresh = C.priceOrder(CAT, 'P04', { f4: 1, f5: 2, f1: 1 }, 'AUH', 3);
  assert.strictEqual(fresh.lines.length, 1); // luqaimat is stall-only, khameer would go stale
  assert.strictEqual(fresh.problems.length, 2);
  assert.ok(C.priceOrder(CAT, 'NOPE', {}, 'AUH').error);
});

test('WhatsApp messages round-trip through paste and import, idempotently', () => {
  const t = C.FESTIVAL_END + 5 * C.DAY;
  const connect = C.connectMessage({ producer: 'P02', producerName: 'Honey', name: 'Mariam | test', phone: '971501112222', emirate: 'AUH', source: 'stall', at: t - 20 * C.DAY });
  const order = { ref: C.orderRef(), producer: 'P02', name: 'Mariam', phone: '971501112222', emirate: 'AUH', area: 'Khalifa City', at: t };
  const priced = C.priceOrder(CAT, 'P02', { h1: 1, h3: 1 }, 'AUH', 3);
  const msg = C.orderMessage(order, priced, 'Honey');
  // WhatsApp copy adds timestamps and names before each message
  const pasted = '[17/12/2026, 10:01] Mariam: ' + connect + '\n[06/01/2027, 09:00] Mariam: ' + msg + '\nrandom chat line';
  const parsed = C.parseMessages(pasted);
  assert.strictEqual(parsed.records.length, 2);
  assert.strictEqual(parsed.records[0].name, 'Mariam   test'); // pipes are stripped so fields cannot break
  const hub = emptyHub();
  const r1 = C.ingest(hub, CAT, parsed.records, t);
  assert.deepStrictEqual([r1.customers, r1.connections, r1.orders], [1, 1, 1]);
  assert.strictEqual(hub.orders[0].subtotal, 240);
  assert.strictEqual(hub.orders[0].delivery, 20); // under the AED 300 free-delivery line
  const r2 = C.ingest(hub, CAT, C.parseMessages(pasted).records, t);
  assert.deepStrictEqual([r2.customers, r2.connections, r2.orders], [0, 0, 0]);
});

test('an order with a tampered reference is ignored', () => {
  const ref = C.orderRef(() => 0.3);
  const bad = ref.slice(0, 7) + (ref[7] === '2' ? '3' : '2');
  const line = r => '#LB1|O|' + r + '|P01|X|971500000009|AUH||k1:1|1';
  assert.strictEqual(C.parseMessages(line(ref)).records.length, 1);
  assert.strictEqual(C.parseMessages(line(bad)).records.length, 0);
  assert.strictEqual(C.parseMessages('#LB1|Z|junk').bad, 1);
});

test('run lists and pay', () => {
  const hub = emptyHub();
  const t = C.FESTIVAL_END + C.DAY;
  C.ingest(hub, CAT, [
    { kind: 'order', ref: C.orderRef(), producer: 'P01', name: 'A', phone: '971500000101', emirate: 'AUH', area: 'x', items: { k1: 2 }, at: t },
    { kind: 'order', ref: C.orderRef(), producer: 'P01', name: 'B', phone: '971500000102', emirate: 'DXB', area: 'y', items: { k1: 1, k3: 1 }, at: t },
    { kind: 'order', ref: C.orderRef(), producer: 'P02', name: 'B', phone: '971500000102', emirate: 'DXB', area: 'y', items: { h2: 1 }, at: t }
  ], t);
  const orders = hub.orders;
  const pack = C.packingList(CAT, orders);
  const p1 = pack.find(p => p.producer === 'P01');
  assert.strictEqual(p1.items['Khalas dates (1 kg)'], 3);
  const drops = C.dropList(hub, orders);
  const dxb = drops.find(d => d.emirate === 'DXB');
  assert.strictEqual(dxb.stops.length, 1); // two parcels, one door
  assert.strictEqual(dxb.parcels, 2);
  assert.strictEqual(C.runnerPay(CAT.settings, orders, 2), 3 * 5 + 2 * 10);
});

test('metrics count only orders after the festival as repeat', () => {
  const hub = emptyHub();
  const before = C.FESTIVAL_END - C.DAY, after = C.FESTIVAL_END + 3 * C.DAY;
  C.ingest(hub, CAT, [
    { kind: 'connect', producer: 'P01', name: 'A', phone: '971500000201', emirate: 'AUH', source: 'stall', at: before - 5 * C.DAY },
    { kind: 'connect', producer: 'P02', name: 'B', phone: '971500000202', emirate: 'AUH', source: 'stall', at: before - 5 * C.DAY },
    { kind: 'order', ref: C.orderRef(), producer: 'P01', name: 'A', phone: '971500000201', emirate: 'AUH', area: '', items: { k1: 1 }, at: before },
    { kind: 'order', ref: C.orderRef(), producer: 'P01', name: 'A', phone: '971500000201', emirate: 'AUH', area: '', items: { k1: 2 }, at: after },
    { kind: 'order', ref: C.orderRef(), producer: 'P01', name: 'A', phone: '971500000201', emirate: 'AUH', area: '', items: { k2: 1 }, at: after + 7 * C.DAY }
  ], after);
  const m = C.metrics(hub, after + 10 * C.DAY);
  assert.strictEqual(m.connected, 2);
  assert.strictEqual(m.ordersAfter, 2);
  assert.strictEqual(m.valueAfter, 80 + 25);
  assert.strictEqual(m.customersAfter, 1);
  assert.strictEqual(m.customersOrderingTwice, 1);
  assert.strictEqual(m.conversion, 0.5);
});

test('QR encoder produces a valid-looking symbol', () => {
  const q = QR.encode('https://example.org/liwa-basket/#/p/P01?src=stall');
  assert.strictEqual(q.size, q.version * 4 + 17);
  // finder pattern corners are dark, separator is light
  assert.ok(q.modules[0][0] && q.modules[0][6] && !q.modules[0][7]);
  assert.ok(q.modules[q.size - 1][0]);
  assert.match(QR.svg('hi'), /^<svg/);
  assert.throws(() => QR.encode('x'.repeat(400)));
});
