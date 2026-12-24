/* How many providers a two sided app needs online, and signed up, to serve one area at its busiest hour.
   Plain JS, no libraries, nothing is sent anywhere. calc() holds the sums so _qa/tool-tests.js can run them in Node. */
(function (root) {
  'use strict';
  var DEFAULTS = { requests: 200, busyPct: 15, jobs: 2, acceptPct: 75, onlinePct: 25 };

  function num(v, max) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); if (!isFinite(n) || n < 0) n = 0; if (max != null && n > max) n = max; return n; }
  function grouped(n) { var s = String(Math.round(n)); if (s.length <= 3) return s; return s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3); }
  function count(v) { if (v >= 100) return grouped(v); return String(v < 10 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10); }
  /* round up, without 20.000000001 turning into 21 */
  function up(v) { return Math.ceil(v - 1e-9); }

  function need(i) {
    var busy = i.requests * i.busyPct / 100, each = i.jobs * i.acceptPct / 100;
    if (busy === 0) return { busy: 0, each: each, online: 0, signed: 0, raw: 0, stuck: '' };
    if (each === 0) return { busy: busy, each: 0, online: null, signed: null, raw: Infinity, stuck: i.jobs === 0 ? 'jobs' : 'accept' };
    var online = up(busy / each);
    if (i.onlinePct === 0) return { busy: busy, each: each, online: online, signed: null, raw: Infinity, stuck: 'online' };
    return { busy: busy, each: each, online: online, signed: up(online / (i.onlinePct / 100)), raw: busy / each / (i.onlinePct / 100), stuck: '' };
  }
  /* what happens if one guess turns out worse than typed: 10% more requests, 10 points on a percentage, half a job an hour */
  function worse(i) {
    function points(v) { return Math.min(10, v / 2); }
    var L = [
      { key: 'requests', name: 'Requests a day', from: count(i.requests), v: i.requests * 1.1, unit: '' },
      { key: 'busyPct', name: 'Share of requests in the busiest hour', from: count(i.busyPct) + '%', v: Math.min(100, i.busyPct + 10), unit: '%' },
      { key: 'jobs', name: 'Jobs one provider finishes in an hour', from: count(i.jobs), v: i.jobs - Math.min(0.5, i.jobs / 2), unit: '' },
      { key: 'acceptPct', name: 'Share of offered jobs accepted', from: count(i.acceptPct) + '%', v: i.acceptPct - points(i.acceptPct), unit: '%' },
      { key: 'onlinePct', name: 'Share of signed up providers online', from: count(i.onlinePct) + '%', v: i.onlinePct - points(i.onlinePct), unit: '%' }
    ];
    return L.map(function (x) { var j = {}; Object.keys(i).forEach(function (k) { j[k] = i[k]; }); j[x.key] = x.v; var n = need(j); return { key: x.key, name: x.name, from: x.from, to: count(x.v) + x.unit, signed: n.signed, raw: n.raw }; });
  }
  function calc(input) {
    var i = { requests: num(input.requests), busyPct: num(input.busyPct, 100), jobs: num(input.jobs), acceptPct: num(input.acceptPct, 100), onlinePct: num(input.onlinePct, 100) };
    var n = need(i), list = n.stuck || n.busy === 0 ? [] : worse(i), top = null;
    list.forEach(function (x) { if (!top || x.raw > top.raw + 1e-9) top = x; });
    return { inputs: i, busy: n.busy, each: n.each, online: n.online, signed: n.signed, stuck: n.stuck, worse: list, top: top };
  }
  var NONE = 'Cannot say';
  function show(r) {
    var w = {}; ['requests', 'busyPct', 'jobs', 'acceptPct', 'onlinePct'].forEach(function (k, n) { var x = r.worse[n]; w[k] = x ? { change: x.from + ' becomes ' + x.to, signed: grouped(x.signed) } : { change: 'No change to show', signed: '0' }; if (!x && r.stuck) w[k].signed = NONE; });
    return { busy: count(r.busy), each: count(r.each), online: r.online == null ? NONE : grouped(r.online), signed: r.signed == null ? NONE : grouped(r.signed), worse: w };
  }
  function verdict(r, example) {
    var s = show(r), t;
    if (r.stuck === 'jobs') t = 'If a provider finishes no jobs in an hour, no number of providers is enough. Put in a number above 0.';
    else if (r.stuck === 'accept') t = 'If providers accept none of the jobs they are offered, no number of providers is enough. Fix that first.';
    else if (r.stuck === 'online') t = 'You need ' + s.online + ' online in the busiest hour. If none of the signed up providers are online then, no number of sign ups is enough.';
    else if (r.busy === 0) t = 'There are no requests in the busiest hour on these numbers, so there is nothing to staff yet.';
    else t = 'Plan for ' + s.signed + ' signed up in this area, so that ' + s.online + ' are online in the busiest hour. The guess to check first is "' + r.top.name.toLowerCase() + '": if ' + r.top.from + ' turns out to be ' + r.top.to + ', you need ' + grouped(r.top.signed) + '.';
    return example ? 'With these example numbers, ' + t.charAt(0).toLowerCase() + t.slice(1) : t;
  }
  function message(r, url) {
    var i = r.inputs, s = show(r);
    return ['Hi Shubham. Here are my numbers from the city launch planner.', '',
      'Requests a day in the area: ' + count(i.requests) + '.',
      'Share in the busiest hour: ' + count(i.busyPct) + '%.',
      'Jobs one provider finishes in an hour: ' + count(i.jobs) + '.',
      'Offered jobs accepted: ' + count(i.acceptPct) + '%.',
      'Signed up providers online then: ' + count(i.onlinePct) + '%.', '',
      'Result (a planning estimate)',
      'Requests in the busiest hour: ' + s.busy + '.',
      'Providers online: ' + s.online + '. Providers signed up: ' + s.signed + '.', '',
      'Source: ' + url].join('\n');
  }

  var api = { DEFAULTS: DEFAULTS, calc: calc, show: show, verdict: verdict, message: message };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svCityLaunch = api;

  var form = document.getElementById('clp-form');
  if (!form) return;
  var FIELDS = { requests: 'clp-requests', busyPct: 'clp-busy', jobs: 'clp-jobs', acceptPct: 'clp-accept', onlinePct: 'clp-online' };
  var canonical = document.querySelector('link[rel="canonical"]'), pageUrl = canonical ? canonical.href : location.origin + location.pathname;
  var share = document.getElementById('clp-share'), WA = share ? share.getAttribute('href').split('?')[0] : '';
  var edited = false;
  function put(id, text) { var el = document.getElementById(id); if (!el || el.textContent === text) return; el.classList.remove('cu-on'); el.textContent = text; }
  function head(id, text) { put(id, text); var el = document.getElementById(id); el.classList.toggle('calc-words', text === NONE); el.classList.toggle('calc-len-m', text !== NONE && text.length >= 9 && text.length <= 11); el.classList.toggle('calc-len-l', text.length >= 12); }
  function read() { var o = {}; Object.keys(FIELDS).forEach(function (k) { o[k] = document.getElementById(FIELDS[k]).value; }); return o; }
  function update() {
    var r = calc(read()), s = show(r);
    head('clp-out-online', s.online); head('clp-out-signed', s.signed);
    put('clp-out-busy', s.busy); put('clp-out-each', s.each);
    Object.keys(FIELDS).forEach(function (k) { put('clp-w-' + k + '-c', s.worse[k].change); put('clp-w-' + k, s.worse[k].signed); document.getElementById('clp-w-' + k).classList.toggle('calc-top', !!r.top && r.top.key === k); });
    put('clp-verdict', verdict(r, !edited));
    var note = document.getElementById('clp-example'); if (note) note.hidden = edited;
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
