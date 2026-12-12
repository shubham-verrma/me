/* The Growth Leak Report as a PDF: A4, five pages, drawn with jsPDF (vendored in /assets/vendor).
   build(report, deps) takes the report object from growth-leak-report.js and returns { blob, base64, pages, bytes }.
   The startup report (startup-growth-leak-report.js) uses it too: report.title names it, and report.extra = { text, url } adds one linked line to the last page.
   Loaded only when a visitor reaches the score screen. Runs in Node too (jsPDF's node build), for _qa/glr-tests.js. */
(function (root) {
  'use strict';
  var W = 210, H = 297, M = 18, CW = W - 2 * M, PT = 0.3528;
  var BLACK = [6, 6, 6], WHITE = [255, 255, 255], BONE = [240, 235, 225], ORANGE = [255, 90, 31], ORANGE_INK = [189, 57, 0],
    INK = [6, 6, 6], INK_SOFT = [92, 89, 85], PAPER_SOFT = [170, 170, 170], TRACK_DARK = [42, 42, 42], TRACK_BONE = [218, 211, 198];
  /* what the embedded, subset fonts can draw: Latin letters, digits, common marks. Anything else is drawn as a picture or left out. */
  var LATIN = /^[ -~ -ÿ‘’“”•…₹]*$/;

  function build(rep, deps) {
    var doc = new deps.jsPDF({ unit: 'mm', format: 'a4', compress: true, putOnlyUsedFonts: true });
    var F = { display: ['helvetica', 'bold'], body: ['helvetica', 'normal'], bold: ['helvetica', 'bold'] }, f = deps.fonts || {};
    try {
      if (f.display) { doc.addFileToVFS('BricolageGrotesque-Bold.ttf', f.display); doc.addFont('BricolageGrotesque-Bold.ttf', 'Bricolage', 'bold'); F.display = ['Bricolage', 'bold']; }
      if (f.body) { doc.addFileToVFS('Manrope-Medium.ttf', f.body); doc.addFont('Manrope-Medium.ttf', 'Manrope', 'normal'); F.body = ['Manrope', 'normal']; }
      if (f.bold) { doc.addFileToVFS('Manrope-Bold.ttf', f.bold); doc.addFont('Manrope-Bold.ttf', 'Manrope', 'bold'); F.bold = ['Manrope', 'bold']; }
    } catch (e) { F = { display: ['helvetica', 'bold'], body: ['helvetica', 'normal'], bold: ['helvetica', 'bold'] }; }
    var TITLE = rep.title || 'Growth Leak Report';
    doc.setProperties({ title: TITLE, subject: TITLE, author: 'Shubham Verma', creator: 'shubhamverma.in' });

    /* a name typed in another script cannot be set in the embedded fonts: it shows on the cover as a picture and is left out of sentences */
    var nameOk = LATIN.test(rep.name), coOk = LATIN.test(rep.company);
    var first = nameOk && rep.name ? rep.name.split(' ')[0] : '';
    var hey = first ? first.charAt(0).toUpperCase() + first.slice(1) + ', ' : '';
    var cap = function (s) { return first ? s : s.charAt(0).toUpperCase() + s.slice(1); };
    var headline = coOk || !rep.company ? rep.headline : rep.headline.split(rep.company).join(rep.fallback || 'Your business');

    /* ── drawing helpers ── */
    function font(k, size) { doc.setFont(F[k][0], F[k][1]); doc.setFontSize(size); }
    function color(c) { doc.setTextColor(c[0], c[1], c[2]); }
    function fillc(c) { doc.setFillColor(c[0], c[1], c[2]); }
    function lines(str, k, size, maxW) { font(k, size); return doc.splitTextToSize(String(str), maxW); }
    /* draws wrapped text with its top at y; returns the y under it */
    function text(str, x, y, o) {
      var k = o.font || 'body', size = o.size, lh = size * PT * (o.lh || 1.38), ls = o.maxW ? lines(str, k, size, o.maxW) : [String(str)];
      font(k, size); color(o.color || INK);
      for (var i = 0; i < ls.length; i++) doc.text(ls[i], x, y + size * PT * 0.82 + i * lh, { align: o.align || 'left', charSpace: o.space || 0 });
      return y + ls.length * lh;
    }
    function height(str, k, size, maxW, lhf) { return lines(str, k, size, maxW).length * size * PT * (lhf || 1.38); }
    /* the largest size, from max down to min, at which the text fits on one line of maxW */
    function fit(str, k, max, min, maxW) { var s = max; for (; s > min; s -= 1) { font(k, s); if (doc.getTextWidth(String(str)) <= maxW) break; } return s; }
    function picture(str, x, y, hmm, rgb, maxW, weight) {
      if (typeof document === 'undefined' || !str) return y;
      try {
        var c = document.createElement('canvas'), g = c.getContext('2d'), px = 96, fontCss = weight + ' ' + px + 'px system-ui, -apple-system, "Segoe UI", "Noto Sans", sans-serif';
        g.font = fontCss; var w = Math.ceil(g.measureText(str).width) + 8;
        c.width = w; c.height = Math.ceil(px * 1.4); g = c.getContext('2d'); g.font = fontCss; g.textBaseline = 'middle'; g.fillStyle = 'rgb(' + rgb.join(',') + ')'; g.fillText(str, 4, c.height / 2);
        var wmm = hmm * c.width / c.height; if (wmm > maxW) { hmm = hmm * maxW / wmm; wmm = maxW; }
        doc.addImage(c.toDataURL('image/png'), 'PNG', x, y, wmm, hmm, undefined, 'FAST');
        return y + hmm;
      } catch (e) { return y; }
    }
    function page(bg) { fillc(bg); doc.rect(0, 0, W, H, 'F'); }
    function header(n, dark) {
      var c = dark ? PAPER_SOFT : INK_SOFT;
      text(TITLE + (coOk && rep.company ? ' for ' + rep.company : ''), M, 12, { font: 'bold', size: 9.5, color: c });
      text(n + ' of 5', W - M, 12, { font: 'bold', size: 9.5, color: c, align: 'right' });
    }
    function link(str, x, y, o, url) { var y2 = text(str, x, y, o); font(o.font || 'body', o.size); doc.link(x, y, doc.getTextWidth(str), y2 - y, { url: url }); return y2; }
    function arc(cx, cy, r, from, to, width, c) {
      if (to <= from) return;
      doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(width); doc.setLineCap('round'); doc.setLineJoin('round');
      var pts = [], step = 2, a;
      for (a = from; a < to; a += step) pts.push(a); pts.push(to);
      var p = pts.map(function (d) { var t = d * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; }), deltas = [];
      for (var i = 1; i < p.length; i++) deltas.push([p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]]);
      doc.lines(deltas, p[0][0], p[0][1], [1, 1], 'S', false);
    }

    /* ── page 1: cover ── */
    page(BLACK);
    text(TITLE.toUpperCase(), M, 20, { font: 'bold', size: 11, color: ORANGE, space: 0.5 });
    text(rep.date, W - M, 20, { font: 'bold', size: 11, color: PAPER_SOFT, align: 'right' });
    var y = 44;
    y = text('Prepared for', M, y, { font: 'bold', size: 12, color: PAPER_SOFT }) + 3;
    if (rep.name) y = nameOk ? text(rep.name, M, y, { font: 'display', size: fit(rep.name, 'display', 34, 18, CW), color: WHITE, lh: 1.15 }) : picture(rep.name, M, y, 15, WHITE, CW, '700');
    if (rep.company) y = coOk ? text(rep.company, M, y + 1, { font: 'display', size: fit(rep.company, 'display', 22, 13, CW), color: BONE, lh: 1.2 }) : picture(rep.company, M, y + 1, 11, BONE, CW, '700');
    var cx = W / 2, cy = 150, r = 41;
    arc(cx, cy, r, 135, 405, 9, TRACK_DARK);
    if (rep.score > 0) arc(cx, cy, r, 135, 135 + 270 * rep.score / 100, 9, ORANGE);
    text(String(rep.score), cx, cy - 19, { font: 'display', size: 84, color: WHITE, align: 'center', lh: 1 });
    text('out of 100', cx, cy + 15, { font: 'bold', size: 13, color: PAPER_SOFT, align: 'center' });
    font('bold', 12.5); var chipW = doc.getTextWidth(rep.band.name) + 14;
    fillc(ORANGE); doc.roundedRect(cx - chipW / 2, 203, chipW, 10.5, 5.25, 5.25, 'F');
    text(rep.band.name, cx, 205.9, { font: 'bold', size: 12.5, color: BLACK, align: 'center' });
    y = text(headline, cx, 222, { font: 'display', size: 19, color: WHITE, align: 'center', maxW: 162, lh: 1.25 }) + 5;
    text(rep.biggest, cx, y, { font: 'bold', size: 13.5, color: ORANGE, align: 'center', maxW: 162 });
    text('shubhamverma.in', M, H - 17, { font: 'bold', size: 10, color: PAPER_SOFT });
    text('Shubham Verma', W - M, H - 17, { font: 'bold', size: 10, color: PAPER_SOFT, align: 'right' });

    /* ── page 2: score by area ── */
    doc.addPage(); page(BONE); header(2, false);
    y = text('Your score by area', M, 26, { font: 'display', size: 30, color: INK, lh: 1.15 }) + 3;
    y = text(cap(hey + 'each area is out of 20.'), M, y, { size: 13, color: INK_SOFT, maxW: CW }) + 8;
    rep.areas.forEach(function (a) {
      text(a.name, M, y, { font: 'bold', size: 14.5, color: INK });
      if (a.weakest) { font('bold', 14.5); var nx = M + doc.getTextWidth(a.name) + 4; font('bold', 9.5); var ww = doc.getTextWidth('Weakest') + 6; fillc(BLACK); doc.roundedRect(nx, y + 0.4, ww, 5.6, 2.8, 2.8, 'F'); text('Weakest', nx + 3, y + 1.6, { font: 'bold', size: 9.5, color: WHITE }); }
      text(a.pts + ' of ' + a.max, W - M, y - 0.6, { font: 'display', size: 16, color: INK, align: 'right' });
      y += 9;
      fillc(TRACK_BONE); doc.roundedRect(M, y, CW, 5, 2.5, 2.5, 'F');
      if (a.pts > 0) { fillc(ORANGE); doc.roundedRect(M, y, Math.max(5, CW * a.pts / a.max), 5, 2.5, 2.5, 'F'); }
      y += 8.5;
      y = text(a.line, M, y, { size: 12.5, color: INK, maxW: CW }) + 9;
    });
    var boxH = 16 + rep.numbers.length * 6.6;
    var by = Math.min(Math.max(y + 2, 222), H - 16 - boxH);
    fillc(BLACK); doc.roundedRect(M, by, CW, boxH, 5, 5, 'F');
    text('The numbers you gave', M + 8, by + 6.5, { font: 'bold', size: 10.5, color: ORANGE });
    rep.numbers.forEach(function (n, i) { text(n, M + 8, by + 13.5 + i * 6.6, { size: 12.5, color: WHITE }); });

    /* ── page 3: the leaks ── */
    doc.addPage(); page(BONE); header(3, false);
    var n = rep.top.length;
    y = text(n === 3 ? 'Your top 3 leaks' : n ? 'Your leaks, and what to keep' : 'No leaks. What to keep doing', M, 26, { font: 'display', size: 30, color: INK, lh: 1.15 }) + 3;
    y = text(n ? cap(hey + 'fix these in this order. Every figure comes from the numbers you gave.') : cap(hey + 'nothing is leaking on your answers. These are the habits holding it together.'), M, y, { size: 13, color: INK_SOFT, maxW: CW }) + 6;
    var cards = rep.top.map(function (l, i) { return { n: String(i + 1), title: l.title, rows: [['What is happening', l.what], ['What it is costing you', l.cost + (l.whatif ? ' ' + l.whatif : ''), l.assume], ['The fix', l.fix], ['Time to fix', l.time]] }; })
      .concat(rep.keeps.map(function (k) { return { n: '', title: k.title, rows: [['Keep doing', k.line]] }; }));
    var PAD = 7, GAP = 5, room = H - 14 - y, LABW = 37, TXW = CW - 2 * PAD - LABW;
    function cols(s) { LABW = 37 * Math.max(1, s); TXW = CW - 2 * PAD - LABW; }
    function cardH(c, s) {
      cols(s);
      var h = PAD + 16 * s * PT * 1.25 + 2.5;
      c.rows.forEach(function (rw) { h += Math.max(height(rw[1], 'body', 11.5 * s, TXW, 1.36) + (rw[2] ? height(rw[2], 'body', 9.4 * s, TXW, 1.35) + 0.8 : 0), height(rw[0], 'bold', 9.6 * s, LABW - 3, 1.3)) + 2.4 * s; });
      return h + PAD - 2;
    }
    var sc = 1.14;
    for (; sc > 0.78; sc -= 0.02) { if (cards.reduce(function (t, c) { return t + cardH(c, sc); }, 0) + GAP * (cards.length - 1) <= room) break; }
    cards.forEach(function (c) {
      var h = cardH(c, sc), ty = y + PAD, tx = M + PAD;
      cols(sc);
      fillc(WHITE); doc.roundedRect(M, y, CW, h, 5, 5, 'F');
      if (c.n) { fillc(ORANGE); doc.circle(tx + 3.6, ty + 3.3 * sc, 3.6, 'F'); text(c.n, tx + 3.6, ty + 3.3 * sc - 11 * PT * 0.5, { font: 'bold', size: 11, color: BLACK, align: 'center' }); }
      text(c.title, tx + (c.n ? 10.5 : 0), ty, { font: 'display', size: 16 * sc, color: INK, lh: 1.25 });
      ty += 16 * sc * PT * 1.25 + 2.5;
      c.rows.forEach(function (rw) {
        var a = text(rw[0], tx, ty + 0.5 * sc, { font: 'bold', size: 9.6 * sc, color: ORANGE_INK, maxW: LABW - 3, lh: 1.3 });
        var b = text(rw[1], tx + LABW, ty, { size: 11.5 * sc, color: INK, maxW: TXW, lh: 1.36 });
        /* the assumption sits right under the figure it belongs to */
        if (rw[2]) b = text(rw[2], tx + LABW, b + 0.8, { size: 9.4 * sc, color: INK_SOFT, maxW: TXW, lh: 1.35 });
        ty = Math.max(a, b) + 2.4 * sc;
      });
      y += h + GAP;
    });

    /* ── page 4: 30 day plan ── */
    doc.addPage(); page(BONE); header(4, false);
    y = text('Your 30 day plan', M, 26, { font: 'display', size: 30, color: INK, lh: 1.15 }) + 3;
    y = text(cap(hey + 'your team can do all of this without me. One leak a week. Tick each box when it is done.'), M, y, { size: 13, color: INK_SOFT, maxW: CW }) + 7;
    /* four weeks have to fit on the page: the type steps down until they do */
    function weekH(w, k) {
      var th = 0; w.tasks.forEach(function (t) { th += height(t, 'body', 12.5 * k, CW - 2 * PAD - 9, 1.36) + 3.2 * k; });
      return PAD * k + 6.6 * k + height(w.title, 'display', 15.5 * k, CW - 2 * PAD, 1.25) + 2.6 * k + th + PAD * k - 3.2 * k;
    }
    var pk = 1.06, proom = H - 14 - y;
    for (; pk > 0.74; pk -= 0.02) { if (rep.plan.reduce(function (t, w) { return t + weekH(w, pk); }, 0) + 4.5 * pk * (rep.plan.length - 1) <= proom) break; }
    rep.plan.forEach(function (w) {
      var h = weekH(w, pk), ty = y + PAD * pk, tx = M + PAD, box = 4.6 * pk;
      fillc(WHITE); doc.roundedRect(M, y, CW, h, 5, 5, 'F');
      text(w.label.toUpperCase(), tx, ty, { font: 'bold', size: 10 * pk, color: ORANGE_INK, space: 0.4 }); ty += 6.6 * pk;
      ty = text(w.title, tx, ty, { font: 'display', size: 15.5 * pk, color: INK, maxW: CW - 2 * PAD, lh: 1.25 }) + 2.6 * pk;
      w.tasks.forEach(function (t) {
        doc.setDrawColor(6, 6, 6); doc.setLineWidth(0.45); doc.roundedRect(tx, ty + 0.4 * pk, box, box, 0.9, 0.9, 'S');
        ty = text(t, tx + 9, ty, { size: 12.5 * pk, color: INK, maxW: CW - 2 * PAD - 9, lh: 1.36 }) + 3.2 * pk;
      });
      y += h + 4.5 * pk;
    });

    /* ── page 5: how I fix this ── */
    doc.addPage(); page(BLACK); header(5, true);
    y = text('How I fix this', M, 26, { font: 'display', size: 30, color: WHITE, lh: 1.15 }) + 4;
    var s = rep.service;
    y = text(s.intro ? cap(hey + s.intro) : n ? cap(hey + 'your biggest leak points to my ' + s.name + ' work. I do it with your own team, in this order.') : cap(hey + 'nothing is leaking on your answers. If you want a second pair of eyes, this is how my ' + s.name + ' work runs.'), M, y, { size: 13.5, color: BONE, maxW: CW, lh: 1.45 }) + 8;
    s.how.forEach(function (step, i) {
      text(String(i + 1), M, y, { font: 'display', size: 17, color: ORANGE });
      y = text(step, M + 10, y + 0.4, { font: 'bold', size: 15, color: WHITE, maxW: CW - 10, lh: 1.3 }) + 4.2;
    });
    y += 5;
    var ph = height(s.proof, 'bold', 13.5, CW - 10, 1.42);
    fillc(ORANGE); doc.rect(M, y, 1.6, ph + 7.5, 'F');
    text('From my own work', M + 8, y, { font: 'bold', size: 10, color: ORANGE });
    text(s.proof, M + 8, y + 7, { font: 'bold', size: 13.5, color: WHITE, maxW: CW - 10, lh: 1.42 });
    y += ph + 7.5 + 12;
    /* the one next step, then the code and the links. The code and the WhatsApp link open the same prefilled message. */
    var NEXT = 'Send me this report on WhatsApp and I will walk you through it on a 20 minute call.';
    var extra = rep.extra && rep.extra.text ? rep.extra : null, lift = extra ? 9 : 0;
    var QS = 44, nh = height(NEXT, 'bold', 15.5, CW, 1.36), ny = Math.min(Math.max(y, 170 - lift), H - 34 - lift - QS - 7 - nh);
    text(NEXT, M, ny, { font: 'bold', size: 15.5, color: WHITE, maxW: CW, lh: 1.36 });
    var qy = ny + nh + 7, waText = 'Hi Shubham, I got my ' + TITLE + (rep.company ? ' for ' + rep.company : '') + ', score ' + rep.score + '. Can we do the 20 minute walkthrough?';
    var waUrl = 'https://wa.me/' + deps.wa + '?text=' + encodeURIComponent(waText);
    fillc(WHITE); doc.roundedRect(M, qy, QS, QS, 4, 4, 'F');
    try {
      var qr = deps.qrcode(0, 'M'); qr.addData(waUrl); qr.make();
      var cnt = qr.getModuleCount(), cell = (QS - 7) / cnt; fillc(BLACK);
      for (var rr = 0; rr < cnt; rr++) for (var cc = 0; cc < cnt; cc++) if (qr.isDark(rr, cc)) doc.rect(M + 3.5 + cc * cell, qy + 3.5 + rr * cell, cell + 0.03, cell + 0.03, 'F');
      doc.link(M, qy, QS, QS, { url: waUrl });
    } catch (e) { /* no QR: the links beside it still work */ }
    var lx = M + QS + 10, ly = qy + 0.5, lw = CW - QS - 10;
    ly = text('Talk to me', lx, ly, { font: 'display', size: 20, color: WHITE, lh: 1.2 }) + 1.5;
    ly = text('Scan the code or tap a link.', lx, ly, { size: 11.5, color: PAPER_SOFT }) + 4;
    ly = link('WhatsApp 95911 11111', lx, ly, { font: 'bold', size: 14.5, color: ORANGE }, waUrl) + 2.6;
    if (deps.email) ly = link(deps.email, lx, ly, { font: 'bold', size: fit(deps.email, 'bold', 14.5, 10, lw), color: WHITE }, 'mailto:' + deps.email + '?subject=' + encodeURIComponent(TITLE + (coOk && rep.company ? ' for ' + rep.company : ''))) + 2.6;
    var shortUrl = s.url.replace(/^https?:\/\//, '');
    link(shortUrl, lx, ly, { font: 'bold', size: fit(shortUrl, 'bold', 12.5, 7.5, lw), color: WHITE }, s.url);
    /* one more line for this reader, with its own link, between the code and the footer */
    if (extra) link(extra.text, M, H - 35.5, { font: 'bold', size: fit(extra.text, 'bold', 11.5, 8, CW), color: ORANGE }, extra.url);
    text('Shubham Verma. I lead the Digital Growth and AI panel at GAPS.', M, H - 24, { font: 'bold', size: 10.5, color: BONE, maxW: CW });
    link('shubhamverma.in', M, H - 17, { font: 'bold', size: 10, color: PAPER_SOFT }, deps.site);

    var buf = doc.output('arraybuffer'), bytes = new Uint8Array(buf), bin = '';
    for (var i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    var b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64');
    return { blob: typeof Blob !== 'undefined' ? new Blob([buf], { type: 'application/pdf' }) : null, buffer: buf, base64: b64, pages: doc.getNumberOfPages(), bytes: bytes.length };
  }

  var api = { build: build };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svGrowthLeakPdf = api;
})(typeof window !== 'undefined' ? window : this);
