/* Liwa Basket app. Visitor screens (producer page, my producers, order) and
   hub screens (inbox, Liwa Run, stall cards, results) in one static page. */
(function () {
  'use strict';
  var C = window.LBCore, ACC = window.Account, DEMO = ACC.isDemo();
  // catalog.js carries the hub settings and the demo's sample producers (example: true);
  // signed in, only real producers are listed
  var PUBLISHED = DEMO ? window.LB_CATALOG : { settings: window.LB_CATALOG.settings, producers: window.LB_CATALOG.producers.filter(function (p) { return !p.example; }) };
  function K(base) { return ACC.key(base); }
  var view = document.getElementById('view');
  var flashMsg = null;

  // ---------- storage ----------
  function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v || d; } catch (e) { return d; } }
  function put(k, v) { localStorage.setItem(k, JSON.stringify(v)); }

  // ---------- catalogue ----------
  // A phone uses the published catalog.js until the hub edits it in Setup (or opens a setup link):
  // from then on it keeps its own copy in localStorage under lb.catalog.
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function normCat(c) {
    c = c || {};
    var base = clone(PUBLISHED.settings), s = Object.assign(base, c.settings || {});
    s.deliveryFees = Object.assign({}, PUBLISHED.settings.deliveryFees, (c.settings || {}).deliveryFees || {});
    var producers = (Array.isArray(c.producers) ? c.producers : []).filter(function (p) { return p && p.code && p.name && (DEMO || !p.example); }).map(function (p) {
      p.products = (Array.isArray(p.products) ? p.products : []).filter(function (x) { return x && x.id && x.name; });
      return p;
    });
    return { settings: s, producers: producers };
  }
  var CAT, S;
  function useCat(c) { CAT = normCat(c); S = CAT.settings; }
  var ownCat = get(K('lb.catalog'), null);
  useCat(ownCat ? ownCat : clone(PUBLISHED));
  function saveCat() { ownCat = CAT; put(K('lb.catalog'), CAT); }
  function blankHub() { return { customers: [], connections: [], orders: [], runs: [], tests: [], demo: false }; }
  var me = get(K('lb.visitor'), { name: '', phone: '', emirate: 'AUH', area: '', saved: [], sent: [] });
  var hub = Object.assign(blankHub(), get(K('lb.hub'), {}));
  // older versions loaded demo orders into the real hub data; signed in, that is dropped
  if (!DEMO && hub.demo) { var keepTests = hub.tests; hub = blankHub(); hub.tests = keepTests; put(K('lb.hub'), hub); }
  if (!me.name && ACC.user()) me.name = ACC.user().name; // signed in with Google: your name is filled in for you
  function saveMe() { put(K('lb.visitor'), me); }
  function saveHub() { put(K('lb.hub'), hub); }
  function outbox(text) { var o = get(K('lb.outbox'), []); o.push(text); put(K('lb.outbox'), o); }
  // demo messages still reach the real hub WhatsApp, so they say they are from the demo
  function waText(text) { return DEMO ? '(Demo, not a real order or contact)\n' + text : text; }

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
  function baseUrl() { return ACC.linkBase(); }
  function producerUrl(code, src) { return baseUrl() + '#/p/' + code + (src ? '?src=' + src : ''); }
  // the demo bar at the top of every screen says when producers and orders are sample data
  function sampleNote() { return ''; }
  /** Team screens: point at Setup while there is nothing to work with yet. */
  function setupNote() {
    var miss = [];
    if (!CAT.producers.length) miss.push('add your producers and their products');
    if (C.normPhone(S.hubWhatsApp).length < 11) miss.push('set the hub WhatsApp number that orders go to');
    return miss.length ? '<div class="note">To get started, <a href="#/setup">open Setup</a> and ' + miss.join(', then ') + '.' +
      (CAT.producers.length ? '' : ' Just looking around? <a href="#" data-demo>Try the demo</a> with sample producers and a sample week.') + '</div>' : '';
  }
  function demoNote() { return ''; }
  // ---------- cartoons and the AI assistant ----------
  var TOON = window.Toons;
  function toonNote(svg, html, cls) { return '<div class="toon-note ' + (cls || '') + '">' + svg + '<div class="bubble">' + html + '</div></div>'; }
  function aiSettings() { return window.AI.getSettings(localStorage); }
  function assistHTML(id, title, hint, opts) {
    var on = window.AI.ready(aiSettings());
    return '<div class="assist card" id="' + id + '"><div class="assist-head">' + TOON.basket({ head: true }) +
      '<div><b>' + title + '</b><span class="muted small">' + hint + '</span></div><span class="ai-badge">AI</span></div>' +
      (on ? (opts.placeholder ? '<textarea rows="3" dir="auto" placeholder="' + e(opts.placeholder) + '"></textarea>' : '') +
        '<div class="row"><button type="button" class="ai-go">' + opts.button + '</button><span class="ai-status muted small" role="status"></span></div>'
        : '<p class="muted small" style="margin:0">The AI assistant is off on this device. <a href="#/data">Turn it on in Data</a>. Everything else works without it.</p>') +
      '<div class="ai-out"></div></div>';
  }
  function bindAssist(id, run, show) {
    var box = document.getElementById(id);
    if (!box) return;
    var go = box.querySelector('.ai-go'), st = box.querySelector('.ai-status'), out = box.querySelector('.ai-out'), ta = box.querySelector('textarea');
    if (!go) return;
    go.onclick = function () {
      var text = ta ? ta.value.trim() : '';
      if (ta && !text) { st.textContent = 'Paste the message first.'; return; }
      go.disabled = true; box.classList.add('busy'); st.innerHTML = 'Reading<span class="dots"><i>.</i><i>.</i><i>.</i></span>'; out.innerHTML = '';
      run(text).then(function (r) {
        go.disabled = false; box.classList.remove('busy');
        if (r.error) { st.textContent = ''; out.innerHTML = '<div class="flash err">' + e(r.error) + '</div>'; return; }
        st.textContent = 'Done. Please check it before you use it.';
        show(r.data, out, text);
      });
    };
  }
  function bindCopy(root) {
    root.querySelectorAll('[data-copy]').forEach(function (b) {
      b.onclick = function () {
        var t = b.getAttribute('data-copy');
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = 'Copied'; }, function () { b.textContent = 'Select and copy the text'; });
      };
    });
  }

  function download(name, text, type) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' }));
    a.download = name; a.click();
  }
  function daysToRun() { return Math.ceil((C.nextRun(Date.now(), S.runDay, S.cutoffHours) - Date.now()) / C.DAY); }
  // ---------- language (visitor screens only; team screens stay in English) ----------
  var EMIRATES_AR = C.EMIRATES_AR;
  var TXT = {
    en: {
      heroText: 'Loved something at the Liwa festival? Order it again from home. Liwa producers, packed by young people in Liwa, delivered weekly to your door.',
      producers: 'Producers', nextRun: 'Next delivery leaves Liwa', payOnDelivery: 'Pay on delivery.',
      notFound: 'Producer not found.', fromDemo: 'This card was printed from the demo. <a href="#" data-demo>Try the demo</a> to see this producer.', stallOnly: 'stall only',
      savedTitle: 'Saved.', savedText: 'You can order again any time from <a href="#/me">My producers</a>. Add this page to your home screen to find it fast.',
      orderNow: 'Order now', keepInTouch: 'Keep in touch with', whySend: 'We send your details to the Liwa Basket team on WhatsApp so they can deliver your reorders. Nothing else.',
      yourName: 'Your name', whatsapp: 'WhatsApp number', deliverTo: 'Deliver to',
      consent: 'I agree to get order updates and a message when new season products arrive.',
      saveSend: 'Save and send on WhatsApp', freeOver: 'Free delivery over',
      savedFlash: 'Saved. WhatsApp opens with a short message: press send so the team has your number.',
      justLooking: 'Just looking around? <a href="#" data-demo>Try the demo</a> with sample producers.',
      myProducers: 'My Liwa producers', noProducers: 'No producers are listed yet. When you meet a Liwa Basket producer at the festival, scan the QR card on their stall and their page opens here.',
      orderAgain: 'Order again', noneSaved: 'No producers saved yet. Scan the QR code at a stall, or <a href="#/home">browse producers</a>.',
      myOrders: 'My orders', ref: 'Ref', producer: 'Producer', total: 'Total', sentCol: 'Sent',
      product: 'Product', price: 'Price', qty: 'Qty', name: 'Name', emirate: 'Emirate', area: 'Area / landmark', areaPh: 'e.g. Khalifa City A',
      products: 'Products', delivery: 'Delivery', free: ' (free)', chooseQty: 'Choose quantities above.', chooseOne: 'Choose at least one product.',
      sendOrder: 'Send order on WhatsApp', payLeaves: 'Pay cash or card on delivery. Leaves Liwa',
      orderTitle: 'Order', sentText: 'WhatsApp should have opened with your order. <b>Press send</b> to place it. The team will confirm by WhatsApp.',
      openAgain: 'Open WhatsApp again', orderMissing: 'Order not found.', toggle: 'عربي'
    },
    ar: {
      heroText: 'أعجبك منتج في مهرجان ليوا؟ اطلبه مرة ثانية من بيتك. منتجات أهل ليوا، يجهّزها شباب ليوا، وتوصلك كل أسبوع.',
      producers: 'المنتجون', nextRun: 'التوصيلة الجاية تطلع من ليوا', payOnDelivery: 'الدفع عند الاستلام.',
      notFound: 'المنتج غير موجود.', fromDemo: 'هذي البطاقة مطبوعة من النسخة التجريبية. <a href="#" data-demo>جرّب النسخة التجريبية</a> حتى تشوف هذا المنتج.', stallOnly: 'في البسطة فقط',
      savedTitle: 'تم الحفظ.', savedText: 'تقدر تطلب مرة ثانية في أي وقت من <a href="#/me">منتجاتي</a>. أضف الصفحة إلى الشاشة الرئيسية حتى تلقاها بسرعة.',
      orderNow: 'اطلب الآن', keepInTouch: 'خلك على تواصل مع', whySend: 'نرسل بياناتك لفريق سلة ليوا على واتساب حتى يوصّلون طلباتك. ولا شيء غير ذلك.',
      yourName: 'اسمك', whatsapp: 'رقم الواتساب', deliverTo: 'التوصيل إلى',
      consent: 'أوافق على استلام تحديثات الطلب ورسالة عند وصول منتجات الموسم الجديد.',
      saveSend: 'احفظ وأرسل على واتساب', freeOver: 'التوصيل مجاني فوق',
      savedFlash: 'تم الحفظ. بيفتح واتساب برسالة قصيرة: اضغط إرسال حتى يوصل رقمك للفريق.',
      justLooking: 'تبي تتفرّج بس؟ <a href="#" data-demo>جرّب النسخة التجريبية</a> مع منتجين نموذجيين.',
      myProducers: 'منتجاتي من ليوا', noProducers: 'ما في منتجين في القائمة بعد. إذا قابلت منتجًا من سلة ليوا في المهرجان، امسح بطاقة QR على بسطته وتفتح صفحته هنا.',
      orderAgain: 'اطلب مرة ثانية', noneSaved: 'ما حفظت أي منتج بعد. امسح رمز QR في البسطة، أو <a href="#/home">تصفّح المنتجين</a>.',
      myOrders: 'طلباتي', ref: 'الرقم', producer: 'المنتج', total: 'المجموع', sentCol: 'أُرسل',
      product: 'المنتج', price: 'السعر', qty: 'الكمية', name: 'الاسم', emirate: 'الإمارة', area: 'المنطقة / علامة مميزة', areaPh: 'مثال: مدينة خليفة أ',
      products: 'المنتجات', delivery: 'التوصيل', free: ' (مجاني)', chooseQty: 'اختر الكميات من فوق.', chooseOne: 'اختر منتجًا واحدًا على الأقل.',
      sendOrder: 'أرسل الطلب على واتساب', payLeaves: 'الدفع نقدًا أو بالبطاقة عند الاستلام. تطلع من ليوا',
      orderTitle: 'طلب', sentText: 'المفروض انفتح واتساب وفيه طلبك. <b>اضغط إرسال</b> لتأكيد الطلب. الفريق بيأكد لك على واتساب.',
      openAgain: 'افتح واتساب مرة ثانية', orderMissing: 'الطلب غير موجود.', toggle: 'English'
    }
  };
  if (!me.lang) me.lang = /^ar/i.test(navigator.language || '') ? 'ar' : 'en';
  function ar() { return me.lang === 'ar'; }
  function T(k) { return TXT[me.lang][k]; }
  // Arabic fields are optional in Setup: fall back to the English when one is empty
  function pname(p) { return ar() && p.nameAr ? p.nameAr : p.name; }
  function prname(x) { return ar() && x.nameAr ? x.nameAr : x.name; }
  function pfield(p, k) { return ar() && p[k + 'Ar'] ? p[k + 'Ar'] : (p[k] || ''); }
  function pmeta(p) { return [pfield(p, 'category'), pfield(p, 'village')].filter(Boolean).join(' · '); }
  function emName(k) { return ar() ? (EMIRATES_AR[k] || k) : (C.EMIRATES[k] || k); }
  function vdate(t) { return new Date(t).toLocaleString(ar() ? 'ar-AE' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); }
  function vaed(n) { return ar() ? Math.round(n) + ' درهم' : aed(n); }
  function vEmirates(sel) {
    return Object.keys(C.EMIRATES).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + emName(k) + '</option>'; }).join('');
  }
  // the header's language button: shown on the customer screens, which come in English and Arabic
  function bindLang() {
    var b = document.getElementById('langBtn');
    if (b) b.onclick = function () { me.lang = ar() ? 'en' : 'ar'; saveMe(); render(); };
  }
  function prodHead(p) {
    var other = ar() ? p.name : p.nameAr;
    return '<div class="phead" style="--c:' + e(p.colour) + '"><div>' + (other && other !== pname(p) ? '<div class="ar2" lang="' + (ar() ? 'en' : 'ar') + '">' + e(other) + '</div>' : '') +
      '<h1>' + e(pname(p)) + '</h1><div class="muted-l">' + e(pmeta(p)) + '</div></div></div>';
  }
  function runLine() { return T('nextRun') + ' ' + vdate(C.nextRun(Date.now(), S.runDay, S.cutoffHours)) + '. '; }

  // ---------- visitor screens ----------
  var routes = {};
  routes.home = function () {
    return sampleNote() +
      '<section class="hero"><div class="hero-toons">' + TOON.basket() + TOON.date() + '</div><div class="ar">سلة ليوا</div><h1>Liwa Basket</h1><p>' + T('heroText') + '</p></section>' +
      '<h2>' + T('producers') + '</h2>' + (CAT.producers.length ? '<div class="plist">' + CAT.producers.map(function (p) {
        return '<a class="pcard" href="#/p/' + p.code + '" style="--c:' + e(p.colour) + '"><b>' + e(pname(p)) + '</b><span class="muted">' + e(pmeta(p)) + '</span></a>';
      }).join('') + '</div>' : '<div class="card muted">' + T('noProducers') + '<p style="margin-bottom:0">' + T('justLooking') + '</p></div>') +
      '<p class="muted small">' + runLine() + T('payOnDelivery') + '</p>';
  };
  routes.home.bind = bindLang;

  routes.p = function (code, q) {
    var p = C.producer(CAT, code);
    if (!p) return '<p>' + T('notFound') + (ACC.demoLink && !DEMO ? ' ' + T('fromDemo') : '') + '</p>';
    var saved = me.saved.indexOf(code) >= 0, days = daysToRun();
    var items = p.products.map(function (x) {
      return '<li><span>' + e(prname(x)) + ' <bdi class="muted">' + e(x.unit) + '</bdi>' + (C.canShip(x, days) ? '' : ' <span class="tagx">' + T('stallOnly') + '</span>') + '</span><b>' + vaed(x.price) + '</b></li>';
    }).join('');
    var body = saved
      ? '<div class="card ok"><b>' + T('savedTitle') + '</b> ' + T('savedText') +
        '<div class="row" style="margin-top:10px"><a class="btn" href="#/order/' + code + '">' + T('orderNow') + '</a></div></div>'
      : '<form class="card" id="save"><h2 style="margin-top:0">' + T('keepInTouch') + ' ' + e(pname(p)) + '</h2>' +
        '<p class="muted small">' + T('whySend') + '</p>' +
        '<div class="grid"><label>' + T('yourName') + '<input name="name" required autocomplete="name" value="' + e(me.name) + '"></label>' +
        '<label>' + T('whatsapp') + '<input name="phone" type="tel" required autocomplete="tel" placeholder="05x xxx xxxx" value="' + e(me.phone) + '" dir="ltr"></label>' +
        '<label>' + T('deliverTo') + '<select name="emirate">' + vEmirates(me.emirate) + '</select></label></div>' +
        '<label class="chk"><input type="checkbox" name="consent" required> ' + T('consent') + '</label>' +
        '<input type="hidden" name="src" value="' + e(q.src || 'link') + '">' +
        '<button class="wide">' + T('saveSend') + '</button></form>';
    return flashHTML() + sampleNote() + prodHead(p) + (p.story || p.storyAr ? '<p>' + e(pfield(p, 'story')) + '</p>' : '') + body +
      '<div class="card"><ul class="prods">' + items + '</ul><p class="muted small">' + runLine() + T('freeOver') + ' ' + vaed(S.freeDeliveryOver) + '.</p></div>';
  };
  routes.p.bind = function (code) {
    bindLang();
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
      flash(T('savedFlash'));
      render();
      window.open(C.waLink(S.hubWhatsApp, waText(text)), '_blank');
    };
  };

  routes.me = function () {
    var list = me.saved.map(function (code) {
      var p = C.producer(CAT, code); if (!p) return '';
      return '<a class="pcard" href="#/order/' + code + '" style="--c:' + e(p.colour) + '"><b>' + e(pname(p)) + '</b><span class="muted">' + e(pfield(p, 'category')) + '</span><span class="btn small">' + T('orderAgain') + '</span></a>';
    }).join('');
    var sent = me.sent.slice().reverse().map(function (s) {
      var p = C.producer(CAT, s.producer);
      return '<tr><td dir="ltr">' + e(s.ref) + '</td><td>' + e(p ? pname(p) : s.producer) + '</td><td class="num">' + vaed(s.total) + '</td><td>' + vdate(s.at) + '</td></tr>';
    }).join('');
    return sampleNote() + '<h1>' + T('myProducers') + '</h1>' +
      (list ? '<div class="plist">' + list + '</div>' : '<div class="card muted">' + T('noneSaved') + '</div>') +
      (sent ? '<h2>' + T('myOrders') + '</h2><div class="card"><table><tr><th>' + T('ref') + '</th><th>' + T('producer') + '</th><th class="num">' + T('total') + '</th><th>' + T('sentCol') + '</th></tr>' + sent + '</table></div>' : '');
  };
  routes.me.bind = bindLang;

  routes.order = function (code) {
    var p = C.producer(CAT, code);
    if (!p) return '<p>' + T('notFound') + (ACC.demoLink && !DEMO ? ' ' + T('fromDemo') : '') + '</p>';
    var days = daysToRun();
    var rows = p.products.filter(function (x) { return C.canShip(x, days); }).map(function (x) {
      return '<tr><td>' + e(prname(x)) + '<br><bdi class="muted small">' + e(x.unit) + '</bdi></td><td class="num">' + vaed(x.price) +
        '</td><td class="num"><div class="stepper"><button type="button" class="small ghost" data-step="-1" data-for="q_' + x.id + '">−</button>' +
        '<input class="qty" name="q_' + x.id + '" type="number" min="0" max="50" value="0" inputmode="numeric">' +
        '<button type="button" class="small ghost" data-step="1" data-for="q_' + x.id + '">+</button></div></td></tr>';
    }).join('');
    return flashHTML() + sampleNote() + prodHead(p) +
      '<form id="ord"><div class="card"><table><tr><th>' + T('product') + '</th><th class="num">' + T('price') + '</th><th class="num">' + T('qty') + '</th></tr>' + rows + '</table></div>' +
      '<div class="card"><div class="grid"><label>' + T('name') + '<input name="name" required autocomplete="name" value="' + e(me.name) + '"></label>' +
      '<label>' + T('whatsapp') + '<input name="phone" type="tel" required autocomplete="tel" value="' + e(me.phone) + '" dir="ltr"></label>' +
      '<label>' + T('emirate') + '<select name="emirate">' + vEmirates(me.emirate) + '</select></label>' +
      '<label>' + T('area') + '<input name="area" value="' + e(me.area) + '" placeholder="' + T('areaPh') + '"></label></div></div>' +
      '<div class="card total" id="sum"></div>' +
      '<button class="wide">' + T('sendOrder') + '</button>' +
      '<p class="muted small">' + T('payLeaves') + ' ' + vdate(C.nextRun(Date.now(), S.runDay, S.cutoffHours)) + '.</p></form>';
  };
  routes.order.bind = function (code) {
    bindLang();
    var f = document.getElementById('ord'), p = C.producer(CAT, code);
    if (!f) return;
    function items() {
      var it = {}, o = form(f);
      Object.keys(o).forEach(function (k) { if (k.indexOf('q_') === 0 && +o[k] > 0) it[k.slice(2)] = +o[k]; });
      return it;
    }
    function update() {
      var pr = C.priceOrder(CAT, code, items(), form(f).emirate, daysToRun());
      document.getElementById('sum').innerHTML = pr.lines.length
        ? '<div class="row between"><span>' + T('products') + '</span><b>' + vaed(pr.subtotal) + '</b></div><div class="row between"><span>' + T('delivery') + (pr.delivery ? '' : T('free')) + '</span><b>' + vaed(pr.delivery) + '</b></div>' +
          '<div class="row between big"><span>' + T('total') + '</span><b>' + vaed(pr.total) + '</b></div>'
        : '<span class="muted">' + T('chooseQty') + '</span>';
    }
    f.querySelectorAll('[data-step]').forEach(function (b) {
      b.onclick = function () {
        var input = f.querySelector('[name="' + b.getAttribute('data-for') + '"]');
        input.value = Math.max(0, Math.min(50, (+input.value || 0) + +b.getAttribute('data-step')));
        update();
      };
    });
    f.oninput = update; update();
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var o = form(f), it = items();
      var pr = C.priceOrder(CAT, code, it, o.emirate, daysToRun());
      if (!pr.lines.length) { flash(T('chooseOne'), true); return render(); }
      me.name = o.name.trim(); me.phone = C.normPhone(o.phone); me.emirate = o.emirate; me.area = o.area.trim();
      if (me.saved.indexOf(code) < 0) me.saved.push(code);
      var ord = { ref: C.orderRef(), producer: code, name: me.name, phone: me.phone, emirate: me.emirate, area: me.area, at: Date.now() };
      var text = C.orderMessage(ord, pr, p.name, me.lang);
      me.sent.push({ ref: ord.ref, producer: code, total: pr.total, at: ord.at, text: text });
      saveMe(); outbox(text);
      location.hash = '#/sent/' + ord.ref;
      window.open(C.waLink(S.hubWhatsApp, waText(text)), '_blank');
    };
  };

  routes.sent = function (ref) {
    var s = me.sent.find(function (x) { return x.ref === ref; });
    if (!s) return '<p>' + T('orderMissing') + '</p>';
    return '<div class="card ok party">' + TOON.basket({ mood: 'party' }) + '<h1>' + T('orderTitle') + ' <span dir="ltr">' + e(ref) + '</span></h1><p>' + T('sentText') + '</p>' +
      '<div class="row"><a class="btn" target="_blank" rel="noopener" href="' + e(C.waLink(S.hubWhatsApp, s.text)) + '">' + T('openAgain') + '</a><a class="btn ghost" href="#/me">' + T('myProducers') + '</a></div></div>' +
      '<pre class="msg" dir="auto">' + e(s.text) + '</pre>';
  };

  // ---------- hub: stall cards ----------
  routes.cards = function () {
    return '<div class="noprint"><h1>Stall cards</h1><p class="muted">Print one per stall, A5 or A6. Visitors scan to save the producer. Cards carry <code>?src=stall</code> so the results show where each customer came from. Put a small sticker version on every product too (<code>?src=pack</code>).</p>' +
      '<div class="row" style="margin-bottom:12px"><button onclick="print()">Print all</button></div>' + setupNote() + sampleNote() +
      (unpublished() ? '<div class="note">These QR codes open the published app, which does not have your latest Setup changes yet. Publish them first: <a href="#/setup">Setup</a> → Download catalog.js, then replace app/catalog.js in the repository.</div>' : '') + '</div>' +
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
      '<div class="pname">' + e(p.name) + (p.nameAr ? '<br><span class="ar" lang="ar">' + e(p.nameAr) + '</span>' : '') + '</div>' +
      '<div class="small" lang="ar" dir="rtl">امسح الرمز بكاميرا الجوال · توصيل أسبوعي لكل الإمارات · الدفع عند الاستلام</div>' +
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
        (NEXT[o.status] && o.status !== 'packed' ? '<button class="small" data-adv="' + e(o.ref) + '">' + ({ confirmed: 'Confirm', packed: 'Mark packed' })[NEXT[o.status]] + '</button> ' : '') +
        '<button class="small ghost" data-cancel="' + e(o.ref) + '">cancel</button></td></tr>';
    }).join('');
    var ob = get(K('lb.outbox'), []).length;
    return setupNote() + demoNote() + emptyNote() + flashHTML() + '<h1>Hub inbox</h1>' +
      '<p class="muted">Visitors\' WhatsApp messages end with a line starting <code>#LB1|</code>. Select the chat messages in WhatsApp (or export the chat), paste here and import. Pasting the same messages twice adds nothing.</p>' +
      '<form class="card" id="paste"><textarea name="text" rows="5" placeholder="Paste WhatsApp messages here"></textarea>' +
      '<div class="row" style="margin-top:8px"><button>Import messages</button>' +
      '<button type="button" class="ghost" id="ob">Import messages sent from this device (' + ob + ')</button></div>' +
      '<p class="muted small" style="margin:8px 0 0">Trying it out? Save a producer or send a test order from this phone, then press the button above: it imports the same messages the hub would get on WhatsApp.</p></form>' +
      assistHTML('orderAI', 'Message without a code?', 'Customers often just write "2 kg dates to Al Ain please", in Arabic or English. Paste it here: Salla drafts the order and a reply. You check both before anything is saved or sent.',
        { button: 'Draft the order', placeholder: 'e.g. السلام عليكم، أبي ٢ كيلو تمر خلاص ودبس، التوصيل العين. فاطمة ٠٥٠١٢٣٤٥٦٧' }) +
      '<form class="card" id="quick"><h2 style="margin-top:0">Quick add at the stall</h2><p class="muted small">For visitors who would rather not scan: the stall helper adds them here.</p><div class="grid">' +
      '<label>Producer<select name="producer">' + CAT.producers.map(function (p) { return '<option value="' + p.code + '">' + e(p.name) + '</option>'; }).join('') + '</select></label>' +
      '<label>Visitor name<input name="name" required></label><label>WhatsApp<input name="phone" type="tel" required></label>' +
      '<label>Emirate<select name="emirate">' + emirateOptions('AUH') + '</select></label></div>' +
      '<label class="chk"><input type="checkbox" name="consent" required> Visitor agreed to be contacted on WhatsApp</label><button>Add contact</button></form>' +
      '<h2>Open orders (' + open.length + ')</h2><div class="card scroll">' +
      (rows ? '<table><tr><th>Order</th><th>Producer · items</th><th>Customer</th><th>To</th><th class="num">Total</th><th>Status</th><th></th></tr>' + rows + '</table>' : '<span class="muted">No open orders.</span>') + '</div>' +
      '<p><a class="btn" href="#/run">Plan the next Liwa Run →</a></p>';
  };
  // The AI reads a free-text WhatsApp message against the catalogue and returns a draft.
  function orderSystem() {
    var cat = CAT.producers.map(function (p) {
      return p.code + ' ' + p.name + (p.nameAr ? ' / ' + p.nameAr : '') + ' (' + [p.category, p.village].filter(Boolean).join(', ') + '):\n' + p.products.map(function (x) {
        return '  ' + x.id + ' ' + x.name + (x.nameAr ? ' / ' + x.nameAr : '') + (x.unit ? ', ' + x.unit : '') + ', AED ' + x.price;
      }).join('\n');
    }).join('\n');
    return 'You help the Liwa Basket hub in Liwa, Al Dhafra (UAE). Customers met local producers at the Liwa festival and now reorder by WhatsApp, ' +
      'often in Gulf Arabic, English or a mix, without the order code the app normally adds. Read one customer message and draft the order.\n\n' +
      'Catalogue (producer code, products with id, unit and price):\n' + cat + '\n\n' +
      'Emirate codes: ' + Object.keys(C.EMIRATES).map(function (k) { return k + ' = ' + C.EMIRATES[k] + ' / ' + C.EMIRATES_AR[k]; }).join('; ') + '.\n\n' +
      'Rules: one producer per order; if several are asked for, pick the first and say so in missing. Match products by meaning, in Arabic or English. ' +
      'qty is the number of catalogue units (2 kg of a 1 kg product = 2). Use "unknown" for producer or emirate if not given, empty strings for anything else not given, and never invent a name, phone or quantity. ' +
      'Phone: digits as written. understood: one English sentence summarising the request. missing: what the hub must still ask, or an empty string. ' +
      'reply: a short, warm WhatsApp reply in the customer\'s own language that repeats what we understood with prices, asks for anything missing, ' +
      'and says delivery is on the next weekly Liwa Run (' + DAYS[S.runDay] + ') with payment on delivery. Promise nothing else.';
  }
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function orderSchema() { return {
    type: 'object', additionalProperties: false,
    required: ['producer', 'name', 'phone', 'emirate', 'area', 'items', 'language', 'understood', 'missing', 'reply'],
    properties: {
      producer: { type: 'string', enum: CAT.producers.map(function (p) { return p.code; }).concat('unknown') },
      name: { type: 'string' }, phone: { type: 'string' },
      emirate: { type: 'string', enum: Object.keys(C.EMIRATES).concat('unknown') },
      area: { type: 'string' },
      items: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['product', 'qty'], properties: {
        product: { type: 'string', enum: [].concat.apply([], CAT.producers.map(function (p) { return p.products.map(function (x) { return x.id; }); })).filter(function (id, i, a) { return a.indexOf(id) === i; }) },
        qty: { type: 'integer' } } } },
      language: { type: 'string', enum: ['ar', 'en', 'mixed'] },
      understood: { type: 'string' }, missing: { type: 'string' }, reply: { type: 'string' }
    }
  }; }
  function draftItems(code, qty) {
    var p = C.producer(CAT, code);
    if (!p) return '<p class="muted small">Pick the producer to see their products.</p>';
    return '<ul class="prods">' + p.products.map(function (x) {
      return '<li><span><b>' + e(x.name) + '</b> <span class="muted small">' + e(x.unit) + ' · ' + aed(x.price) + '</span></span>' +
        '<input class="qty" type="number" min="0" name="q_' + x.id + '" value="' + (qty[x.id] || 0) + '"></li>';
    }).join('') + '</ul>';
  }
  function showDraft(d, out, text) {
    var qty = {};
    d.items.forEach(function (it) { qty[it.product] = (qty[it.product] || 0) + Math.max(0, it.qty | 0); });
    out.innerHTML = '<p class="small"><b>Understood:</b> ' + e(d.understood) + '</p>' +
      (d.missing ? '<div class="note slim">Still to ask: ' + e(d.missing) + '</div>' : '') +
      '<form id="draft" class="draft"><div class="grid">' +
      '<label>Producer<select name="producer"><option value="">choose…</option>' + CAT.producers.map(function (p) { return '<option value="' + p.code + '"' + (p.code === d.producer ? ' selected' : '') + '>' + e(p.name) + '</option>'; }).join('') + '</select></label>' +
      '<label>Customer name<input name="name" value="' + e(d.name) + '"></label>' +
      '<label>WhatsApp<input name="phone" type="tel" value="' + e(C.normPhone(d.phone).length >= 11 ? C.normPhone(d.phone) : d.phone) + '"></label>' +
      '<label>Emirate<select name="emirate"><option value="">choose…</option>' + Object.keys(C.EMIRATES).map(function (k) { return '<option value="' + k + '"' + (k === d.emirate ? ' selected' : '') + '>' + e(C.EMIRATES[k]) + '</option>'; }).join('') + '</select></label>' +
      '<label>Area / landmark<input name="area" value="' + e(d.area) + '"></label></div>' +
      '<div id="draftItems">' + draftItems(d.producer, qty) + '</div><p class="total" id="draftTotal"></p>' +
      '<div class="row"><button>Add this order</button><span class="muted small">Saved as new, like any other order.</span></div></form>' +
      '<h3>Suggested reply</h3><pre class="msg" dir="auto"' + (d.language === 'ar' ? ' lang="ar"' : '') + '>' + e(d.reply) + '</pre>' +
      '<div class="row"><a class="btn small" id="replyWa" target="_blank" rel="noopener">Reply on WhatsApp</a><button type="button" class="small ghost" data-copy="' + e(d.reply) + '">Copy</button></div>';
    bindCopy(out);
    var f = out.querySelector('#draft');
    function current() {
      var o = form(f), items = {};
      Object.keys(o).forEach(function (k) { if (k.indexOf('q_') === 0 && +o[k] > 0) items[k.slice(2)] = Math.floor(+o[k]); });
      return { o: o, items: items };
    }
    function update() {
      var c = current(), pr = c.o.producer ? C.priceOrder(CAT, c.o.producer, c.items, c.o.emirate, 0) : null;
      out.querySelector('#draftTotal').textContent = pr && pr.lines.length ? 'Total ' + aed(pr.total) + ' (' + aed(pr.subtotal) + ' + delivery ' + aed(pr.delivery) + ')' : '';
      var wa = out.querySelector('#replyWa'), ph = C.normPhone(c.o.phone);
      wa.href = ph.length >= 11 ? C.waLink(ph, d.reply) : 'https://wa.me/?text=' + encodeURIComponent(d.reply);
    }
    f.oninput = update;
    f.querySelector('[name=producer]').onchange = function () {
      var c = current();
      out.querySelector('#draftItems').innerHTML = draftItems(this.value, Object.assign(qty, c.items));
      update();
    };
    update();
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var c = current(), o = c.o, phone = C.normPhone(o.phone), problems = [];
      if (!o.producer) problems.push('producer');
      if (!o.name.trim()) problems.push('customer name');
      if (phone.length < 11) problems.push('WhatsApp number');
      if (!o.emirate) problems.push('emirate');
      if (!Object.keys(c.items).length) problems.push('at least one product');
      if (problems.length) { out.querySelector('#draftTotal').innerHTML = '<span class="bad">Still missing: ' + e(problems.join(', ')) + '.</span>'; return; }
      var ref = C.orderRef();
      C.ingest(hub, CAT, [{ kind: 'order', ref: ref, producer: o.producer, name: o.name.trim(), phone: phone, emirate: o.emirate, area: o.area.trim(), items: c.items, at: Date.now() }], Date.now());
      var made = hub.orders.find(function (x) { return x.ref === ref; });
      if (made) { made.via = 'ai-draft'; made.message = text; }
      saveHub(); flash('Order ' + ref + ' added from the message. Send the reply so the customer knows.'); render();
    };
  }

  routes.hub.bind = function () {
    bindAssist('orderAI', function (text) {
      return window.AI.ask({ system: orderSystem(), schema: orderSchema(), user: text }, aiSettings());
    }, showDraft);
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
    ob.onclick = function () {
      var sent = get(K('lb.outbox'), []);
      if (!sent.length) { flash('Nothing sent from this device yet. Save a producer or send a test order first, then come back here.', true); return render(); }
      doImport(sent.join('\n')); put(K('lb.outbox'), []);
    };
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
    return setupNote() + demoNote() + emptyNote() + flashHTML() + '<h1>Liwa Run · ' + date(runAt) + '</h1>' +
      '<p class="muted">One weekly trip carries every confirmed order out of Liwa. Producers bring stock to the hub in the morning; young packers pack and label by order; runners drive the drops or hand over to a courier.</p>' +
      (waiting ? '<div class="note">' + waiting + ' new order(s) still waiting for producer confirmation in the <a href="#/hub">inbox</a>.</div>' : '') +
      '<div class="stats"><div class="stat"><b>' + ready.length + '</b><span>parcels</span></div><div class="stat"><b>' + stops + '</b><span>drops</span></div>' +
      '<div class="stat"><b>' + aed(ready.reduce(function (s, o) { return s + o.subtotal; }, 0)) + '</b><span>to producers</span></div>' +
      '<div class="stat"><b>' + aed(pay) + '</b><span>youth pay (' + aed(S.payPerParcel) + '/parcel + ' + aed(S.payPerStop) + '/drop)</span></div>' +
      '<div class="stat"><b>' + aed(fees) + '</b><span>delivery fees collected</span></div></div>' +
      '<h2>1. Collect from producers</h2><div class="card">' + (pack.length ? '<table><tr><th>Producer</th><th>Bring to hub</th><th class="num">Orders</th><th class="num">Pay producer</th></tr>' + pack.map(function (p) {
        var pp = C.producer(CAT, p.producer), ph = pp && pp.whatsapp ? C.normPhone(pp.whatsapp) : '';
        return '<tr><td><b>' + e(p.name) + '</b><br><span class="muted small">' + e(p.village) + '</span>' +
          (ph ? '<br><a class="small" target="_blank" rel="noopener" href="' + e(C.waLink(ph, 'Salam, Liwa Basket here about the Liwa Run on ' + date(runAt) + '.')) + '">' + e(ph) + '</a>' : '') + '</td><td>' + Object.keys(p.items).map(function (k) { return p.items[k] + ' × ' + e(k); }).join('<br>') + '</td><td class="num">' + p.orders + '</td><td class="num">' + aed(p.value) + '</td></tr>';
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
  function pct(x) { return Math.round(x * 100) + '%'; }
  function funnel(m) {
    var steps = [['Visitors connected at stalls', m.connected], ['Ordered again from home', m.customersAfter], ['Ordered 2+ times', m.customersOrderingTwice]];
    var max = Math.max(1, m.connected);
    return '<div class="funnel">' + steps.map(function (s) {
      return '<div class="frow"><span>' + s[0] + '</span><div class="fbar"><i style="width:' + (s[1] / max * 100).toFixed(1) + '%"></i></div><b>' + s[1] + '</b></div>';
    }).join('') + '</div>';
  }
  routes.results = function () {
    var m = C.metrics(hub, Date.now());
    var rows = m.byProducer.map(function (b) {
      var p = C.producer(CAT, b.producer) || {};
      return '<tr><td>' + e(p.name || b.producer) + '</td><td class="num">' + b.connections + '</td><td class="num">' + b.customersAfter + '</td><td class="num">' + b.ordersAfter + '</td><td class="num">' + aed(b.valueAfter) + '</td></tr>';
    }).join('');
    var src = {};
    hub.connections.forEach(function (c) { src[c.source] = (src[c.source] || 0) + 1; });
    return setupNote() + demoNote() + emptyNote() + flashHTML() + '<div class="row between"><h1>Results</h1><a class="btn" href="#/report">Evidence report →</a></div>' +
      '<p class="muted">A <b>repeat order</b> is an order from a visitor we met at a stall, placed from home at least a day after that visit. Sales exclude delivery fees. Every number comes from imported WhatsApp messages.</p>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + m.connected + '</b><span>visitors connected at stalls</span></div>' +
      '<div class="stat hi"><b>' + m.ordersAfter + '</b><span>repeat orders from home</span></div>' +
      '<div class="stat hi"><b>' + aed(m.valueAfter) + '</b><span>repeat sales to producers</span></div>' +
      '<div class="stat"><b>' + (m.connected ? pct(m.conversion) : '—') + '</b><span>of connected visitors reordered</span></div>' +
      '<div class="stat"><b>' + m.deliveredAfter + '</b><span>repeat orders delivered (' + aed(m.deliveredValue) + ')</span></div>' +
      '<div class="stat"><b>' + (isFinite(m.medianDaysToReorder) ? m.medianDaysToReorder.toFixed(1) : '—') + '</b><span>median days from visit to reorder</span></div>' +
      '<div class="stat"><b>' + aed(m.youthEarnings) + '</b><span>paid to Liwa youth over ' + m.runs + ' run(s)</span></div></div>' +
      '<div class="card"><h2 style="margin-top:0">From visit to reorder</h2>' + funnel(m) + '</div>' +
      '<div class="card"><h2 style="margin-top:0">Day by day</h2>' + dayChart(m.days) + '</div>' +
      '<div class="card"><h2 style="margin-top:0">By producer</h2><table><tr><th>Producer</th><th class="num">Connected</th><th class="num">Repeat customers</th><th class="num">Repeat orders</th><th class="num">Repeat sales</th></tr>' + (rows || '<tr><td colspan="5" class="muted">No data yet.</td></tr>') + '</table></div>' +
      '<div class="card"><h2 style="margin-top:0">Where connections came from</h2>' + (Object.keys(src).map(function (k) { return '<span class="pill st-confirmed">' + e(k) + ': ' + src[k] + '</span> '; }).join('') || '<span class="muted">No data yet.</span>') +
      '<h2>Where repeat orders went</h2>' + (Object.keys(m.emirates).map(function (k) { return '<span class="pill st-delivered">' + e(C.EMIRATES[k] || k) + ': ' + m.emirates[k] + '</span> '; }).join('') || '<span class="muted">No repeat orders yet.</span>') + '</div>';
  };
  function dayChart(days) {
    if (!days.length) return '<span class="muted">No activity yet.</span>';
    var first = new Date(days[0].day + 'T00:00:00Z').getTime(), last = new Date(days[days.length - 1].day + 'T00:00:00Z').getTime();
    var n = Math.round((last - first) / C.DAY) + 1, map = {}, max = 1;
    days.forEach(function (d) { map[d.day] = d; max = Math.max(max, d.connections, d.orders); });
    var W = 680, H = 190, bw = (W - 40) / n, g = '';
    for (var i = 0; i < n; i++) {
      var key = new Date(first + i * C.DAY).toISOString().slice(0, 10), d = map[key] || { connections: 0, orders: 0 }, x = 30 + i * bw;
      var hc = d.connections / max * (H - 50), ho = d.orders / max * (H - 50), half = (bw - 4) / 2;
      g += '<rect x="' + (x + 2).toFixed(1) + '" y="' + (H - 24 - hc).toFixed(1) + '" width="' + half.toFixed(1) + '" height="' + hc.toFixed(1) + '" fill="#f7c9a9"><title>' + key + ': ' + d.connections + ' connected</title></rect>';
      g += '<rect x="' + (x + 2 + half).toFixed(1) + '" y="' + (H - 24 - ho).toFixed(1) + '" width="' + half.toFixed(1) + '" height="' + ho.toFixed(1) + '" fill="#64b088"><title>' + key + ': ' + d.orders + ' repeat orders</title></rect>';
      if (n <= 31) g += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 8) + '" font-size="10" text-anchor="middle" fill="#7b6b5b">' + key.slice(8) + '</text>';
    }
    g += '<line x1="28" y1="' + (H - 24) + '" x2="' + W + '" y2="' + (H - 24) + '" stroke="#3a2e2a" stroke-width="2"/>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%">' + g + '</svg>' +
      '<div class="legend"><span><i style="background:#f7c9a9"></i>visitors connected at stalls</span><span><i style="background:#64b088"></i>repeat orders from home</span><span class="muted">day of month, ' + days[0].day.slice(0, 7) + '</span></div>';
  }

  // ---------- user tests (Milestone 3: tested with real people) ----------
  routes.tests = function () {
    var rows = hub.tests.slice().reverse().map(function (t, i) {
      return '<tr><td>' + date(t.at, true) + '</td><td>' + e(t.role) + '</td><td>' + e(t.task) + '</td><td><span class="pill st-' + (t.result === 'completed' ? 'delivered' : t.result === 'with help' ? 'confirmed' : 'cancelled') + '">' + e(t.result) + '</span></td>' +
        '<td class="num">' + (t.seconds ? t.seconds + ' s' : '') + '</td><td>' + e(t.quote) + '</td><td>' + e(t.change) + '</td><td><button class="small ghost" data-del="' + (hub.tests.length - 1 - i) + '">×</button></td></tr>';
    }).join('');
    return flashHTML() + '<h1>User tests</h1>' +
      '<p class="muted">Log every session where a real person (visitor, producer, hub helper) uses the app. Record what they were asked to do, whether they managed, what they said and what you changed because of it. This log goes into the evidence report. Only log real sessions.</p>' +
      '<form class="card" id="tf"><div class="grid">' +
      '<label>Who (no names needed)<select name="role"><option>festival visitor</option><option>producer</option><option>hub helper / youth</option><option>other</option></select></label>' +
      '<label>Task given<select name="task"><option>scan stall card and save producer</option><option>place a reorder from home</option><option>import orders into the hub</option><option>plan a Liwa Run</option><option>other</option></select></label>' +
      '<label>Result<select name="result"><option>completed</option><option>with help</option><option>gave up</option></select></label>' +
      '<label>Time taken (seconds)<input name="seconds" type="number" min="0"></label></div>' +
      '<label>What they said (their words)<input name="quote" placeholder="e.g. &quot;I would buy the honey again if delivery is weekly&quot;"></label>' +
      '<label>What we changed because of it<input name="change"></label><button>Add test session</button></form>' +
      '<div class="card scroll">' + (rows ? '<table><tr><th>When</th><th>Who</th><th>Task</th><th>Result</th><th class="num">Time</th><th>They said</th><th>We changed</th><th></th></tr>' + rows + '</table>' : '<span class="muted">No sessions logged yet. Milestone 3 needs at least 2 real people.</span>') + '</div>';
  };
  routes.tests.bind = function () {
    var f = document.getElementById('tf');
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var o = form(f);
      hub.tests.push({ at: Date.now(), role: o.role, task: o.task, result: o.result, seconds: +o.seconds || 0, quote: o.quote.trim(), change: o.change.trim() });
      saveHub(); flash('Test session logged (' + hub.tests.length + ' so far).'); render();
    };
    view.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () { if (confirm('Remove this session?')) { hub.tests.splice(+b.getAttribute('data-del'), 1); saveHub(); render(); } };
    });
  };

  // ---------- evidence report: one printable page for the judges ----------
  routes.report = function () {
    var m = C.metrics(hub, Date.now());
    var tests = hub.tests, done = tests.filter(function (t) { return t.result === 'completed'; }).length;
    var runs = hub.runs.map(function (r) { return '<tr><td>' + date(r.at) + '</td><td class="num">' + r.refs.length + '</td><td class="num">' + r.stops + '</td><td class="num">' + aed(r.value) + '</td><td class="num">' + aed(r.pay) + '</td></tr>'; }).join('');
    var prows = m.byProducer.map(function (b) { var p = C.producer(CAT, b.producer) || {}; return '<tr><td>' + e(p.name || b.producer) + '</td><td class="num">' + b.connections + '</td><td class="num">' + b.ordersAfter + '</td><td class="num">' + aed(b.valueAfter) + '</td></tr>'; }).join('');
    var trows = tests.map(function (t) { return '<tr><td>' + date(t.at) + '</td><td>' + e(t.role) + '</td><td>' + e(t.task) + '</td><td>' + e(t.result) + '</td><td>' + e(t.quote) + '</td><td>' + e(t.change) + '</td></tr>'; }).join('');
    return '<div class="noprint row" style="margin-bottom:12px"><button onclick="print()">Print / save as PDF</button><a class="btn ghost" href="#/results">Back</a></div>' +
      '<article class="report">' +
      '<header><div class="ar" lang="ar">سلة ليوا</div><h1>Liwa Basket: evidence report</h1><p>Tatweer Hackathon · Track 2: Community · generated ' + date(Date.now(), true) + (hub.demo ? ' · sample data (demo)' : '') + '</p></header>' +
      (!hub.demo && !hub.connections.length && !hub.orders.length ? '<p class="lead">The pilot has not started yet. This report fills in by itself as visitors connect at stalls and order again from home.</p>' : '') +
      '<h2>The problem</h2><p>Home producers from Liwa and Mezaira\'a meet thousands of new customers at Liwa International Festival, then lose them when visitors drive home: no contact details, no online shop, no delivery from Liwa.</p>' +
      '<h2>What we built</h2><p>QR cards on stalls and stickers on products open each producer\'s page. Visitors save it and reorder from home on WhatsApp. Young people from Liwa run the hub: they import orders from the chat, collect from producers and deliver on a weekly Liwa Run. No app download and no server: customers only need a phone camera and WhatsApp.</p>' +
      '<h2>Headline results</h2><div class="stats">' +
      '<div class="stat"><b>' + m.connected + '</b><span>visitors connected at stalls</span></div>' +
      '<div class="stat hi"><b>' + m.ordersAfter + '</b><span>repeat orders from home</span></div>' +
      '<div class="stat hi"><b>' + aed(m.valueAfter) + '</b><span>repeat sales to producers</span></div>' +
      '<div class="stat"><b>' + m.customersAfter + ' (' + (m.connected ? pct(m.conversion) : '—') + ')</b><span>visitors who ordered again</span></div>' +
      '<div class="stat"><b>' + m.deliveredAfter + '</b><span>repeat orders delivered</span></div>' +
      '<div class="stat"><b>' + aed(m.youthEarnings) + '</b><span>earned by Liwa youth</span></div></div>' +
      funnel(m) + '<div style="margin-top:12px">' + dayChart(m.days) + '</div>' +
      '<h2>Who in Al Dhafra gains</h2><table><tr><th>Producer</th><th class="num">Visitors connected</th><th class="num">Repeat orders</th><th class="num">Repeat sales</th></tr>' + (prows || '<tr><td colspan="4">No data yet.</td></tr>') + '</table>' +
      '<h3>Liwa Runs</h3><table><tr><th>Date</th><th class="num">Parcels</th><th class="num">Drops</th><th class="num">Sales</th><th class="num">Youth pay</th></tr>' + (runs || '<tr><td colspan="5">No runs yet.</td></tr>') + '</table>' +
      '<h2>Tested with real people</h2><p>' + tests.length + ' logged session(s), ' + done + ' completed without help.</p>' +
      '<table><tr><th>Date</th><th>Who</th><th>Task</th><th>Result</th><th>They said</th><th>We changed</th></tr>' + (trows || '<tr><td colspan="6">No sessions logged yet.</td></tr>') + '</table>' +
      '<h2>How we counted</h2><ul>' +
      '<li><b>Connected:</b> a unique visitor who saved a producer from a stall card, a product sticker or with a stall helper, with consent.</li>' +
      '<li><b>Repeat order:</b> an order from a connected visitor placed at least 24 hours after their first stall visit, so from home. Cancelled orders excluded. Sales exclude delivery fees.</li>' +
      '<li><b>Source:</b> every connection and order is a WhatsApp message carrying a machine-readable line, imported into the hub. Order references carry a check symbol. Re-importing a chat never double counts.</li>' +
      '<li><b>Raw data:</b> orders and customers CSV exports, and the WhatsApp chats (shared with judges on request, with customer consent).</li></ul>' +
      '</article>';
  };

  function emptyNote() {
    if (hub.orders.length || hub.connections.length || !CAT.producers.length) return '';
    return toonNote(TOON.basket(), '<b>Marhaba! I am Salla.</b> No orders on this device yet. When customers save a producer or order on WhatsApp, paste the chat in the <a href="#/hub">Inbox</a> and everything here fills in.');
  }

  // ---------- hub: setup (edit the catalogue in the app) ----------
  var PASTELS = ['#f6c9a0', '#fbe29a', '#ddcbef', '#f7c0b4', '#f4b6c6', '#bfe3cf', '#bcd9f0', '#f9d7a6'];
  function num(v, d) { v = String(v == null ? '' : v).trim(); return v === '' || !isFinite(+v) ? d : +v; }
  function nextCode() { for (var i = 1; ; i++) { var c = 'P' + (i < 10 ? '0' : '') + i; if (!C.producer(CAT, c)) return c; } }
  // the catalogue travels in a link as base64url JSON, so a WhatsApp link can carry it to any phone
  function packCat(c) { return btoa(unescape(encodeURIComponent(JSON.stringify(c)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unpackCat(k) { k = String(k || '').replace(/-/g, '+').replace(/_/g, '/'); while (k.length % 4) k += '='; return JSON.parse(decodeURIComponent(escape(atob(k)))); }
  function setupLink(go) { return baseUrl() + '#/use?k=' + packCat(CAT) + (go ? '&go=' + go : ''); }
  function catalogJs() {
    return '/* Liwa Basket catalogue, written by Setup on ' + new Date().toISOString().slice(0, 10) + '.\n' +
      '   Replace app/catalog.js with this file and redeploy so every phone and every stall QR code gets it. */\n' +
      'window.LB_CATALOG = ' + JSON.stringify(CAT, null, 2) + ';\n';
  }
  function unpublished() { return !!ownCat && JSON.stringify(normCat(clone(PUBLISHED))) !== JSON.stringify(CAT); }
  function phoneShown(p) { return p ? '+' + C.normPhone(p) : ''; }
  // copy to the clipboard where the browser allows it, and always show the link so it can be copied by hand
  function copyText(text, btn) {
    var box = document.getElementById('linkbox');
    box.hidden = false; box.value = text;
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { btn.textContent = 'Copied'; }, function () {
      box.select(); btn.textContent = 'Copy the link below';
    });
  }

  routes.setup = function (code) {
    if (code) return producerEditor(code);
    var hubOk = C.normPhone(S.hubWhatsApp).length >= 11;
    var plist = CAT.producers.map(function (p) {
      return '<tr><td><span class="swatch" style="background:' + e(p.colour) + '"></span><b>' + e(p.name) + '</b>' + (p.nameAr ? ' <span lang="ar">' + e(p.nameAr) + '</span>' : '') +
        '<br><span class="muted small">' + e(p.code) + ' · ' + p.products.length + ' product(s)' + (p.whatsapp ? ' · ' + e(phoneShown(p.whatsapp)) : '') + '</span></td>' +
        '<td class="nowrap"><a class="btn small" href="#/setup/' + e(p.code) + '">Edit</a> <a class="btn small ghost" href="#/p/' + e(p.code) + '">View</a> ' +
        '<button type="button" class="small ghost" data-link="' + e(p.code) + '">Copy link</button> <button type="button" class="small danger" data-rm="' + e(p.code) + '">Remove</button></td></tr>';
    }).join('');
    var fees = Object.keys(C.EMIRATES).concat('other').map(function (k) {
      return '<label>' + e(C.EMIRATES[k] || 'Anywhere else') + '<input name="fee_' + k + '" type="number" min="0" step="any" value="' + e(S.deliveryFees[k]) + '"></label>';
    }).join('');
    return flashHTML() + '<h1>Setup</h1>' +
      '<p class="muted">Everything visitors and the hub see comes from here: the WhatsApp number orders go to, your producers, their products and prices, delivery fees and youth pay. ' +
      'Changes are saved on this device straight away. When you are done, share them with other phones (bottom of this page).</p>' +
      '<form class="card" id="hubset"><h2 style="margin-top:0">Hub</h2>' +
      (hubOk ? '' : '<div class="note slim">Set this first: every saved contact and every order is sent to this WhatsApp number.</div>') +
      '<div class="grid"><label>Hub WhatsApp number (orders go here)<input name="hubWhatsApp" type="tel" dir="ltr" required placeholder="05x xxx xxxx" value="' + e(phoneShown(S.hubWhatsApp)) + '"></label>' +
      '<label>Liwa Run leaves every<select name="runDay">' + DAYS.map(function (d, i) { return '<option value="' + i + '"' + (i === +S.runDay ? ' selected' : '') + '>' + d + ' 15:00</option>'; }).join('') + '</select></label>' +
      '<label>Orders close (hours before the run)<input name="cutoffHours" type="number" min="0" value="' + e(S.cutoffHours) + '"></label>' +
      '<label>Free delivery over (AED)<input name="freeDeliveryOver" type="number" min="0" step="any" value="' + e(S.freeDeliveryOver) + '"></label>' +
      '<label>Youth pay per parcel packed (AED)<input name="payPerParcel" type="number" min="0" step="any" value="' + e(S.payPerParcel) + '"></label>' +
      '<label>Youth pay per drop delivered (AED)<input name="payPerStop" type="number" min="0" step="any" value="' + e(S.payPerStop) + '"></label></div>' +
      '<h3>Delivery fee by emirate (AED)</h3><div class="grid">' + fees + '</div>' +
      '<button>Save hub settings</button></form>' +
      '<div class="card"><div class="row between"><h2 style="margin:0">Producers (' + CAT.producers.length + ')</h2><a class="btn" href="#/setup/new">+ Add a producer</a></div>' +
      (plist ? '<div class="scroll"><table>' + plist + '</table></div>' : '<p class="muted">No producers yet. Add the first one.</p>') + '</div>' +
      '<div class="card" id="share"><h2 style="margin-top:0">Share this setup</h2>' +
      (unpublished() ? '<div class="note slim">This device has changes that are not in the published app yet.</div>' : '') +
      '<h3>Team phones and customers</h3><p class="muted small">Send this link on WhatsApp. Whoever opens it gets your producers, prices and hub number on their phone. ' +
      'Each producer also has its own <b>Copy link</b> above, which opens straight on that producer.</p>' +
      '<div class="row"><button type="button" id="copyLink">Copy setup link</button></div><textarea id="linkbox" rows="3" readonly hidden></textarea>' +
      '<h3>Everyone, including the stall QR codes</h3><p class="muted small">QR codes on stall cards and stickers are kept short, so they open the published app. ' +
      'To put your setup there, download <code>catalog.js</code> and replace <code>app/catalog.js</code> in the GitHub repository with it. GitHub Pages publishes it within a few minutes.</p>' +
      '<div class="row"><button type="button" id="dlCat">Download catalog.js</button><button type="button" class="ghost" id="upBtn">Load a catalog.js from Setup</button>' +
      (ownCat ? '<button type="button" class="ghost" id="resetCat">Go back to the published catalogue</button>' : '') +
      '<input type="file" id="upCat" accept=".js,.json" hidden></div></div>';
  };

  function productRow(x) {
    x = x || {};
    return '<tr class="prow" data-id="' + e(x.id || '') + '">' +
      '<td><input data-f="name" aria-label="Product name" placeholder="e.g. Sidr honey" value="' + e(x.name) + '">' +
      '<input data-f="nameAr" aria-label="Product name in Arabic" dir="rtl" lang="ar" placeholder="بالعربي (اختياري)" value="' + e(x.nameAr) + '"></td>' +
      '<td data-label="Unit"><input data-f="unit" aria-label="Unit" placeholder="500 g" value="' + e(x.unit) + '"></td>' +
      '<td data-label="Price (AED)"><input data-f="price" aria-label="Price in AED" type="number" min="0" step="any" inputmode="decimal" value="' + e(x.price) + '"></td>' +
      '<td data-label="Keeps (days)"><input data-f="shelfDays" aria-label="Keeps for days" type="number" min="0" placeholder="—" value="' + e(x.shelfDays) + '"></td>' +
      '<td><label class="chk"><input type="checkbox" data-f="stallOnly"' + (x.shippable === false ? ' checked' : '') + '> stall only</label></td>' +
      '<td><button type="button" class="small ghost" data-rmrow aria-label="Remove product">×</button></td></tr>';
  }
  function producerEditor(code, opt) {
    opt = opt || {};
    var isNew = code === 'new', back = opt.back || '#/setup';
    var p = isNew ? { colour: PASTELS[CAT.producers.length % PASTELS.length], products: [] } : C.producer(CAT, code);
    if (!p) return '<p>No producer ' + e(code) + '. <a href="' + back + '">Back</a></p>';
    function fld(k, label, o) {
      o = o || {};
      return '<label>' + label + '<input name="' + k + '"' + (o.ar ? ' dir="rtl" lang="ar"' : '') + (o.req ? ' required' : '') +
        (o.ph ? ' placeholder="' + e(o.ph) + '"' : '') + ' value="' + e(p[k]) + '"></label>';
    }
    return '<p class="noprint"><a href="' + back + '">← ' + (opt.self ? 'My shop' : 'Setup') + '</a></p><h1>' + (opt.self ? (isNew ? 'Set up your shop' : 'Edit your shop') : isNew ? 'New producer' : 'Edit ' + e(p.name)) + '</h1>' +
      (opt.self && isNew ? '<p class="muted">Your name, what you sell and your prices. Customers see this page when they scan the QR card on your stall. Just looking around? <a href="#" data-demo>Try the demo</a> to see a finished shop.</p>' : '') +
      '<form id="pedit"><div class="card"><div class="grid">' +
      fld('name', opt.self ? 'Shop name' : 'Name', { req: true, ph: 'e.g. Umm Saeed Honey' }) + fld('nameAr', 'Name in Arabic (optional)', { ar: true }) +
      fld('category', 'What they sell', { ph: 'e.g. Honey' }) + fld('categoryAr', 'What they sell, in Arabic (optional)', { ar: true }) +
      fld('village', 'Village', { ph: 'e.g. Liwa' }) + fld('villageAr', 'Village in Arabic (optional)', { ar: true }) +
      '<label>' + (opt.self ? 'Your WhatsApp (so the team can confirm orders with you)' : 'Producer\'s own WhatsApp (optional, for the hub to confirm orders)') + '<input name="whatsapp" type="tel" dir="ltr" placeholder="05x xxx xxxx" value="' + e(phoneShown(p.whatsapp)) + '"></label>' +
      '<label>Card colour<input name="colour" type="color" value="' + e(/^#[0-9a-f]{6}$/i.test(p.colour || '') ? p.colour : '#f6c9a0') + '"></label></div>' +
      '<label>Their story (shown on the producer page)<textarea name="story" rows="2">' + e(p.story) + '</textarea></label>' +
      '<label>Story in Arabic (optional)<textarea name="storyAr" rows="2" dir="rtl" lang="ar">' + e(p.storyAr) + '</textarea></label></div>' +
      '<div class="card"><h2 style="margin-top:0">Products</h2><p class="muted small">Price is in AED. <b>Keeps (days)</b> is how long the product stays good: leave it empty if it does not go off. ' +
      'Products that would spoil before the next Liwa Run are hidden from home orders automatically. Tick <b>stall only</b> for things that cannot travel at all.</p>' +
      '<div class="scroll"><table class="ptable"><thead><tr><th>Product</th><th>Unit</th><th class="num">Price</th><th class="num">Keeps (days)</th><th></th><th></th></tr></thead><tbody id="prows">' +
      (p.products.length ? p.products.map(productRow).join('') : productRow()) + '</tbody></table></div>' +
      '<button type="button" class="ghost small" id="addrow">+ Add a product</button></div>' +
      '<p class="bad" id="perr" role="alert"></p>' +
      '<div class="row"><button>' + (opt.self && isNew ? 'Create my shop' : isNew ? 'Add producer' : 'Save changes') + '</button><a class="btn ghost" href="' + back + '">Cancel</a></div></form>';
  }
  function bindProducerEditor(code, opt) {
    opt = opt || {};
    var f = document.getElementById('pedit');
    if (!f) return;
    var body = document.getElementById('prows'), err = document.getElementById('perr');
    function bindRows() { body.querySelectorAll('[data-rmrow]').forEach(function (b) { b.onclick = function () { b.closest('tr').remove(); }; }); }
    bindRows();
    document.getElementById('addrow').onclick = function () {
      body.insertAdjacentHTML('beforeend', productRow()); bindRows();
      body.lastElementChild.querySelector('[data-f=name]').focus();
    };
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var o = form(f), isNew = code === 'new';
      var old = isNew ? null : C.producer(CAT, code);
      var p = { code: isNew ? (opt.newCode || nextCode()) : code };
      if (old && old.example) p.example = true;
      ['name', 'nameAr', 'category', 'categoryAr', 'village', 'villageAr', 'story', 'storyAr'].forEach(function (k) { var v = String(o[k] || '').trim(); if (v) p[k] = v; });
      var ph = C.normPhone(o.whatsapp);
      if (ph) p.whatsapp = ph;
      p.colour = o.colour || PASTELS[0];
      // product ids go into order messages, so they stay short and unique across the catalogue
      var taken = {};
      CAT.producers.forEach(function (q) { q.products.forEach(function (x) { taken[x.id] = 1; }); });
      var noPrice = [], products = [];
      body.querySelectorAll('tr.prow').forEach(function (tr) {
        function v(k) { var el = tr.querySelector('[data-f=' + k + ']'); return el.type === 'checkbox' ? el.checked : el.value.trim(); }
        var name = v('name');
        if (!name) return;
        if (v('price') === '' || !isFinite(+v('price')) || +v('price') < 0) { noPrice.push(name); return; }
        var id = tr.getAttribute('data-id');
        if (!id) { var n = 1; while (taken['i' + n]) n++; id = 'i' + n; }
        taken[id] = 1;
        var x = { id: id, name: name };
        if (v('nameAr')) x.nameAr = v('nameAr');
        x.unit = v('unit');
        x.price = +v('price');
        if (v('shelfDays') !== '') x.shelfDays = Math.max(0, Math.floor(+v('shelfDays')));
        if (v('stallOnly')) x.shippable = false;
        products.push(x);
      });
      if (!p.name) { err.textContent = 'Give the producer a name.'; return; }
      if (noPrice.length) { err.textContent = 'Add a price for: ' + noPrice.join(', ') + '.'; return; }
      p.products = products;
      if (isNew) CAT.producers.push(p);
      else CAT.producers[CAT.producers.findIndex(function (q) { return q.code === code; })] = p;
      useCat(CAT); saveCat();
      flash(opt.self ? (isNew ? 'Your shop is ready. Send it to the Liwa Basket team so customers can find you.' : 'Your shop is saved.') : (isNew ? 'Added ' : 'Saved ') + p.name + ' with ' + products.length + ' product(s).');
      location.hash = opt.done || '#/setup';
    };
  }
  routes.setup.bind = function (code) {
    if (code) return bindProducerEditor(code);
    var f = document.getElementById('hubset');
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var o = form(f), ph = C.normPhone(o.hubWhatsApp);
      if (ph.length < 11) { flash('That WhatsApp number looks too short. Write the full number, like 050 123 4567 or +971 50 123 4567.', true); return render(); }
      S.hubWhatsApp = ph;
      S.runDay = num(o.runDay, 4);
      S.cutoffHours = num(o.cutoffHours, S.cutoffHours);
      S.freeDeliveryOver = num(o.freeDeliveryOver, S.freeDeliveryOver);
      S.payPerParcel = num(o.payPerParcel, S.payPerParcel);
      S.payPerStop = num(o.payPerStop, S.payPerStop);
      Object.keys(S.deliveryFees).forEach(function (k) { S.deliveryFees[k] = num(o['fee_' + k], S.deliveryFees[k]); });
      saveCat(); flash('Hub settings saved. Contacts and orders now go to +' + ph + ' on WhatsApp.'); render();
    };
    view.querySelectorAll('[data-rm]').forEach(function (b) {
      b.onclick = function () {
        var p = C.producer(CAT, b.getAttribute('data-rm'));
        if (!confirm('Remove ' + p.name + ' and their products? Orders already in the hub are kept.')) return;
        CAT.producers = CAT.producers.filter(function (q) { return q !== p; });
        saveCat(); flash('Removed ' + p.name + '.'); render();
      };
    });
    view.querySelectorAll('[data-link]').forEach(function (b) { b.onclick = function () { copyText(setupLink(b.getAttribute('data-link')), b); }; });
    document.getElementById('copyLink').onclick = function () { copyText(setupLink(), this); };
    document.getElementById('dlCat').onclick = function () { download('catalog.js', catalogJs(), 'text/javascript'); };
    var up = document.getElementById('upCat');
    document.getElementById('upBtn').onclick = function () { up.click(); };
    up.onchange = function () {
      var file = up.files[0]; if (!file) return;
      file.text().then(function (t) {
        var d = normCat(JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)));
        if (!confirm('Replace the setup on this device with ' + file.name + ' (' + d.producers.length + ' producers)?')) return;
        useCat(d); saveCat(); flash('Loaded ' + file.name + '.'); render();
      }).catch(function () { flash('Could not read ' + file.name + '. Use a catalog.js downloaded from Setup.', true); render(); });
    };
    var reset = document.getElementById('resetCat');
    if (reset) reset.onclick = function () {
      if (!confirm('Forget the setup on this device and use the published catalogue?')) return;
      localStorage.removeItem('lb.catalog'); ownCat = null; useCat(clone(PUBLISHED));
      flash('This device now uses the published catalogue.'); render();
    };
  };

  // A setup link (#/use?k=…) carries a whole catalogue to another phone.
  routes.use = function (arg, q) {
    var d;
    try { d = normCat(unpackCat(q.k)); } catch (err) { return '<div class="card">This link is damaged. Ask the Liwa Basket team to send it again. <span lang="ar" dir="rtl">الرابط فيه خلل، اطلبه مرة ثانية.</span></div>'; }
    var dest = q.go && C.producer(d, q.go) ? '#/p/' + q.go : '#/home';
    var same = JSON.stringify(d) === JSON.stringify(CAT);
    if (same || !ownCat || !CAT.producers.length) {
      if (!same) { useCat(d); saveCat(); }
      setTimeout(function () { location.replace(dest); }, 0);
      return '';
    }
    return '<div class="card"><h1 style="margin-top:0">Update the producers on this phone?</h1>' +
      '<p>This link has ' + d.producers.length + ' producer(s), with orders going to ' + e(phoneShown(d.settings.hubWhatsApp)) + ' on WhatsApp. It replaces the ' + CAT.producers.length + ' producer(s) on this phone.</p>' +
      '<p lang="ar" dir="rtl">هذا الرابط فيه ' + d.producers.length + ' منتج. يستبدل المنتجين الموجودين على هذا الجوال.</p>' +
      '<div class="row"><button id="useYes">Use the new list · استخدمها</button><a class="btn ghost" href="#/home">Keep mine · خلّ القديمة</a></div></div>';
  };
  routes.use.bind = function (arg, q) {
    var yes = document.getElementById('useYes');
    if (!yes) return;
    yes.onclick = function () {
      var d = normCat(unpackCat(q.k));
      useCat(d); saveCat();
      location.hash = q.go && C.producer(d, q.go) ? '#/p/' + q.go : '#/home';
    };
  };

  // ---------- producer screens: my shop, my stall card, my orders ----------
  var HOME = { customer: 'home', producer: 'shop', team: 'hub' };
  // a producer's code comes from their Google account, so it stays the same on every phone and on the hub
  function myCode() {
    if (DEMO) return 'P01';
    var sub = String((ACC.user() || {}).sub || ''), h = 7;
    for (var i = 0; i < sub.length; i++) h = (h * 31 + sub.charCodeAt(i)) % 1679616;
    return 'G' + ('000' + h.toString(36).toUpperCase()).slice(-4);
  }
  // live = in the published catalog.js, so every phone that scans the stall card finds it
  function published(code) { return window.LB_CATALOG.producers.some(function (p) { return p.code === code && (DEMO || !p.example); }); }
  function stickerHTML(p) {
    return '<div class="sticker"><div class="qr">' + window.QR.svg(producerUrl(p.code, 'pack')) + '</div><div><b>' + e(p.name) + '</b><br><span class="ar" lang="ar">اطلبها مرة ثانية</span><br><span class="small">Order again · Liwa Basket</span></div></div>';
  }
  routes.shop = function (arg) {
    var code = myCode(), p = C.producer(CAT, code);
    if (arg === 'edit' || !p) return flashHTML() + producerEditor(p ? code : 'new', { self: true, back: '#/shop' });
    var items = p.products.map(function (x) { return '<li><span>' + e(x.name) + ' <span class="muted">' + e(x.unit) + '</span>' + (x.shippable === false ? ' <span class="tagx">stall only</span>' : '') + '</span><b>' + aed(x.price) + '</b></li>'; }).join('');
    return flashHTML() + '<div class="row between"><h1>My shop</h1><a class="btn ghost" href="#/shop/edit">Edit my shop</a></div>' +
      prodHead(p) + (p.story ? '<p>' + e(p.story) + '</p>' : '') +
      '<div class="card"><ul class="prods">' + (items || '<li class="muted">No products yet. <a href="#/shop/edit">Add your products</a>.</li>') + '</ul></div>' +
      (published(code)
        ? '<div class="card ok"><b>Your shop is live.</b> Customers who scan your stall card see <a href="#/p/' + e(code) + '">your page</a> and can order again from home.</div>'
        : '<div class="card"><h2 style="margin-top:0">Next: send your shop to the Liwa Basket team</h2><p class="muted">The team adds your shop to Liwa Basket. From then on, the QR code on your stall card opens your page for customers.</p><button type="button" class="wide" id="sendShop">Send my shop on WhatsApp</button></div>') +
      '<div class="row"><a class="btn" href="#/mycard">My stall card</a><a class="btn ghost" href="#/porders">My orders</a></div>';
  };
  routes.shop.bind = function (arg) {
    var code = myCode(), p = C.producer(CAT, code);
    if (arg === 'edit' || !p) return bindProducerEditor(p ? code : 'new', { self: true, done: '#/shop', newCode: code });
    var b = document.getElementById('sendShop');
    if (b) b.onclick = function () {
      var text = 'Salam! I would like to join Liwa Basket with my shop, ' + p.name + '.\nOpen this link to add it: ' + baseUrl() + '#/join?k=' + packCat({ producer: p });
      window.open(C.waLink(S.hubWhatsApp, text), '_blank');
      flash('WhatsApp opened with your shop. Press send, and the team will add it.'); render();
    };
  };
  routes.mycard = function () {
    var p = C.producer(CAT, myCode());
    if (!p) return '<h1>My stall card</h1><div class="card">Set up <a href="#/shop">your shop</a> first, then print your card here.</div>';
    return '<div class="noprint"><div class="row between"><h1>My stall card</h1><button onclick="print()">Print</button></div>' +
      '<p class="muted">Print it A5 or A6 and put it on your stall. Customers scan it to save your shop and order again from home.</p>' +
      (published(p.code) ? '' : '<div class="note">This QR code opens your page once the Liwa Basket team has added your shop. <a href="#/shop">Send it to them from My shop</a>.</div>') + '</div>' +
      stallCard(p, 'stall') + '<h2 class="noprint">Sticker for your products</h2><div class="stickers">' + stickerHTML(p) + '</div>';
  };
  routes.porders = function () {
    var code = myCode(), p = C.producer(CAT, code);
    var next = date(C.nextRun(Date.now(), S.runDay, S.cutoffHours));
    var mine = hub.orders.filter(function (o) { return o.producer === code && o.status !== 'cancelled'; }).sort(function (a, b) { return b.at - a.at; });
    if (!p || !mine.length) return '<h1>My orders</h1><div class="card"><p>Orders from customers go to the Liwa Basket team on WhatsApp first. Before each Liwa Run, the team sends you a packing list of what to prepare. You receive the full price of every product.</p><p class="muted">Next Liwa Run: ' + next + '.</p></div>';
    var sales = mine.reduce(function (s, o) { return s + o.subtotal; }, 0), waiting = mine.filter(function (o) { return o.status === 'new' || o.status === 'confirmed'; });
    var rows = mine.map(function (o) {
      var what = Object.keys(o.items).map(function (id) { var x = p.products.find(function (y) { return y.id === id; }); return o.items[id] + ' × ' + e(x ? x.name : id); }).join(', ');
      return '<tr><td>' + e(o.ref) + '</td><td>' + date(o.at) + '</td><td>' + what + '</td><td class="num">' + aed(o.subtotal) + '</td><td><span class="pill st-' + e(o.status) + '">' + e(o.status) + '</span></td></tr>';
    }).join('');
    return '<h1>My orders</h1><div class="stats"><div class="stat"><b>' + mine.length + '</b><span>orders</span></div><div class="stat hi"><b>' + aed(sales) + '</b><span>your sales</span></div>' +
      '<div class="stat"><b>' + waiting.length + '</b><span>to pack for the Liwa Run on ' + next + '</span></div></div>' +
      '<div class="card scroll"><table><tr><th>Order</th><th>Date</th><th>Items</th><th class="num">You receive</th><th>Status</th></tr>' + rows + '</table></div>';
  };
  // the team opens the link a producer sent from My shop
  routes.join = function (arg, q) {
    var d;
    try { d = normCat({ producers: [unpackCat(q.k).producer] }).producers[0]; } catch (err) { d = null; }
    if (!d) return '<div class="card">This link is damaged. Ask the producer to send it again from My shop.</div>';
    var have = C.producer(CAT, d.code);
    return '<h1>' + (have ? 'Update a producer' : 'Add a producer') + '</h1><div class="card"><p><b>' + e(d.name) + '</b>' + (d.village ? ', ' + e(d.village) : '') + ' sent their shop:</p>' +
      '<ul class="prods">' + d.products.map(function (x) { return '<li><span>' + e(x.name) + ' <span class="muted">' + e(x.unit) + '</span></span><b>' + aed(x.price) + '</b></li>'; }).join('') + '</ul>' +
      '<div class="row"><button type="button" id="joinYes">' + (have ? 'Update ' : 'Add ') + e(d.name) + '</button><a class="btn ghost" href="#/setup">Not now</a></div></div>';
  };
  routes.join.bind = function (arg, q) {
    var b = document.getElementById('joinYes');
    if (!b) return;
    b.onclick = function () {
      var d = normCat({ producers: [unpackCat(q.k).producer] }).producers[0];
      var i = CAT.producers.findIndex(function (x) { return x.code === d.code; });
      if (i >= 0) CAT.producers[i] = d; else CAT.producers.push(d);
      useCat(CAT); saveCat();
      flash('Added ' + d.name + '. To make their stall card live everywhere, download catalog.js below and publish it.');
      location.hash = '#/setup';
    };
  };

  // ---------- data ----------
  routes.data = function () {
    return flashHTML() + '<h1>Data</h1>' +
      '<div class="card"><h2 style="margin-top:0">Export</h2><div class="row"><button data-x="json">Hub backup (JSON)</button><button class="ghost" data-x="orders">Orders CSV</button><button class="ghost" data-x="customers">Customers CSV</button></div></div>' +
      '<div class="card"><h2 style="margin-top:0">Restore</h2><input type="file" id="imp" accept="application/json"></div>' +
      aiSettingsHTML() +
      '<div class="card"><h2 style="margin-top:0">Account</h2>' +
      (DEMO ? '<p class="muted">You are trying the demo. Its sample producers and orders are kept apart from real data.</p><div class="row"><button class="ghost" id="demo">Start the demo again</button><button class="ghost" id="signout">Leave the demo</button></div>'
        : '<p class="muted">Signed in as <bdi>' + e((ACC.user() || {}).email || '') + '</bdi>. Hub data stays on this device until you export it.</p><div class="row"><button class="ghost" id="signout">Sign out</button><button class="danger" id="wipe">Delete hub data on this device</button><button class="danger" id="wipeMe">Forget my visitor details</button></div>') + '</div>' +
      '<div class="card"><h2 style="margin-top:0">Producers, prices and WhatsApp number</h2><p class="muted">Edit them in <a href="#/setup">Setup</a>.</p></div>';
  };
  function aiSettingsHTML() {
    var a = aiSettings();
    return '<form class="card" id="aiset"><div class="assist-head">' + TOON.basket({ head: true }) + '<div><h2 style="margin:0">AI assistant</h2>' +
      '<span class="muted small">Salla reads customer messages that have no order code (Arabic or English) and drafts the order and a reply. A person checks every draft before it is saved or sent. Uses Claude by Anthropic. Needs internet; the rest of Liwa Basket does not.</span></div></div>' +
      '<div class="grid" style="grid-template-columns:1fr"><label>Anthropic API key<input name="key" type="password" autocomplete="off" placeholder="sk-ant-…" value="' + e(a.key) + '"></label>' +
      '<label>or team proxy URL<input name="proxy" type="url" placeholder="https://liwa-basket-ai.example.workers.dev" value="' + e(a.proxy) + '"></label></div>' +
      '<p class="muted small">The key stays on this device and is sent only to api.anthropic.com. On shared or public devices use the team proxy instead (see proxy/README.md).</p>' +
      '<div class="row"><button>Save</button><button type="button" class="ghost" id="aitest">Test the connection</button><span class="muted small" id="aimsg" role="status"></span></div></form>';
  }
  routes.data.bind = function () {
    var af = document.getElementById('aiset');
    af.onsubmit = function (ev) { ev.preventDefault(); window.AI.setSettings(localStorage, form(af)); flash(window.AI.ready(aiSettings()) ? 'AI assistant is on for this device.' : 'AI assistant is off.'); render(); };
    document.getElementById('aitest').onclick = function () {
      var m = document.getElementById('aimsg'), o = form(af);
      m.textContent = 'Testing…';
      window.AI.ask({ system: 'Answer with ok set to true.', user: 'Connection test.', schema: { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'], additionalProperties: false } }, { key: o.key.trim(), proxy: o.proxy.trim() })
        .then(function (r) { m.textContent = r.error ? r.error : 'Connected. Press Save to keep it.'; });
    };
    view.querySelectorAll('[data-x]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-x'), d = new Date().toISOString().slice(0, 10);
        if (k === 'json') return download('liwa-basket-' + d + '.json', JSON.stringify(hub, null, 1), 'application/json');
        if (k === 'orders') return download('orders-' + d + '.csv', C.toCSV(hub.orders.map(function (o) {
          return Object.assign({}, o, { time: new Date(o.at).toISOString(), uaeDate: C.uaeDay(o.at), items: JSON.stringify(o.items) });
        }), ['ref', 'customer', 'producer', 'emirate', 'area', 'items', 'subtotal', 'delivery', 'total', 'status', 'time', 'uaeDate']), 'text/csv');
        if (k === 'customers') return download('customers-' + d + '.csv', C.toCSV(hub.customers, ['id', 'name', 'phone', 'emirate', 'firstSeen']), 'text/csv');
      };
    });
    document.getElementById('imp').onchange = function (ev) {
      var f = ev.target.files[0]; if (!f) return;
      f.text().then(function (t) { hub = Object.assign(blankHub(), JSON.parse(t)); saveHub(); flash('Restored ' + f.name + '.'); render(); })
        .catch(function (err) { flash('Could not read file: ' + err.message, true); render(); });
    };
    document.getElementById('signout').onclick = function () { ACC.signOut(); };
    var dm = document.getElementById('demo');
    if (dm) dm.onclick = function () { hub = demoHub(); saveHub(); me = { name: '', phone: '', emirate: 'AUH', area: '', saved: [], sent: [], lang: me.lang }; saveMe(); put(K('lb.outbox'), []); flash('The demo is back to its sample week.'); location.hash = '#/results'; };
    var wipe = document.getElementById('wipe');
    if (wipe) wipe.onclick = function () {
      if (!confirm('Delete all hub data on this device? Export first if you need it.')) return;
      hub = blankHub(); saveHub(); flash('Hub data deleted.'); render();
    };
    var wipeMe = document.getElementById('wipeMe');
    if (wipeMe) wipeMe.onclick = function () {
      me = { name: '', phone: '', emirate: 'AUH', area: '', saved: [], sent: [] }; saveMe(); put(K('lb.outbox'), []); flash('Visitor details forgotten.'); render();
    };
  };

  // Invented demo of the pilot's first week: stall connections on 11-18 Dec,
  // reorders from home 1-6 days later, one Liwa Run on Thursday 17 Dec.
  function demoHub() {
    var h = blankHub(); h.demo = true;
    var seed = 11; function r() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
    var names = ['Fatima', 'Mariam', 'Ahmed', 'Khalid', 'Noura', 'Sara', 'Hamdan', 'Aisha', 'Saeed', 'Latifa', 'Omar', 'Hessa', 'Rashid', 'Maitha', 'Sultan'];
    var ems = ['AUH', 'AUH', 'AUH', 'DXB', 'DXB', 'AAN', 'SHJ', 'ADH'];
    // festival evenings, weighted to the weekend
    var evenings = [11, 11, 12, 12, 12, 13, 13, 14, 15, 16, 17, 18, 18];
    var recs = [], END = Date.UTC(2026, 11, 19, 16); // demo "now": 19 Dec, 20:00 UAE
    var cat = { settings: S, producers: CAT.producers.filter(function (p) { return p.products.some(function (x) { return C.canShip(x, 3); }); }) };
    if (!cat.producers.length) return h;
    for (var i = 0; i < 120; i++) {
      var p = cat.producers[Math.floor(r() * cat.producers.length)];
      var dayN = evenings[Math.floor(r() * evenings.length)];
      var at = Date.UTC(2026, 11, dayN, 13) + r() * 5 * 3600 * 1000; // 17:00-22:00 UAE
      recs.push({ kind: 'connect', producer: p.code, name: names[i % names.length], phone: '9715' + String(10000000 + Math.floor(r() * 89999999)), emirate: ems[Math.floor(r() * ems.length)], source: r() < 0.75 ? 'stall' : (r() < 0.6 ? 'pack' : 'stall-helper'), at: at });
    }
    C.ingest(h, CAT, recs, END);
    var orders = [];
    h.connections.forEach(function (c) {
      var chance = r();
      if (chance > 0.3) return;
      var cust = h.customers.find(function (x) { return x.id === c.customer; });
      var p = C.producer(CAT, c.producer), n = chance < 0.07 ? 2 : 1;
      for (var k = 0; k < n; k++) {
        var at = c.at + (1 + r() * 5 + k * 2) * C.DAY;
        if (at > END) continue;
        var it = {}, shippable = p.products.filter(function (x) { return C.canShip(x, 3); });
        it[shippable[Math.floor(r() * shippable.length)].id] = 1 + Math.floor(r() * 3);
        orders.push({ kind: 'order', ref: C.orderRef(r), producer: p.code, name: cust.name, phone: cust.phone, emirate: cust.emirate, area: '', items: it, at: at });
      }
    });
    C.ingest(h, CAT, orders, END);
    var RUN = Date.UTC(2026, 11, 17, 11), CUT = RUN - S.cutoffHours * 3600 * 1000;
    h.orders.forEach(function (o) { o.status = o.at < CUT ? 'delivered' : (r() < 0.6 ? 'confirmed' : 'new'); if (o.status === 'delivered') o.runAt = RUN; });
    var batch = h.orders.filter(function (o) { return o.status === 'delivered'; });
    var stops = C.dropList(h, batch).reduce(function (s, d) { return s + d.stops.length; }, 0);
    h.runs.push({ at: RUN, refs: batch.map(function (o) { return o.ref; }), stops: stops, value: batch.reduce(function (s, o) { return s + o.subtotal; }, 0), pay: C.runnerPay(S, batch, stops), crew: 'Hamdan, Saeed' });
    return h;
  }

  // ---------- router ----------
  function render() {
    var raw = location.hash.replace(/^#\/?/, ''), qi = raw.indexOf('?');
    var path = qi >= 0 ? raw.slice(0, qi) : raw, q = {};
    if (qi >= 0) raw.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
    var parts = path.split('/'), name = parts[0] || HOME[ACC.role()] || 'home', arg = decodeURIComponent(parts[1] || '');
    var r = routes[name] || routes.home;
    view.innerHTML = r(arg, q);
    if (r.bind) r.bind(arg, q);
    var team = ['hub', 'run', 'cards', 'results', 'tests', 'report', 'data', 'setup', 'join', 'shop', 'mycard', 'porders'].indexOf(name) >= 0;
    document.body.classList.toggle('team', team);
    var rtl = !team && me.lang === 'ar';
    view.setAttribute('dir', rtl ? 'rtl' : 'ltr');
    view.setAttribute('lang', rtl ? 'ar' : 'en');
    document.querySelectorAll('nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#/' + name); });
    document.querySelector('.brand .home').setAttribute('href', '#/' + (HOME[ACC.role()] || 'home'));
    // header tools: the language button only where the screen has Arabic; the tour button speaks the screen's language
    var lb = document.getElementById('langBtn');
    lb.hidden = team; lb.textContent = T('toggle'); lb.setAttribute('lang', rtl ? 'en' : 'ar'); bindLang();
    document.getElementById('tourWord').textContent = rtl ? 'جولة' : 'Tour';
    document.getElementById('tourQ').textContent = rtl ? '؟' : '?';
    document.getElementById('tourBtn').title = rtl ? 'جولة تعريفية' : 'Show me around';
    window.scrollTo(0, 0);
    document.dispatchEvent(new Event('liwa:render'));
  }
  // what the guided tour needs from the app
  window.Liwa = {
    render: render,
    lang: function () { return me.lang; },
    setLang: function (l) { me.lang = l; saveMe(); render(); },
    firstProducer: function () { var p = CAT.producers.find(function (x) { return x.products.some(function (y) { return C.canShip(y, daysToRun()); }); }) || CAT.producers[0]; return p ? p.code : ''; },
    hasProducer: function (code) { return !!C.producer(CAT, code); },
    hub: function () { return '+' + C.normPhone(S.hubWhatsApp); },
    myShop: function () { return myCode(); }
  };
  window.addEventListener('hashchange', render);
  // the demo opens with a sample week already in place
  if (DEMO && !hub.orders.length && !hub.connections.length) { hub = demoHub(); saveHub(); }
  render();
  // a customer who scans a stall card goes straight to the producer: no sign-in in the way
  ACC.mount({ lang: function () { return me.lang; }, setLang: function (l) { me.lang = l; saveMe(); render(); },
    deepLink: function () { return /^#\/?(p|order|sent|use)\//.test(location.hash) || /^#\/?use\?/.test(location.hash) || /^#\/?p\//.test(location.hash); } });
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js');
})();
