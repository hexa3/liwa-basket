/* Liwa Basket core logic: pure functions, no DOM. Used by the app and the tests.
   WhatsApp is the transport: every connect and order travels as a WhatsApp message
   whose last line is machine-readable (#LB1|...), so the hub can import it by paste. */
(function (root) {
  'use strict';

  var DAY = 24 * 3600 * 1000;
  // Festival ends 2 Jan 2027, 23:59 Gulf time (UTC+4). Orders after this are "after the festival".
  var FESTIVAL_END = Date.UTC(2027, 0, 2, 19, 59, 59);

  var EMIRATES = {
    ADH: 'Al Dhafra', AUH: 'Abu Dhabi city', AAN: 'Al Ain', DXB: 'Dubai',
    SHJ: 'Sharjah', AJM: 'Ajman', UAQ: 'Umm Al Quwain', RAK: 'Ras Al Khaimah', FUJ: 'Fujairah'
  };

  var ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  function checkChar(body) {
    var s = 0;
    for (var i = 0; i < body.length; i++) s += ALPHABET.indexOf(body[i]) * (2 * i + 1);
    return ALPHABET[s % 32];
  }
  /** Random order reference like LB-7K2QX (4 symbols + check). rand() returns [0,1). */
  function orderRef(rand) {
    rand = rand || Math.random;
    var b = '';
    for (var i = 0; i < 4; i++) b += ALPHABET[Math.floor(rand() * 32)];
    return 'LB-' + b + checkChar(b);
  }
  function validRef(ref) {
    var m = /^LB-([2-9A-HJ-NP-Z]{4})([2-9A-HJ-NP-Z])$/.exec(ref || '');
    return !!m && checkChar(m[1]) === m[2];
  }

  function producer(catalog, code) {
    return catalog.producers.find(function (p) { return p.code === code; }) || null;
  }
  function product(p, id) {
    return p && p.products.find(function (x) { return x.id === id; }) || null;
  }

  /** Whether a product survives the trip: perishable goods must last until the run plus a margin. */
  function canShip(prod, daysToDelivery) {
    if (prod.shippable === false) return false;
    if (prod.shelfDays == null) return true;
    return prod.shelfDays >= daysToDelivery + 2;
  }

  /** Next weekly "Liwa Run" departure (runDay: 0 = Sunday ... 4 = Thursday), at 15:00 Gulf time. */
  function nextRun(now, runDay, cutoffHours) {
    cutoffHours = cutoffHours == null ? 24 : cutoffHours;
    var gst = new Date(now + 4 * 3600 * 1000); // shift into UAE time, read with UTC getters
    var d = Date.UTC(gst.getUTCFullYear(), gst.getUTCMonth(), gst.getUTCDate(), 15) - 4 * 3600 * 1000;
    var add = (runDay - gst.getUTCDay() + 7) % 7;
    var t = d + add * DAY;
    if (t - now < cutoffHours * 3600 * 1000) t += 7 * DAY;
    return t;
  }

  /** Price an order. items: {productId: qty}. Unknown or unshippable products are reported, not charged. */
  function priceOrder(catalog, code, items, emirate, daysToDelivery) {
    var p = producer(catalog, code);
    if (!p) return { error: 'unknown producer ' + code };
    var lines = [], problems = [], subtotal = 0;
    Object.keys(items || {}).forEach(function (id) {
      var qty = Math.floor(+items[id] || 0);
      if (qty <= 0) return;
      var pr = product(p, id);
      if (!pr) { problems.push('unknown product ' + id); return; }
      if (!canShip(pr, daysToDelivery || 0)) { problems.push(pr.name + ' cannot travel that far fresh'); return; }
      lines.push({ id: id, name: pr.name, unit: pr.unit, qty: qty, price: pr.price, total: qty * pr.price });
      subtotal += qty * pr.price;
    });
    var fees = catalog.settings.deliveryFees;
    var fee = lines.length ? (fees[emirate] != null ? fees[emirate] : fees.other) : 0;
    if (subtotal >= catalog.settings.freeDeliveryOver) fee = 0;
    return { lines: lines, problems: problems, subtotal: subtotal, delivery: fee, total: subtotal + fee };
  }

  // ---------- WhatsApp messages ----------
  function clean(s) { return String(s == null ? '' : s).replace(/[|\n\r]/g, ' ').trim(); }

  function connectMessage(c) {
    return 'Salam! I met ' + c.producerName + ' at Liwa festival and want to order again later.\n' +
      'السلام عليكم، أحب أطلب مرة ثانية بعد المهرجان.\n' +
      ['#LB1', 'C', clean(c.producer), clean(c.name), clean(c.phone), clean(c.emirate), clean(c.source || 'stall'), c.at].join('|');
  }

  function orderMessage(o, priced, producerName) {
    var lines = ['Liwa Basket order ' + o.ref, 'From: ' + producerName];
    priced.lines.forEach(function (l) { lines.push(l.qty + ' × ' + l.name + ' (' + l.unit + ') = AED ' + l.total); });
    lines.push('Delivery to ' + (EMIRATES[o.emirate] || o.emirate) + (o.area ? ', ' + o.area : '') + ': AED ' + priced.delivery);
    lines.push('Total: AED ' + priced.total + ' (pay on delivery)');
    lines.push('Name: ' + o.name);
    var items = priced.lines.map(function (l) { return l.id + ':' + l.qty; }).join(',');
    lines.push(['#LB1', 'O', o.ref, clean(o.producer), clean(o.name), clean(o.phone), clean(o.emirate), clean(o.area), items, o.at].join('|'));
    return lines.join('\n');
  }

  /** Pull every #LB1 record out of pasted text (one or many WhatsApp messages). */
  function parseMessages(text) {
    var out = [], bad = 0;
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      var i = raw.indexOf('#LB1|');
      if (i < 0) return;
      var f = raw.slice(i).trim().split('|');
      if (f[1] === 'C' && f.length >= 8) {
        out.push({ kind: 'connect', producer: f[2], name: f[3], phone: normPhone(f[4]), emirate: f[5], source: f[6], at: +f[7] || 0 });
      } else if (f[1] === 'O' && f.length >= 10 && validRef(f[2])) {
        var items = {};
        f[8].split(',').forEach(function (kv) { var p = kv.split(':'); if (p[0]) items[p[0]] = +p[1] || 0; });
        out.push({ kind: 'order', ref: f[2], producer: f[3], name: f[4], phone: normPhone(f[5]), emirate: f[6], area: f[7], items: items, at: +f[9] || 0 });
      } else bad++;
    });
    return { records: out, bad: bad };
  }

  /** UAE mobile to international digits: 050 123 4567 -> 971501234567. */
  function normPhone(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (d.indexOf('00971') === 0) d = d.slice(2);
    if (d.indexOf('971') === 0) return d;
    if (d.indexOf('05') === 0 && d.length === 10) return '971' + d.slice(1);
    if (d.indexOf('5') === 0 && d.length === 9) return '971' + d;
    return d;
  }
  function waLink(phone, text) {
    return 'https://wa.me/' + normPhone(phone) + '?text=' + encodeURIComponent(text);
  }

  /** Merge parsed records into the hub database. Idempotent: pasting the same chat twice adds nothing. */
  function ingest(db, catalog, records, now) {
    var added = { customers: 0, connections: 0, orders: 0, skipped: 0 };
    records.forEach(function (r) {
      if (!producer(catalog, r.producer)) { added.skipped++; return; }
      var cust = db.customers.find(function (c) { return c.phone && c.phone === r.phone; });
      if (!cust) {
        cust = { id: 'C' + (db.customers.length + 1), name: r.name, phone: r.phone, emirate: r.emirate, firstSeen: r.at || now };
        db.customers.push(cust); added.customers++;
      }
      if (r.kind === 'connect') {
        var exists = db.connections.some(function (c) { return c.customer === cust.id && c.producer === r.producer; });
        if (!exists) { db.connections.push({ customer: cust.id, producer: r.producer, source: r.source, at: r.at || now }); added.connections++; }
        else added.skipped++;
      } else {
        if (db.orders.some(function (o) { return o.ref === r.ref; })) { added.skipped++; return; }
        var priced = priceOrder(catalog, r.producer, r.items, r.emirate, 0);
        db.orders.push({
          ref: r.ref, customer: cust.id, producer: r.producer, emirate: r.emirate, area: r.area,
          items: r.items, subtotal: priced.subtotal, delivery: priced.delivery, total: priced.total,
          status: 'new', at: r.at || now, runAt: null
        });
        added.orders++;
        // an order implies a connection, even if the visitor never pressed "save"
        if (!db.connections.some(function (c) { return c.customer === cust.id && c.producer === r.producer; })) {
          db.connections.push({ customer: cust.id, producer: r.producer, source: 'order', at: r.at || now });
          added.connections++;
        }
      }
    });
    return added;
  }

  /** Packing list for one run: per producer, total quantity of each product. */
  function packingList(catalog, orders) {
    var by = {};
    orders.forEach(function (o) {
      var p = producer(catalog, o.producer);
      var e = by[o.producer] = by[o.producer] || { producer: o.producer, name: p ? p.name : o.producer, village: p ? p.village : '', items: {}, orders: 0, value: 0 };
      e.orders++; e.value += o.subtotal;
      Object.keys(o.items).forEach(function (id) {
        var pr = product(p, id);
        var key = pr ? pr.name + ' (' + pr.unit + ')' : id;
        e.items[key] = (e.items[key] || 0) + o.items[id];
      });
    });
    return Object.keys(by).sort().map(function (k) { return by[k]; });
  }

  /** Drop list for one run: per emirate, the customers and parcels to deliver. */
  function dropList(db, orders) {
    var by = {};
    orders.forEach(function (o) {
      var c = db.customers.find(function (x) { return x.id === o.customer; }) || {};
      var key = o.emirate;
      var e = by[key] = by[key] || { emirate: key, label: EMIRATES[key] || key, stops: {}, parcels: 0, cash: 0 };
      var stop = e.stops[c.id] = e.stops[c.id] || { name: c.name, phone: c.phone, area: o.area, refs: [], cash: 0 };
      stop.refs.push(o.ref); stop.cash += o.total;
      e.parcels++; e.cash += o.total;
    });
    return Object.keys(by).map(function (k) {
      var e = by[k]; e.stops = Object.keys(e.stops).map(function (s) { return e.stops[s]; }); return e;
    });
  }

  /** What the young people of Liwa earn on a run: per parcel packed, per stop delivered. */
  function runnerPay(settings, orders, stops) {
    return orders.length * settings.payPerParcel + stops * settings.payPerStop;
  }

  /** Pilot metrics. "Repeat" = an order placed after the festival ended. */
  function metrics(db, now, end) {
    end = end || FESTIVAL_END;
    var live = db.orders.filter(function (o) { return o.status !== 'cancelled'; });
    var after = live.filter(function (o) { return o.at > end; });
    var connected = {};
    db.connections.forEach(function (c) { if (c.source !== 'order') connected[c.customer] = true; });
    var nConnected = Object.keys(connected).length;
    var repeaters = {};
    after.forEach(function (o) { repeaters[o.customer] = (repeaters[o.customer] || 0) + 1; });
    var repeatFromStall = Object.keys(repeaters).filter(function (id) { return connected[id]; }).length;
    var byProducer = {};
    function bp(code) { return byProducer[code] = byProducer[code] || { producer: code, connections: 0, ordersAfter: 0, valueAfter: 0, customersAfter: {} }; }
    db.connections.forEach(function (c) { if (c.source !== 'order') bp(c.producer).connections++; });
    after.forEach(function (o) { var b = bp(o.producer); b.ordersAfter++; b.valueAfter += o.subtotal; b.customersAfter[o.customer] = 1; });
    var weeks = {};
    live.forEach(function (o) {
      var w = Math.floor((o.at - end) / (7 * DAY)); // week 0 = first week after the festival
      weeks[w] = weeks[w] || { week: w, orders: 0, value: 0 };
      weeks[w].orders++; weeks[w].value += o.subtotal;
    });
    var delivered = live.filter(function (o) { return o.status === 'delivered'; });
    return {
      connected: nConnected,
      ordersAfter: after.length,
      valueAfter: after.reduce(function (s, o) { return s + o.subtotal; }, 0),
      customersAfter: Object.keys(repeaters).length,
      customersOrderingTwice: Object.keys(repeaters).filter(function (k) { return repeaters[k] >= 2; }).length,
      conversion: nConnected ? repeatFromStall / nConnected : 0,
      delivered: delivered.length,
      youthEarnings: db.runs.reduce(function (s, r) { return s + (r.pay || 0); }, 0),
      byProducer: Object.keys(byProducer).map(function (k) { var b = byProducer[k]; b.customersAfter = Object.keys(b.customersAfter).length; return b; }),
      weeks: Object.keys(weeks).map(function (k) { return weeks[k]; }).sort(function (a, b) { return a.week - b.week; })
    };
  }

  function toCSV(rows, cols) {
    function q(v) { if (v == null) return ''; v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    return [cols.join(',')].concat(rows.map(function (r) { return cols.map(function (c) { return q(r[c]); }).join(','); })).join('\n');
  }

  var api = {
    DAY: DAY, FESTIVAL_END: FESTIVAL_END, EMIRATES: EMIRATES,
    orderRef: orderRef, validRef: validRef, producer: producer, product: product, canShip: canShip,
    nextRun: nextRun, priceOrder: priceOrder, connectMessage: connectMessage, orderMessage: orderMessage,
    parseMessages: parseMessages, normPhone: normPhone, waLink: waLink, ingest: ingest,
    packingList: packingList, dropList: dropList, runnerPay: runnerPay, metrics: metrics, toCSV: toCSV
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LBCore = api;
})(this);
