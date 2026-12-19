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
const USER = { sub: '1001', name: 'Saeed Test', given: 'Saeed', email: 'saeed@example.com' };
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
      // signed in with Google as the hub team unless the test says otherwise; opts.demo opens the demo
      const session = opts.session !== undefined ? opts.session : opts.demo ? { mode: 'demo', role: opts.role || 'customer' } : { mode: 'google', role: opts.role || 'team', user: USER };
      // the first-visit tour has its own tests; skip it elsewhere
      const ls = Object.assign(opts.tour ? {} : { 'lb.tour.customer': '1', 'lb.tour.producer': '1', 'lb.tour.team': '1' }, session ? { 'lb.session': JSON.stringify(session) } : {}, opts.storage);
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

  // a frequent buyer repeats the order in one tap; it is filled in, not sent
  go('#/me');
  const again = $('a[href*="?again="]');
  assert.ok(again, 'My orders offers Repeat this order');
  assert.match(again.textContent, /Repeat this order/);
  const before = opened.length;
  go(again.getAttribute('href')); f = $('#ord');
  assert.match($('.note').textContent, /last order is filled in/);
  assert.strictEqual(f.querySelector('[name="q_h1"]').value, '1');
  assert.strictEqual(f.querySelector('[name="q_h3"]').value, '1');
  assert.match($('#sum').textContent, /Total.*AED 265/);
  assert.strictEqual(opened.length, before, 'nothing is sent until the customer presses Send');
  go('#/me');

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

test('Arabic everywhere: visitor, producer and team screens right-to-left with no English left; the Arabic order still imports', { skip }, () => {
  // every L('…') the producer and team screens use has Arabic, with the same {placeholders} and markup, and nothing unused
  const src = fs.readFileSync(path.join(dir, 'app.js'), 'utf8'), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), ai = fs.readFileSync(path.join(dir, 'ai.js'), 'utf8');
  const AR = {}; new Function('window', fs.readFileSync(path.join(dir, 'i18n.js'), 'utf8').replace('(this)', '(window)'))({ set LBI18N(v) { Object.assign(AR, v.AR); } });
  const unq = x => x.replace(/\\'/g, "'").replace(/\\n/g, '\n'), lit = x => [...x.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => unq(m[1]));
  const used = new Set(['new', 'confirmed', 'packed', 'delivered', 'cancelled', 'stall', 'pack', 'stall-helper']);
  for (const m of src.matchAll(/\bL\('((?:[^'\\]|\\.)*)'/g)) used.add(unq(m[1]));
  for (const m of src.matchAll(/ths\(\[([^\]]*)\]\)/g)) lit(m[1]).forEach(k => k && used.add(k.replace(/^#/, '')));
  for (const n of ['TEST_ROLES', 'TEST_TASKS', 'TEST_RESULTS']) lit(src.match(new RegExp('var ' + n + ' = \\[([^\\]]*)\\]'))[1]).forEach(k => used.add(k));
  for (const m of html.matchAll(/data-l="([^"]*)"/g)) used.add(m[1]);
  for (const m of ai.matchAll(/error: '((?:[^'\\]|\\.)*)' \}/g)) used.add(unq(m[1]));
  assert.deepStrictEqual([...used].filter(k => AR[k] == null), [], 'texts with no Arabic');
  assert.deepStrictEqual(Object.keys(AR).filter(k => !used.has(k)), [], 'Arabic nobody uses');
  const ph = x => [...x.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(), tags = x => (x.match(/<\/?[a-z]+/g) || []).sort().join();
  for (const [en, ar] of Object.entries(AR)) { assert.strictEqual(ph(ar), ph(en), 'placeholders differ: ' + en); assert.strictEqual(tags(ar), tags(en), 'markup differs: ' + en); }

  // a visitor switches to Arabic and orders; the hub, now in Arabic too, imports the Arabic order
  const { go, $, $$, set, submit, opened, errors } = boot();
  go('#/home'); $('#langBtn').click();
  assert.strictEqual($('#view').getAttribute('dir'), 'rtl');
  assert.ok($('header #langBtn') && !$('#langBtn').hidden, 'the language button sits in the header, top right');
  assert.strictEqual($('#langBtn').textContent, 'English');
  assert.strictEqual($('#tourWord').textContent, 'جولة');
  assert.strictEqual($('nav a[href="#/hub"]').textContent, 'صندوق الطلبات');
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
  assert.match($('.flash').textContent, /تم استيراد 1 طلب/);
  assert.strictEqual($('#view').getAttribute('dir'), 'rtl');
  assert.ok(!$('#langBtn').hidden, 'team screens have the language button too');
  assert.deepStrictEqual(errors, []);

  // every producer and team screen in Arabic, filled with the demo: only names, codes and tech words may stay in English
  const KEEP = /\?src=(stall|pack)|#LB1\||app\/catalog\.js|catalog\.js|proxy\/README\.md|api\.anthropic\.com|GitHub Pages|GitHub|Claude|Anthropic|Groq|https?:\/\/\S+|\S+@\S+|\b(QR|PDF|CSV|JSON|API|AI|A5|A6)\b/g;
  function english(b) {
    const v = b.$('#view').cloneNode(true);
    v.querySelectorAll('.scard, .sticker, textarea').forEach(n => n.replaceWith('')); // printed cards are bilingual on purpose; text boxes hold the producer's own words
    const hub = JSON.parse(b.w.localStorage.getItem('lb.hub.demo') || '{}'), cat = b.w.LB_CATALOG;
    const data = [...(hub.customers || []).map(c => c.name), ...(hub.runs || []).map(r => r.crew), ...(hub.orders || []).map(o => o.ref),
      ...cat.producers.flatMap(p => [p.name, p.code, ...p.products.flatMap(x => [x.unit, x.nameAr ? '' : x.name])])].filter(Boolean).sort((a, b) => b.length - a.length);
    let t = v.textContent.replace(KEEP, ' ');
    for (const d of data) t = t.split(d).join(' ');
    return [...new Set(t.match(/[A-Za-z]{2,}/g) || [])];
  }
  const lang = { 'lb.visitor.demo': JSON.stringify({ name: '', phone: '', emirate: 'AUH', area: '', saved: [], sent: [], lang: 'ar' }) };
  const team = boot(null, null, { shipped: true, demo: true, role: 'team', storage: lang });
  const k = Buffer.from(JSON.stringify({ producer: { code: 'G7', name: 'Hessa Honey', nameAr: 'عسل حصة', village: 'Liwa', villageAr: 'ليوا', products: [{ id: 'i1', name: 'Sidr honey', nameAr: 'عسل سدر', unit: '500 g', price: 90 }] } })).toString('base64url');
  for (const r of ['#/hub', '#/run', '#/cards', '#/results', '#/tests', '#/report', '#/setup', '#/setup/P01', '#/setup/new', '#/data', '#/join?k=' + k]) {
    team.go(r);
    assert.strictEqual(team.$('#view').getAttribute('dir'), 'rtl', r);
    assert.deepStrictEqual(english(team), [], 'English left on ' + r);
  }
  assert.match(team.$('#view').textContent, /عسل حصة، ليوا أرسل متجره/);
  const shop = boot(null, null, { shipped: true, demo: true, role: 'producer', storage: lang });
  for (const r of ['#/shop', '#/shop/edit', '#/mycard', '#/porders']) {
    shop.go(r);
    assert.deepStrictEqual(english(shop), [], 'English left on ' + r);
  }
  shop.go('#/porders');
  assert.match(shop.$('#view').textContent, /مبيعاتك/);
  assert.deepStrictEqual([...team.errors, ...shop.errors], []);
});

test('AI drafts an order from a free-text Arabic WhatsApp message; staff fix it and add it', { skip }, async () => {
  let sent;
  const draft = { producer: 'P01', name: 'فاطمة', phone: '٠٥٠١٢٣٤٥٦٧', emirate: 'AAN', area: '', items: [{ product: 'k1', qty: 2 }, { product: 'k3', qty: 1 }],
    language: 'ar', understood: 'Fatima wants 2 kg Khalas dates and 1 date syrup delivered to Al Ain.', missing: 'area in Al Ain', reply: 'وعليكم السلام فاطمة! طلبك: ٢ كيلو تمر خلاص ودبس تمر. في أي منطقة بالعين؟' };
  const fetch = (url, init) => { sent = JSON.parse(init.body); return Promise.resolve({ status: 200, json: () => Promise.resolve({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(draft) }] }) }); };
  const { w, go, $, $$, set, submit, errors } = boot(null, fetch);
  go('#/hub');
  assert.ok($('.toon-note .toon'), 'empty inbox shows the basket cartoon');
  assert.doesNotMatch($('#orderAI').textContent, /off on this device/, 'on by default through the team proxy');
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

test('Setup: add your own producer, products and WhatsApp number; orders go to that number', { skip }, () => {
  const b = boot(null, null, { shipped: true });
  const { go, $, $$, set, submit, opened, errors } = b;
  setUpShop(b);
  go('#/home');
  assert.match($('.plist').textContent, /Umm Ali Honey/);
  go('#/order/P01');
  assert.strictEqual($$('input.qty').length, 1, 'stall-only bread is not offered for delivery');
  const f = $('#ord');
  set(f, 'q_i1', 2); set(f, 'name', 'Sara'); set(f, 'phone', '0502223333'); set(f, 'emirate', 'DXB');
  f.dispatchEvent(new b.w.Event('input'));
  assert.match($('#sum').textContent, /Total.*AED 300/); // 300 reaches the free-delivery threshold
  submit(f);
  const msg = decodeURIComponent(opened.at(-1));
  assert.match(msg, /^https:\/\/wa\.me\/971509998888\?/);
  assert.match(msg, /2 × Sidr honey \(500 g\) = AED 300/);
  assert.match(msg, /#LB1\|O\|LB-\w+\|P01\|Sara\|971502223333\|DXB\|\|i1:2\|/);

  // edit the price; the order screen follows
  go('#/setup/P01');
  b.$$('#prows tr')[0].querySelector('[data-f="price"]').value = '120';
  submit($('#pedit'));
  go('#/order/P01'); set($('#ord'), 'q_i1', 1); $('#ord').dispatchEvent(new b.w.Event('input'));
  assert.match($('#sum').textContent, /Total.*AED 135/); // 120 plus the edited Dubai fee of 15

  // the hub imports it against the same catalogue
  go('#/hub'); $('#ob').click();
  assert.match($('.flash').textContent, /Imported 1 order/);
  // a row with no price is refused, and what was typed stays on screen
  go('#/setup/P01');
  b.$$('#prows tr')[0].querySelector('[data-f="price"]').value = '';
  submit($('#pedit'));
  assert.match($('#perr').textContent, /Add a price for: Sidr honey/);
  assert.strictEqual(b.w.location.hash, '#/setup/P01');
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
  b.go(link.slice(link.indexOf('#')) + '&go=P01');
  await new Promise(r => setTimeout(r, 10));
  b.go(b.w.location.hash);
  assert.strictEqual(b.w.location.hash, '#/p/P01');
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

// ---------- sign-in, roles and the demo ----------
function idToken(claims) {
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  return b({ alg: 'RS256' }) + '.' + b(Object.assign({ sub: '3003', name: 'Hessa Al Mazrouei', given_name: 'Hessa', email: 'hessa@example.com', aud: 'test-client', exp: Date.now() / 1000 + 600 }, claims)) + '.sig';
}
const CLEAN = /Example:|مثال:|EXAMPLE|invented|DEMO DATA|Do not submit|before the pilot|\(sample\)/;

test('first visit asks customer or producer, then Google sign-in or the demo', { skip }, () => {
  const b = boot(null, null, { shipped: true, session: null, tour: true });
  assert.ok(b.$('#gate'), 'the welcome screen comes first');
  assert.match(b.$('#gate').textContent, /Who are you\?/);
  assert.ok(b.$('#gate [data-role="customer"]') && b.$('#gate [data-role="producer"]'));
  assert.ok(b.$('#gate [data-role="team"]'), 'the team has its own way in');
  assert.ok(!b.$('.tour'), 'the tour waits');
  b.$('#gate [data-role="producer"]').click();
  assert.ok(b.$('#gbtn'), 'then sign in with Google');
  assert.match(b.$('#gate').textContent, /Sign in to set up your shop/);
  assert.match(b.$('#gate').textContent, /Try the demo/);
  assert.ok(b.$('#tryDemo').compareDocumentPosition(b.$('#gbtn')) & 4, 'Try the demo comes first, above Google sign-in');
  b.$('#gateBack').click();
  assert.match(b.$('#gate').textContent, /Who are you\?/);
  b.$('#gateLang').click();
  assert.match(b.$('#gate').textContent, /من أنت؟/);
  b.$('#gate [data-role="customer"]').click();
  let reloaded = 0; b.w.Account.reload = () => { reloaded++; };
  b.$('#tryDemo').click();
  assert.strictEqual(reloaded, 1);
  assert.deepStrictEqual(JSON.parse(b.w.localStorage.getItem('lb.session')).role, 'customer');
  // a customer scanning a stall card goes straight to the producer, with no sign-in in the way
  const scan = boot(null, null, { shipped: true, session: null, hash: '#/p/P01?src=stall' });
  assert.ok(!scan.$('#gate'));
});

test('signed in, a customer sees only real producers, and an honest empty list before any join', { skip }, () => {
  const b = boot(null, null, { shipped: true, session: null });
  let reloaded = 0; b.w.Account.reload = () => { reloaded++; };
  b.w.Account._setClientId('test-client');
  b.$('#gate [data-role="customer"]').click();
  b.w.Account.handleCredential({ credential: idToken() });
  assert.strictEqual(reloaded, 1);
  const saved = b.w.localStorage.getItem('lb.session');
  assert.strictEqual(JSON.parse(saved).mode, 'google');
  // an older phone with demo orders and example producers saved under the real keys gets a clean start
  const { go, $, $$, errors } = boot(null, null, { shipped: true, session: null, storage: { 'lb.session': saved,
    'lb.hub': JSON.stringify({ customers: [], connections: [{ customer: 'x', producer: 'P01', at: 1 }], orders: [], runs: [], tests: [], demo: true }),
    'lb.catalog': JSON.stringify({ settings: {}, producers: [{ code: 'P01', name: 'Liwa Date Farm', example: true, products: [] }] }) } });
  assert.ok(!$('#gate')); assert.ok(!$('#demoBar'));
  assert.match($('#acct').textContent, /Hessa · Customer/);
  assert.strictEqual($('body').getAttribute('data-role'), 'customer');
  assert.strictEqual($$('.pcard').length, 0, 'no sample producers for a signed-in customer');
  assert.match($('#view').textContent, /No producers are listed yet/);
  assert.ok($('#view [data-demo]'), 'an empty list offers the demo');
  assert.doesNotMatch($('#view').textContent, CLEAN);
  go('#/report');
  assert.match($('.report').textContent, /The pilot has not started yet/);
  assert.doesNotMatch($('.report').textContent, /sample data|NaN|undefined/);
  go('#/p/P01');
  assert.doesNotMatch($('#view').textContent, /Liwa Date Farm/);
  assert.deepStrictEqual(errors, []);
});

test('the demo: sample producers and a sample week, one calm demo bar, nothing unfinished on any screen', { skip }, () => {
  const { go, $, $$, w, opened, set, submit, errors } = boot(null, null, { shipped: true, demo: true, role: 'team' });
  assert.match($('#demoBar').textContent, /Demo mode: sample data/);
  const screens = ['#/hub', '#/run', '#/cards', '#/results', '#/tests', '#/report', '#/setup', '#/data', '#/home', '#/me', '#/p/P02', '#/order/P02'];
  for (const r of screens) {
    go(r);
    assert.doesNotMatch($('#view').textContent, CLEAN, r + ' reads as a finished app');
  }
  go('#/results');
  assert.ok(+$$('.stat b')[1].textContent > 5, 'the sample week has repeat orders');
  go('#/report');
  assert.match($('.report header').textContent, /sample data \(demo\)/, 'a printed demo report still says so');
  go('#/home');
  assert.strictEqual($$('.pcard').length, 5);
  assert.match($('.plist').textContent, /Liwa Date Farm/);
  // search and category filter (a tester asked for them on 19 Dec): by product, in Arabic, by category, no match
  const shown = () => $$('.pcard').filter(a => !a.hidden).map(a => a.getAttribute('href'));
  const q = $('#findq'), find = v => { q.value = v; q.dispatchEvent(new w.Event('input')); };
  find('honey'); assert.deepStrictEqual(shown(), ['#/p/P02']);
  find('عسل'); assert.deepStrictEqual(shown(), ['#/p/P02']);
  find('xyzzy'); assert.strictEqual(shown().length, 0); assert.strictEqual($('#nomatch').hidden, false);
  find(''); assert.strictEqual(shown().length, 5); assert.strictEqual($('#nomatch').hidden, true);
  $$('#find .cat').find(b => b.textContent === 'Dates').click();
  assert.deepStrictEqual(shown(), ['#/p/P01']);
  $$('#find .cat')[0].click(); assert.strictEqual(shown().length, 5);
  // demo messages reach the real hub number, so they say they come from the demo
  go('#/order/P02'); const f = $('#ord');
  set(f, 'q_h1', 1); set(f, 'name', 'Judge'); set(f, 'phone', '0501112222'); submit(f);
  const msg = decodeURIComponent(opened.at(-1));
  assert.match(msg, /^https:\/\/wa\.me\/971561230200\?text=\(Demo, not a real order or contact\)/);
  // and the demo lives apart from real data
  assert.ok(w.localStorage.getItem('lb.hub.demo'));
  assert.strictEqual(w.localStorage.getItem('lb.hub'), null);
  assert.deepStrictEqual(errors, []);
});

test('a producer sets up their shop, sends it to the team, prints their stall card; the team adds it in one tap', { skip }, () => {
  const USERP = { sub: 'prod-77', name: 'Umm Ali', given: 'Umm Ali', email: 'ummali@example.com' };
  const p = boot(null, null, { shipped: true, hash: '#/shop', session: { mode: 'google', role: 'producer', user: USERP } });   // from the My shop tab
  assert.strictEqual(p.$('body').getAttribute('data-role'), 'producer', 'the producer tabs show (style.css hides the rest)');
  assert.ok(p.$('#pedit'), 'first time: set up your shop');
  assert.match(p.$('h1').textContent, /Set up your shop/);
  const f = p.$('#pedit');
  f.querySelector('[name=name]').value = 'Umm Ali Honey'; f.querySelector('[name=village]').value = 'Liwa';
  const row = p.$$('#prows tr')[0];
  row.querySelector('[data-f="name"]').value = 'Sidr honey'; row.querySelector('[data-f="unit"]').value = '500 g'; row.querySelector('[data-f="price"]').value = '150';
  p.submit(f);
  assert.match(p.$('.flash').textContent, /Your shop is ready/);
  assert.match(p.$('#view').textContent, /Sidr honey/);
  p.$('#sendShop').click();
  const msg = decodeURIComponent(p.opened.at(-1));
  assert.match(msg, /^https:\/\/wa\.me\/971561230200\?text=Salam! I would like to join Liwa Basket with my shop, Umm Ali Honey/);
  const link = msg.slice(msg.indexOf('https://example.github.io'));
  p.go('#/mycard');
  assert.ok(p.$('.scard .qr svg'), 'the stall card has a QR code');
  assert.match(p.$('.note').textContent, /once the Liwa Basket team has added your shop/);
  p.go('#/porders');
  assert.match(p.$('#view').textContent, /Before each Liwa Run, the team sends you a packing list/);
  const code = p.w.Liwa.myShop();
  assert.match(code, /^G[0-9A-Z]{4}$/);

  // the team opens the link from WhatsApp
  const t = boot(null, null, { shipped: true, hash: link.slice(link.indexOf('#')) });
  assert.match(t.$('#view').textContent, /Umm Ali Honey, Liwa sent their shop/);
  t.$('#joinYes').click(); t.go(t.w.location.hash);
  assert.match(t.$('.flash').textContent, /Added Umm Ali Honey/);
  t.go('#/p/' + code);
  assert.match(t.$('#view').textContent, /Sidr honey/, 'same code on the producer\'s phone and the hub');
  assert.deepStrictEqual(p.errors.concat(t.errors), []);
});

test('in the demo, a producer sees a live shop with its orders', { skip }, () => {
  const { go, $, $$, errors } = boot(null, null, { shipped: true, demo: true, role: 'producer' });
  go('#/shop');
  assert.match($('#view').textContent, /Your shop is live/);
  go('#/porders');
  assert.ok($$('#view table tr').length > 2, 'sample orders for this producer');
  assert.doesNotMatch($('#view').textContent, CLEAN);
  assert.deepStrictEqual(errors, []);
});

// ---------- guided tour, per role ----------
for (const role of ['customer', 'producer', 'team']) {
  test(`guided tour for a ${role}: opens once, every step spotlights a real part of the screen, can be skipped`, { skip }, () => {
    const b = boot(null, null, { shipped: true, demo: true, role, tour: true });
    const { w, $, errors } = b;
    assert.ok($('.tour.welcome'), 'tour opens on the first visit');
    assert.match($('.tour-card').textContent, /Marhaba! I am Salla/);
    const steps = w.Tour.steps;
    assert.ok(steps.length >= 5);
    for (let i = 1; i < steps.length; i++) {
      const before = w.location.hash;
      $('.tour-card [data-next]').click();
      if (w.location.hash !== before) b.go(w.location.hash);
      assert.strictEqual(w.Tour.step, i, 'step ' + i);
      assert.ok(w.document.querySelector(steps[i].target), role + ' step ' + i + ' target ' + steps[i].target + ' exists on ' + w.location.hash);
    }
    $('.tour-card [data-next]').click(); // Finish
    assert.ok(!$('.tour'));
    assert.strictEqual(w.localStorage.getItem('lb.tour.' + role), '1');
    $('#tourLink').click();
    assert.ok($('.tour.welcome'), 'Take the tour reopens it');
    $('.tour-card .ghost[data-close]').click();
    assert.ok(!$('.tour'));
    $('header #tourBtn').click();
    assert.ok($('.tour.welcome'), 'the Tour button at the top opens it too');
    $('.tour-card .ghost[data-close]').click();
    assert.deepStrictEqual(errors, []);
  });
}

test('guided tour follows the producer the customer picks, speaks Arabic, never opens on a scanned card', { skip }, () => {
  const b = boot(null, null, { shipped: true, demo: true, role: 'customer', tour: true });
  const { w, $ } = b;
  $('.tour-card [data-lang="ar"]').click();
  assert.strictEqual($('.tour-card').getAttribute('dir'), 'rtl');
  assert.match($('.tour-card').textContent, /مرحبا! أنا سلّة/);
  $('.tour-card [data-next]').click();
  b.go('#/p/P03');
  assert.strictEqual(w.Tour.step, 2);
  assert.strictEqual(w.Tour.producer, 'P03');
  $('.tour-card [data-next]').click(); b.go(w.location.hash);
  assert.strictEqual(w.location.hash, '#/order/P03');
  $('.tour-card [data-next]').click();
  assert.match($('.tour-card').textContent, /971561230200/, 'names the real hub number');
  assert.ok(!boot(null, null, { shipped: true, demo: true, role: 'customer', tour: true, hash: '#/p/P01?src=stall' }).$('.tour'));
});

test('a judge\'s own test order flows from the visitor screens through the inbox to the Liwa Run', { skip }, async () => {
  let t = Date.UTC(2026, 11, 18, 14);
  const b = boot(() => t);
  const { go, $, set, submit, errors } = b;
  go('#/hub'); $('#ob').click();
  assert.match($('.flash').textContent, /Nothing sent from this device yet/);
  go('#/p/P01'); let f = $('#save');
  set(f, 'name', 'Judge'); set(f, 'phone', '050 765 4321'); set(f, 'emirate', 'AUH'); set(f, 'consent', true);
  submit(f);
  go('#/order/P01'); f = $('#ord');
  set(f, 'q_k1', 2); submit(f);
  assert.match($('h1').textContent, /Order LB-/);
  go('#/hub');
  assert.match($('#ob').textContent, /\(2\)/);
  $('#ob').click();
  assert.match($('.flash').textContent, /Imported 1 order\(s\), 1 new connection\(s\), 1 new customer/);
  $('[data-adv]').click();
  go('#/run');
  assert.match($('.stats').textContent, /1parcels/);
  assert.match($('#view').textContent, /2 × Khalas dates \(1 kg\)/);
  // the hub opens WhatsApp's own "Export chat" file instead of pasting: every order in it is imported
  go('#/order/P01'); f = $('#ord'); set(f, 'q_k1', 1); submit(f);
  const key = Object.keys(b.w.localStorage).find(k => /outbox/.test(k));
  const sent = JSON.parse(b.w.localStorage.getItem(key)); b.w.localStorage.setItem(key, '[]');
  const chat = '18/12/2026, 18:00 - Messages and calls are end-to-end encrypted.\n' +
    sent.map(m => m.split('\n').map((l, i) => (i ? '' : '18/12/2026, 18:01 - Judge: ') + l).join('\n')).join('\n') + '\n';
  go('#/hub');
  const input = $('#chatfile');
  assert.match($('#chatbtn').textContent, /Open a chat export/);
  Object.defineProperty(input, 'files', { value: [new b.w.File([chat], 'WhatsApp Chat with Liwa Basket hub.txt', { type: 'text/plain' })] });
  input.dispatchEvent(new b.w.Event('change'));
  for (let i = 0; i < 50 && !/Imported/.test(($('.flash') || {}).textContent || ''); i++) await new Promise(r => setTimeout(r, 10));
  assert.match($('.flash').textContent, /Imported 1 order\(s\)/);
  assert.deepStrictEqual(errors, []);
});

test('every demo stall card QR code scans to its producer page', { skip }, () => {
  const { go, $$ } = boot(null, null, { shipped: true, demo: true, role: 'team' });
  go('#/cards');
  const cards = $$('.scard');
  assert.strictEqual(cards.length, 5);
  cards.forEach((card, i) => {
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

  // the card carries ?demo, so a visitor's phone (no sign-in) opens the producer in the demo, as a customer
  const svg = cards[1].querySelector('.qr svg'), n = +svg.getAttribute('viewBox').split(' ')[2], N = n * 4, data = new Uint8ClampedArray(N * N * 4).fill(255);
  for (const m of svg.querySelector('path').getAttribute('d').matchAll(/M(\d+) (\d+)/g)) for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) { const p = ((+m[2] * 4 + dy) * N + +m[1] * 4 + dx) * 4; data[p] = data[p + 1] = data[p + 2] = 0; }
  const url = jsQR(data, N, N).data;
  assert.match(url, /index\.html\?demo#\/p\/P02\?src=stall$/);
  const phone = boot(null, null, { shipped: true, session: null, hash: url.split('index.html')[1] });
  assert.ok(!phone.$('#gate'), 'no sign-in screen for a stall-card scan');
  const sess = JSON.parse(phone.w.localStorage.getItem('lb.session'));
  assert.deepStrictEqual([sess.mode, sess.role], ['demo', 'customer']);
  assert.strictEqual(phone.w.location.search, '');
  assert.ok(phone.$('#demoBar'));
  assert.doesNotMatch(phone.$('#view').textContent, /not found/);
  assert.ok(phone.$('#view h1'), 'the producer page opens');
  const real = boot(null, null, { shipped: true, role: 'customer', hash: url.split('index.html')[1] });
  assert.match(real.$('#view').textContent, /printed from the demo/);
  assert.deepStrictEqual([...phone.errors, ...real.errors], []);
});
