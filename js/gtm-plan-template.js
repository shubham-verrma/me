/* One page go to market plan template: a founder version and an SME version.
   The seven sections are the same in both. Only the prompts and the example weeks change.
   The Google Sheet (two tabs) is filled from rows() by hand when the template changes; the printable PDF is drawn in the
   browser with jsPDF (vendored in /assets/vendor), only when a visitor asks for it. Nothing is sent anywhere.
   The top half is plain data with no DOM, so _qa/tool-tests.js and scripts/tools.mjs can run it in Node. */
(function (root) {
  'use strict';
  var SITE = 'shubhamverma.in/tools/gtm-plan-template/';
  var SHEET = 'https://docs.google.com/spreadsheets/d/11swPbWtKK2neCdkme1lF4jadG8j0GYJDBdECPXWb0wk/copy';
  var VERSIONS = {
    founder: { key: 'founder', name: 'Founder version', tab: 'Founder version', who: 'founders', file: 'gtm-plan-founder.pdf', title: 'One page go to market plan: founder version' },
    sme: { key: 'sme', name: 'SME version', tab: 'SME version', who: 'SME owners', file: 'gtm-plan-sme.pdf', title: 'One page go to market plan: SME version' }
  };
  /* Each section: its name, and the prompts for each version. */
  var SECTIONS = [
    { n: 1, name: 'Who exactly buys',
      founder: ['One kind of user or customer. Name the role, the stage and where they are.', 'Who feels the problem most today?', 'Who pays, if it is not the user?'],
      sme: ['One kind of buyer. Name the industry, the size and the city or state.', 'Who signs the order: the owner, the purchase head or the plant head?', 'Who uses the product on the floor?'] },
    { n: 2, name: 'The problem, in their words',
      founder: ['The sentence a user said to you on a call. Do not edit it.', 'What do they use today in its place?', 'What does that cost them in time or money?'],
      sme: ['The sentence a buyer said to you. Do not edit it.', 'Who supplies them today?', 'What goes wrong with that supplier?'] },
    { n: 3, name: 'Why now',
      founder: ['What changed that makes this the time?', 'What happens if they wait six months?'],
      sme: ['What changed: a rule, a price, a new plant, or a supplier who failed?', 'What happens if they wait six months?'] },
    { n: 4, name: 'Price and model',
      founder: ['How you charge: a monthly fee, a cut of each sale, a fee per use, or a mix.', 'The price for your first customers.', 'How you tested it.'],
      sme: ['The price for each unit or each order.', 'Payment terms and credit days.', 'What the price is based on: your cost, or what it is worth to the buyer.'] },
    { n: 5, name: 'First channel',
      founder: ['The one place these users already spend time.', 'What you will do there every week.', 'Who on the team owns it.'],
      sme: ['The one place these buyers already look for suppliers.', 'What you will do there every week.', 'Who on the team owns it.'] }
  ];
  /* Section 6: thirteen weeks. The examples are a starting shape, not a rule. */
  var WEEKS = {
    name: 'First 90 days, week by week', n: 6, columns: ['Week', 'What we will do', 'Owner', 'Done'],
    founder: ['Call 10 users or people who almost signed up.', 'Call 10 more. Write down their exact words.', 'Pick one narrow first segment.', 'Set the price and how you charge.', 'Write the one line pitch from their words.', 'Start in the first channel.', 'Keep going in the first channel.', 'Review the numbers. Fix the biggest drop.', 'Ask 5 users to pay, or to pay more.', 'Call users who went quiet.', 'Review the numbers. Fix the biggest drop.', 'Decide: add a second channel, or stay on one.', 'Write what worked, and plan the next 90 days.'],
    sme: ['Call 10 buyers in the segment you want.', 'Call 10 more. Write down their exact words.', 'Pick one narrow first segment.', 'Set the price and the payment terms.', 'Make the one page offer and the quotation format.', 'Start in the first channel.', 'Keep going in the first channel.', 'Review enquiries and quotations. Fix the biggest gap.', 'Follow up every open quotation.', 'Visit or call the 5 most likely buyers.', 'Review enquiries and orders. Fix the biggest gap.', 'Decide: add a second channel, or stay on one.', 'Write what worked, and plan the next 90 days.']
  };
  /* Section 7: the same few numbers, every week. */
  var MEASURES = {
    name: 'What you measure every week', n: 7,
    founder: ['New users or customers', 'Users who reached first value', 'Users still active after 30 days', 'Paying customers and revenue'],
    sme: ['New enquiries from this segment', 'Quotations sent', 'Orders won, and their value', 'Enquiries with no next step']
  };
  var COLUMNS = ['Section', 'Question', 'Your answer', 'Owner', 'Done'];
  var NOTE = 'Fill the Your answer column. Keep the plan to one page. From ' + SITE;

  /* The rows of one tab of the Google Sheet, top to bottom. */
  function rows(key) {
    var v = VERSIONS[key], out = [[v.title], [NOTE], [], COLUMNS];
    SECTIONS.forEach(function (s) { s[key].forEach(function (p, i) { out.push([i ? '' : s.n + '. ' + s.name, p, '', '', '']); }); });
    WEEKS[key].forEach(function (w, i) { out.push([i ? '' : WEEKS.n + '. ' + WEEKS.name, 'Week ' + (i + 1) + '. Example: ' + w, '', '', '']); });
    MEASURES[key].forEach(function (m, i) { out.push([i ? '' : MEASURES.n + '. ' + MEASURES.name, m, '', '', '']); });
    return out;
  }
  function sectionNames() { return SECTIONS.map(function (s) { return s.name; }).concat([WEEKS.name, MEASURES.name]); }

  /* The printable page: A4, one page, two columns. Sections 1 to 5 on the left, the 13 weeks and the weekly numbers on the right.
     deps = { jsPDF, fonts: { display, body, bold } } (fonts as base64, each may be missing). Returns { blob, buffer, pages, bytes, file }. */
  function pdf(key, deps) {
    var v = VERSIONS[key], doc = new deps.jsPDF({ unit: 'mm', format: 'a4', compress: true, putOnlyUsedFonts: true });
    var W = 210, H = 297, M = 12, GAP = 8, CW = (W - 2 * M - GAP) / 2, PT = 0.3528;
    var INK = [6, 6, 6], SOFT = [92, 89, 85], LINE = [170, 165, 155], ORANGE = [189, 57, 0];
    var F = { display: ['helvetica', 'bold'], body: ['helvetica', 'normal'], bold: ['helvetica', 'bold'] }, f = deps.fonts || {};
    try {
      if (f.display) { doc.addFileToVFS('BricolageGrotesque-Bold.ttf', f.display); doc.addFont('BricolageGrotesque-Bold.ttf', 'Bricolage', 'bold'); F.display = ['Bricolage', 'bold']; }
      if (f.body) { doc.addFileToVFS('Manrope-Medium.ttf', f.body); doc.addFont('Manrope-Medium.ttf', 'Manrope', 'normal'); F.body = ['Manrope', 'normal']; }
      if (f.bold) { doc.addFileToVFS('Manrope-Bold.ttf', f.bold); doc.addFont('Manrope-Bold.ttf', 'Manrope', 'bold'); F.bold = ['Manrope', 'bold']; }
    } catch (e) { F = { display: ['helvetica', 'bold'], body: ['helvetica', 'normal'], bold: ['helvetica', 'bold'] }; }
    doc.setProperties({ title: v.title, subject: 'One page go to market plan', author: 'Shubham Verma', creator: 'shubhamverma.in' });
    function font(k, size) { doc.setFont(F[k][0], F[k][1]); doc.setFontSize(size); }
    function text(str, x, y, o) {
      var k = o.font || 'body', size = o.size, lh = size * PT * (o.lh || 1.3);
      font(k, size); var ls = o.maxW ? doc.splitTextToSize(String(str), o.maxW) : [String(str)];
      var c = o.color || INK; doc.setTextColor(c[0], c[1], c[2]);
      for (var i = 0; i < ls.length; i++) doc.text(ls[i], x, y + size * PT * 0.82 + i * lh, { align: o.align || 'left' });
      return y + ls.length * lh;
    }
    function rule(x, y, w) { doc.setDrawColor(LINE[0], LINE[1], LINE[2]); doc.setLineWidth(0.25); doc.line(x, y, x + w, y); }
    function head(n, name, x, y) { text(n + '. ' + name, x, y, { font: 'display', size: 11.5, color: INK }); doc.setDrawColor(INK[0], INK[1], INK[2]); doc.setLineWidth(0.5); doc.line(x, y + 5.6, x + CW, y + 5.6); return y + 8.2; }

    var y = text(v.title, M, M, { font: 'display', size: 17, color: INK });
    text('Name and date:', W - M - 62, M + 1.4, { font: 'bold', size: 8.5, color: SOFT }); rule(W - M - 38, M + 5.6, 38);
    y = text('Write short answers. If it does not fit on this page, the plan is not narrow enough yet.', M, y + 1, { size: 8.8, color: SOFT }) + 4.5;
    var top = y, x = M;

    /* left column: sections 1 to 5, each prompt with room to write under it */
    var prompts = SECTIONS.reduce(function (t, s) { return t + s[key].length; }, 0);
    var room = H - M - 9 - top - SECTIONS.length * 8.2 - (SECTIONS.length - 1) * 3, write = Math.min(9.5, room / prompts - 4.2);
    SECTIONS.forEach(function (s, si) {
      y = head(s.n, s.name, x, y);
      s[key].forEach(function (p) {
        y = text(p, x, y, { size: 8.2, color: SOFT, maxW: CW, lh: 1.25 }) + write;
        rule(x, y - 1.6, CW);
      });
      if (si < SECTIONS.length - 1) y += 3;
    });

    /* right column: the 13 weeks, then the weekly numbers */
    x = M + CW + GAP; y = top;
    y = head(WEEKS.n, WEEKS.name, x, y);
    var cOwner = 20, cDone = 9, cWeek = 9, cWhat = CW - cWeek - cOwner - cDone;
    text('Week', x, y, { font: 'bold', size: 7.6, color: ORANGE }); text('What we will do', x + cWeek, y, { font: 'bold', size: 7.6, color: ORANGE });
    text('Owner', x + cWeek + cWhat + 1.5, y, { font: 'bold', size: 7.6, color: ORANGE }); text('Done', x + CW, y, { font: 'bold', size: 7.6, color: ORANGE, align: 'right' });
    y += 4.4;
    var measH = 8.2 + MEASURES[key].length * 8.6 + 5, rowH = Math.min(12, (H - M - 9 - y - measH - 4) / WEEKS[key].length);
    WEEKS[key].forEach(function (w, i) {
      rule(x, y, CW);
      text(String(i + 1), x + 1, y + 1.4, { font: 'bold', size: 9, color: INK });
      text('Example: ' + w, x + cWeek, y + 1.3, { size: 6.6, color: SOFT, maxW: cWhat - 2, lh: 1.2 });
      doc.setDrawColor(LINE[0], LINE[1], LINE[2]); doc.setLineWidth(0.25);
      doc.line(x + cWeek + cWhat, y, x + cWeek + cWhat, y + rowH); doc.line(x + CW - cDone, y, x + CW - cDone, y + rowH);
      doc.setDrawColor(INK[0], INK[1], INK[2]); doc.setLineWidth(0.35); doc.rect(x + CW - cDone + 2.6, y + rowH / 2 - 1.9, 3.8, 3.8, 'S');
      y += rowH;
    });
    rule(x, y, CW); y += 4;
    y = head(MEASURES.n, MEASURES.name, x, y);
    MEASURES[key].forEach(function (m) {
      text(m, x, y + 1.6, { size: 8.6, color: INK, maxW: CW - 30 });
      rule(x + CW - 26, y + 6, 26);
      y += 8.6;
    });

    text('From ' + SITE + '   Shubham Verma', M, H - M - 3.2, { font: 'bold', size: 7.6, color: SOFT });
    text(v.name, W - M, H - M - 3.2, { font: 'bold', size: 7.6, color: SOFT, align: 'right' });

    var buf = doc.output('arraybuffer');
    return { blob: typeof Blob !== 'undefined' ? new Blob([buf], { type: 'application/pdf' }) : null, buffer: buf, pages: doc.getNumberOfPages(), bytes: buf.byteLength, file: v.file };
  }

  var api = { SITE: SITE, SHEET: SHEET, VERSIONS: VERSIONS, SECTIONS: SECTIONS, WEEKS: WEEKS, MEASURES: MEASURES, COLUMNS: COLUMNS, NOTE: NOTE, rows: rows, sectionNames: sectionNames, pdf: pdf };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svGtmPlan = api;

  /* ═══════════════ The page ═══════════════ */
  var box = document.getElementById('gtm');
  if (!box) return;
  var tool = document.body.getAttribute('data-tool') || 'gtm-plan-template', counted = false;
  /* this tool has no inputs, so taking the template (a copy or a PDF) is what counts as using it */
  function used() { if (!counted && root.svTrack) { counted = true; root.svTrack('tool_used', { location: 'tool', tool_name: tool }); } }
  var copy = document.getElementById('gtm-copy'); if (copy) copy.addEventListener('click', used);
  var note = document.getElementById('gtm-note');
  function say(t) { if (note) note.textContent = t; }

  /* jsPDF and the fonts load only when a PDF is asked for */
  var libs = null;
  function loadScript(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = function () { no(new Error('could not load ' + src)); }; document.head.appendChild(s); }); }
  function loadFont(src) {
    return fetch(src).then(function (r) { if (!r.ok) throw new Error('font'); return r.arrayBuffer(); }).then(function (buf) {
      var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s);
    }).catch(function () { return ''; });              /* a missing font is not fatal: the PDF falls back to a built in face */
  }
  function load() {
    if (libs) return libs;
    libs = Promise.all([loadScript('/assets/vendor/jspdf.umd.min.js'), loadFont('/assets/fonts/BricolageGrotesque-Bold.ttf'), loadFont('/assets/fonts/Manrope-Medium.ttf'), loadFont('/assets/fonts/Manrope-Bold.ttf')])
      .then(function (r) { return { display: r[1], body: r[2], bold: r[3] }; });
    libs.catch(function () { libs = null; });
    return libs;
  }
  var busy = false;
  box.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-gtm-pdf]') : null;
    if (!t || busy) return;
    var key = t.getAttribute('data-gtm-pdf'); if (!VERSIONS[key]) return;
    busy = true; say('Making the ' + VERSIONS[key].name.toLowerCase() + ' PDF.');
    load().then(function (fonts) {
      var out = pdf(key, { jsPDF: root.jspdf.jsPDF, fonts: fonts }), url = URL.createObjectURL(out.blob);
      var a = document.createElement('a'); a.href = url; a.download = out.file; a.rel = 'noopener'; a.style.display = 'none'; document.body.appendChild(a); a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 2000);
      say('Downloaded ' + out.file + '. It is one A4 page. Print it and fill it in by hand.');
      used();
    }).catch(function () { say('The PDF could not be made on this device. Use the Google Sheet, and print it from there.'); })
      .then(function () { busy = false; });
  });
})(typeof window !== 'undefined' ? window : this);
