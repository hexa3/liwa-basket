/* Cartoon cut-outs for Liwa Basket, drawn as inline SVG so they work offline.
   Toons.basket({ mood: 'happy' | 'party', head: true }) is Salla the market basket;
   Toons.date() is a little Khalas date. */
(function () {
  'use strict';
  var INK = '#3a2e2a', WEAVE = '#e8b98a', WEAVE_D = '#c98a6b';

  function face(cx, cy, party) {
    return '<circle cx="' + (cx - 13) + '" cy="' + cy + '" r="4.6" fill="' + INK + '"/><circle cx="' + (cx - 11.4) + '" cy="' + (cy - 1.6) + '" r="1.6" fill="#fff"/>' +
      '<circle cx="' + (cx + 13) + '" cy="' + cy + '" r="4.6" fill="' + INK + '"/><circle cx="' + (cx + 14.6) + '" cy="' + (cy - 1.6) + '" r="1.6" fill="#fff"/>' +
      (party
        ? '<path d="M' + (cx - 9) + ' ' + (cy + 8) + 'q9 12 18 0z" fill="' + INK + '"/><path d="M' + (cx - 5) + ' ' + (cy + 13) + 'q5 3 10 0" stroke="#f08aa0" stroke-width="3" fill="none" stroke-linecap="round"/>'
        : '<path d="M' + (cx - 8) + ' ' + (cy + 9) + 'q8 7 16 0" stroke="' + INK + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>') +
      '<ellipse cx="' + (cx - 22) + '" cy="' + (cy + 8) + '" rx="5" ry="3.2" fill="#f4a3a3" opacity=".85"/><ellipse cx="' + (cx + 22) + '" cy="' + (cy + 8) + '" rx="5" ry="3.2" fill="#f4a3a3" opacity=".85"/>';
  }

  function basket(o) {
    o = o || {};
    var party = o.mood === 'party';
    var s = [];
    if (!o.head) s.push('<ellipse cx="80" cy="146" rx="54" ry="6" fill="' + INK + '" opacity=".08"/>');
    // handle, then the goodies peeking out
    s.push('<path d="M38 70C38 18 122 18 122 70" fill="none" stroke="' + WEAVE_D + '" stroke-width="8" stroke-linecap="round"/>');
    s.push('<rect x="64" y="38" width="22" height="30" rx="6" fill="#fde38c"/><rect x="62" y="34" width="26" height="9" rx="3" fill="#d9a273"/>');
    s.push('<ellipse cx="52" cy="60" rx="11" ry="14" fill="#b5653f" transform="rotate(-20 52 60)"/><ellipse cx="49" cy="55" rx="3" ry="5" fill="#d48a5e" transform="rotate(-20 49 55)"/>');
    s.push('<circle cx="104" cy="56" r="11" fill="#ddcbef"/><circle cx="104" cy="56" r="4" fill="#fde38c"/><path d="M96 44l4 6M112 44l-4 6" stroke="#9bd3b8" stroke-width="3" stroke-linecap="round"/>');
    // body with weave
    s.push('<path d="M22 66h116l-12 66q-1.5 8-9.5 8H43.5q-8 0-9.5-8z" fill="' + WEAVE + '"/>');
    s.push('<path d="M22 66h116v10H22z" fill="' + WEAVE_D + '" rx="5"/>');
    s.push('<path d="M30 114h100M33 128h94" stroke="' + WEAVE_D + '" stroke-width="3" opacity=".7"/>');
    s.push('<path d="M40 120l4 14M60 120l2 14M80 120v14M100 120l-2 14M120 120l-4 14" stroke="' + WEAVE_D + '" stroke-width="2.5" opacity=".5"/>');
    s.push(face(80, 94, party));
    if (!o.head) {
      // little arms: waving, or both up for a party
      s.push(party
        ? '<path class="wave" d="M24 86c-10-6-14-18-10-28" fill="none" stroke="' + WEAVE_D + '" stroke-width="6" stroke-linecap="round"/><path d="M136 86c10-6 14-18 10-28" fill="none" stroke="' + WEAVE_D + '" stroke-width="6" stroke-linecap="round"/>'
        : '<path class="wave" d="M136 88c10-4 15-14 13-24" fill="none" stroke="' + WEAVE_D + '" stroke-width="6" stroke-linecap="round"/><path d="M24 92c-7 3-10 9-9 15" fill="none" stroke="' + WEAVE_D + '" stroke-width="6" stroke-linecap="round"/>');
      if (party) s.push('<g class="confetti"><rect x="10" y="20" width="7" height="7" rx="2" fill="#f4a3b4" transform="rotate(20 13 23)"/><circle cx="146" cy="24" r="4" fill="#9bd3b8"/><rect x="132" y="6" width="6" height="10" rx="2" fill="#fde38c" transform="rotate(-25 135 11)"/><circle cx="26" cy="6" r="3.5" fill="#ddcbef"/></g>');
    }
    var vb = o.head ? '18 22 124 102' : '0 0 160 154';
    return '<svg class="toon' + (o.head ? ' head' : '') + '" viewBox="' + vb + '" aria-hidden="true">' + s.join('') + '</svg>';
  }

  function date() {
    return '<svg class="toon date" viewBox="0 0 60 80" aria-hidden="true"><ellipse cx="30" cy="76" rx="16" ry="3.5" fill="' + INK + '" opacity=".08"/>' +
      '<ellipse cx="30" cy="44" rx="20" ry="28" fill="#b5653f"/><ellipse cx="23" cy="32" rx="5" ry="10" fill="#cf8a5f" opacity=".8"/>' +
      '<path d="M22 16q8-6 16 0l-3 4h-10z" fill="#9bd3b8"/>' +
      '<circle cx="23" cy="44" r="3.4" fill="' + INK + '"/><circle cx="37" cy="44" r="3.4" fill="' + INK + '"/><circle cx="24.2" cy="42.8" r="1.1" fill="#fff"/><circle cx="38.2" cy="42.8" r="1.1" fill="#fff"/>' +
      '<path d="M25 52q5 5 10 0" stroke="' + INK + '" stroke-width="2.2" fill="none" stroke-linecap="round"/><ellipse cx="17" cy="51" rx="3.5" ry="2.2" fill="#f4a3a3" opacity=".8"/><ellipse cx="43" cy="51" rx="3.5" ry="2.2" fill="#f4a3a3" opacity=".8"/></svg>';
  }

  window.Toons = { basket: basket, date: date };
})();
