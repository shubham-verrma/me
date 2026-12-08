/* AI readiness scorecard for SME owners: 15 lines to tick, a score out of 100, a band and three first uses.
   Plain JS, no libraries, nothing is stored or sent. score() holds the logic so _qa/tool-tests.js can run it in Node. */
(function (root) {
  'use strict';
  var AREAS = ['Data', 'Processes', 'People', 'Tools', 'Budget'];
  var BANDS = [
    { key: 'basics', name: 'Fix the basics first', from: 0, uses: [
      'Put every enquiry into one list, from every source. A sheet is fine.',
      'Fix one format for your quotations, so there is something to work from.',
      'Let one person try an AI assistant on one real task, such as drafting a reply to an enquiry. Check every draft yourself.'] },
    { key: 'one-task', name: 'Start with one task', from: 40, uses: [
      'Quotations: draft each new one from your own past quotations, and have a person check it.',
      'Follow ups: draft the follow up messages for open enquiries in your lead register.',
      'Reports: turn the weekly sales sheet into a one page summary for the owner.'] },
    { key: 'ready', name: 'Ready to start now', from: 70, uses: [
      'Pick one task, run it with AI for four weeks, count the hours saved, then roll it out to the team.',
      'Send follow ups on WhatsApp and email on a set cadence, with a person calling after.',
      'Check every month what is still in use, and fix what was dropped.'] }
  ];
  function score(ticks) {
    var t = [], i, yes = 0, areas = [0, 0, 0, 0, 0];
    for (i = 0; i < 15; i++) { t[i] = !!(ticks && ticks[i]); if (t[i]) { yes++; areas[Math.floor(i / 3)]++; } }
    var s = Math.round(yes / 15 * 100), band = BANDS[0];
    for (i = 0; i < BANDS.length; i++) if (s >= BANDS[i].from) band = BANDS[i];
    /* one rule on top of the score: without a person with time (line 8) and an owner who checks the work (line 9),
       the result cannot go above the middle band, whatever the score */
    var capped = band === BANDS[2] && !(t[7] && t[8]);
    if (capped) band = BANDS[1];
    return { ticks: t, yes: yes, score: s, band: band, capped: capped, areas: areas };
  }
  var CAP = 'Your score is high, but without an owner and a person with time, start small.';
  function line(r) {
    if (r.yes === 0) return 'Tick each line that is true for your business. Your band and your first three uses will show here.';
    return 'You ticked ' + r.yes + ' of 15. Your band is "' + r.band.name + '".';
  }
  function message(r, url) {
    var ticked = []; r.ticks.forEach(function (v, i) { if (v) ticked.push(i + 1); });
    return ['Hi Shubham. Here is my AI readiness score from your scorecard.', '',
      'Score: ' + r.score + ' out of 100. Band: ' + r.band.name + '.' + (r.capped ? ' ' + CAP : ''),
      AREAS.map(function (a, i) { return a + ' ' + r.areas[i] + ' of 3'; }).join(', ') + '.',
      'Lines ticked: ' + (ticked.length ? ticked.join(', ') : 'none') + '.', '',
      'First three uses suggested:', '1. ' + r.band.uses[0], '2. ' + r.band.uses[1], '3. ' + r.band.uses[2], '',
      'Source: ' + url].join('\n');
  }
  var api = { AREAS: AREAS, BANDS: BANDS, CAP: CAP, score: score, line: line, message: message };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svAiReadiness = api;

  var form = document.getElementById('air-form');
  if (!form) return;
  var boxes = Array.prototype.slice.call(form.querySelectorAll('input[type="checkbox"]'));
  var canonical = document.querySelector('link[rel="canonical"]'), pageUrl = canonical ? canonical.href : location.origin + location.pathname;
  var share = document.getElementById('air-share'), WA = share ? share.getAttribute('href').split('?')[0] : '';
  function put(id, text) { var el = document.getElementById(id); if (!el || el.textContent === text) return; el.classList.remove('cu-on'); el.textContent = text; }
  function update() {
    var r = score(boxes.map(function (b) { return b.checked; }));
    var out = document.getElementById('air-out-score'), was = out.classList.contains('cu-on') ? null : out.textContent;
    put('air-out-score', String(r.score));
    /* the one effect on this page: the score counts up when it changes (portfolio.js leaves svCountUp unset under reduced motion) */
    if (was !== String(r.score) && r.score > 0 && started && window.svCountUp) window.svCountUp(out);
    put('air-out-band', r.yes ? r.band.name : 'Nothing ticked yet'); put('air-line', line(r));
    var cap = document.getElementById('air-cap'); if (cap) cap.hidden = !r.capped;
    AREAS.forEach(function (a, i) { put('air-area-' + i, r.areas[i] + ' of 3'); });
    var uses = document.getElementById('air-uses');
    uses.hidden = r.yes === 0;
    r.band.uses.forEach(function (u, i) { put('air-use-' + i, u); });
    /* the message holds the visitor's numbers, so it is handed to the page script and never written into the link */
    if (share) { var url = WA + '?text=' + encodeURIComponent(message(r, pageUrl)); if (window.svShare) window.svShare(share, url); else share.setAttribute('href', url); }
  }
  var started = false;
  form.addEventListener('change', update);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  update();
  started = true;
})(typeof window !== 'undefined' ? window : this);
