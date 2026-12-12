/* Take rate calculator: a monthly fee vs a cut of sales vs a mix of both, for a creator, marketplace or platform startup, in INR.
   Plain JS, no libraries, nothing is sent anywhere. calc() holds the sums so _qa/tool-tests.js can run them in Node.
   On the page the three ways to charge are called "Monthly fee", "Your cut of sales" and "Mix". Inside calc() they keep
   their first names (sub, share, hybrid): the sums have not changed since the page was simplified.
   The gateway fee and the GST choices sit under "Fine print". The starting gateway fee is cited on the page (FEE_SOURCES). */
(function (root) {
  'use strict';
  var GST = 18;
  /* Starting values: example 1 on the page. Invented round numbers, not anyone's real prices. */
  var DEFAULTS = { sellers: 200, sales: 150000, sub: 2000, share: 5, hSub: 1000, hShare: 2.5, fee: 2, gstIncl: false, feeGst: true, platformPays: false };
  /* Example 2 on the page: a marketplace that pays the gateway fee on sellers' sales itself. */
  var EXAMPLE_2 = { sellers: 1000, sales: 20000, sub: 999, share: 8, hSub: 499, hShare: 4, fee: 2, gstIncl: true, feeGst: true, platformPays: true };
  /* Where the starting gateway fee comes from. Both pages were read on the date given. */
  var FEE_SOURCES = { checked_on: '2026-12-12', list: [
    { name: 'Razorpay', url: 'https://razorpay.com/pricing/', says: '2% for each successful domestic transaction, with 18% GST on the fee' },
    { name: 'PayU', url: 'https://payu.in/pricing/', says: '2% on its standard plan, with GST extra' }] };

  function num(v, max) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); if (!isFinite(n) || n < 0) n = 0; if (max != null && n > max) n = max; return n; }
  function inr(n) { var s = String(Math.round(n)); if (s.length <= 3) return s; return s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3); }
  /* a negative amount is written in words, so there is never a dash in front of a rupee figure */
  function rupees(v) { var r = Math.round(v); return r < 0 ? 'minus Rs ' + inr(-r) : 'Rs ' + inr(r); }
  /* a figure in a sentence: from Rs 1 lakh up it shows in lakh and crore */
  function money(v) {
    var a = Math.abs(v), pre = Math.round(v) < 0 ? 'minus ' : '';
    if (Math.round(a) < 100000) return pre + 'Rs ' + inr(a);
    var unit = function (x, word) { return 'Rs ' + x.toFixed(2).replace(/\.?0+$/, '') + ' ' + word; };
    return pre + (a < 9995000 ? unit(a / 100000, 'lakh') : unit(a / 10000000, 'crore'));
  }
  function count(v) { if (v >= 100 || v % 1 === 0) return inr(v); var s = (Math.round(v * 10) / 10).toFixed(1); return s.slice(-2) === '.0' ? s.slice(0, -2) : s; }
  function pct(v) { return (v < 0 ? 'minus ' : '') + (Math.round(Math.abs(v) * 100) / 100).toFixed(2) + '%'; }
  function plain(v) { return String(Math.round(v * 100) / 100); }

  function calc(input) {
    var i = { sellers: num(input.sellers), sales: num(input.sales), sub: num(input.sub), share: num(input.share, 100), hSub: num(input.hSub), hShare: num(input.hShare, 100), fee: num(input.fee, 100),
      gstIncl: !!input.gstIncl, feeGst: !!input.feeGst, platformPays: !!input.platformPays };
    var g = i.fee / 100 * (i.feeGst ? 1 + GST / 100 : 1);                         /* the gateway fee as a share of what is charged, with GST on the fee when it is counted as a cost */
    var before = function (p) { return i.gstIncl ? p / (1 + GST / 100) : p; };      /* a price before GST */
    var charged = function (p) { return i.gstIncl ? p : p * (1 + GST / 100); };     /* what the seller's card or UPI is charged */
    var keep = function (p) { return before(p) - g * charged(p); };                 /* what the platform keeps from one subscription payment */
    var gmv = i.sellers * i.sales;
    var feeOnSales = i.platformPays ? g * gmv : 0;                                   /* the platform's gateway fee on sellers' sales, if the platform pays it */
    var sub = i.sellers * keep(i.sub) - feeOnSales;
    var share = i.share / 100 * gmv - feeOnSales;
    var hybrid = i.sellers * keep(i.hSub) + i.hShare / 100 * gmv - feeOnSales;
    var rate = function (v) { return gmv > 0 ? v / gmv * 100 : null; };
    var models = [{ key: 'sub', name: 'Subscription', revenue: sub, take: rate(sub) }, { key: 'share', name: 'Revenue share', revenue: share, take: rate(share) }, { key: 'hybrid', name: 'Hybrid', revenue: hybrid, take: rate(hybrid) }];
    var best = models.slice().sort(function (a, b) { return b.revenue - a.revenue; })[0];
    return {
      inputs: i, gateway: g * 100, gmv: gmv, feeOnSales: feeOnSales, keepSub: keep(i.sub), keepHybrid: keep(i.hSub),
      sub: models[0], share: models[1], hybrid: models[2], models: models,
      best: gmv > 0 && best.revenue > models.filter(function (m) { return m.key !== best.key; }).reduce(function (t, m) { return Math.max(t, m.revenue); }, -Infinity) ? best : null,
      /* a seller pays more under revenue share once their monthly sales pass this figure */
      breakEven: i.share > 0 ? keep(i.sub) / (i.share / 100) : null
    };
  }
  /* the figures, as text. Used by the page, the tests, and scripts/tools.mjs to check the worked examples in the method text. */
  function show(r) {
    var t = function (m) { return m.take == null ? 'No sales yet' : pct(m.take); };
    return {
      gmv: rupees(r.gmv), gateway: plain(r.gateway) + '%', feeOnSales: r.inputs.platformPays ? rupees(r.feeOnSales) : 'Paid by the seller',
      sub: rupees(r.sub.revenue), share: rupees(r.share.revenue), hybrid: rupees(r.hybrid.revenue),
      subTake: t(r.sub), shareTake: t(r.share), hybridTake: t(r.hybrid),
      breakEven: r.breakEven == null ? 'None' : rupees(r.breakEven)
    };
  }
  /* "a 5% cut", "an 8% cut" */
  function an(v) { var s = plain(v); return (/^(8|11(\D|$)|18(\D|$))/.test(s) ? 'an ' : 'a ') + s + '%'; }
  /* The result cards. mix = whether the visitor has opened the mix: closed, it is not shown and not compared. */
  function cards(r, mix) {
    var one = function (key, name, m) {
      var v = Math.round(m.revenue);
      return { key: key, name: name, verb: v < 0 ? 'you lose' : 'you earn', amount: rupees(Math.abs(v)), per: 'a month',
        rate: m.take == null ? 'No sales through you yet' : m.take < 0 ? '' : 'You keep ' + pct(m.take) + ' of each sale' };
    };
    var out = [one('sub', 'Monthly fee', r.sub), one('share', 'Your cut', r.share)];
    if (mix) out.push(one('hybrid', 'Mix', r.hybrid));
    return out;
  }
  /* The one line on top: which way earns more, and by how much. */
  function winner(r, mix, example) {
    var i = r.inputs, on = example ? 'On these example numbers, ' : 'On your numbers, ';
    var list = [{ v: Math.round(r.share.revenue), a: an(i.share) + ' cut' }, { v: Math.round(r.sub.revenue), a: 'a ' + rupees(i.sub) + ' fee' }];
    if (mix) list.push({ v: Math.round(r.hybrid.revenue), a: 'the mix' });
    list.sort(function (x, y) { return y.v - x.v; });
    var top = list[0], next = list[1];
    if (top.v < 0) return on + 'every option loses money, because the gateway fee you pay is more than you charge. ' + top.a.charAt(0).toUpperCase() + top.a.slice(1) + ' loses the least: ' + rupees(-top.v) + ' a month.';
    if (top.v === next.v) return on + (list.length === 3 && list[2].v === top.v ? 'all three earn you the same: ' : top.a + ' and ' + next.a + ' earn you the same: ') + rupees(top.v) + ' a month.';
    return on + top.a + ' earns you ' + rupees(top.v - next.v) + ' more a month than ' + next.a + '.';
  }
  /* The break even point, in one sentence. */
  function breakEvenLine(r) {
    if (r.breakEven == null) return 'With a 0% cut there is no point where your cut earns more than the fee.';
    if (r.breakEven <= 0) return 'The fee leaves you nothing after the gateway fee, so any cut earns more.';
    return 'If one seller sells more than ' + rupees(r.breakEven) + ' a month, your cut earns more than the fee.';
  }
  function message(r, url, mix) {
    var i = r.inputs, s = show(r);
    /* a loss is said in words, the same way the cards say it */
    var earn = function (m) { var v = Math.round(m.revenue); return (v < 0 ? 'a loss of ' : '') + rupees(Math.abs(v)); };
    return ['Hi Shubham. Here are my numbers from your calculator.', '',
      'Sellers or creators: ' + count(i.sellers) + '. One seller\'s monthly sales: ' + rupees(i.sales) + '.',
      'Monthly fee: ' + rupees(i.sub) + ' a seller' + (i.gstIncl ? ', including GST' : ', plus GST') + '. My cut of sales: ' + plain(i.share) + '%.']
      .concat(mix ? ['Mix: ' + rupees(i.hSub) + ' a month and ' + plain(i.hShare) + '%.'] : [])
      .concat(['Gateway fee: ' + plain(i.fee) + '%' + (i.feeGst ? ' plus GST' : '') + ', ' + (i.platformPays ? 'paid by me on sales' : 'paid by the seller on sales') + '.', '',
        'What I would earn each month',
        'Monthly fee: ' + earn(r.sub) + '.',
        'My cut: ' + earn(r.share) + '.'])
      .concat(mix ? ['Mix: ' + earn(r.hybrid) + '.'] : [])
      .concat(['Break even: ' + (r.breakEven == null ? 'none' : s.breakEven + ' of monthly sales for one seller') + '.', '',
        'Source: ' + url]).join('\n');
  }
  function hints(r) {
    return { sales: money(r.gmv) + ' a month through you, from all sellers',
      sub: 'You keep ' + rupees(r.keepSub) + ' of it after GST and the gateway fee',
      hSub: 'You keep ' + rupees(r.keepHybrid) + ' of it, before the cut',
      fee: r.inputs.feeGst ? plain(r.gateway) + '% with the GST on it' : plain(r.gateway) + '%, with the GST on it claimed back' };
  }

  var api = { GST: GST, DEFAULTS: DEFAULTS, EXAMPLE_2: EXAMPLE_2, FEE_SOURCES: FEE_SOURCES, calc: calc, show: show, cards: cards, winner: winner, breakEvenLine: breakEvenLine, message: message, hints: hints, rupees: rupees, money: money, pct: pct };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svTakeRate = api;

  var form = document.getElementById('trc-form');
  if (!form) return;
  var FIELDS = { sellers: 'trc-sellers', sales: 'trc-sales', sub: 'trc-sub', share: 'trc-share', hSub: 'trc-hsub', hShare: 'trc-hshare', fee: 'trc-fee' };
  var CHECKS = { gstIncl: 'trc-gst-incl', feeGst: 'trc-fee-gst', platformPays: 'trc-platform-pays' };
  var canonical = document.querySelector('link[rel="canonical"]'), pageUrl = canonical ? canonical.href : location.origin + location.pathname;
  var share = document.getElementById('trc-share-btn'), WA = share ? share.getAttribute('href').split('?')[0] : '';
  var mixBox = document.getElementById('trc-mix');
  var edited = false;
  function el(id) { return document.getElementById(id); }
  function put(id, text) { var e = el(id); if (!e || e.textContent === text) return; e.classList.remove('cu-on'); e.textContent = text; }
  function read() {
    var o = {};
    Object.keys(FIELDS).forEach(function (k) { o[k] = el(FIELDS[k]).value; });
    Object.keys(CHECKS).forEach(function (k) { o[k] = el(CHECKS[k]).checked; });
    return o;
  }
  function update() {
    var r = calc(read()), mix = !!(mixBox && mixBox.open), h = hints(r), all = cards(r, true);
    put('trc-winner', winner(r, mix, !edited)); put('trc-be', breakEvenLine(r));
    all.forEach(function (c) {
      put('trc-out-' + c.key + '-verb', c.verb); put('trc-out-' + c.key, c.amount); put('trc-out-' + c.key + '-rate', c.rate);
      var rate = el('trc-out-' + c.key + '-rate'); if (rate) rate.hidden = !c.rate;
    });
    /* the mix card shows only while the mix is open */
    var card = el('trc-card-hybrid'), box = el('trc-cards');
    if (card) card.hidden = !mix;
    if (box) box.classList.toggle('trc-three', mix);
    put('trc-sales-hint', h.sales); put('trc-sub-hint', h.sub); put('trc-hsub-hint', h.hSub); put('trc-fee-hint', h.fee);
    var note = el('trc-example'); if (note) note.hidden = edited;
    /* the message holds the visitor's numbers, so it is handed to the page script and never written into the link */
    if (share) { var url = WA + '?text=' + encodeURIComponent(message(r, pageUrl, mix)); if (root.svShare) root.svShare(share, url); else share.setAttribute('href', url); }
  }
  /* values a browser brought back on reload count as the visitor's own */
  edited = Object.keys(FIELDS).some(function (k) { return Number(el(FIELDS[k]).value) !== DEFAULTS[k]; }) || Object.keys(CHECKS).some(function (k) { return el(CHECKS[k]).checked !== DEFAULTS[k]; });
  form.addEventListener('input', function () { edited = true; update(); });
  form.addEventListener('change', function () { edited = true; update(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  /* opening or closing the mix shows or hides its card. It is not an edit: the example label stays until a number changes. */
  if (mixBox) mixBox.addEventListener('toggle', update);
  update();
})(typeof window !== 'undefined' ? window : this);
