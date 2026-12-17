// End-to-end checks of the real page in a simulated browser (jsdom):
// visitor saves and orders, the hub imports, plans a run, and the results add up.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

let JSDOM, jsQR;
try { ({ JSDOM } = require('jsdom')); jsQR = require('jsqr'); } catch (e) { /* dev deps not installed */ }
const skip = !JSDOM && 'run npm install to enable UI tests';

const dir = path.join(__dirname, '..', 'app');

// Tests order from the example catalogue in test/fixtures unless they ask for the shipped (empty) one.
const FIXTURE = path.join(__dirname, 'fixtures', 'catalog.js');
function boot(now, fetch, opts = {}) {
  const src = f => f === 'catalog.js' && !opts.shipped ? FIXTURE : path.join(dir, f);
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
    .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>' + fs.readFileSync(src(f), 'utf8').replace(/<\/script/g, '<\\/script') + '</script>');
  const errors = [], opened = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', url: 'https://example.github.io/liwa-basket/app/index.html' + (opts.hash || ''), pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = () => {}; w.open = u => opened.push(u); w.confirm = () => true; w.print = () => {};
      if (now) { const real = w.Date; w.Date = class extends real { constructor(...a) { super(...(a.length ? a : [now()])); } static now() { return now(); } }; }
      if (fetch) w.fetch = fetch;
      // the first-visit tour has its own tests; skip it elsewhere
      const ls = Object.assign(opts.tour ? {} : { 'lb.tour': '1' }, opts.storage);
      for (const k in ls) w.localStorage.setItem(k, ls[k]);
      w.addEventListener('error', e => errors.push(e.message));
    }
  });
  const w = dom.window;
  // replaceState changes the hash without jsdom's delayed hashchange, so each step renders once
  const go = h => { w.history.replaceState(null, '', h); w.dispatchEvent(new w.HashChangeEvent('hashchange')); };
  const $ = s => w.document.querySelector(s);
  const $$ = s => [...w.document.querySelectorAll(s)];
  const set = (f, n, v) => { const el = f.querySelector(`[name="${n}"]`); if (el.type === 'checkbox') el.checked = v; else el.value = v; };
  // if the app navigated, render the new screen now (a real browser fires hashchange itself)
  const submit = f => {
    const before = w.location.hash;
    f.dispatchEvent(new w.Event('submit', { cancelable: true }));
    if (w.location.hash !== before) go(w.location.hash);
  };
  return { w, go, $, $$, set, submit, errors, opened };
}

test('visitor saves at the stall, reorders from home, hub delivers, results count it', { skip }, () => {
  let t = Date.UTC(2026, 11, 12, 15); // Sat 12 Dec, 19:00 UAE, at the stall
  const b = boot(() => t);
  const { go, $, $$, set, submit, opened, errors } = b;

  go('#/p/P02?src=stall');
  let f = $('#save');
  set(f, 'name', 'Mariam'); set(f, 'phone', '050 111 2222'); set(f, 'emirate', 'DXB'); set(f, 'consent', true);
  submit(f);
  assert.match(decodeURIComponent(opened.at(-1)), /#LB1\|C\|P02\|Mariam\|971501112222\|DXB\|stall\|/);
  assert.ok($('.card.ok'), 'saved state shown');

  t += 3 * 86400000; // three days later, at home in Dubai
  go('#/me');
  assert.strictEqual($$('.pcard').length, 1);
  go('#/order/P02'); f = $('#ord');
  set(f, 'q_h1', 1); set(f, 'q_h3', 1);
  f.dispatchEvent(new b.w.Event('input'));
  assert.match($('#sum').textContent, /Total.*AED 265/); // 150 + 90 + 25 Dubai delivery
  submit(f);
  assert.match($('h1').textContent, /Order LB-/);

  go('#/hub'); $('#ob').click();
  assert.match($('.flash').textContent, /Imported 1 order\(s\), 1 new connection\(s\), 1 new customer/);
  $('[data-adv]').click(); // confirm
  go('#/run');
  assert.match($('.stats').textContent, /1parcels/);
  submit($('#go'));
  go('#/results');
  const stats = $$('.stat b').map(s => s.textContent);
  assert.deepStrictEqual(stats.slice(0, 3), ['1', '1', 'AED 240']);
  assert.deepStrictEqual(errors, []);
});

test('fresh food is not offered for delivery', { skip }, () => {
  const { go, $$ } = boot();
  go('#/order/P04');
  assert.strictEqual($$('input.qty').length, 3); // luqaimat and khameer bread stay at the stall
});

test('every stall card QR code scans to its producer page', { skip }, () => {
  const { go, $$ } = boot();
  go('#/cards');
  const svgs = $$('.scard .qr svg');
  assert.strictEqual(svgs.length, 5);
  svgs.forEach((svg, i) => {
    const n = +svg.getAttribute('viewBox').split(' ')[2], sc = 4, N = n * sc;
    const data = new Uint8ClampedArray(N * N * 4).fill(255);
    for (const m of svg.querySelector('path').getAttribute('d').matchAll(/M(\d+) (\d+)/g)) {
      for (let dy = 0; dy < sc; dy++) for (let dx = 0; dx < sc; dx++) {
        const p = ((+m[2] * sc + dy) * N + +m[1] * sc + dx) * 4; data[p] = data[p + 1] = data[p + 2] = 0;
      }
    }
    const r = jsQR(data, N, N);
    assert.ok(r, 'card ' + i + ' did not decode');
    assert.match(r.data, /#\/p\/P0\d\?src=stall$/);
  });
});

test('user tests are logged and appear in the evidence report', { skip }, () => {
  const { go, $, set, submit, errors } = boot();
  go('#/tests');
  const f = $('#tf');
  set(f, 'role', 'producer'); set(f, 'task', 'import orders into the hub'); set(f, 'result', 'with help');
  set(f, 'quote', 'paste is easy'); set(f, 'change', 'bigger button');
  submit(f);
  go('#/report');
  assert.match($('.report').textContent, /1 logged session\(s\), 0 completed without help/);
  assert.match($('.report').textContent, /paste is easy/);
  assert.deepStrictEqual(errors, []);
});

test('empty hub offers demo data, and demo data is labelled and keeps real test logs', { skip }, () => {
  const { go, $, $$, w, errors } = boot();
  go('#/tests');
  const f = $('#tf'); f.querySelector('[name=quote]').value = 'real'; f.dispatchEvent(new w.Event('submit', { cancelable: true }));
  go('#/results');
  $('#loadDemo').click();
  assert.ok($('.note').textContent.includes('Demo data'));
  const n = +$$('.stat b')[1].textContent;
  assert.ok(n > 5, 'demo should show repeat orders, got ' + n);
  go('#/report');
  assert.match($('.note').textContent, /DEMO DATA/);
  assert.match($('.report').textContent, /real/);
  for (const r of ['#/home', '#/me', '#/hub', '#/run', '#/cards', '#/data', '#/p/P01', '#/nope']) go(r);
  assert.deepStrictEqual(errors, []);
});

test('Arabic visitor screens: right-to-left, Arabic names, Arabic WhatsApp order that still imports', { skip }, () => {
  const { go, $, $$, set, submit, opened, errors, w } = boot();
  go('#/home'); $('#lang').click();
  assert.strictEqual($('#view').getAttribute('dir'), 'rtl');
  assert.match($('.plist').textContent, /مزرعة تمور ليوا/);
  go('#/order/P01');
  const f = $('#ord');
  set(f, 'name', 'مريم'); set(f, 'phone', '0501112222');
  $$('[data-step="1"]')[0].click(); $$('[data-step="1"]')[0].click(); // 2 x Khalas via the + button
  assert.match($('#sum').textContent, /100 درهم/); // 80 + 20 Abu Dhabi delivery
  submit(f);
  const msg = decodeURIComponent(opened.at(-1).split('text=')[1]);
  assert.match(msg, /2 × تمر خلاص/);
  go('#/hub'); $('#ob').click();
  assert.match($('.flash').textContent, /Imported 1 order/);
  assert.strictEqual($('#view').getAttribute('dir'), 'ltr'); // team screens stay English
  assert.deepStrictEqual(errors, []);
});

test('AI drafts an order from a free-text Arabic WhatsApp message; staff fix it and add it', { skip }, async () => {
  let sent;
  const draft = { producer: 'P01', name: 'فاطمة', phone: '٠٥٠١٢٣٤٥٦٧', emirate: 'AAN', area: '', items: [{ product: 'k1', qty: 2 }, { product: 'k3', qty: 1 }],
    language: 'ar', understood: 'Fatima wants 2 kg Khalas dates and 1 date syrup delivered to Al Ain.', missing: 'area in Al Ain', reply: 'وعليكم السلام فاطمة! طلبك: ٢ كيلو تمر خلاص ودبس تمر. في أي منطقة بالعين؟' };
  const fetch = (url, init) => { sent = JSON.parse(init.body); return Promise.resolve({ status: 200, json: () => Promise.resolve({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(draft) }] }) }); };
  const { w, go, $, $$, set, submit, errors } = boot(null, fetch);
  go('#/hub');
  assert.ok($('.toon-note .toon'), 'empty inbox shows the basket cartoon');
  assert.match($('#orderAI').textContent, /off on this device/);
  w.localStorage.setItem('ai.v1', JSON.stringify({ key: 'sk-test' }));
  go('#/hub');
  $('#orderAI textarea').value = 'السلام عليكم، أبي ٢ كيلو تمر خلاص ودبس، التوصيل العين. فاطمة ٠٥٠١٢٣٤٥٦٧';
  $('#orderAI .ai-go').click();
  await new Promise(r => setTimeout(r, 20));
  assert.match(sent.system, /k1 Khalas dates/, 'catalogue is in the prompt');
  assert.ok(sent.output_config.format.schema.properties.items, 'answer is schema-constrained');
  const f = $('#draft');
  assert.strictEqual(f.querySelector('[name=q_k1]').value, '2');
  assert.match($('#draftTotal').textContent, /Total AED 135/); // 2x40 + 30 + Al Ain delivery 25
  assert.match($('#replyWa').getAttribute('href'), /^https:\/\/wa\.me\/971501234567\?text=/);
  set(f, 'area', 'Al Jimi');
  submit(f);
  assert.match($('.flash').textContent, /added from the message/);
  const hub = JSON.parse(w.localStorage.getItem('lb.hub'));
  assert.strictEqual(hub.orders.length, 1);
  assert.deepStrictEqual(hub.orders[0].items, { k1: 2, k3: 1 });
  assert.strictEqual(hub.orders[0].via, 'ai-draft');
  assert.strictEqual(hub.customers[0].phone, '971501234567');
  assert.deepStrictEqual(errors, []);
});

test('AI draft with something missing is not saved until staff fill it in', { skip }, async () => {
  const draft = { producer: 'unknown', name: '', phone: '', emirate: 'unknown', area: '', items: [], language: 'en', understood: 'Someone wants honey.', missing: 'producer, name, number, emirate', reply: 'Hi! Which honey would you like?' };
  const fetch = () => Promise.resolve({ status: 200, json: () => Promise.resolve({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(draft) }] }) });
  const { w, go, $, submit } = boot(null, fetch);
  w.localStorage.setItem('ai.v1', JSON.stringify({ key: 'sk-test' }));
  go('#/hub');
  $('#orderAI textarea').value = 'honey pls';
  $('#orderAI .ai-go').click();
  await new Promise(r => setTimeout(r, 20));
  submit($('#draft'));
  assert.match($('#draftTotal').textContent, /Still missing: producer, customer name, WhatsApp number, emirate, at least one product/);
  assert.strictEqual(JSON.parse(w.localStorage.getItem('lb.hub') || '{"orders":[]}').orders.length, 0);
});

// ---------- Setup: the hub's own producers, prices and WhatsApp number ----------
function setUpShop(b) {
  const { go, $, set, submit } = b;
  go('#/setup');
  let f = $('#hubset');
  set(f, 'hubWhatsApp', '050 999 8888'); set(f, 'fee_DXB', '15');
  submit(f);
  assert.match($('.flash').textContent, /now go to \+971509998888/);
  go('#/setup/new');
  f = $('#pedit');
  set(f, 'name', 'Umm Ali Honey'); set(f, 'category', 'Honey'); set(f, 'village', 'Liwa'); set(f, 'whatsapp', '0501234567');
  const rowSet = (tr, k, v) => { const el = tr.querySelector(`[data-f="${k}"]`); if (el.type === 'checkbox') el.checked = v; else el.value = v; };
  let rows = b.$$('#prows tr');
  rowSet(rows[0], 'name', 'Sidr honey'); rowSet(rows[0], 'nameAr', 'عسل سدر'); rowSet(rows[0], 'unit', '500 g'); rowSet(rows[0], 'price', '150');
  $('#addrow').click(); rows = b.$$('#prows tr');
  rowSet(rows[1], 'name', 'Fresh bread'); rowSet(rows[1], 'price', '10'); rowSet(rows[1], 'stallOnly', true);
  submit(f);
  assert.strictEqual(b.w.location.hash, '#/setup');
  assert.match($('.flash').textContent, /Added Umm Ali Honey with 2 product/);
  assert.ok(!$('.example-note'), 'adding a real producer turns the example banner off');
}

test('shipped app shows example producers, labelled as examples everywhere', { skip }, () => {
  const { go, $, $$, set, submit, opened, errors } = boot(null, null, { shipped: true });
  const banner = /Example producers to show how Liwa Basket works\. No real producers have signed up yet\./;
  go('#/home');
  assert.strictEqual($$('.pcard').length, 5);
  $$('.pcard b').forEach(b => assert.match(b.textContent, /^Example: /));
  assert.match($('.example-note').textContent, banner);
  assert.match($('.example-note').textContent, /لم يسجّل أي منتج حقيقي بعد/);
  for (const r of ['#/p/P02', '#/order/P02', '#/cards', '#/me']) { go(r); assert.match($('.example-note').textContent, banner, r); }
  go('#/cards');
  assert.strictEqual($$('.scard .stamp').length, 5, 'every stall card says EXAMPLE');
  assert.strictEqual($$('.sticker .stamp').length, 5, 'every sticker says EXAMPLE');
  go('#/home'); $('#lang').click();
  $$('.pcard b').forEach(b => assert.match(b.textContent, /^مثال: /));
  $('#lang').click();
  // orders still reach the real hub number, and say which example producer they are for
  go('#/order/P02'); const f = $('#ord');
  set(f, 'q_h1', 1); set(f, 'name', 'Judge'); set(f, 'phone', '0501112222');
  submit(f);
  const msg = decodeURIComponent(opened.at(-1));
  assert.match(msg, /^https:\/\/wa\.me\/971561230200\?/);
  assert.match(msg, /From: Example: Mezaira'a Honey/);
  assert.deepStrictEqual(errors, []);
});

test('Setup: add your own producer, products and WhatsApp number; orders go to that number', { skip }, () => {
  const b = boot(null, null, { shipped: true });
  const { go, $, $$, set, submit, opened, errors } = b;
  setUpShop(b);
  go('#/home');
  assert.match($('.plist').textContent, /Umm Ali Honey/);
  assert.match($('.plist').textContent, /Example: Liwa Date Farm/, 'real producers sit alongside the examples');
  assert.ok(!$('.example-note'));
  go('#/order/P06');
  assert.strictEqual($$('input.qty').length, 1, 'stall-only bread is not offered for delivery');
  const f = $('#ord');
  set(f, 'q_i1', 2); set(f, 'name', 'Sara'); set(f, 'phone', '0502223333'); set(f, 'emirate', 'DXB');
  f.dispatchEvent(new b.w.Event('input'));
  assert.match($('#sum').textContent, /Total.*AED 300/); // 300 reaches the free-delivery threshold
  submit(f);
  const msg = decodeURIComponent(opened.at(-1));
  assert.match(msg, /^https:\/\/wa\.me\/971509998888\?/);
  assert.match(msg, /2 × Sidr honey \(500 g\) = AED 300/);
  assert.match(msg, /#LB1\|O\|LB-\w+\|P06\|Sara\|971502223333\|DXB\|\|i1:2\|/);

  // edit the price; the order screen follows
  go('#/setup/P06');
  b.$$('#prows tr')[0].querySelector('[data-f="price"]').value = '120';
  submit($('#pedit'));
  go('#/order/P06'); set($('#ord'), 'q_i1', 1); $('#ord').dispatchEvent(new b.w.Event('input'));
  assert.match($('#sum').textContent, /Total.*AED 135/); // 120 plus the edited Dubai fee of 15

  // the hub imports it against the same catalogue
  go('#/hub'); $('#ob').click();
  assert.match($('.flash').textContent, /Imported 1 order/);
  // a row with no price is refused, and what was typed stays on screen
  go('#/setup/P06');
  b.$$('#prows tr')[0].querySelector('[data-f="price"]').value = '';
  submit($('#pedit'));
  assert.match($('#perr').textContent, /Add a price for: Sidr honey/);
  assert.strictEqual(b.w.location.hash, '#/setup/P06');
  assert.deepStrictEqual(errors, []);
});

test('a setup link carries the whole setup to another phone', { skip }, async () => {
  const a = boot(null, null, { shipped: true });
  setUpShop(a);
  a.go('#/setup');
  a.$('#copyLink').click();
  const link = a.$('#linkbox').value; // shown at once, whether or not the clipboard is allowed
  assert.strictEqual(a.$('#linkbox').hidden, false);
  assert.match(link, /#\/use\?k=[\w-]+$/);

  const b = boot(null, null, { shipped: true });
  b.go(link.slice(link.indexOf('#')) + '&go=P06');
  await new Promise(r => setTimeout(r, 10));
  b.go(b.w.location.hash);
  assert.strictEqual(b.w.location.hash, '#/p/P06');
  assert.match(b.$('h1').textContent, /Umm Ali Honey/);
  const saved = JSON.parse(b.w.localStorage.getItem('lb.catalog'));
  assert.strictEqual(saved.settings.hubWhatsApp, '971509998888');
  assert.strictEqual(saved.settings.deliveryFees.DXB, 15);

  // a phone that already has a different list is asked first
  const c = boot(null, null, { shipped: true, storage: { 'lb.catalog': JSON.stringify({ settings: {}, producers: [{ code: 'P01', name: 'Old', products: [] }] }) } });
  c.go(link.slice(link.indexOf('#')));
  assert.match(c.$('h1').textContent, /Update the producers on this phone/);
  c.$('#useYes').click(); c.go(c.w.location.hash);
  assert.match(c.$('.plist').textContent, /Umm Ali Honey/);
  assert.deepStrictEqual([...a.errors, ...b.errors, ...c.errors], []);
});

// ---------- guided tour, the judge's own order, example stall cards ----------
test('guided tour: opens once on the home screen, every step spotlights a real button, can be skipped', { skip }, () => {
  const b = boot(null, null, { shipped: true, tour: true });
  const { w, $, errors } = b;
  assert.ok($('.tour.welcome'), 'tour opens on the first visit');
  assert.match($('.tour-card').textContent, /Marhaba! I am Salla/);
  assert.match($('.tour-card').textContent, /The producers here are examples/);
  const steps = w.Tour.steps;
  for (let i = 1; i < steps.length; i++) {
    const before = w.location.hash;
    $('.tour-card [data-next]').click();
    if (w.location.hash !== before) b.go(w.location.hash);
    assert.strictEqual(w.Tour.step, i, 'step ' + i);
    assert.ok(w.document.querySelector(steps[i].target), 'step ' + i + ' target ' + steps[i].target + ' exists on ' + w.location.hash);
    assert.ok($('.tour-card h2').textContent.length > 0);
  }
  assert.match($('.tour-card').textContent, /Setup/);
  $('.tour-card [data-next]').click(); // Finish
  assert.ok(!$('.tour'), 'finish closes it');
  assert.strictEqual(w.localStorage.getItem('lb.tour'), '1', 'remembered, so it does not open again');
  // replay from the footer
  $('#tourLink').click();
  assert.ok($('.tour.welcome'), 'Take the tour reopens it');
  $('.tour-card [data-close]').click();
  assert.ok(!$('.tour'));
  assert.deepStrictEqual(errors, []);

  // skippable on a fresh visit
  const s = boot(null, null, { shipped: true, tour: true });
  s.$('.tour-card .ghost[data-close]').click();
  assert.ok(!s.$('.tour'));
  assert.strictEqual(s.w.localStorage.getItem('lb.tour'), '1');
  // seen before: stays closed
  assert.ok(!boot(null, null, { shipped: true, tour: true, storage: { 'lb.tour': '1' } }).$('.tour'));
  // a scanned stall QR code never starts the tour
  assert.ok(!boot(null, null, { shipped: true, tour: true, hash: '#/p/P01?src=stall' }).$('.tour'));
});

test('guided tour follows the producer the visitor picks, and speaks Arabic', { skip }, () => {
  const b = boot(null, null, { shipped: true, tour: true });
  const { w, $, $$ } = b;
  $('.tour-card [data-lang="ar"]').click();
  assert.strictEqual($('.tour-card').getAttribute('dir'), 'rtl');
  assert.match($('.tour-card').textContent, /مرحبا! أنا سلّة/);
  $('.tour-card [data-next]').click();
  assert.strictEqual(w.Tour.step, 1);
  b.go('#/p/P03'); // the visitor taps the third example producer
  assert.strictEqual(w.Tour.step, 2);
  assert.strictEqual(w.Tour.producer, 'P03');
  $('.tour-card [data-next]').click(); b.go(w.location.hash);
  assert.strictEqual(w.location.hash, '#/order/P03');
  assert.match($('.tour-card').textContent, /اطلب من البيت/);
  $('.tour-card [data-next]').click();
  assert.match($('.tour-card').textContent, /971561230200/, 'names the real hub number');
  assert.ok($$('.tour-dots button').length === w.Tour.steps.length - 1);
});

test('a judge\'s own test order flows from the visitor screens through the inbox to the Liwa Run', { skip }, () => {
  let t = Date.UTC(2026, 11, 18, 14);
  const b = boot(() => t, null, { shipped: true });
  const { go, $, $$, set, submit, errors } = b;
  go('#/hub'); $('#ob').click();
  assert.match($('.flash').textContent, /Nothing sent from this device yet/);
  go('#/p/P01'); let f = $('#save');
  set(f, 'name', 'Judge'); set(f, 'phone', '050 765 4321'); set(f, 'emirate', 'AUH'); set(f, 'consent', true);
  submit(f);
  go('#/order/P01'); f = $('#ord');
  set(f, 'q_k1', 2); submit(f);
  assert.match($('h1').textContent, /Order LB-/);
  go('#/hub');
  assert.match($('#ob').textContent, /\(2\)/, 'the save and the order are waiting to import');
  $('#ob').click();
  assert.match($('.flash').textContent, /Imported 1 order\(s\), 1 new connection\(s\), 1 new customer/);
  assert.match($('#view').textContent, /Example: Liwa Date Farm/);
  $('[data-adv]').click(); // confirm
  go('#/run');
  assert.match($('.stats').textContent, /1parcels/);
  assert.match($('#view').textContent, /2 × Khalas dates \(1 kg\)/);
  assert.match($('#view').textContent, /Judge/);
  go('#/results');
  assert.ok($('#demoBtn'), 'demo orders can still be loaded');
  assert.deepStrictEqual(errors, []);
});

test('every example stall card QR code scans to its producer page, and the card says EXAMPLE', { skip }, () => {
  const { go, $$ } = boot(null, null, { shipped: true });
  go('#/cards');
  const cards = $$('.scard');
  assert.strictEqual(cards.length, 5);
  cards.forEach((card, i) => {
    assert.match(card.textContent, /EXAMPLE/);
    const svg = card.querySelector('.qr svg');
    const n = +svg.getAttribute('viewBox').split(' ')[2], sc = 4, N = n * sc;
    const data = new Uint8ClampedArray(N * N * 4).fill(255);
    for (const m of svg.querySelector('path').getAttribute('d').matchAll(/M(\d+) (\d+)/g)) {
      for (let dy = 0; dy < sc; dy++) for (let dx = 0; dx < sc; dx++) {
        const p = ((+m[2] * sc + dy) * N + +m[1] * sc + dx) * 4; data[p] = data[p + 1] = data[p + 2] = 0;
      }
    }
    const r = jsQR(data, N, N);
    assert.ok(r, 'card ' + i + ' did not decode');
    assert.match(r.data, new RegExp('#/p/P0' + (i + 1) + '\\?src=stall$'));
  });
});
