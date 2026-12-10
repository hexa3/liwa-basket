/* Liwa Basket app. Visitor screens (producer page, my producers, order) and
   hub screens (inbox, Liwa Run, stall cards, results) in one static page. */
(function () {
  'use strict';
  var C = window.LBCore, CAT = window.LB_CATALOG, S = CAT.settings;
  var view = document.getElementById('view');
  var flashMsg = null;

  // ---------- storage ----------
  function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v || d; } catch (e) { return d; } }
  function put(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  function blankHub() { return { customers: [], connections: [], orders: [], runs: [], demo: false }; }
  var me = get('lb.visitor', { name: '', phone: '', emirate: 'AUH', area: '', saved: [], sent: [] });
  var hub = Object.assign(blankHub(), get('lb.hub', {}));
  function saveMe() { put('lb.visitor', me); }
  function saveHub() { put('lb.hub', hub); }
  function outbox(text) { var o = get('lb.outbox', []); o.push(text); put('lb.outbox', o); }

  // ---------- helpers ----------
  function e(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function aed(n) { return 'AED ' + Math.round(n).toLocaleString('en-US'); }
  function date(t, withTime) {
    var o = { weekday: 'short', day: 'numeric', month: 'short' };
    if (withTime) { o.hour = '2-digit'; o.minute = '2-digit'; }
    return new Date(t).toLocaleString('en-GB', o);
  }
  function form(el) { var o = {}; new FormData(el).forEach(function (v, k) { o[k] = v; }); return o; }
  function flash(msg, bad) { flashMsg = { msg: msg, bad: bad }; }
  function flashHTML() {
    if (!flashMsg) return '';
    var h = '<div class="flash' + (flashMsg.bad ? ' err' : '') + '">' + e(flashMsg.msg) + '</div>';
    flashMsg = null; return h;
  }
  function emirateOptions(sel) {
    return Object.keys(C.EMIRATES).map(function (k) {
      return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + C.EMIRATES[k] + '</option>';
    }).join('');
  }
  function baseUrl() { return location.href.split('#')[0]; }
  function producerUrl(code, src) { return baseUrl() + '#/p/' + code + (src ? '?src=' + src : ''); }
  function sampleNote() {
    return CAT.sample ? '<div class="note">Sample catalogue: these producers and prices are placeholders until the pilot producers sign up.</div>' : '';
  }
  function demoNote() {
    return hub.demo ? '<div class="note">Demo data: customers and orders here are invented to show the hub. Clear them in Data before the pilot.</div>' : '';
  }
  function download(name, text, type) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' }));
    a.download = name; a.click();
  }
  function daysToRun() { return Math.ceil((C.nextRun(Date.now(), S.runDay, S.cutoffHours) - Date.now()) / C.DAY); }
  function prodHead(p) {
    return '<div class="phead" style="--c:' + e(p.colour) + '"><div><div class="ar" lang="ar" dir="rtl">' + e(p.nameAr) + '</div>' +
      '<h1>' + e(p.name) + '</h1><div class="muted-l">' + e(p.category) + ' · ' + e(p.village) + '</div></div></div>';
  }

  // ---------- visitor: producer page ----------
  var routes = {};
  routes.home = function () {
    return sampleNote() +
      '<section class="hero"><div class="ar" lang="ar" dir="rtl">سلة ليوا</div><h1>Liwa Basket</h1>' +
      '<p>Loved something at the Liwa festival? Order it again from home. Liwa producers, packed by young people in Liwa, delivered weekly to your door.</p></section>' +
      '<h2>Producers</h2><div class="plist">' + CAT.producers.map(function (p) {
        return '<a class="pcard" href="#/p/' + p.code + '" style="--c:' + e(p.colour) + '"><b>' + e(p.name) + '</b><span class="ar" lang="ar">' + e(p.nameAr) + '</span><span class="muted">' + e(p.category) + ' · ' + e(p.village) + '</span></a>';
      }).join('') + '</div>' +
      '<p class="muted small">Next Liwa Run leaves ' + date(C.nextRun(Date.now(), S.runDay, S.cutoffHours)) + '. Pay on delivery.</p>';
  };

  routes.p = function (code, q) {
    var p = C.producer(CAT, code);
    if (!p) return '<p>Producer not found.</p>';
    var saved = me.saved.indexOf(code) >= 0;
    var days = daysToRun();
    var items = p.products.map(function (x) {
      var ok = C.canShip(x, days);
      return '<li><span>' + e(x.name) + ' <span class="muted">' + e(x.unit) + '</span>' + (ok ? '' : ' <span class="tagx">stall only</span>') + '</span><b>' + aed(x.price) + '</b></li>';
    }).join('');
    var body = saved
      ? '<div class="card ok"><b>Saved.</b> You can order again any time from <a href="#/me">My producers</a>. Add this page to your home screen to find it fast.' +
        '<div class="row" style="margin-top:10px"><a class="btn" href="#/order/' + code + '">Order now</a></div></div>'
      : '<form class="card" id="save"><h2 style="margin-top:0">Keep in touch with ' + e(p.name) + '</h2>' +
        '<p class="muted small">We send your details to the Liwa Basket team on WhatsApp so they can deliver your reorders. Nothing else.</p>' +
        '<div class="grid"><label>Your name<input name="name" required value="' + e(me.name) + '"></label>' +
        '<label>WhatsApp number<input name="phone" type="tel" required placeholder="05x xxx xxxx" value="' + e(me.phone) + '"></label>' +
        '<label>Deliver to<select name="emirate">' + emirateOptions(me.emirate) + '</select></label></div>' +
        '<label class="chk"><input type="checkbox" name="consent" required> I agree to get order updates and a message when new season products arrive.</label>' +
        '<input type="hidden" name="src" value="' + e(q.src || 'link') + '">' +
        '<button>Save and send on WhatsApp</button></form>';
    return flashHTML() + sampleNote() + prodHead(p) + '<p>' + e(p.story) + '</p>' + body +
      '<div class="card"><ul class="prods">' + items + '</ul><p class="muted small">Next delivery leaves Liwa ' + date(C.nextRun(Date.now(), S.runDay, S.cutoffHours)) + '. Free delivery over ' + aed(S.freeDeliveryOver) + '.</p></div>';
  };
  routes.p.bind = function (code) {
    var f = document.getElementById('save');
    if (!f) return;
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var o = form(f), p = C.producer(CAT, code);
      me.name = o.name.trim(); me.phone = C.normPhone(o.phone); me.emirate = o.emirate;
      if (me.saved.indexOf(code) < 0) me.saved.push(code);
      saveMe();
      var text = C.connectMessage({ producer: code, producerName: p.name, name: me.name, phone: me.phone, emirate: me.emirate, source: o.src, at: Date.now() });
      outbox(text);
      flash('Saved. WhatsApp opens with a short message: press send so the team has your number.');
      render();
      window.open(C.waLink(S.hubWhatsApp, text), '_blank');
    };
  };

  routes.me = function () {
    var list = me.saved.map(function (code) {
      var p = C.producer(CAT, code); if (!p) return '';
      return '<a class="pcard" href="#/order/' + code + '" style="--c:' + e(p.colour) + '"><b>' + e(p.name) + '</b><span class="muted">' + e(p.category) + '</span><span class="btn small">Order again</span></a>';
    }).join('');
    var sent = me.sent.slice().reverse().map(function (s) {
      var p = C.producer(CAT, s.producer);
      return '<tr><td>' + e(s.ref) + '</td><td>' + e(p ? p.name : s.producer) + '</td><td class="num">' + aed(s.total) + '</td><td>' + date(s.at) + '</td></tr>';
    }).join('');
    return '<h1>My Liwa producers <span class="ar" lang="ar">منتجاتي من ليوا</span></h1>' +
      (list ? '<div class="plist">' + list + '</div>' : '<div class="card muted">No producers saved yet. Scan the QR code at a stall, or <a href="#/">browse producers</a>.</div>') +
      (sent ? '<h2>My orders</h2><div class="card"><table><tr><th>Ref</th><th>Producer</th><th class="num">Total</th><th>Sent</th></tr>' + sent + '</table></div>' : '');
  };

  routes.order = function (code) {
    var p = C.producer(CAT, code);
    if (!p) return '<p>Producer not found.</p>';
    var days = daysToRun();
    var rows = p.products.filter(function (x) { return C.canShip(x, days); }).map(function (x) {
      return '<tr><td>' + e(x.name) + '<br><span class="muted small">' + e(x.unit) + '</span></td><td class="num">' + aed(x.price) +
        '</td><td class="num"><input class="qty" name="q_' + x.id + '" type="number" min="0" max="50" value="0" inputmode="numeric"></td></tr>';
    }).join('');
    return flashHTML() + sampleNote() + prodHead(p) +
      '<form id="ord"><div class="card"><table><tr><th>Product</th><th class="num">Price</th><th class="num">Qty</th></tr>' + rows + '</table></div>' +
      '<div class="card"><div class="grid"><label>Name<input name="name" required value="' + e(me.name) + '"></label>' +
      '<label>WhatsApp<input name="phone" type="tel" required value="' + e(me.phone) + '"></label>' +
      '<label>Emirate<select name="emirate">' + emirateOptions(me.emirate) + '</select></label>' +
      '<label>Area / landmark<input name="area" value="' + e(me.area) + '" placeholder="e.g. Khalifa City A"></label></div></div>' +
      '<div class="card total" id="sum"></div>' +
      '<button class="wide">Send order on WhatsApp</button>' +
      '<p class="muted small">Pay cash or card on delivery. Leaves Liwa ' + date(C.nextRun(Date.now(), S.runDay, S.cutoffHours)) + '.</p></form>';
  };
  routes.order.bind = function (code) {
    var f = document.getElementById('ord'), p = C.producer(CAT, code);
    function items() {
      var it = {}, o = form(f);
      Object.keys(o).forEach(function (k) { if (k.indexOf('q_') === 0 && +o[k] > 0) it[k.slice(2)] = +o[k]; });
      return it;
    }
    function update() {
      var pr = C.priceOrder(CAT, code, items(), form(f).emirate, daysToRun());
      document.getElementById('sum').innerHTML = pr.lines.length
        ? '<div class="row between"><span>Products</span><b>' + aed(pr.subtotal) + '</b></div><div class="row between"><span>Delivery' + (pr.delivery ? '' : ' (free)') + '</span><b>' + aed(pr.delivery) + '</b></div>' +
          '<div class="row between big"><span>Total</span><b>' + aed(pr.total) + '</b></div>'
        : '<span class="muted">Choose quantities above.</span>';
    }
    f.oninput = update; update();
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var o = form(f), it = items();
      var pr = C.priceOrder(CAT, code, it, o.emirate, daysToRun());
      if (!pr.lines.length) { flash('Choose at least one product.', true); return render(); }
      me.name = o.name.trim(); me.phone = C.normPhone(o.phone); me.emirate = o.emirate; me.area = o.area.trim();
      if (me.saved.indexOf(code) < 0) me.saved.push(code);
      var ord = { ref: C.orderRef(), producer: code, name: me.name, phone: me.phone, emirate: me.emirate, area: me.area, at: Date.now() };
      var text = C.orderMessage(ord, pr, p.name);
      me.sent.push({ ref: ord.ref, producer: code, total: pr.total, at: ord.at, text: text });
      saveMe(); outbox(text);
      location.hash = '#/sent/' + ord.ref;
      window.open(C.waLink(S.hubWhatsApp, text), '_blank');
    };
  };

  routes.sent = function (ref) {
    var s = me.sent.find(function (x) { return x.ref === ref; });
    if (!s) return '<p>Order not found.</p>';
    return '<div class="card ok"><h1>Order ' + e(ref) + '</h1><p>WhatsApp should have opened with your order. <b>Press send</b> to place it. The team will confirm by WhatsApp.</p>' +
      '<div class="row"><a class="btn" target="_blank" rel="noopener" href="' + e(C.waLink(S.hubWhatsApp, s.text)) + '">Open WhatsApp again</a><a class="btn ghost" href="#/me">My producers</a></div></div>' +
      '<pre class="msg">' + e(s.text) + '</pre>';
  };

  // ---------- hub: stall cards ----------
  routes.cards = function () {
    return '<div class="noprint"><h1>Stall cards</h1><p class="muted">Print one per stall, A5 or A6. Visitors scan to save the producer. Cards carry <code>?src=stall</code> so the results show where each customer came from. Put a small sticker version on every product too (<code>?src=pack</code>).</p>' +
      '<div class="row" style="margin-bottom:12px"><button onclick="print()">Print all</button></div></div>' +
      CAT.producers.map(function (p) { return stallCard(p, 'stall'); }).join('') +
      '<h2 class="noprint">Product stickers</h2><div class="stickers">' + CAT.producers.map(function (p) {
        return '<div class="sticker"><div class="qr">' + window.QR.svg(producerUrl(p.code, 'pack')) + '</div><div><b>' + e(p.name) + '</b><br><span class="ar" lang="ar">اطلبها مرة ثانية</span><br><span class="small">Order again · Liwa Basket</span></div></div>';
      }).join('') + '</div>';
  };
  function stallCard(p, src) {
    var url = producerUrl(p.code, src);
    return '<div class="scard" style="--c:' + e(p.colour) + '"><div class="ar big" lang="ar" dir="rtl">أعجبك؟ اطلبه مرة ثانية من بيتك</div>' +
      '<div class="en">Liked it? Order it again from home.</div>' +
      '<div class="qr">' + window.QR.svg(url) + '</div>' +
      '<div class="pname">' + e(p.name) + '<br><span class="ar" lang="ar">' + e(p.nameAr) + '</span></div>' +
      '<div class="small">Scan with your phone camera · Weekly delivery to all emirates · Pay on delivery</div>' +
      '<div class="url">' + e(url) + '</div></div>';
  }

  // ---------- hub: inbox and orders ----------
  var NEXT = { 'new': 'confirmed', confirmed: 'packed', packed: 'delivered' };
  routes.hub = function () {
    var orders = hub.orders.slice().sort(function (a, b) { return b.at - a.at; });
    var open = orders.filter(function (o) { return o.status !== 'delivered' && o.status !== 'cancelled'; });
    var rows = open.map(function (o) {
      var c = hub.customers.find(function (x) { return x.id === o.customer; }) || {};
      var p = C.producer(CAT, o.producer) || {};
      var items = Object.keys(o.items).map(function (id) { var pr = C.product(p, id); return o.items[id] + '× ' + (pr ? pr.name : id); }).join(', ');
      return '<tr><td><b>' + e(o.ref) + '</b><br><span class="muted small">' + date(o.at, true) + '</span></td><td>' + e(p.name || o.producer) + '<br><span class="small">' + e(items) + '</span></td>' +
        '<td>' + e(c.name) + '<br><a class="small" target="_blank" rel="noopener" href="' + e(C.waLink(c.phone, 'Salam ' + c.name + ', Liwa Basket here about order ' + o.ref + '.')) + '">' + e(c.phone) + '</a></td>' +
        '<td>' + e(C.EMIRATES[o.emirate] || o.emirate) + '<br><span class="muted small">' + e(o.area) + '</span></td><td class="num">' + aed(o.total) + '</td>' +
        '<td><span class="pill st-' + o.status + '">' + o.status + '</span></td><td class="nowrap">' +
        (NEXT[o.status] && o.status !== 'packed' ? '<button class="small" data-adv="' + e(o.ref) + '">' + NEXT[o.status] + '</button> ' : '') +
        '<button class="small ghost" data-cancel="' + e(o.ref) + '">cancel</button></td></tr>';
    }).join('');
    var ob = get('lb.outbox', []).length;
    return demoNote() + flashHTML() + '<h1>Hub inbox</h1>' +
      '<p class="muted">Visitors\' WhatsApp messages end with a line starting <code>#LB1|</code>. Select the chat messages in WhatsApp (or export the chat), paste here and import. Pasting the same messages twice adds nothing.</p>' +
      '<form class="card" id="paste"><textarea name="text" rows="5" placeholder="Paste WhatsApp messages here"></textarea>' +
      '<div class="row" style="margin-top:8px"><button>Import messages</button>' +
      (ob ? '<button type="button" class="ghost" id="ob">Import ' + ob + ' message(s) sent from this device (demo)</button>' : '') + '</div></form>' +
      '<form class="card" id="quick"><h2 style="margin-top:0">Quick add at the stall</h2><p class="muted small">For visitors who would rather not scan: the stall helper adds them here.</p><div class="grid">' +
      '<label>Producer<select name="producer">' + CAT.producers.map(function (p) { return '<option value="' + p.code + '">' + e(p.name) + '</option>'; }).join('') + '</select></label>' +
      '<label>Visitor name<input name="name" required></label><label>WhatsApp<input name="phone" type="tel" required></label>' +
      '<label>Emirate<select name="emirate">' + emirateOptions('AUH') + '</select></label></div>' +
      '<label class="chk"><input type="checkbox" name="consent" required> Visitor agreed to be contacted on WhatsApp</label><button>Add contact</button></form>' +
      '<h2>Open orders (' + open.length + ')</h2><div class="card scroll">' +
      (rows ? '<table><tr><th>Order</th><th>Producer · items</th><th>Customer</th><th>To</th><th class="num">Total</th><th>Status</th><th></th></tr>' + rows + '</table>' : '<span class="muted">No open orders.</span>') + '</div>' +
      '<p><a class="btn" href="#/run">Plan the next Liwa Run →</a></p>';
  };
  routes.hub.bind = function () {
    function doImport(text) {
      var parsed = C.parseMessages(text);
      var r = C.ingest(hub, CAT, parsed.records, Date.now());
      saveHub();
      flash('Imported ' + r.orders + ' order(s), ' + r.connections + ' new connection(s), ' + r.customers + ' new customer(s). ' +
        (r.skipped ? r.skipped + ' already known. ' : '') + (parsed.bad ? parsed.bad + ' unreadable line(s).' : ''), !parsed.records.length);
      render();
    }
    var f = document.getElementById('paste');
    f.onsubmit = function (ev) { ev.preventDefault(); doImport(form(f).text); };
    var ob = document.getElementById('ob');
    if (ob) ob.onclick = function () { doImport(get('lb.outbox', []).join('\n')); put('lb.outbox', []); };
    var q = document.getElementById('quick');
    q.onsubmit = function (ev) {
      ev.preventDefault();
      var o = form(q);
      var r = C.ingest(hub, CAT, [{ kind: 'connect', producer: o.producer, name: o.name.trim(), phone: C.normPhone(o.phone), emirate: o.emirate, source: 'stall-helper', at: Date.now() }], Date.now());
      saveHub(); flash(r.connections ? 'Added ' + o.name + '.' : o.name + ' was already connected to this producer.'); render();
    };
    view.querySelectorAll('[data-adv]').forEach(function (b) {
      b.onclick = function () { var o = hub.orders.find(function (x) { return x.ref === b.getAttribute('data-adv'); }); o.status = NEXT[o.status]; saveHub(); render(); };
    });
    view.querySelectorAll('[data-cancel]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('Cancel order ' + b.getAttribute('data-cancel') + '?')) return;
        hub.orders.find(function (x) { return x.ref === b.getAttribute('data-cancel'); }).status = 'cancelled'; saveHub(); render();
      };
    });
  };

  // ---------- hub: Liwa Run ----------
  routes.run = function () {
    var ready = hub.orders.filter(function (o) { return o.status === 'confirmed' || o.status === 'packed'; });
    var waiting = hub.orders.filter(function (o) { return o.status === 'new'; }).length;
    var runAt = C.nextRun(Date.now(), S.runDay, 0);
    var pack = C.packingList(CAT, ready), drops = C.dropList(hub, ready);
    var stops = drops.reduce(function (s, d) { return s + d.stops.length; }, 0);
    var pay = C.runnerPay(S, ready, stops);
    var fees = ready.reduce(function (s, o) { return s + o.delivery; }, 0);
    var past = hub.runs.slice().reverse().map(function (r) {
      return '<tr><td>' + date(r.at) + '</td><td class="num">' + r.refs.length + '</td><td class="num">' + r.stops + '</td><td class="num">' + aed(r.value) + '</td><td class="num">' + aed(r.pay) + '</td><td>' + e(r.crew || '') + '</td></tr>';
    }).join('');
    return demoNote() + flashHTML() + '<h1>Liwa Run · ' + date(runAt) + '</h1>' +
      '<p class="muted">One weekly trip carries every confirmed order out of Liwa. Producers bring stock to the hub in the morning; young packers pack and label by order; runners drive the drops or hand over to a courier.</p>' +
      (waiting ? '<div class="note">' + waiting + ' new order(s) still waiting for producer confirmation in the <a href="#/hub">inbox</a>.</div>' : '') +
      '<div class="stats"><div class="stat"><b>' + ready.length + '</b><span>parcels</span></div><div class="stat"><b>' + stops + '</b><span>drops</span></div>' +
      '<div class="stat"><b>' + aed(ready.reduce(function (s, o) { return s + o.subtotal; }, 0)) + '</b><span>to producers</span></div>' +
      '<div class="stat"><b>' + aed(pay) + '</b><span>youth pay (' + aed(S.payPerParcel) + '/parcel + ' + aed(S.payPerStop) + '/drop)</span></div>' +
      '<div class="stat"><b>' + aed(fees) + '</b><span>delivery fees collected</span></div></div>' +
      '<h2>1. Collect from producers</h2><div class="card">' + (pack.length ? '<table><tr><th>Producer</th><th>Bring to hub</th><th class="num">Orders</th><th class="num">Pay producer</th></tr>' + pack.map(function (p) {
        return '<tr><td><b>' + e(p.name) + '</b><br><span class="muted small">' + e(p.village) + '</span></td><td>' + Object.keys(p.items).map(function (k) { return p.items[k] + ' × ' + e(k); }).join('<br>') + '</td><td class="num">' + p.orders + '</td><td class="num">' + aed(p.value) + '</td></tr>';
      }).join('') + '</table>' : '<span class="muted">Nothing confirmed yet.</span>') + '</div>' +
      '<h2>2. Drops</h2>' + (drops.length ? drops.map(function (d) {
        return '<div class="card"><div class="row between"><b>' + e(d.label) + '</b><span>' + d.stops.length + ' drop(s) · collect ' + aed(d.cash) + '</span></div><table>' + d.stops.map(function (s) {
          return '<tr><td>' + e(s.name) + '</td><td>' + e(s.area) + '</td><td>' + e(s.phone) + '</td><td>' + e(s.refs.join(', ')) + '</td><td class="num">' + aed(s.cash) + '</td></tr>';
        }).join('') + '</table></div>';
      }).join('') : '<div class="card muted">No drops.</div>') +
      '<form class="card noprint" id="go"><h2 style="margin-top:0">3. After the run</h2><label>Packers and runners on this run<input name="crew" placeholder="names"></label>' +
      '<div class="row"><button' + (ready.length ? '' : ' disabled') + '>Mark run delivered</button><button type="button" class="ghost" onclick="print()">Print lists</button></div></form>' +
      (past ? '<h2>Past runs</h2><div class="card"><table><tr><th>Date</th><th class="num">Parcels</th><th class="num">Drops</th><th class="num">Sales</th><th class="num">Youth pay</th><th>Crew</th></tr>' + past + '</table></div>' : '');
  };
  routes.run.bind = function () {
    var f = document.getElementById('go');
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var ready = hub.orders.filter(function (o) { return o.status === 'confirmed' || o.status === 'packed'; });
      var stops = C.dropList(hub, ready).reduce(function (s, d) { return s + d.stops.length; }, 0);
      var t = Date.now();
      ready.forEach(function (o) { o.status = 'delivered'; o.runAt = t; });
      hub.runs.push({ at: t, refs: ready.map(function (o) { return o.ref; }), stops: stops, value: ready.reduce(function (s, o) { return s + o.subtotal; }, 0), pay: C.runnerPay(S, ready, stops), crew: form(f).crew });
      saveHub(); flash('Run recorded: ' + ready.length + ' parcels delivered.'); render();
    };
  };

  // ---------- results ----------
  routes.results = function () {
    var m = C.metrics(hub, Date.now());
    var rows = m.byProducer.map(function (b) {
      var p = C.producer(CAT, b.producer) || {};
      return '<tr><td>' + e(p.name || b.producer) + '</td><td class="num">' + b.connections + '</td><td class="num">' + b.customersAfter + '</td><td class="num">' + b.ordersAfter + '</td><td class="num">' + aed(b.valueAfter) + '</td></tr>';
    }).join('');
    var src = {};
    hub.connections.forEach(function (c) { src[c.source] = (src[c.source] || 0) + 1; });
    return demoNote() + '<h1>Pilot results</h1>' +
      '<p class="muted">Repeat = an order placed after the festival closed on 2 January 2027. Sales figures exclude delivery fees.</p>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + m.connected + '</b><span>visitors connected at stalls</span></div>' +
      '<div class="stat"><b>' + m.customersAfter + '</b><span>customers ordering after 2 Jan</span></div>' +
      '<div class="stat"><b>' + Math.round(m.conversion * 100) + '%</b><span>of connected visitors reordered</span></div>' +
      '<div class="stat"><b>' + m.ordersAfter + '</b><span>repeat orders</span></div>' +
      '<div class="stat"><b>' + aed(m.valueAfter) + '</b><span>repeat sales to producers</span></div>' +
      '<div class="stat"><b>' + m.customersOrderingTwice + '</b><span>ordered 2+ times after</span></div>' +
      '<div class="stat"><b>' + aed(m.youthEarnings) + '</b><span>paid to Liwa youth</span></div></div>' +
      '<div class="card"><h2 style="margin-top:0">Orders by week</h2>' + weekChart(m.weeks) + '</div>' +
      '<div class="card"><h2 style="margin-top:0">By producer</h2><table><tr><th>Producer</th><th class="num">Connected</th><th class="num">Repeat customers</th><th class="num">Repeat orders</th><th class="num">Repeat sales</th></tr>' + (rows || '<tr><td colspan="5" class="muted">No data yet.</td></tr>') + '</table></div>' +
      '<div class="card"><h2 style="margin-top:0">Where connections came from</h2>' + (Object.keys(src).map(function (k) { return '<span class="pill st-confirmed">' + e(k) + ': ' + src[k] + '</span> '; }).join('') || '<span class="muted">No data yet.</span>') + '</div>';
  };
  function weekChart(weeks) {
    if (!weeks.length) return '<span class="muted">No orders yet.</span>';
    var lo = Math.min(-3, weeks[0].week), hi = Math.max(4, weeks[weeks.length - 1].week);
    var max = 1, map = {};
    weeks.forEach(function (w) { map[w.week] = w; max = Math.max(max, w.orders); });
    var n = hi - lo + 1, W = 640, H = 170, bw = (W - 40) / n;
    var g = '', i;
    for (i = 0; i < n; i++) {
      var wk = lo + i, d = map[wk] || { orders: 0 }, h = d.orders / max * (H - 40), x = 30 + i * bw;
      g += '<rect x="' + (x + 3).toFixed(1) + '" y="' + (H - 20 - h).toFixed(1) + '" width="' + (bw - 6).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + (wk >= 0 ? '#2f7d4f' : '#c9b48f') + '"><title>' + d.orders + ' orders</title></rect>';
      if (d.orders) g += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 24 - h).toFixed(1) + '" font-size="11" text-anchor="middle">' + d.orders + '</text>';
      g += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 6) + '" font-size="10" text-anchor="middle" fill="#7d6c5a">' + (wk < 0 ? 'F' + (wk + 4) : 'W' + (wk + 1)) + '</text>';
    }
    var fx = 30 + (0 - lo) * bw;
    g += '<line x1="' + fx + '" y1="8" x2="' + fx + '" y2="' + (H - 18) + '" stroke="#b3261e" stroke-dasharray="4 3"/><text x="' + (fx + 4) + '" y="18" font-size="11" fill="#b3261e">festival ends 2 Jan</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%">' + g + '</svg><div class="muted small">F = festival weeks (orders at the stall period), W = weeks after the festival.</div>';
  }

  // ---------- data ----------
  routes.data = function () {
    return flashHTML() + '<h1>Data</h1>' +
      '<div class="card"><h2 style="margin-top:0">Export</h2><div class="row"><button data-x="json">Hub backup (JSON)</button><button class="ghost" data-x="orders">Orders CSV</button><button class="ghost" data-x="customers">Customers CSV</button></div></div>' +
      '<div class="card"><h2 style="margin-top:0">Restore</h2><input type="file" id="imp" accept="application/json"></div>' +
      '<div class="card"><h2 style="margin-top:0">Demo and reset</h2><div class="row"><button class="ghost" id="demo">Load demo hub data</button><button class="danger" id="wipe">Delete hub data on this device</button><button class="danger" id="wipeMe">Forget my visitor details</button></div></div>' +
      '<div class="card"><h2 style="margin-top:0">Catalogue</h2><p class="muted">Producers, prices, fees and the hub WhatsApp number live in <code>app/catalog.js</code>. Edit it and redeploy so every phone gets the update.</p></div>';
  };
  routes.data.bind = function () {
    view.querySelectorAll('[data-x]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-x'), d = new Date().toISOString().slice(0, 10);
        if (k === 'json') return download('liwa-basket-' + d + '.json', JSON.stringify(hub, null, 1), 'application/json');
        if (k === 'orders') return download('orders-' + d + '.csv', C.toCSV(hub.orders.map(function (o) {
          return Object.assign({}, o, { time: new Date(o.at).toISOString(), afterFestival: o.at > C.FESTIVAL_END, items: JSON.stringify(o.items) });
        }), ['ref', 'customer', 'producer', 'emirate', 'area', 'items', 'subtotal', 'delivery', 'total', 'status', 'time', 'afterFestival']), 'text/csv');
        if (k === 'customers') return download('customers-' + d + '.csv', C.toCSV(hub.customers, ['id', 'name', 'phone', 'emirate', 'firstSeen']), 'text/csv');
      };
    });
    document.getElementById('imp').onchange = function (ev) {
      var f = ev.target.files[0]; if (!f) return;
      f.text().then(function (t) { hub = Object.assign(blankHub(), JSON.parse(t)); saveHub(); flash('Restored ' + f.name + '.'); render(); })
        .catch(function (err) { flash('Could not read file: ' + err.message, true); render(); });
    };
    document.getElementById('demo').onclick = function () {
      if (hub.orders.length && !confirm('Replace hub data on this device with demo data?')) return;
      hub = demoHub(); saveHub(); location.hash = '#/results';
    };
    document.getElementById('wipe').onclick = function () {
      if (!confirm('Delete all hub data on this device? Export first if you need it.')) return;
      hub = blankHub(); saveHub(); flash('Hub data deleted.'); render();
    };
    document.getElementById('wipeMe').onclick = function () {
      me = { name: '', phone: '', emirate: 'AUH', area: '', saved: [], sent: [] }; saveMe(); put('lb.outbox', []); flash('Visitor details forgotten.'); render();
    };
  };

  // Invented demo: 3 festival weeks of stall connections, then 4 weeks of reorders.
  function demoHub() {
    var h = blankHub(); h.demo = true;
    var seed = 11; function r() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
    var names = ['Fatima', 'Mariam', 'Ahmed', 'Khalid', 'Noura', 'Sara', 'Hamdan', 'Aisha', 'Saeed', 'Latifa', 'Omar', 'Hessa', 'Rashid', 'Maitha', 'Sultan'];
    var ems = ['AUH', 'AUH', 'AUH', 'DXB', 'DXB', 'AAN', 'SHJ', 'ADH'];
    var start = Date.UTC(2026, 11, 12, 10), recs = [];
    for (var i = 0; i < 90; i++) {
      var p = CAT.producers[Math.floor(r() * CAT.producers.length)];
      recs.push({ kind: 'connect', producer: p.code, name: names[i % names.length], phone: '9715' + String(10000000 + Math.floor(r() * 89999999)), emirate: ems[Math.floor(r() * ems.length)], source: r() < 0.8 ? 'stall' : 'pack', at: start + r() * 21 * C.DAY });
    }
    C.ingest(h, CAT, recs, Date.now());
    var orders = [];
    h.connections.forEach(function (c) {
      var chance = r();
      if (chance > 0.38) return;
      var cust = h.customers.find(function (x) { return x.id === c.customer; });
      var p = C.producer(CAT, c.producer), n = chance < 0.12 ? 2 : 1;
      for (var k = 0; k < n; k++) {
        var it = {}, shippable = p.products.filter(function (x) { return C.canShip(x, 3); });
        it[shippable[Math.floor(r() * shippable.length)].id] = 1 + Math.floor(r() * 3);
        orders.push({ kind: 'order', ref: C.orderRef(r), producer: p.code, name: cust.name, phone: cust.phone, emirate: cust.emirate, area: '', items: it, at: C.FESTIVAL_END + (2 + r() * 26 + k * 7) * C.DAY });
      }
    });
    C.ingest(h, CAT, orders, Date.now());
    h.orders.forEach(function (o) { o.status = o.at < C.FESTIVAL_END + 21 * C.DAY ? 'delivered' : (r() < 0.5 ? 'confirmed' : 'new'); });
    [1, 2, 3].forEach(function (w) {
      var batch = h.orders.filter(function (o) { return o.status === 'delivered' && o.at < C.FESTIVAL_END + w * 7 * C.DAY && o.at >= C.FESTIVAL_END + (w - 1) * 7 * C.DAY; });
      var stops = C.dropList(h, batch).reduce(function (s, d) { return s + d.stops.length; }, 0);
      h.runs.push({ at: C.FESTIVAL_END + w * 7 * C.DAY, refs: batch.map(function (o) { return o.ref; }), stops: stops, value: batch.reduce(function (s, o) { return s + o.subtotal; }, 0), pay: C.runnerPay(S, batch, stops), crew: 'demo crew' });
    });
    return h;
  }

  // ---------- router ----------
  function render() {
    var raw = location.hash.replace(/^#\/?/, ''), qi = raw.indexOf('?');
    var path = qi >= 0 ? raw.slice(0, qi) : raw, q = {};
    if (qi >= 0) raw.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
    var parts = path.split('/'), name = parts[0] || 'home', arg = decodeURIComponent(parts[1] || '');
    var r = routes[name] || routes.home;
    view.innerHTML = r(arg, q);
    if (r.bind) r.bind(arg, q);
    var team = ['hub', 'run', 'cards', 'results', 'data'].indexOf(name) >= 0;
    document.body.classList.toggle('team', team);
    document.querySelectorAll('nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#/' + name); });
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);
  render();
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js');
})();
