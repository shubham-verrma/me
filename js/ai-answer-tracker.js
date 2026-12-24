/* AI answer tracker: writes 12 questions a buyer would ask an AI assistant, and counts who named the business.
   It does not ask the assistants anything. Everything typed or ticked stays in this browser (localStorage) until it is cleared.
   The top half has no DOM, so _qa/tool-tests.js and scripts/tools.mjs can run it in Node. */
(function (root) {
  'use strict';
  var KEY = 'sv_ai_tracker', ROWS = 12;
  var ASSISTANTS = ['ChatGPT', 'Perplexity', 'Gemini', 'Google AI'];
  var STATES = ['Not tested', 'Named', 'Not named'];
  var TYPES = [['manufacturers', 'Manufacturer'], ['suppliers', 'Supplier or trader'], ['companies', 'Service company'], ['agencies', 'Agency'], ['consultants', 'Consultant'], ['shops', 'Shop'], ['clinics', 'Clinic'], ['institutes', 'School or coaching institute'], ['apps', 'App or software']];
  var EXAMPLE = { name: '', type: 'manufacturers', sell: 'ready mix concrete', city: 'Gurugram', buyers: 'builders' };
  var BLANK = { sell: 'this product', city: 'my city', buyers: 'buyers like me' };

  function tidy(v) { return String(v == null ? '' : v).replace(/[\u0000-\u001f"\u201c\u201d]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.,]+|[\s.,?!]+$/g, '').slice(0, 60).trim(); }
  /* a question must never carry the business name, or the assistant is being told the answer */
  function without(v, name) {
    if (name.length < 3) return v;
    var at = v.toLowerCase().indexOf(name.toLowerCase());
    while (at > -1) { v = v.slice(0, at) + ' ' + v.slice(at + name.length); at = v.toLowerCase().indexOf(name.toLowerCase()); }
    return tidy(v);
  }
  function lower(v) { return /^[A-Z][a-z]/.test(v) ? v.charAt(0).toLowerCase() + v.slice(1) : v; }
  function started(i) { return !!(tidy(i.sell) || tidy(i.city) || tidy(i.buyers)); }
  function words(i) {
    var name = tidy(i.name), type = TYPES.some(function (t) { return t[0] === i.type; }) ? i.type : EXAMPLE.type, from = started(i) ? BLANK : EXAMPLE;
    if (!started(i)) type = EXAMPLE.type;
    return { type: type, sell: lower(without(tidy(i.sell), name)) || from.sell, city: without(tidy(i.city), name) || from.city, buyers: lower(without(tidy(i.buyers), name)) || from.buyers };
  }
  function questions(i) {
    var w = words(i), s = w.sell + ' ' + w.type, c = w.city, b = w.buyers;
    return [
      'Which are the best ' + s + ' in ' + c + '?',
      'Can you suggest three reliable ' + s + ' near ' + c + '?',
      'Who should ' + b + ' in ' + c + ' contact for ' + w.sell + '?',
      'I need ' + w.sell + ' in ' + c + '. Who should I call first?',
      'Which ' + s + ' in ' + c + ' have good reviews?',
      'Which ' + s + ' work mainly with ' + b + '?',
      'Compare the top ' + s + ' in ' + c + ' for ' + b + '.',
      'Which ' + s + ' in ' + c + ' are good for someone buying for the first time?',
      'Which ' + s + ' in ' + c + ' reply fast to a new enquiry?',
      'Which lesser known ' + s + ' in ' + c + ' are worth a look?',
      'I am not happy with where I get ' + w.sell + ' in ' + c + '. Who else should I try?',
      'Make a short list of ' + s + ' in ' + c + ', with a reason for each.'
    ];
  }
  /* cells: 48 numbers, row by row. 0 not tested, 1 named, 2 not named */
  function cellsOf(v) { var out = []; for (var n = 0; n < ROWS * ASSISTANTS.length; n++) { var x = Number((v || [])[n]); out.push(x === 1 || x === 2 ? x : 0); } return out; }
  function pct(named, tested) { return tested ? Math.round(named / tested * 100) + '%' : null; }
  function tally(v) {
    var cells = cellsOf(v), by = ASSISTANTS.map(function (a) { return { name: a, named: 0, tested: 0 }; }), named = 0, tested = 0, gaps = [];
    for (var q = 0; q < ROWS; q++) {
      var t = 0, y = 0;
      for (var a = 0; a < ASSISTANTS.length; a++) { var x = cells[q * ASSISTANTS.length + a]; if (!x) continue; t++; by[a].tested++; if (x === 1) { y++; by[a].named++; } }
      tested += t; named += y; if (t && !y) gaps.push(q + 1);
    }
    by.forEach(function (x) { x.share = pct(x.named, x.tested) || 'Not tested'; });
    return { named: named, tested: tested, share: pct(named, tested) || 'Test at least one', by: by, gaps: gaps };
  }
  function listed(a) { return a.length < 2 ? String(a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function verdict(r) {
    if (!r.tested) return 'Ask one of the questions in a fresh chat, then tap the box under it to say if you were named.';
    var t = r.named === 0 ? (r.tested === 1 ? 'The one answer you tested did not name you.' : 'None of the ' + r.tested + ' answers you tested named you.')
      : r.named === r.tested ? (r.tested === 1 ? 'The one answer you tested named you.' : 'All ' + r.tested + ' answers you tested named you.')
      : 'You were named in ' + r.named + ' of the ' + r.tested + ' answers you tested.';
    if (r.tested < 12) t += ' That is a small check, so test more before you decide anything.';
    return t;
  }
  function gapLine(r) { return r.gaps.length ? 'No assistant named you for question ' + listed(r.gaps) + '. Start there.' : ''; }
  function others(v) { return String(v == null ? '' : v).split(/[\n,]+/).map(tidy).filter(Boolean).slice(0, 30); }
  function report(i, cells, who, day) {
    var r = tally(cells), name = tidy(i.name), o = others(who), out = ['AI answer check' + (name ? ' for ' + name : '') + (day ? ', ' + day : '') + '.', '', 'Overall: ' + (r.tested ? 'named in ' + r.named + ' of ' + plural(r.tested, 'answer', 'answers') + ' tested (' + r.share + ').' : 'nothing tested yet.')];
    r.by.forEach(function (x) { out.push(x.name + ': ' + (x.tested ? 'named in ' + x.named + ' of ' + x.tested + ' (' + x.share + ').' : 'not tested.')); });
    if (o.length) out.push('', 'Named instead of us: ' + o.join(', ') + '.');
    return out;
  }
  function message(i, cells, who, url) { return ['Hi Shubham. Here is my result from the AI answer tracker.', ''].concat(report(i, cells, who, ''), ['', 'Source: ' + url]).join('\n'); }
  function full(i, cells, who, day, url) {
    var c = cellsOf(cells), q = questions(i), out = report(i, cells, who, day); out.push('', 'Questions');
    q.forEach(function (text, n) { var row = c.slice(n * ASSISTANTS.length, (n + 1) * ASSISTANTS.length); out.push((n + 1) + '. ' + text, '   ' + ASSISTANTS.map(function (a, k) { return a + ': ' + STATES[row[k]].toLowerCase(); }).join(', ') + '.'); });
    out.push('', 'Made with ' + url); return out.join('\n');
  }

  var api = { KEY: KEY, ROWS: ROWS, ASSISTANTS: ASSISTANTS, STATES: STATES, TYPES: TYPES, EXAMPLE: EXAMPLE, questions: questions, tally: tally, verdict: verdict, gapLine: gapLine, others: others, message: message, full: full, cellsOf: cellsOf };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svAiTracker = api;

  /* ═══════════════ The page ═══════════════ */
  var form = document.getElementById('aat-form');
  if (!form) return;
  var el = function (id) { return document.getElementById(id); };
  var FIELDS = { name: 'aat-name', type: 'aat-type', sell: 'aat-sell', city: 'aat-city', buyers: 'aat-buyers' };
  var canonical = document.querySelector('link[rel="canonical"]'), pageUrl = canonical ? canonical.href : location.origin + location.pathname;
  var share = el('aat-share'), WA = share ? share.getAttribute('href').split('?')[0] : '', who = el('aat-others'), note = el('aat-note');
  var cells = cellsOf([]), buttons = Array.prototype.slice.call(form.querySelectorAll('.aat-cell'));
  function read() { var o = {}; Object.keys(FIELDS).forEach(function (k) { o[k] = el(FIELDS[k]).value; }); return o; }
  function put(id, text) { var e = el(id); if (e && e.textContent !== text) e.textContent = text; }
  function say(t) { note.textContent = ''; setTimeout(function () { note.textContent = t; }, 40); }
  function today() { try { return new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } }
  function save() {
    try { var i = read(); if (!Object.keys(i).some(function (k) { return k !== 'type' && i[k]; }) && !who.value && !cells.some(Boolean)) { localStorage.removeItem(KEY); return; } localStorage.setItem(KEY, JSON.stringify({ v: 1, inputs: i, cells: cells.join(''), others: who.value })); } catch (e) { /* storage is blocked: the tool still works, it just does not remember */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!s || s.v !== 1) return false;
      Object.keys(FIELDS).forEach(function (k) { var v = s.inputs && s.inputs[k]; if (typeof v === 'string' && (k !== 'type' || TYPES.some(function (t) { return t[0] === v; }))) el(FIELDS[k]).value = v; });
      cells = cellsOf(String(s.cells || '').split('')); who.value = typeof s.others === 'string' ? s.others.slice(0, 1000) : ''; return true;
    } catch (e) { return false; }
  }
  function draw() {
    var i = read(), q = questions(i), r = tally(cells), name = tidy(i.name);
    q.forEach(function (t, n) { put('aat-q-' + (n + 1), t); });
    buttons.forEach(function (b, n) {
      var x = String(cells[n]); if (b.getAttribute('data-state') === x) return;      /* rewriting text under a finger makes Safari drop the tap */
      b.setAttribute('data-state', x); b.querySelector('.aat-cell-s').textContent = STATES[cells[n]];
    });
    put('aat-out-share', r.share); el('aat-out-share').classList.toggle('calc-words', !r.tested);
    put('aat-verdict', verdict(r)); put('aat-gaps', gapLine(r)); el('aat-gaps').hidden = !r.gaps.length;
    r.by.forEach(function (x, n) { put('aat-r-' + n + '-n', String(x.named)); put('aat-r-' + n + '-t', String(x.tested)); put('aat-r-' + n + '-s', x.share); });
    put('aat-look', name ? 'Look for "' + name + '" in each answer.' : 'Look for your business name in each answer.');
    el('aat-example').hidden = started(i);
    var url = WA + '?text=' + encodeURIComponent(message(i, cells, who.value, pageUrl)); if (window.svShare) window.svShare(share, url); else share.setAttribute('href', url);
  }
  function copy(text, done) {
    function old() { var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } t.remove(); say(ok ? done : 'Your browser did not allow the copy. Select the text and copy it by hand.'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { say(done); }, old); else old();
  }
  form.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null; if (!b || !form.contains(b)) return;
    var n = buttons.indexOf(b);
    if (n > -1) { cells[n] = (cells[n] + 1) % 3; draw(); who.dispatchEvent(new Event('change', { bubbles: true })); return; }    /* counted as use of the tool like any other field */
    if (b.hasAttribute('data-aat-copy')) { var k = Number(b.getAttribute('data-aat-copy')); copy(questions(read())[k - 1], 'Question ' + k + ' copied. Paste it into a fresh chat.'); return; }
    if (b.id === 'aat-copy-q') copy(questions(read()).map(function (t, x) { return (x + 1) + '. ' + t; }).join('\n'), 'All 12 questions copied.');
    else if (b.id === 'aat-copy-r') copy(full(read(), cells, who.value, today(), pageUrl), 'Result copied.');
    else if (b.id === 'aat-print') print();
    else if (b.id === 'aat-clear') {
      if (!window.confirm('Clear everything you typed and marked here?')) return;
      Object.keys(FIELDS).forEach(function (f) { el(FIELDS[f]).value = f === 'type' ? EXAMPLE.type : ''; }); who.value = ''; cells = cellsOf([]);
      try { localStorage.removeItem(KEY); } catch (err) { /* nothing was saved */ }
      draw(); say('Cleared. Nothing is saved in this browser now.');
    }
  });
  /* the printed page is one plain sheet, not the whole website */
  function print() {
    var old = document.querySelector('.aat-sheet'); if (old) old.remove();
    var s = document.createElement('pre'); s.className = 'aat-sheet'; s.textContent = full(read(), cells, who.value, today(), pageUrl); document.body.appendChild(s);
    document.documentElement.classList.add('aat-printing');
    var end = function () { document.documentElement.classList.remove('aat-printing'); s.remove(); window.removeEventListener('afterprint', end); };
    window.addEventListener('afterprint', end); window.print();
  }
  form.addEventListener('input', function () { draw(); save(); });
  form.addEventListener('change', function () { draw(); save(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  if (load()) say('This browser remembered your last check.');
  draw();
})(typeof window !== 'undefined' ? window : this);
