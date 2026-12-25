/* How much revenue slow follow up is costing you.
   Plain JS, no libraries, nothing is sent anywhere. calc() holds the sums so _qa/tool-tests.js can run them in Node. */
(function (root) {
  'use strict';
  var DEFAULTS = { enquiries: 100, fastPct: 30, closeFast: 20, closeLate: 10, aov: 50000 };

  function num(v, max) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); if (!isFinite(n) || n < 0) n = 0; if (max != null && n > max) n = max; return n; }
  function inr(n) { var s = String(Math.round(n)); if (s.length <= 3) return s; return s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3); }
  function rupees(v) { return 'Rs ' + inr(v); }
  function count(v) { if (v >= 100) return inr(v); var s = (Math.round(v * 10) / 10).toFixed(1); return s.slice(-2) === '.0' ? s.slice(0, -2) : s; }

  function calc(input) {
    var i = { enquiries: num(input.enquiries), fastPct: num(input.fastPct, 100), closeFast: num(input.closeFast, 100), closeLate: num(input.closeLate, 100), aov: num(input.aov) };
    var fast = i.enquiries * i.fastPct / 100, late = i.enquiries - fast;
    var lostOrders = Math.max(0, late * (i.closeFast - i.closeLate) / 100);
    return {
      inputs: i, fast: fast, late: late,
      ordersNow: fast * i.closeFast / 100 + late * i.closeLate / 100,
      ordersIfFast: i.enquiries * i.closeFast / 100,
      lostOrdersMonth: lostOrders, lostOrdersYear: lostOrders * 12,
      lostRevenueMonth: lostOrders * i.aov, lostRevenueYear: lostOrders * i.aov * 12
    };
  }
  function show(r) {
    return { late: count(r.late), ordersNow: count(r.ordersNow), ordersIfFast: count(r.ordersIfFast), lostOrdersMonth: count(r.lostOrdersMonth), lostOrdersYear: count(r.lostOrdersYear), lostRevenueMonth: rupees(r.lostRevenueMonth), lostRevenueYear: rupees(r.lostRevenueYear) };
  }
  function verdict(r, example) {
    var s = show(r), i = r.inputs, t;
    if (i.enquiries === 0) t = 'There are no enquiries on these numbers, so there is nothing to lose yet.';
    else if (r.late === 0) t = 'Every enquiry is contacted within 1 hour on these numbers, so nothing is leaking here.';
    else if (i.closeLate >= i.closeFast) t = 'On these numbers a late reply closes as often as a fast one, so slow follow up is not costing you orders.';
    else t = 'Slow follow up is costing you about ' + s.lostOrdersMonth + ' orders and ' + s.lostRevenueMonth + ' a month. Over a year that is ' + s.lostOrdersYear + ' orders and ' + s.lostRevenueYear + '.';
    return example ? 'With these example numbers, ' + t.charAt(0).toLowerCase() + t.slice(1) : t;
  }
  function message(r, url) {
    var i = r.inputs, s = show(r);
    return ['Hi Shubham. Here are my numbers from the slow follow up calculator.', '',
      'New enquiries a month: ' + count(i.enquiries) + '.',
      'Contacted within 1 hour: ' + count(i.fastPct) + '%.',
      'Close rate when contacted fast: ' + count(i.closeFast) + '%. When contacted late: ' + count(i.closeLate) + '%.',
      'Average order value: ' + rupees(i.aov) + '.', '',
      'Result',
      'Orders lost: ' + s.lostOrdersMonth + ' a month, ' + s.lostOrdersYear + ' a year.',
      'Revenue lost: ' + s.lostRevenueMonth + ' a month, ' + s.lostRevenueYear + ' a year.', '',
      'Source: ' + url].join('\n');
  }
  function hints(r) { return { fast: count(r.fast) + ' contacted within 1 hour, ' + count(r.late) + ' contacted later', aov: rupees(r.inputs.aov) + ' for an average order' }; }

  var api = { DEFAULTS: DEFAULTS, calc: calc, show: show, verdict: verdict, message: message, hints: hints };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svFollowUpLeak = api;

  var form = document.getElementById('ful-form');
  if (!form) return;
  var FIELDS = { enquiries: 'ful-enq', fastPct: 'ful-fast', closeFast: 'ful-close-fast', closeLate: 'ful-close-late', aov: 'ful-aov' };
  var canonical = document.querySelector('link[rel="canonical"]'), pageUrl = canonical ? canonical.href : location.origin + location.pathname;
  var share = document.getElementById('ful-share'), WA = share ? share.getAttribute('href').split('?')[0] : '';
  var edited = false;
  function put(id, text) { var el = document.getElementById(id); if (!el || el.textContent === text) return; el.classList.remove('cu-on'); el.textContent = text; }
  function head(id, text) { put(id, text); var el = document.getElementById(id); el.classList.toggle('calc-len-m', text.length >= 9 && text.length <= 11); el.classList.toggle('calc-len-l', text.length >= 12); el.classList.toggle('calc-len-xl', text.length >= 18); }
  function read() { var o = {}; Object.keys(FIELDS).forEach(function (k) { o[k] = document.getElementById(FIELDS[k]).value; }); return o; }
  function update() {
    var r = calc(read()), s = show(r), h = hints(r);
    head('ful-out-month', s.lostRevenueMonth); head('ful-out-year', s.lostRevenueYear);
    put('ful-out-late', s.late); put('ful-out-now', s.ordersNow); put('ful-out-iffast', s.ordersIfFast); put('ful-out-lost-m', s.lostOrdersMonth); put('ful-out-lost-y', s.lostOrdersYear);
    put('ful-verdict', verdict(r, !edited)); put('ful-fast-hint', h.fast); put('ful-aov-hint', h.aov);
    var note = document.getElementById('ful-example'); if (note) note.hidden = edited;
    /* the message holds the visitor's numbers, so it is handed to the page script and never written into the link */
    if (share) { var url = WA + '?text=' + encodeURIComponent(message(r, pageUrl)); if (window.svShare) window.svShare(share, url); else share.setAttribute('href', url); }
  }
  /* values a browser brought back on reload count as the visitor's own */
  edited = Object.keys(FIELDS).some(function (k) { return Number(document.getElementById(FIELDS[k]).value) !== DEFAULTS[k]; });
  form.addEventListener('input', function () { edited = true; update(); });
  form.addEventListener('change', function () { edited = true; update(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  update();
})(typeof window !== 'undefined' ? window : this);
