/* WhatsApp Business API cost in INR, vendor neutral.
   Plain JS, no libraries, nothing is sent anywhere. The rates are not in this file: they come from
   data/whatsapp-rates.json, which the page carries in data-rates. calc() is what _qa/tool-tests.js runs in Node. */
(function (root) {
  'use strict';
  var DEFAULTS = { marketing: 5000, utility: 2000, authentication: 0, service: 1500, markup: 0, gst: true };

  function num(v, max) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); if (!isFinite(n) || n < 0) n = 0; if (max != null && n > max) n = max; return n; }
  function inr(n) { var s = String(Math.round(n)); if (s.length <= 3) return s; return s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3); }
  /* every amount shows the same way: whole rupees with Indian grouping, never ".00". A bill that is not zero never reads
     Rs 0. Only the average for one message keeps its paise (see show), because it is under a rupee. */
  function rupees(v) { if (!(v > 0)) return 'Rs 0'; return 'Rs ' + inr(Math.max(1, v)); }
  function count(v) { return inr(v); }

  function calc(input, cfg) {
    var i = { marketing: Math.round(num(input.marketing)), utility: Math.round(num(input.utility)), authentication: Math.round(num(input.authentication)), service: Math.round(num(input.service)), markup: num(input.markup, 1000), gst: !!input.gst };
    var r = cfg.rates, free = cfg.free_service_messages_per_month;
    var paidService = Math.max(0, i.service - free);
    var c = { marketing: i.marketing * r.marketing, utility: i.utility * r.utility, authentication: i.authentication * r.authentication, service: paidService * r.service };
    var meta = c.marketing + c.utility + c.authentication + c.service;
    var markup = meta * i.markup / 100, beforeTax = meta + markup;
    var gst = i.gst ? beforeTax * cfg.gst_percent / 100 : 0, total = beforeTax + gst;
    var messages = i.marketing + i.utility + i.authentication + i.service;
    return { inputs: i, cost: c, paidService: paidService, freeService: i.service - paidService, meta: meta, markup: markup, gst: gst, month: total, year: total * 12, messages: messages, perMessage: messages > 0 ? total / messages : null };
  }
  function show(r) {
    return { marketing: rupees(r.cost.marketing), utility: rupees(r.cost.utility), authentication: rupees(r.cost.authentication), service: rupees(r.cost.service), meta: rupees(r.meta), markup: rupees(r.markup), gst: r.inputs.gst ? rupees(r.gst) : 'Not added', month: rupees(r.month), year: rupees(r.year), perMessage: r.perMessage == null ? 'No messages' : 'Rs ' + r.perMessage.toFixed(2).replace(/\.00$/, '') };
  }
  function verdict(r, example) {
    var s = show(r), t;
    if (r.messages === 0) t = 'There are no messages on these numbers, so there is nothing to pay.';
    else t = count(r.messages) + ' messages a month cost about ' + s.month + ' a month and ' + s.year + ' a year' + (r.inputs.gst ? ', with GST' : ', before GST') + '. That is ' + s.perMessage + ' a message on average.';
    return example ? 'With these example numbers, ' + t.charAt(0).toLowerCase() + t.slice(1) : t;
  }
  function message(r, url) {
    var i = r.inputs, s = show(r);
    return ['Hi Shubham. Here are my numbers from the WhatsApp Business API cost calculator.', '',
      'Messages a month: marketing ' + count(i.marketing) + ', utility ' + count(i.utility) + ', authentication ' + count(i.authentication) + ', service ' + count(i.service) + '.',
      'Provider markup: ' + i.markup + '%. GST: ' + (i.gst ? 'added' : 'not added') + '.', '',
      'Result',
      'Meta charges: ' + s.meta + '. Provider markup: ' + s.markup + '. GST: ' + s.gst + '.',
      'Total: ' + s.month + ' a month, ' + s.year + ' a year.', '',
      'Source: ' + url].join('\n');
  }
  function hints(r) { return { service: count(r.freeService) + ' free, ' + count(r.paidService) + ' charged' }; }

  var api = { DEFAULTS: DEFAULTS, calc: calc, show: show, verdict: verdict, message: message, hints: hints, rupees: rupees };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svWhatsappCost = api;

  var form = document.getElementById('wac-form');
  if (!form) return;
  var cfg; try { cfg = JSON.parse(form.getAttribute('data-rates')); } catch (e) { return; }
  var FIELDS = { marketing: 'wac-marketing', utility: 'wac-utility', authentication: 'wac-auth', service: 'wac-service', markup: 'wac-markup' };
  var gstBox = document.getElementById('wac-gst');
  var canonical = document.querySelector('link[rel="canonical"]'), pageUrl = canonical ? canonical.href : location.origin + location.pathname;
  var share = document.getElementById('wac-share'), WA = share ? share.getAttribute('href').split('?')[0] : '';
  var edited = false;
  function put(id, text) { var el = document.getElementById(id); if (!el || el.textContent === text) return; el.classList.remove('cu-on'); el.textContent = text; }
  function head(id, text) { put(id, text); var el = document.getElementById(id); el.classList.toggle('calc-len-m', text.length >= 9 && text.length <= 11); el.classList.toggle('calc-len-l', text.length >= 12); }
  function read() { var o = { gst: gstBox.checked }; Object.keys(FIELDS).forEach(function (k) { o[k] = document.getElementById(FIELDS[k]).value; }); return o; }
  function update() {
    var r = calc(read(), cfg), s = show(r);
    head('wac-out-month', s.month); head('wac-out-year', s.year);
    ['marketing', 'utility', 'authentication', 'service', 'meta', 'markup', 'gst', 'perMessage'].forEach(function (k) { put('wac-out-' + k, s[k]); });
    put('wac-verdict', verdict(r, !edited)); put('wac-service-hint', hints(r).service);
    var note = document.getElementById('wac-example'); if (note) note.hidden = edited;
    /* the message holds the visitor's numbers, so it is handed to the page script and never written into the link */
    if (share) { var url = WA + '?text=' + encodeURIComponent(message(r, pageUrl)); if (window.svShare) window.svShare(share, url); else share.setAttribute('href', url); }
  }
  edited = gstBox.checked !== DEFAULTS.gst || Object.keys(FIELDS).some(function (k) { return Number(document.getElementById(FIELDS[k]).value) !== DEFAULTS[k]; });
  form.addEventListener('input', function () { edited = true; update(); });
  form.addEventListener('change', function () { edited = true; update(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  update();
})(typeof window !== 'undefined' ? window : this);
