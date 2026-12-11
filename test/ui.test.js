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

function boot(now, fetch) {
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
    .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>' + fs.readFileSync(path.join(dir, f), 'utf8') + '</script>');
  const errors = [], opened = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', url: 'https://example.github.io/liwa-basket/app/index.html', pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = () => {}; w.open = u => opened.push(u); w.confirm = () => true; w.print = () => {};
      if (now) { const real = w.Date; w.Date = class extends real { constructor(...a) { super(...(a.length ? a : [now()])); } static now() { return now(); } }; }
      if (fetch) w.fetch = fetch;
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
