/* First-visit tour: Salla walks a customer, a producer or the hub team through their own screens.
   Each step opens the real screen and puts a spotlight on the real button. English or Arabic,
   follows the visitor's language. Shown once per role (lb.tour.<role>), skippable, replayed from
   "Take the tour" in the footer. It never starts on a deep link such as a scanned stall QR code. */
(function () {
  'use strict';
  var DONE = 'lb.tour';
  var L = function () { return window.Liwa; };
  var code = ''; // the producer the tour follows: the one the visitor picks, or the first example

  // one walk-through per role; steps marked needs: true only make sense once a producer is listed
  var SETS = {
    customer: [
    { route: function () { return 'home'; }, target: '.plist .pcard', needs: true,
      title: { en: 'Pick a producer', ar: 'اختر منتجًا' },
      body: { en: 'At the festival, a visitor scans the QR card on a producer\'s stall and lands on their page. Here, tap one of the example producers, or press Next.',
        ar: 'في المهرجان، يمسح الزائر رمز QR على بسطة المنتج فتفتح صفحته. هنا، اضغط على أحد المنتجين التوضيحيين، أو اضغط التالي.' } },
    { route: function () { return 'p/' + code; }, target: '#save, .card.ok', needs: true,
      title: { en: 'Save the producer', ar: 'احفظ المنتج' },
      body: { en: 'Name, WhatsApp number and emirate, then Save. WhatsApp opens with a short message to the hub, so the team has the visitor\'s number. No app, no account.',
        ar: 'الاسم ورقم الواتساب والإمارة، ثم احفظ. يفتح واتساب برسالة قصيرة للفريق حتى يوصلهم رقم الزائر. بدون تطبيق وبدون حساب.' } },
    { route: function () { return 'order/' + code; }, target: '#ord .card', needs: true,
      title: { en: 'Order from home', ar: 'اطلب من البيت' },
      body: { en: 'Back home, choose quantities with + and −. The delivery fee, the total and the date the next Liwa Run leaves Liwa show below. Products that would spoil on the trip are hidden.',
        ar: 'من البيت، اختر الكميات بزر + و −. رسوم التوصيل والمجموع وموعد التوصيلة الجاية من ليوا تظهر تحت. المنتجات اللي ممكن تخرب في الطريق ما تظهر.' } },
    { route: function () { return 'order/' + code; }, target: '#ord button.wide', needs: true,
      title: { en: 'Send it on WhatsApp', ar: 'أرسل الطلب على واتساب' },
      body: { en: 'This opens WhatsApp to the Liwa Basket hub ({hub}) with the order written out. Payment is on delivery. Try it: the order is also kept on this device for the next step.',
        ar: 'يفتح واتساب على رقم فريق سلة ليوا ({hub}) والطلب مكتوب جاهز. الدفع عند الاستلام. جرّبه: الطلب يُحفظ أيضًا على هذا الجهاز للخطوة الجاية.' } },
    { route: function () { return 'me'; }, target: 'main h1',
      title: { en: 'My producers', ar: 'منتجيني' },
      body: { en: 'Producers you saved stay here, with your past orders, so ordering again takes one tap.',
        ar: 'المنتجون اللي حفظتهم يبقون هنا مع طلباتك السابقة، فتطلب مرة ثانية بضغطة وحدة.' } }
    ],
    producer: [
    { route: function () { return 'shop'; }, target: '#pedit, .phead',
      title: { en: 'Your shop', ar: 'متجرك' },
      body: { en: 'Your name, what you sell and your prices. This is the page customers see when they scan your stall card.',
        ar: 'اسمك وما تبيعه وأسعارك. هذه الصفحة اللي يشوفها الزبون لما يمسح بطاقة بسطتك.' } },
    { route: function () { return 'shop'; }, target: '#sendShop, .card.ok, #pedit button',
      title: { en: 'Join Liwa Basket', ar: 'انضم إلى سلة ليوا' },
      body: { en: 'Send your shop to the Liwa Basket team on WhatsApp. Once they add it, customers can find you and order again from home.',
        ar: 'أرسل متجرك لفريق سلة ليوا على واتساب. بعد ما يضيفونه، يقدر الزبائن يلقونك ويطلبون مرة ثانية من بيوتهم.' } },
    { route: function () { return 'mycard'; }, target: '.scard, main .card',
      title: { en: 'Your stall card', ar: 'بطاقة بسطتك' },
      body: { en: 'Print the QR card for your stall and stickers for your products. Every scan can become a customer who orders again.',
        ar: 'اطبع بطاقة QR لبسطتك وملصقات لمنتجاتك. كل مسحة ممكن تصير زبونًا يطلب مرة ثانية.' } },
    { route: function () { return 'porders'; }, target: '.stats, main .card',
      title: { en: 'Your orders', ar: 'طلباتك' },
      body: { en: 'Orders reach the team on WhatsApp. Before each Liwa Run they send you a packing list, and you receive the full price of every product.',
        ar: 'الطلبات توصل الفريق على واتساب. قبل كل توصيلة يرسلون لك قائمة التجهيز، وتستلم السعر كاملًا لكل منتج.' } }
    ],
    team: [
    { route: function () { return 'hub'; }, target: '#ob',
      title: { en: 'Inbox', ar: 'صندوق الطلبات' },
      body: { en: 'Paste the hub\'s WhatsApp chat here and every contact and order comes in, checked and without duplicates. Then confirm each order.',
        ar: 'الصق محادثة واتساب الخاصة بالفريق هنا فتدخل كل جهات الاتصال والطلبات، مدققة وبدون تكرار. بعدها أكّد كل طلب.' } },
    { route: function () { return 'run'; }, target: '.stats, main h1',
      title: { en: 'The weekly Liwa Run', ar: 'توصيلة ليوا الأسبوعية' },
      body: { en: 'Confirmed orders become a packing list for each producer, drops grouped by emirate with the cash to collect, and the pay for the young packers and runners.',
        ar: 'الطلبات المؤكدة تصير قائمة تجهيز لكل منتج، ونقاط توصيل حسب الإمارة مع المبلغ المطلوب تحصيله، وأجر الشباب اللي يجهّزون ويوصّلون.' } },
    { route: function () { return 'results'; }, target: '.stats',
      title: { en: 'Results', ar: 'النتائج' },
      body: { en: 'Visitors connected at stalls, repeat orders from home and what they are worth, day by day and by producer. The evidence report puts it on one page.',
        ar: 'الزوار المتصلون في البسطات، والطلبات المتكررة من البيت وقيمتها، يومًا بيوم ولكل منتج. تقرير الأدلة يجمعها في صفحة وحدة.' } },
    { route: function () { return 'cards'; }, target: '.scard, main h1',
      title: { en: 'Stall cards', ar: 'بطاقات البسطات' },
      body: { en: 'Printable QR cards and product stickers for every producer.',
        ar: 'بطاقات QR وملصقات للمنتجات جاهزة للطباعة لكل منتج.' } },
    { route: function () { return 'setup'; }, target: 'a[href="#/setup/new"]',
      title: { en: 'Setup', ar: 'الإعداد' },
      body: { en: 'Add producers, products, prices and the hub WhatsApp number here. When a producer sends their shop from the app, one tap adds it.',
        ar: 'هنا تضيف المنتجين والمنتجات والأسعار ورقم واتساب الفريق. لما يرسل منتج متجره من التطبيق، ضغطة وحدة تضيفه.' } }
    ]
  };
  var STEPS = [{ welcome: true }], LAST = 0, ROLE = 'customer';
  function role() { return (window.Account && window.Account.role()) || 'customer'; }
  function pick() {
    ROLE = role();
    var has = !!(L() && L().firstProducer());
    STEPS = [{ welcome: true }].concat(SETS[ROLE].filter(function (s) { return !s.needs || has; }));
    LAST = STEPS.length - 1;
  }
  function doneKey() { return DONE + '.' + role(); }
  var UI = {
    en: { hi: 'Marhaba! I am Salla.', intro: { customer: 'Liwa Basket lets you order again from Liwa\'s home producers after you drive home, with only your phone camera and WhatsApp. Let me show you how. It takes about a minute.', producer: 'Liwa Basket brings back the customers you meet at the festival, after they drive home. Let me show you your shop, your stall card and your orders.', team: 'This is the hub: orders come in on WhatsApp, and you turn them into the weekly Liwa Run. Let me show you around.' },
      start: 'Start the tour', skip: 'Skip', back: 'Back', next: 'Next', finish: 'Finish', step: 'Step {n} of {m}', close: 'Close the tour', tip: 'Use the arrow keys or swipe to move between steps.' },
    ar: { hi: 'مرحبا! أنا سلّة.', intro: { customer: 'سلة ليوا تخلّيك تطلب مرة ثانية من منتجي ليوا بعد ما ترجع بيتك، بكاميرا جوالك والواتساب فقط. خلّني أوريك كيف. تاخذ دقيقة تقريبًا.', producer: 'سلة ليوا ترجّع لك الزبائن اللي قابلتهم في المهرجان بعد ما يرجعون بيوتهم. خلّني أوريك متجرك وبطاقة بسطتك وطلباتك.', team: 'هذا مركز الفريق: الطلبات توصل على واتساب، وتحوّلونها إلى توصيلة ليوا الأسبوعية. خلّني أوريك المكان.' },
      start: 'ابدأ الجولة', skip: 'تخطَّ', back: 'السابق', next: 'التالي', finish: 'إنهاء', step: 'الخطوة {n} من {m}', close: 'أغلق الجولة', tip: 'استخدم الأسهم أو اسحب للتنقل بين الخطوات.' }
  };
  var box = null, spot = null, card = null, at = 0, waiting = null, raf = 0;

  function lang() { return L() && L().lang() === 'ar' ? 'ar' : 'en'; }
  function rtl() { return lang() === 'ar'; }
  function u(k, v) { return UI[lang()][k].replace(/\{(\w+)\}/g, function (m, x) { return v[x]; }); }
  function txt(o) { return o[lang()].replace('{hub}', '<bdi dir="ltr">' + (L() ? L().hub() : '') + '</bdi>'); }
  var HOME = { customer: 'home', producer: 'shop', team: 'hub' };
  function path() { return (location.hash.replace(/^#\/?/, '').split('?')[0]) || HOME[role()]; }
  function el(tag, cls) { var x = document.createElement(tag); if (cls) x.className = cls; return x; }

  function start(i) {
    pick();
    if (!code || !(L() && L().hasProducer(code))) code = L() ? L().firstProducer() : '';
    if (!box) build();
    go(i || 0);
  }
  function build() {
    box = el('div', 'tour');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'false'); box.setAttribute('aria-labelledby', 'tourTitle');
    spot = el('div', 'tour-spot'); card = el('div', 'tour-card');
    box.appendChild(spot); box.appendChild(card);
    document.body.appendChild(box);
    document.body.classList.add('touring'); // room below the page, so a button at the very bottom can scroll clear of the card
    document.addEventListener('keydown', onKey);
    document.addEventListener('liwa:render', onRender);
    window.addEventListener('resize', track); window.addEventListener('scroll', track, { passive: true });
    var x0 = null, y0 = null;
    card.addEventListener('touchstart', function (ev) { x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; }, { passive: true });
    card.addEventListener('touchend', function (ev) {
      if (x0 == null) return;
      var dx = ev.changedTouches[0].clientX - x0, dy = ev.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
      go(at + ((rtl() ? dx > 0 : dx < 0) ? 1 : -1));
    });
  }
  function close() {
    if (!box) return;
    try { localStorage.setItem(doneKey(), '1'); } catch (e) {}
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('liwa:render', onRender);
    window.removeEventListener('resize', track); window.removeEventListener('scroll', track);
    cancelAnimationFrame(raf);
    box.remove(); box = null;
    document.body.classList.remove('touring');
    mark(null);
  }
  function go(i) {
    if (i < 0 || i > LAST) return;
    at = i;
    var s = STEPS[i];
    if (s.route && path() !== s.route()) {
      waiting = s.route();
      location.hash = '#/' + waiting; // the app renders, then onRender shows the step
      return;
    }
    show();
  }
  // the app rendered: a step's screen arrived, the language changed, or the visitor moved on their own
  function onRender() {
    if (!box) return;
    var p = path();
    if (waiting) { if (p === waiting) { waiting = null; show(); } return; }
    if (STEPS[at].welcome) { show(); return; } // e.g. the language changed on the welcome card
    var m = ROLE === 'customer' && /^(p|order)\/(.+)$/.exec(p);
    if (m) {
      code = decodeURIComponent(m[2]);
      if (m[1] === 'p') at = 2; else if (at !== 3 && at !== 4) at = 3;
    } else if (!STEPS[at].route || STEPS[at].route() !== p) {
      for (var j = 1; j <= LAST; j++) if (STEPS[j].route() === p) { at = j; break; }
    }
    show();
  }
  function onKey(ev) {
    if (!box) return;
    if (ev.key === 'Escape') { ev.preventDefault(); close(); return; }
    if (/INPUT|TEXTAREA|SELECT/.test((ev.target && ev.target.tagName) || '')) return;
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
    ev.preventDefault();
    go(at + (((ev.key === 'ArrowRight') !== rtl()) ? 1 : -1));
  }
  function mark(route) {
    document.querySelectorAll('header nav a').forEach(function (a) { a.classList.toggle('tour-tab', !!route && a.getAttribute('href') === '#/' + route); });
    var tab = route && document.querySelector('header nav a[href="#/' + route + '"]');
    if (tab) { var nav = tab.parentNode; nav.scrollLeft = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2; }
  }
  function target() { var s = STEPS[at]; return s.target ? document.querySelector(s.target) : null; }
  function dots() {
    var h = '<div class="tour-dots" role="group">';
    for (var i = 1; i <= LAST; i++) {
      h += '<button type="button" data-go="' + i + '" class="' + (i === at ? 'on' : i < at ? 'seen' : '') + '" aria-label="' + STEPS[i].title[lang()] + '" title="' + STEPS[i].title[lang()] + '"' + (i === at ? ' aria-current="step"' : '') + '></button>';
    }
    return h + '</div>';
  }
  function show() {
    var s = STEPS[at];
    box.classList.toggle('welcome', !!s.welcome);
    card.setAttribute('dir', rtl() ? 'rtl' : 'ltr'); card.setAttribute('lang', lang());
    mark(s.route ? s.route().split('/')[0] : null);
    var toon = window.Toons ? window.Toons.basket(s.welcome ? {} : { head: true }) : '';
    var x = '<button type="button" class="tour-x" data-close aria-label="' + u('close', {}) + '">×</button>';
    if (s.welcome) {
      card.innerHTML = x + '<div class="tour-hero">' + toon + '</div><h2 id="tourTitle">' + u('hi', {}) + '</h2><p>' + UI[lang()].intro[ROLE] + '</p>' +
        '<div class="tour-lang" role="group"><button type="button" data-lang="en" lang="en" aria-pressed="' + !rtl() + '">English</button>' +
        '<button type="button" data-lang="ar" lang="ar" aria-pressed="' + rtl() + '">العربية</button></div>' +
        '<div class="row tour-nav"><button type="button" data-next>' + u('start', {}) + '</button><button type="button" class="ghost" data-close>' + u('skip', {}) + '</button></div>';
    } else {
      card.innerHTML = x + '<div class="tour-head">' + toon + '<div><span class="tour-count">' + u('step', { n: at, m: LAST }) + '</span><h2 id="tourTitle">' + s.title[lang()] + '</h2></div></div>' +
        '<p>' + txt(s.body) + '</p>' + dots() +
        '<div class="row tour-nav"><button type="button" class="ghost" data-back>' + u('back', {}) + '</button>' +
        '<button type="button" data-next>' + u(at === LAST ? 'finish' : 'next', {}) + '</button></div><p class="tour-tip">' + u('tip', {}) + '</p>';
    }
    card.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = close; });
    card.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { go(+b.getAttribute('data-go')); }; });
    card.querySelectorAll('[data-lang]').forEach(function (b) { b.onclick = function () { if (L()) L().setLang(b.getAttribute('data-lang')); show(); }; });
    var back = card.querySelector('[data-back]'); if (back) back.onclick = function () { go(at - 1); };
    var next = card.querySelector('[data-next]');
    next.onclick = function () { if (at === LAST) close(); else go(at + 1); };
    var t = target();
    if (!t || s.welcome) window.scrollTo(0, 0);
    else window.scrollTo(0, Math.max(0, t.getBoundingClientRect().top + window.pageYOffset - 96));
    track();
    if (next.focus) next.focus({ preventScroll: true });
  }
  function track() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      if (!box) return;
      var t = !STEPS[at].welcome && target();
      if (!t) { spot.style.display = 'none'; return; }
      var r = t.getBoundingClientRect(), pad = 8;
      // never cover the spotlit button: if it sits where the card would be, the card moves to the top
      card.classList.toggle('up', r.bottom + pad > window.innerHeight - card.offsetHeight - 24);
      spot.style.display = 'block';
      spot.style.top = (r.top - pad) + 'px'; spot.style.left = (r.left - pad) + 'px';
      spot.style.width = (r.width + pad * 2) + 'px'; spot.style.height = (r.height + pad * 2) + 'px';
    });
  }

  window.Tour = { start: start, close: close, get steps() { return STEPS; }, get step() { return at; }, get open() { return !!box; }, get producer() { return code; } };

  var link = document.getElementById('tourLink');
  if (link) link.onclick = function (ev) { ev.preventDefault(); start(0); };
  var tb = document.getElementById('tourBtn');
  if (tb) tb.onclick = function () { start(0); };
  // first visit only, and only on the home screen: never on a scanned stall QR or a shared link
  var seen = false;
  try { seen = !!localStorage.getItem(doneKey()); } catch (e) {}
  // first visit only: once a role and sign-in (or the demo) are chosen, on that role's home screen
  var A = window.Account;
  if (!seen && A && A.session && A.role() && !A.gateOpen && !/^#\/?[a-z]+[/?]/.test(location.hash)) start(0);
})();
