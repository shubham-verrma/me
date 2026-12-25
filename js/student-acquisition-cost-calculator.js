/* What a new student costs a tutoring or coaching business, and how soon they earn it back.
   Plain JS, no libraries, nothing is sent anywhere. calc() holds the sums so _qa/tool-tests.js can run them in Node.
   The currency only changes the symbol and the commas. No exchange rate is used. */
(function (root) {
  'use strict';
  var CUR = { INR: ['Rs ', 'Indian rupee (Rs)'], AUD: ['A$', 'Australian dollar (A$)'], GBP: ['£', 'British pound (£)'], AED: ['AED ', 'UAE dirham (AED)'], USD: ['$', 'US dollar ($)'] };
  var DEFAULTS = { currency: 'INR', spend: 60000, enquiries: 40, trials: 16, marketing: 10, referrals: 5, fee: 16000, terms: 3, keepPct: 50 };
  var NONE = 'Cannot say';

  function num(v, max) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); if (!isFinite(n) || n < 0) n = 0; if (max != null && n > max) n = max; return n; }
  function round(v) { return v < 10 ? Math.round(v * 100) / 100 : v < 100 ? Math.round(v * 10) / 10 : Math.round(v); }
  function grouped(v, cur) {
    var p = String(round(v)).split('.'), s = p[0];
    if (s.length > 3) s = cur === 'INR' ? s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3) : s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return s + (p[1] ? '.' + p[1] : '');
  }
  function money(v, cur) { return v == null ? NONE : CUR[cur][0] + grouped(v, cur); }
  function terms(v) { if (v == null) return NONE; var r = round(v); return r === 0 ? 'Straight away' : r < 1 ? r + ' of a term' : r + (r === 1 ? ' term' : ' terms'); }

  function calc(x) {
    var i = { currency: CUR[x.currency] ? x.currency : 'INR', spend: num(x.spend), enquiries: num(x.enquiries), trials: num(x.trials), marketing: num(x.marketing), referrals: num(x.referrals), fee: num(x.fee), terms: num(x.terms), keepPct: num(x.keepPct, 100) };
    var all = i.marketing + i.referrals, perTerm = i.fee * i.keepPct / 100;
    var steps = [
      { key: 'trial', from: 'enquiry', to: 'trial', start: i.enquiries, went: i.trials },
      { key: 'join', from: 'trial', to: 'joining', start: i.trials, went: i.marketing }
    ];
    steps.forEach(function (s) { s.share = s.start > 0 ? s.went / s.start : null; s.lost = Math.max(0, s.start - s.went); });
    /* the biggest drop is the step where the smallest share goes on. A step with more people after it than before is not a drop. */
    var worst = null; steps.forEach(function (s) { if (s.share != null && s.share < 1 && (!worst || s.share < worst.share - 1e-9)) worst = s; });
    /* both steps lose the same share: neither is the biggest */
    var tie = !!worst && steps.every(function (s) { return s.share != null && Math.abs(s.share - worst.share) < 1e-9; });
    var per = i.marketing > 0 ? i.spend / i.marketing : null;
    return { inputs: i, perEnquiry: i.enquiries > 0 ? i.spend / i.enquiries : null, perStudent: per, perAll: all > 0 ? i.spend / all : null,
      profit: perTerm * i.terms, perTerm: perTerm, payback: per == null ? null : per === 0 ? 0 : perTerm > 0 ? per / perTerm : null, steps: steps, worst: worst, tie: tie };
  }
  function share(s) { return s.share == null ? NONE : s.share > 1 ? 'More than all' : Math.round(s.share * 100) + '%'; }
  function show(r) {
    var c = r.inputs.currency;
    return { perEnquiry: money(r.perEnquiry, c), perStudent: money(r.perStudent, c), perAll: money(r.perAll, c), profit: money(r.profit, c), payback: terms(r.payback),
      trial: share(r.steps[0]), join: share(r.steps[1]), drop: r.worst && !r.tie ? r.worst.key : '' };
  }
  function verdict(r, example) {
    var s = show(r), i = r.inputs, t;
    if (r.perStudent == null) t = i.spend > 0 ? 'Marketing has not brought a new student yet, so there is no cost per student. Look at the funnel below first.' : 'Put in what you spent and how many students joined to see your cost per student.';
    else if (r.profit === 0) t = 'A student from marketing costs you ' + s.perStudent + ', and on these numbers nothing is left from the fee to earn it back.';
    else if (r.perStudent > r.profit) t = 'A student from marketing costs you ' + s.perStudent + ' and leaves ' + s.profit + ' over their stay. You lose money on each one.';
    else t = 'A student from marketing costs you ' + s.perStudent + ' and leaves ' + s.profit + ' over their stay. ' + (r.payback === 0 ? 'You spent nothing to get them.' : 'You earn the cost back in ' + s.payback + '.');
    if (r.tie) t += ' Both steps lose the same share: ' + Math.round(100 - r.worst.share * 100) + '% stop at each.';
    else if (r.worst && r.inputs.enquiries > 0) t += ' The biggest drop is between ' + r.worst.from + ' and ' + r.worst.to + ', where ' + Math.round(100 - r.worst.share * 100) + '% stop.';
    return example ? 'With these example numbers, ' + t.charAt(0).toLowerCase() + t.slice(1) : t;
  }
  function message(r, url) {
    var i = r.inputs, s = show(r), c = i.currency;
    return ['Hi Shubham. Here are my numbers from the student acquisition cost calculator.', '',
      'Spent this term: ' + money(i.spend, c) + '.', 'Enquiries: ' + grouped(i.enquiries, c) + '. Trials: ' + grouped(i.trials, c) + '.',
      'New students from marketing: ' + grouped(i.marketing, c) + '. From referrals: ' + grouped(i.referrals, c) + '.',
      'Fee per term: ' + money(i.fee, c) + '. Terms a student stays: ' + round(i.terms) + '. Left after teaching costs: ' + round(i.keepPct) + '%.', '',
      'Result', 'Cost per enquiry: ' + s.perEnquiry + '.', 'Cost per student from marketing: ' + s.perStudent + '.', 'Cost across all new students: ' + s.perAll + '.',
      'Left from one student over their stay: ' + s.profit + '.', 'Time to earn the cost back: ' + s.payback.toLowerCase() + '.', '', 'Source: ' + url].join('\n');
  }

  var api = { CUR: CUR, DEFAULTS: DEFAULTS, calc: calc, show: show, verdict: verdict, message: message };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svStudentCost = api;

  var form = document.getElementById('sac-form');
  if (!form) return;
  var FIELDS = { currency: 'sac-currency', spend: 'sac-spend', enquiries: 'sac-enq', trials: 'sac-trials', marketing: 'sac-marketing', referrals: 'sac-referrals', fee: 'sac-fee', terms: 'sac-terms', keepPct: 'sac-keep' };
  var canonical = document.querySelector('link[rel="canonical"]'), pageUrl = canonical ? canonical.href : location.origin + location.pathname;
  var shareBtn = document.getElementById('sac-share'), WA = shareBtn ? shareBtn.getAttribute('href').split('?')[0] : '';
  var edited = false;
  function put(id, text) { var el = document.getElementById(id); if (!el || el.textContent === text) return; el.classList.remove('cu-on'); el.textContent = text; }
  /* the two amounts sit side by side, so the longer one sets the size of both */
  function heads(a, b) {
    var long = Math.max(a === NONE ? 0 : a.length, b === NONE ? 0 : b.length);
    [['sac-out-student', a], ['sac-out-profit', b]].forEach(function (x) {
      put(x[0], x[1]); var c = document.getElementById(x[0]).classList, w = x[1] === NONE;
      c.toggle('calc-words', w); c.toggle('calc-len-m', !w && long >= 9 && long <= 11); c.toggle('calc-len-l', !w && long >= 12);
    });
  }
  function read() { var o = {}; Object.keys(FIELDS).forEach(function (k) { o[k] = document.getElementById(FIELDS[k]).value; }); return o; }
  function update() {
    var r = calc(read()), s = show(r);
    heads(s.perStudent, s.profit);
    put('sac-out-enquiry', s.perEnquiry); put('sac-out-all', s.perAll); put('sac-out-payback', s.payback);
    ['trial', 'join'].forEach(function (k) { put('sac-out-' + k, s[k]); document.getElementById('sac-out-' + k).classList.toggle('calc-top', s.drop === k); });
    put('sac-verdict', verdict(r, !edited));
    document.getElementById('sac-example').hidden = edited;
    /* the message holds the visitor's numbers, so it is handed to the page script and never written into the link */
    if (shareBtn) { var url = WA + '?text=' + encodeURIComponent(message(r, pageUrl)); if (window.svShare) window.svShare(shareBtn, url); else shareBtn.setAttribute('href', url); }
  }
  edited = Object.keys(FIELDS).some(function (k) { return String(document.getElementById(FIELDS[k]).value) !== String(DEFAULTS[k]); });
  form.addEventListener('input', function () { edited = true; update(); });
  form.addEventListener('change', function () { edited = true; update(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  update();
})(typeof window !== 'undefined' ? window : this);
