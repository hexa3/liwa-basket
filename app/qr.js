/* Minimal QR code encoder: byte mode, error correction level M, versions 1-10.
   Enough for a URL of up to 213 bytes. No dependencies. Returns an SVG string. */
(function (root) {
  'use strict';

  // [ec codewords per block, blocks in group 1, data cw per block g1, blocks g2, data cw per block g2] for level M
  var BLOCKS = [null,
    [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0],
    [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
  var ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

  // GF(256) with polynomial 0x11D
  var EXP = new Array(512), LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; }
    for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();
  function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }

  function rsGenerator(deg) {
    var g = [1];
    for (var i = 0; i < deg; i++) {
      var next = new Array(g.length + 1).fill(0);
      for (var j = 0; j < g.length; j++) { next[j] ^= g[j]; next[j + 1] ^= mul(g[j], EXP[i]); }
      g = next;
    }
    return g;
  }
  function rsRemainder(data, deg) {
    var gen = rsGenerator(deg), res = new Array(deg).fill(0);
    data.forEach(function (b) {
      var f = b ^ res.shift(); res.push(0);
      for (var i = 0; i < deg; i++) res[i] ^= mul(gen[i + 1], f);
    });
    return res;
  }

  function utf8(str) {
    var out = [], s = unescape(encodeURIComponent(str));
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }

  function dataCapacity(v) { var b = BLOCKS[v]; return b[1] * b[2] + b[3] * b[4]; }

  function encode(text) {
    var bytes = utf8(text), v;
    // byte-mode length field is 8 bits up to version 9, 16 bits from version 10
    for (v = 1; v <= 10; v++) if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= dataCapacity(v) * 8) break;
    if (v > 10) throw new Error('text too long for QR (max ~213 bytes)');
    var cap = dataCapacity(v) * 8, bits = [];
    function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16);
    bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap - bits.length));
    while (bits.length % 8) bits.push(0);
    for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
    var cw = [];
    for (var i = 0; i < bits.length; i += 8) { var x = 0; for (var j = 0; j < 8; j++) x = x << 1 | bits[i + j]; cw.push(x); }

    // split into blocks, add error correction, interleave
    var spec = BLOCKS[v], blocks = [], k = 0;
    for (i = 0; i < spec[1] + spec[3]; i++) {
      var len = i < spec[1] ? spec[2] : spec[4], d = cw.slice(k, k + len); k += len;
      blocks.push({ d: d, e: rsRemainder(d, spec[0]) });
    }
    var all = [], maxD = Math.max(spec[2], spec[4]);
    for (i = 0; i < maxD; i++) blocks.forEach(function (b) { if (i < b.d.length) all.push(b.d[i]); });
    for (i = 0; i < spec[0]; i++) blocks.forEach(function (b) { all.push(b.e[i]); });

    var size = v * 4 + 17, best = null, bestScore = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      var m = build(v, size, all, mask), sc = penalty(m, size);
      if (sc < bestScore) { bestScore = sc; best = m; }
    }
    return { size: size, version: v, modules: best };
  }

  function build(v, size, data, mask) {
    var mod = [], fn = [];
    for (var y = 0; y < size; y++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    function set(x, y, dark) { mod[y][x] = dark; fn[y][x] = true; }
    var i, j, dx, dy;
    for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (dy = -4; dy <= 4; dy++) for (dx = -4; dx <= 4; dx++) {
        var xx = c[0] + dx, yy = c[1] + dy;
        if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
        var dist = Math.max(Math.abs(dx), Math.abs(dy));
        set(xx, yy, dist !== 2 && dist !== 4);
      }
    });
    var al = ALIGN[v], last = al.length - 1;
    for (i = 0; i < al.length; i++) for (j = 0; j < al.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
      for (dy = -2; dy <= 2; dy++) for (dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    // format bits (level M = 00)
    var fd = mask, rem = fd;
    for (i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var fbits = ((fd << 10) | rem) ^ 0x5412;
    function fb(n) { return ((fbits >>> n) & 1) === 1; }
    for (i = 0; i <= 5; i++) set(8, i, fb(i));
    set(8, 7, fb(6)); set(8, 8, fb(7)); set(7, 8, fb(8));
    for (i = 9; i < 15; i++) set(14 - i, 8, fb(i));
    for (i = 0; i < 8; i++) set(size - 1 - i, 8, fb(i));
    for (i = 8; i < 15; i++) set(8, size - 15 + i, fb(i));
    set(8, size - 8, true);
    if (v >= 7) {
      var vr = v;
      for (i = 0; i < 12; i++) vr = (vr << 1) ^ ((vr >>> 11) * 0x1F25);
      var vbits = v << 12 | vr;
      for (i = 0; i < 18; i++) {
        var bit = ((vbits >>> i) & 1) === 1, a = size - 11 + i % 3, b = Math.floor(i / 3);
        set(a, b, bit); set(b, a, bit);
      }
    }
    // data, zigzag from bottom right
    var n = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (j = 0; j < 2; j++) {
          var x = right - j, up = ((right + 1) & 2) === 0, yy2 = up ? size - 1 - vert : vert;
          if (fn[yy2][x]) continue;
          var dark = n < data.length * 8 && ((data[n >>> 3] >>> (7 - (n & 7))) & 1) === 1;
          n++;
          if (maskBit(mask, x, yy2)) dark = !dark;
          mod[yy2][x] = dark;
        }
      }
    }
    return mod;
  }

  function maskBit(m, x, y) {
    switch (m) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return x * y % 2 + x * y % 3 === 0;
      case 6: return (x * y % 2 + x * y % 3) % 2 === 0;
      default: return ((x + y) % 2 + x * y % 3) % 2 === 0;
    }
  }

  // Standard penalty rules; any mask decodes, this just picks the easiest to scan.
  function penalty(m, size) {
    var s = 0, x, y, run, dark = 0;
    for (var pass = 0; pass < 2; pass++) {
      for (y = 0; y < size; y++) {
        run = 1;
        for (x = 1; x <= size; x++) {
          var a = pass ? m[x - 1] && m[x - 1][y] : m[y][x - 1];
          var b = x < size ? (pass ? m[x][y] : m[y][x]) : null;
          if (b === a) run++;
          else { if (run >= 5) s += run - 2; run = 1; }
        }
        var line = '';
        for (x = 0; x < size; x++) line += (pass ? m[x][y] : m[y][x]) ? '1' : '0';
        var re = /(?=(10111010000|00001011101))/g;
        while (re.exec(line)) { s += 40; re.lastIndex++; }
      }
    }
    for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) {
      var c = m[y][x];
      if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) s += 3;
    }
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (m[y][x]) dark++;
    s += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
    return s;
  }

  function svg(text, opts) {
    opts = opts || {};
    var q = encode(text), border = 4, n = q.size + border * 2, d = '';
    for (var y = 0; y < q.size; y++) for (var x = 0; x < q.size; x++)
      if (q.modules[y][x]) d += 'M' + (x + border) + ' ' + (y + border) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges"' +
      (opts.size ? ' width="' + opts.size + '" height="' + opts.size + '"' : '') + ' role="img" aria-label="QR code">' +
      '<rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="' + (opts.color || '#000') + '"/></svg>';
  }

  var api = { encode: encode, svg: svg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.QR = api;
})(this);
