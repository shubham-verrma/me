/* IndiaMART vs your own website: the sales each brings and what an order costs, over 5, 3 and 1 years.
   Plain JS, no libraries, nothing is sent anywhere. The sums live in calc() so the tests in
   _qa/tool-tests.js can run them in Node; the lower half wires the page. */
(function (root) {
  'use strict';

  var DEFAULTS = {
    imCostYear: 40000, imEnquiries: 40,
    webBuild: 60000, webUpkeep: 3000, webEnquiries: 12,
    aov: 50000,
    /* under "Adjust assumptions" */
    webAds: 0, webGrowth: 25, imJunk: 60, imClose: 10, webJunk: 30, webClose: 15, minutes: 15, staffCost: 25000
  };
  var MAX = { imJunk: 100, imClose: 100, webJunk: 100, webClose: 100, webGrowth: 200 };
  var HOURS_A_MONTH = 26 * 8;   /* 26 working days of 8 hours */
  var PERIODS = [5, 3, 1];   /* the order the tables show in */
  var LINES = ['costPerReal', 'orders', 'costPerOrder', 'sales', 'revenuePerRupee'];   /* the lines that can have a winner */

  /* a typed value as a number: blank, text or a negative counts as 0; a percent stops at its limit */
  function num(v, max) {
    var n = parseFloat(String(v == null ? '' : v).replace(/,/g, ''));
    if (!isFinite(n) || n < 0) n = 0;
    if (max != null && n > max) n = max;
    return n;
  }
  /* Indian digit grouping: 100000 -> 1,00,000 */
  function inr(n) {
    var s = String(Math.round(n));
    if (s.length <= 3) return s;
    return s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3);
  }
  /* a cost: whole rupees, or paise when it is under Rs 10 */
  function rupees(v) {
    if (v > 0 && v < 10 && Math.round(v * 100) % 100 !== 0) return 'Rs ' + v.toFixed(2);
    return 'Rs ' + inr(v);
  }
  /* a result figure: from Rs 1 lakh up it shows in lakh and crore (Rs 2.7 lakh, Rs 14 lakh, Rs 1.2 crore), below that as rupees() */
  function money(v) {
    if (Math.round(v) < 100000) return rupees(v);
    var unit = function (x, word) { var t = x < 9.95 ? x.toFixed(1).replace(/\.0$/, '') : inr(x); return 'Rs ' + t + ' ' + word; };
    return Math.round(v / 100000) < 100 ? unit(v / 100000, 'lakh') : unit(v / 10000000, 'crore');
  }
  /* revenue for each rupee spent: two decimals under Rs 100, whole rupees above */
  function perRupee(v) { return v < 100 ? 'Rs ' + v.toFixed(2) : 'Rs ' + inr(v); }
  /* a count such as orders: one decimal under 100, and no ".0" */
  function count(v) {
    if (v >= 100) return inr(v);
    var s = (Math.round(v * 10) / 10).toFixed(1);
    return s.slice(-2) === '.0' ? s.slice(0, -2) : s;
  }

  function clean(input) {
    var o = {};
    Object.keys(DEFAULTS).forEach(function (k) { o[k] = num(input[k], MAX[k]); });
    return o;
  }

  function side(cost, enquiries, junkPct, closePct, aov) {
    var real = enquiries * (100 - junkPct) / 100, orders = real * closePct / 100;
    return {
      cost: cost, enquiries: enquiries, real: real, orders: orders, sales: orders * aov,
      costPerReal: real > 0 ? cost / real : null,
      costPerOrder: orders > 0 ? cost / orders : null,
      revenuePerRupee: cost > 0 ? orders * aov / cost : null
    };
  }

  /* website enquiries a month in a given year: the first year as typed, then growing by the assumption each year */
  function webMonthly(i, year) { return i.webEnquiries * Math.pow(1 + i.webGrowth / 100, year - 1); }

  /* the website build cost counts once in the period; upkeep and ads count every month; the IndiaMART package
     counts every year and its enquiries stay flat; staff time counts for every enquiry on both sides, junk included */
  function period(i, years, perEnquiry) {
    var months = 12 * years, imEnq = i.imEnquiries * months, webEnq = 0, y;
    for (y = 1; y <= years; y++) webEnq += webMonthly(i, y) * 12;
    return {
      years: years,
      im: side(i.imCostYear * years + imEnq * perEnquiry, imEnq, i.imJunk, i.imClose, i.aov),
      web: side(i.webBuild + (i.webUpkeep + i.webAds) * months + webEnq * perEnquiry, webEnq, i.webJunk, i.webClose, i.aov)
    };
  }

  function calc(input) {
    var i = clean(input), hourly = i.staffCost / HOURS_A_MONTH, perEnquiry = i.minutes / 60 * hourly;
    var r = { inputs: i, hourly: hourly, perEnquiry: perEnquiry };
    PERIODS.forEach(function (n) { r['y' + n] = period(i, n, perEnquiry); });
    /* what each side costs to keep going once the website is built: the website by the month in year 2, IndiaMART by the year */
    var webMonth = i.webUpkeep + i.webAds + webMonthly(i, 2) * perEnquiry, imYear = i.imCostYear + i.imEnquiries * 12 * perEnquiry;
    r.run = { webMonth: webMonth, webYear: webMonth * 12, imYear: imYear, win: webMonth * 12 < imYear };
    return r;
  }

  /* what each cell of the result shows */
  function show(c) {
    return {
      cost: money(c.cost),
      costPerReal: c.costPerReal == null ? 'No real enquiries' : money(c.costPerReal),
      orders: count(c.orders),
      costPerOrder: c.costPerOrder == null ? 'No orders' : money(c.costPerOrder),
      sales: money(c.sales),
      revenuePerRupee: c.revenuePerRupee == null ? 'No spend' : perRupee(c.revenuePerRupee)
    };
  }

  /* who wins a line: 'web', 'im' or '' for a tie or nothing to compare. Costs win low; orders, sales and revenue win high.
     Two numbers that show the same on the page are a tie, so a number never turns green over an equal one. */
  function winner(p, line) {
    var a = p.im[line], b = p.web[line], low = line === 'costPerReal' || line === 'costPerOrder';
    if (show(p.im)[line] === show(p.web)[line]) return '';
    if (a == null) return 'web';
    if (b == null) return 'im';
    return (low ? b < a : b > a) ? 'web' : 'im';
  }
  function winners(p) { var o = {}; LINES.forEach(function (l) { o[l] = winner(p, l); }); return o; }

  var KEEP = 'Keep it for volume, and build your website so you are not renting every lead.';
  /* the headline, on the 5 year view, in sales: (website orders minus IndiaMART orders) x average order value.
     It flips honestly when the visitor's numbers make IndiaMART bring more sales. Only `amount` counts up. */
  function headline(r, example) {
    var p = r.y5, win = winner(p, 'sales'), gap = money(Math.abs(p.web.sales - p.im.sales)), eg = example ? 'With these example numbers,' : '';
    if (win === 'web') return { win: win, kicker: eg, pre: 'Over 5 years your own website brings', amount: gap, post: 'more in sales', keep: '' };
    if (win === 'im') return { win: win, kicker: '', pre: (example ? 'With these example numbers' : 'With your numbers') + ' IndiaMART brings', amount: gap, post: 'more in sales over 5 years.', keep: KEEP };
    if (p.im.orders === 0 && p.web.orders === 0) return { win: '', kicker: eg, pre: 'Over 5 years neither side brings an order on these numbers, so there is nothing to compare yet.', amount: '', post: '', keep: '' };
    if (r.inputs.aov === 0) return { win: '', kicker: eg, pre: 'Add your average order value to see the difference in sales.', amount: '', post: '', keep: '' };
    return { win: '', kicker: eg, pre: 'Over 5 years both bring about the same sales:', amount: show(p.web).sales, post: '', keep: '' };
  }
  function headlineText(h) { return [h.kicker, h.pre, h.amount, h.post, h.keep].filter(Boolean).join(' '); }

  /* the line under the headline: what was spent over 5 years, and who brings more orders. `more` is the part that goes green. */
  function spend(r) {
    var p = r.y5, a = p.im.cost, b = p.web.cost, near = Math.abs(a - b) <= 0.1 * Math.max(a, b), win = winner(p, 'orders');
    /* a gap of 10 orders or more is said in whole orders, the way the table shows them */
    var gap = Math.abs(p.web.orders - p.im.orders), n = gap >= 10 ? inr(gap) : count(gap), orders = n + ' more ' + (n === '1' ? 'order' : 'orders');
    var lead = (near ? 'About the same spend: ' : 'Spend over 5 years: ') + money(a) + ' on IndiaMART vs ' + money(b) + ' on your website.';
    if (win === 'web') return { lead: lead, more: orders, tail: ', and every lead is only yours.' };
    if (win === 'im') return { lead: lead + ' IndiaMART brings ' + orders + '.', more: '', tail: '' };
    return { lead: lead, more: '', tail: '' };
  }
  function spendText(x) { return x.lead + (x.more ? ' ' + x.more : '') + x.tail; }

  /* the assumptions the result leans on, said in the result itself */
  function assumes(r) {
    var i = r.inputs;
    return 'Assumes website enquiries grow ' + count(i.webGrowth) + '% a year and website leads close at ' + count(i.webClose) + '% vs ' + count(i.imClose) + '% on shared IndiaMART leads. Change them under Adjust assumptions.';
  }

  /* the running cost line under the tables. It says "only", and turns green, when a year of running the website costs less than a year of IndiaMART. */
  function runLine(r) {
    var x = money(r.run.webMonth), y = money(r.run.imYear);
    return {
      win: r.run.win,
      text: 'From year 2 your website costs ' + (r.run.win ? 'only ' : '') + x + ' a month to run. IndiaMART costs ' + y + ' a year, every year.',
      note: 'That is ' + money(r.run.webYear) + ' a year for the website. Both figures include your team\'s time on enquiries. The website figure leaves out the build cost.'
    };
  }

  /* the numbers in the "What your website gives you" box */
  function gains(r) {
    var i = r.inputs;
    return { yearOnly: count(r.y1.web.enquiries), imMonth: count(i.imEnquiries), list: count(Math.round(r.y3.web.enquiries)) };
  }

  /* the small lines under the inputs */
  function hints(r) {
    var i = r.inputs, m = function (y) { return count(webMonthly(i, y)); };
    return {
      webBuild: rupees(i.webBuild) + ' once. Over 3 years that is ' + rupees(i.webBuild / 3) + ' a year',
      webUpkeep: rupees(i.webUpkeep * 12) + ' a year',
      webAds: i.webAds > 0 ? rupees(i.webAds * 12) + ' a year' : 'Optional. Leave it at 0 if you run no ads',
      webGrowth: 'An assumption, not a promise. ' + m(1) + ' a month in year 1, ' + m(2) + ' in year 2, ' + m(3) + ' in year 3, ' + m(5) + ' in year 5',
      staff: rupees(r.hourly) + ' an hour, at 26 days of 8 hours. That is ' + rupees(r.perEnquiry) + ' of staff time for each enquiry'
    };
  }

  /* the WhatsApp message: the inputs, the result and the page it came from */
  function message(r, url) {
    var i = r.inputs, out = [], row = function (p) {
      var a = show(p.im), b = show(p.web);
      return ['Over ' + p.years + (p.years === 1 ? ' year' : ' years'),
        'Total cost: IndiaMART ' + a.cost + ', website ' + b.cost + '.',
        'Cost per real enquiry: IndiaMART ' + a.costPerReal + ', website ' + b.costPerReal + '.',
        'Orders: IndiaMART ' + a.orders + ', website ' + b.orders + '.',
        'Cost per order: IndiaMART ' + a.costPerOrder + ', website ' + b.costPerOrder + '.',
        'Sales: IndiaMART ' + a.sales + ', website ' + b.sales + '.',
        'Revenue per rupee spent: IndiaMART ' + a.revenuePerRupee + ', website ' + b.revenuePerRupee + '.', ''];
    };
    PERIODS.forEach(function (n) { out = out.concat(row(r['y' + n])); });
    return ['Hi Shubham. Here are my numbers from the IndiaMART vs own website calculator.', '',
      'IndiaMART: ' + rupees(i.imCostYear) + ' a year, ' + count(i.imEnquiries) + ' enquiries a month.',
      'Own website: ' + rupees(i.webBuild) + ' to build, ' + rupees(i.webUpkeep) + ' a month for upkeep and basic SEO, ' + rupees(i.webAds) + ' a month on ads, ' + count(i.webEnquiries) + ' enquiries a month in year 1.',
      'Average order value: ' + rupees(i.aov) + '.',
      'Assumptions: website enquiries grow ' + count(i.webGrowth) + '% a year, junk ' + count(i.imJunk) + '% on IndiaMART and ' + count(i.webJunk) + '% on the website, close rate ' + count(i.imClose) + '% and ' + count(i.webClose) + '%, ' + count(i.minutes) + ' minutes an enquiry, staff cost ' + rupees(i.staffCost) + ' a month.', '']
      .concat([headlineText(headline(r, false)), spendText(spend(r)), ''], out, [runLine(r).text, '', 'Source: ' + url]).join('\n');
  }

  var api = { DEFAULTS: DEFAULTS, PERIODS: PERIODS, LINES: LINES, calc: calc, show: show, winners: winners, headline: headline, headlineText: headlineText, spend: spend, spendText: spendText, assumes: assumes, runLine: runLine, gains: gains, hints: hints, message: message, inr: inr, rupees: rupees, money: money, perRupee: perRupee, count: count };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svIndiamartVsWebsite = api;

  /* ── the page ── */
  var form = document.getElementById('imw-form');
  if (!form) return;
  var FIELDS = { imCostYear: 'imw-im-cost', imEnquiries: 'imw-im-enq', webBuild: 'imw-web-build', webUpkeep: 'imw-web-upkeep', webEnquiries: 'imw-web-enq', aov: 'imw-aov', webAds: 'imw-web-ads', webGrowth: 'imw-web-growth', imJunk: 'imw-im-junk', imClose: 'imw-im-close', webJunk: 'imw-web-junk', webClose: 'imw-web-close', minutes: 'imw-minutes', staffCost: 'imw-staff' };
  var KEY = { cost: 'cost', real: 'costPerReal', orders: 'orders', order: 'costPerOrder', sales: 'sales', rev: 'revenuePerRupee' };
  var canonical = document.querySelector('link[rel="canonical"]');
  var pageUrl = canonical ? canonical.href : location.origin + location.pathname;
  var share = document.getElementById('imw-share');
  var WA = share ? share.getAttribute('href').split('?')[0] : '';
  var example = document.getElementById('imw-example');
  var edited = false;

  /* writing over a number that is still counting up ends the count cleanly */
  function put(id, text) {
    var el = document.getElementById(id);
    if (!el) return null;
    if (el.textContent !== text) { el.classList.remove('cu-on'); el.textContent = text; }
    return el;
  }
  /* green only ever goes on a website number that wins its line */
  function cell(id, text, win) { var el = put(id, text); if (el) el.classList.toggle('calc-win', !!win); return el; }
  function hide(id, off) { var el = document.getElementById(id); if (el) el.hidden = !!off; }

  function update() {
    var input = {};
    Object.keys(FIELDS).forEach(function (k) { input[k] = document.getElementById(FIELDS[k]).value; });
    var r = calc(input), h = hints(r), g = gains(r), run = runLine(r);
    PERIODS.forEach(function (n) {
      var y = 'y' + n, p = r[y], a = show(p.im), b = show(p.web), w = winners(p);
      Object.keys(KEY).forEach(function (k) {
        put('imw-' + y + '-im-' + k, a[KEY[k]]);
        cell('imw-' + y + '-web-' + k, b[KEY[k]], w[KEY[k]] === 'web');
      });
    });
    var hl = headline(r, !edited), sp = spend(r);
    put('imw-kicker', hl.kicker); hide('imw-kicker', !hl.kicker);
    put('imw-head-pre', hl.pre); put('imw-head-n', hl.amount); hide('imw-head-n', !hl.amount); put('imw-head-post', hl.post);
    document.getElementById('imw-headline').classList.toggle('calc-win', hl.win === 'web');
    put('imw-keep', hl.keep); hide('imw-keep', !hl.keep);
    put('imw-spend-lead', sp.lead); put('imw-spend-more', sp.more); put('imw-spend-tail', sp.tail);
    put('imw-assumes', assumes(r));
    put('imw-cpo-im', show(r.y5.im).costPerOrder);
    cell('imw-cpo-web', show(r.y5.web).costPerOrder, winners(r.y5).costPerOrder === 'web');
    cell('imw-run', run.text, run.win); put('imw-run-note', run.note);
    put('imw-gain-year', g.yearOnly); put('imw-gain-im', g.imMonth); put('imw-gain-list', g.list);
    put('imw-web-build-hint', h.webBuild); put('imw-web-upkeep-hint', h.webUpkeep); put('imw-web-ads-hint', h.webAds); put('imw-web-growth-hint', h.webGrowth); put('imw-staff-hint', h.staff);
    if (example) example.hidden = edited;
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
