/* Sign-in for Athar and Liwa Basket: Google sign-in, or a demo with sample data.
   Same file in both apps; <html data-app="athar|liwa"> picks the words.
   The sites are static (no server), so signing in tells the app who you are on this device:
   your records stay on the device until you export them. Real records and demo records are
   kept apart (Account.key), so sample data never mixes with real data.
   Liwa Basket also asks first whether you are a customer, a producer or the team. */
(function () {
  'use strict';
  var APP = document.documentElement.getAttribute('data-app') === 'liwa' ? 'liwa' : 'athar';
  // OAuth client IDs (Web application), one Google Cloud project per app so each sign-in shows its own name.
  // Authorised JavaScript origins: https://hexa3.github.io, the app's netlify.app address, http://localhost[:port]
  var CLIENT_IDS = { athar: '188102035068-bav294pd2igle46oo36ne7dge598gqmg.apps.googleusercontent.com', liwa: '371322177062-1d7anfcntj4e4ngcbvm0lo2qgmj746iu.apps.googleusercontent.com' };
  var CLIENT_ID = CLIENT_IDS[APP];
  var SKEY = APP === 'liwa' ? 'lb.session' : 'athar.session';

  var WORDS = {
    athar: {
      en: { brand: 'Athar', sub: 'Every camp at Tal Moreeb linked to its waste.', why: 'Sign in to register camps, log bag returns and send crews. Your records stay on this device until you export them.' },
      ar: { brand: 'أثر', sub: 'كل مخيم في تل مرعب مرتبط بمخلّفاته.', why: 'سجّل الدخول لتسجيل المخيمات وتوثيق إرجاع الأكياس وإرسال الفرق. سجلاتك تبقى على هذا الجهاز حتى تصدّرها.' }
    },
    liwa: {
      en: { brand: 'Liwa Basket', sub: 'Order again from Liwa\'s home producers, delivered weekly.', who: 'Who are you?',
        customer: 'I\'m a customer', customerSub: 'Order again from producers you met in Liwa',
        producer: 'I\'m a producer', producerSub: 'Set up your shop and your stall QR card',
        team: 'Liwa Basket team', why: { customer: 'Sign in so we can fill in your name for you.', producer: 'Sign in to set up your shop.', team: 'Sign in to run the hub: inbox, Liwa Run and results.' } },
      ar: { brand: 'سلة ليوا', sub: 'اطلب مرة ثانية من منتجي ليوا، وتوصلك كل أسبوع.', who: 'من أنت؟',
        customer: 'أنا زبون', customerSub: 'اطلب مرة ثانية من منتجين قابلتهم في ليوا',
        producer: 'أنا منتج', producerSub: 'جهّز متجرك وبطاقة QR لبسطتك',
        team: 'فريق سلة ليوا', why: { customer: 'سجّل الدخول حتى نعبّي اسمك عنك.', producer: 'سجّل الدخول لتجهيز متجرك.', team: 'سجّل الدخول لإدارة الطلبات وتوصيلة ليوا والنتائج.' } }
    },
    en: { privacy: 'Privacy', or: 'or', demo: 'Try the demo', demoSub: 'The demo fills every screen with sample data, so you can see how it all works.',
      back: 'Back', noNet: 'Google sign-in needs an internet connection. You can try the demo meanwhile.', notSet: 'Google sign-in is not available on this copy of the app.',
      bad: 'That sign-in did not work. Please try again.', bar: 'Demo mode: sample data, so you can try every screen.', barGo: 'Sign in to use it for real',
      signOut: 'Sign out', switchRole: 'Switch role', signedIn: 'Signed in as {n}', demoChip: 'Demo', lang: 'العربية',
      roles: { customer: 'Customer', producer: 'Producer', team: 'Team' } },
    ar: { privacy: 'الخصوصية', or: 'أو', demo: 'جرّب النسخة التجريبية', demoSub: 'النسخة التجريبية تعبّي كل الشاشات ببيانات نموذجية حتى تشوف كيف يشتغل كل شيء.',
      back: 'رجوع', noNet: 'تسجيل الدخول بحساب Google يحتاج إنترنت. تقدر تجرّب النسخة التجريبية الحين.', notSet: 'تسجيل الدخول بحساب Google غير متاح في هذه النسخة.',
      bad: 'ما نجح تسجيل الدخول. حاول مرة ثانية.', bar: 'وضع التجربة: بيانات نموذجية لتجربة كل الشاشات.', barGo: 'سجّل الدخول للاستخدام الفعلي',
      signOut: 'تسجيل الخروج', switchRole: 'غيّر الدور', signedIn: 'مسجّل باسم {n}', demoChip: 'تجربة', lang: 'English',
      roles: { customer: 'زبون', producer: 'منتج', team: 'الفريق' } }
  };

  function read() { try { return JSON.parse(localStorage.getItem(SKEY)) || null; } catch (e) { return null; } }
  function write(s) { if (s) localStorage.setItem(SKEY, JSON.stringify(s)); else localStorage.removeItem(SKEY); }
  var session = read();
  if (session && session.mode !== 'demo' && session.mode !== 'google') session = null;
  // QR codes printed from the demo carry ?demo, so a phone that scans one opens the demo too
  // (a Liwa visitor as a customer). Someone already signed in stays signed in.
  var demoLink = /[?&]demo(=|&|$)/.test(location.search);
  if (demoLink) {
    if (!session) { session = { mode: 'demo', role: APP === 'liwa' ? 'customer' : null, at: Date.now() }; write(session); }
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* old browsers keep the query */ }
  }
  var host = { lang: function () { return 'en'; }, setLang: function () {}, deepLink: function () { return false; } };
  var gate = null, step = 'role', pendingRole = null, gsiState = 'idle';

  function lang() { return host.lang() === 'ar' ? 'ar' : 'en'; }
  function w(k) { return WORDS[lang()][k]; }
  function aw(k) { return WORDS[APP][lang()][k]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function decode(jwt) {
    var p = String(jwt || '').split('.')[1] || '';
    p = p.replace(/-/g, '+').replace(/_/g, '/'); while (p.length % 4) p += '=';
    return JSON.parse(decodeURIComponent(escape(atob(p))));
  }
  function firstName(u) { return (u && (u.given || (u.name || '').split(' ')[0])) || ''; }

  var Account = {
    get session() { return session; },
    isDemo: function () { return !!session && session.mode === 'demo'; },
    signedIn: function () { return !!session && session.mode === 'google'; },
    user: function () { return session && session.user || null; },
    role: function () { return session && session.role || null; },
    // real records under the usual key, demo records under their own
    key: function (base) { return Account.isDemo() ? base + '.demo' : base; },
    get gateOpen() { return !!gate; },
    demoLink: demoLink,
    // the start of every link and QR code the app makes; demo ones open the demo
    linkBase: function () { return location.href.split('#')[0].split('?')[0] + (Account.isDemo() ? '?demo' : ''); },
    reload: function () { location.reload(); },
    mount: mount,
    openGate: function (s) { step = s || first(); show(); },
    signOut: function () {
      try { window.google.accounts.id.disableAutoSelect(); } catch (e) {}
      var role = Account.role(); write(null); session = null;
      if (role) pendingRole = role;
      Account.reload();
    },
    switchRole: function () { if (!session) return Account.openGate('role'); session.role = null; write(session); Account.reload(); },
    startDemo: function (role) { session = { mode: 'demo', role: role || pendingRole || null, at: Date.now() }; write(session); Account.reload(); },
    // Google calls this with { credential: <ID token> }; the button and One Tap both end here
    handleCredential: function (resp) {
      try {
        var t = decode(resp && resp.credential);
        if (!t.sub || (CLIENT_ID && t.aud !== CLIENT_ID) || (t.exp && t.exp * 1000 < Date.now())) throw new Error('bad token');
        session = { mode: 'google', role: pendingRole || (session && session.role) || null, at: Date.now(),
          user: { sub: t.sub, name: t.name || '', given: t.given_name || '', email: t.email || '', picture: t.picture || '' } };
        write(session); Account.reload();
      } catch (e) { msg(w('bad')); }
    },
    _setClientId: function (id) { CLIENT_ID = id; }
  };
  window.Account = Account;

  function first() { return APP === 'liwa' && !pendingRole ? 'role' : 'auth'; }
  // the gate opens when nobody has chosen yet, and in Liwa when the role is missing
  function needsGate() {
    if (host.deepLink()) return false;
    if (!session) return true;
    return APP === 'liwa' && !session.role;
  }
  function mount(h) {
    host = Object.assign(host, h || {});
    if (session && APP === 'liwa' && !session.role) step = 'role';
    if (needsGate()) { step = session ? 'role' : first(); show(); }
    chrome();
    document.addEventListener(APP === 'liwa' ? 'liwa:render' : 'athar:render', chrome);
  }

  // ---------- the gate ----------
  function show() {
    if (!gate) {
      gate = document.createElement('div');
      gate.className = 'gate'; gate.id = 'gate';
      gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-labelledby', 'gateTitle');
      document.body.appendChild(gate);
      document.body.classList.add('gated');
    }
    var ar = lang() === 'ar', toon = window.Toons ? (APP === 'liwa' ? window.Toons.basket() : window.Toons.camel({ prop: 'heart' })) : '';
    var h = '<div class="gate-card" dir="' + (ar ? 'rtl' : 'ltr') + '" lang="' + lang() + '">' +
      '<div class="gate-top"><button type="button" class="ghost small" id="gateLang" lang="' + (ar ? 'en' : 'ar') + '">' + w('lang') + '</button></div>' +
      '<div class="gate-hero">' + toon + '</div>';
    if (step === 'role') {
      h += '<h1 id="gateTitle">' + esc(aw('brand')) + '</h1><p class="gate-sub">' + esc(aw('sub')) + '</p><h2>' + esc(aw('who')) + '</h2>' +
        '<div class="gate-roles">' +
        '<button type="button" class="role-btn" data-role="customer"><b>' + esc(aw('customer')) + '</b><span>' + esc(aw('customerSub')) + '</span></button>' +
        '<button type="button" class="role-btn" data-role="producer"><b>' + esc(aw('producer')) + '</b><span>' + esc(aw('producerSub')) + '</span></button></div>' +
        '<button type="button" class="linkish" data-role="team">' + esc(aw('team')) + ' →</button>';
    } else {
      var why = APP === 'liwa' ? aw('why')[pendingRole || 'customer'] : aw('why');
      // the demo comes first: it is what a first-time visitor (or a judge) wants to see
      h += '<h1 id="gateTitle">' + esc(aw('brand')) + '</h1><p class="gate-sub">' + esc(aw('sub')) + '</p>' +
        '<button type="button" class="wide gate-demo" id="tryDemo">' + w('demo') + '</button><p class="small muted">' + w('demoSub') + '</p>' +
        '<div class="gate-or"><span>' + w('or') + '</span></div>' +
        '<p class="gate-why">' + esc(why) + '</p><div id="gbtn" class="gbtn"></div><p class="gate-msg" role="status"></p>' +
        (APP === 'liwa' && !session ? '<button type="button" class="linkish" id="gateBack">← ' + w('back') + '</button>' : '') +
        '<p class="small muted gate-legal"><a href="privacy.html">' + w('privacy') + '</a></p>';
    }
    gate.innerHTML = h + '</div>';
    gate.querySelector('#gateLang').onclick = function () { host.setLang(ar ? 'en' : 'ar'); show(); };
    gate.querySelectorAll('[data-role]').forEach(function (b) {
      b.onclick = function () {
        pendingRole = b.getAttribute('data-role');
        if (session) { session.role = pendingRole; write(session); Account.reload(); return; }
        step = 'auth'; show();
      };
    });
    var d = gate.querySelector('#tryDemo'); if (d) d.onclick = function () { Account.startDemo(pendingRole); };
    var back = gate.querySelector('#gateBack'); if (back) back.onclick = function () { step = 'role'; show(); };
    if (step === 'auth') loadGoogle();
    var f = gate.querySelector('.role-btn, #tryDemo'); if (f && f.focus) f.focus({ preventScroll: true });
  }
  function msg(t) { var m = gate && gate.querySelector('.gate-msg'); if (m) m.textContent = t; }

  // Google Identity Services: loaded only when the sign-in button is on screen
  function loadGoogle() {
    if (!CLIENT_ID) { msg(w('notSet')); return; }
    var G = window.google;
    if (G && G.accounts && G.accounts.id) return button();
    if (gsiState === 'loading') return;
    gsiState = 'loading';
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true;
    s.onload = function () { gsiState = 'ready'; button(); };
    s.onerror = function () { gsiState = 'idle'; msg(w('noNet')); };
    document.head.appendChild(s);
  }
  function button() {
    var el = gate && gate.querySelector('#gbtn');
    if (!el) return;
    var id = window.google.accounts.id;
    id.initialize({ client_id: CLIENT_ID, callback: Account.handleCredential, auto_select: false, cancel_on_tap_outside: true, itp_support: true, use_fedcm_for_prompt: true });
    id.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'left', locale: lang(), width: Math.min(320, el.clientWidth || 320) });
  }

  // ---------- header chip and demo bar ----------
  function chrome() {
    var slot = document.getElementById('acct');
    if (slot) {
      var u = Account.user(), role = Account.role(), r = role ? ' · ' + w('roles')[role] : '';
      slot.innerHTML = !session ? '' : Account.isDemo()
        ? '<span class="chip demo">' + w('demoChip') + r + '</span>' + (APP === 'liwa' ? '<button type="button" class="ghost small" data-acct="role">' + w('switchRole') + '</button>' : '') // the demo bar has the sign-in link
        : '<span class="chip" title="' + esc(u.email) + '">' + (u.picture ? '<img src="' + esc(u.picture) + '" alt="" referrerpolicy="no-referrer">' : '<i>' + esc(firstName(u).charAt(0)) + '</i>') + esc(firstName(u)) + r + '</span>' +
          (APP === 'liwa' ? '<button type="button" class="ghost small" data-acct="role">' + w('switchRole') + '</button>' : '') + '<button type="button" class="ghost small" data-acct="out">' + w('signOut') + '</button>';
      slot.querySelectorAll('[data-acct]').forEach(function (b) { b.onclick = function () { if (b.getAttribute('data-acct') === 'role') Account.switchRole(); else Account.signOut(); }; });
    }
    // "Try the demo" links on screens that are still empty for someone who signed in
    document.querySelectorAll('[data-demo]').forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); Account.startDemo(Account.role()); }; });
    var bar = document.getElementById('demoBar');
    if (Account.isDemo()) {
      if (!bar) { bar = document.createElement('div'); bar.id = 'demoBar'; bar.className = 'demo-bar noprint'; document.body.insertBefore(bar, document.body.firstChild); }
      bar.setAttribute('dir', lang() === 'ar' ? 'rtl' : 'ltr');
      bar.innerHTML = '<span>' + w('bar') + '</span> <button type="button" class="linkish" id="demoOut">' + w('barGo') + '</button>';
      bar.querySelector('#demoOut').onclick = Account.signOut;
    } else if (bar) bar.remove();
    document.body.setAttribute('data-role', (session && session.role) || (APP === 'liwa' ? 'customer' : 'crew'));
    document.body.classList.toggle('demo', Account.isDemo());
  }
})();
