/* Free Growth Leak Report: 14 questions, a score out of 100, the leaks, a 30 day plan and a PDF.
   The top half is plain data and sums with no DOM, so _qa/glr-tests.js and scripts/tools.mjs can run it in Node.
   The bottom half is the page: one question per screen, the score, the form, saving the lead, the PDF.
   Rule for every rupee figure: only the visitor's own numbers, with the assumption written next to it. */
(function (root) {
  'use strict';

  /* The Google Apps Script web app URL (it ends in /exec). See seo/lead-capture-apps-script.gs.
     While this is empty nothing is posted: a lead waits in the visitor's browser and the PDF is still made. */
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbx68H60uLhLPtzDNSQ2ycL-AI9pUpbrTnppL4D2z16SEIdb0crzW52CUAy2UdyOoULZnw/exec';

  var SITE = 'https://shubhamverma.in';
  var PAGE = SITE + '/tools/growth-leak-report/';
  var WA_NUMBER = '919591111111';
  var AREAS = ['Getting enquiries', 'Follow up and closing', 'Website and search', 'Sales system and data', 'AI and team time'];

  /* Each service: the step names and one proof line with a result in it, word for word from a live service page (proofFrom, or the service's own page).
     scripts/tools.mjs checks them against /content. A service with no result line of its own uses the Exly line. Never an effort only line. */
  var EXLY = ['Rs 5 crore', 'in creator sales (GMV) in 18 months', 'At Exly. The take rate in my vertical went from 3.1% to 20%.'], EXLY_FROM = '/services/fractional-cmo/';
  var SERVICES = {
    sales: { name: 'Sales system setup', url: '/services/sales-system-setup/', how: ['One lead register first', 'A response time rule', 'A follow up cadence', 'Tools and incentives, last'], proof: ['10 to 15%', 'of lapsed users won back every month', 'At Aspora, where I was a growth and PLG intern.'] },
    leads: { name: 'B2B lead generation for manufacturers', url: '/services/b2b-lead-generation-for-manufacturers/', how: ['Audit', 'Fix capture first', 'Add channels', 'Follow up discipline'], proof: ['1,000+', 'applications for one closed room conclave', 'Filled through my own Meta promotions.'] },
    cmo: { name: 'Fractional CMO', url: '/services/fractional-cmo/', how: ['Audit and owner interviews', 'Fix the biggest leak first', 'Run it with your team', 'Every week'], proof: EXLY },
    ai: { name: 'AI adoption for MSME owners', url: '/services/ai-adoption-for-msme/', how: ['Pick your workflows', 'Use your real documents', 'Your team does the work', 'Check what stuck'], proof: EXLY, proofFrom: EXLY_FROM }
  };

  /* Questions. kind: number, time (a number with minutes or hours), money (can be skipped), or tap.
     A tap option: t = the label, p = points, line = the plain sentence the report quotes back when the option loses points. */
  var QUESTIONS = [
    { id: 'q1', area: 0, kind: 'number', max: 0, text: 'How many new enquiries do you get in a month?', hint: 'A rough number is fine. Count calls, WhatsApp messages, portal leads and website forms.', unit: 'enquiries a month' },
    { id: 'q2', area: 0, kind: 'tap', max: 10, text: 'Where do most of your enquiries come from?', options: [
      { t: 'Two or three sources', p: 10 },
      { t: 'Mostly one paid source, such as IndiaMART or ads', p: 5, line: 'Most of your enquiries come from one paid source.' },
      { t: 'Almost all from referrals and old customers', p: 3, line: 'Almost all your enquiries come from referrals and old customers.' },
      { t: 'I am not sure', p: 0, line: 'You are not sure where your enquiries come from.' }] },
    { id: 'q3', area: 0, kind: 'tap', max: 10, text: 'Do you know which source brings orders, not just enquiries?', options: [
      { t: 'Yes, I count orders by source', p: 10 },
      { t: 'I have a rough idea', p: 5, line: 'You have only a rough idea which source brings orders.' },
      { t: 'No', p: 0, line: 'You do not know which source brings orders.' }] },
    { id: 'q4', area: 1, kind: 'time', max: 8, text: 'How long does a new enquiry usually wait for a first reply?', hint: 'Type a number, then pick minutes or hours.' },
    { id: 'q5', area: 1, kind: 'tap', max: 6, text: 'An enquiry goes quiet. How many times do you follow up?', options: [
      { t: '5 or more times, on set days', p: 6 },
      { t: '3 or 4 times', p: 4, line: 'A quiet enquiry gets 3 or 4 follow ups.', after: 'After 3 or 4 follow ups, nobody calls them again.' },
      { t: 'Once or twice', p: 2, line: 'A quiet enquiry gets one or two follow ups.', after: 'After one or two follow ups, nobody calls them again.' },
      { t: 'We do not follow up', p: 0, line: 'A quiet enquiry gets no follow up.', after: 'Nobody calls them again.' }] },
    { id: 'q6', area: 1, kind: 'tap', max: 6, text: 'Who follows up?', options: [
      { t: 'One named person owns every enquiry', p: 6 },
      { t: 'Whoever is free', p: 2, line: 'Whoever is free follows up.' },
      { t: 'I do it myself when I get time', p: 2, line: 'You follow up yourself, when you get time.', self: true },
      { t: 'Nobody in particular', p: 0, line: 'Nobody in particular follows up.' }] },
    { id: 'q7', area: 2, kind: 'tap', max: 10, text: 'A buyer searches your product on Google. Do they find you?', options: [
      { t: 'Yes, for our main product', p: 10 },
      { t: 'Only if they type our company name', p: 4, line: 'Buyers find you only if they type your company name.', cost: 'Only buyers who already know your name can find you.' },
      { t: 'No', p: 0, line: 'Buyers who search your product do not find you.', cost: 'A buyer who searches your product finds someone else.' },
      { t: 'I have never checked', p: 0, line: 'You have never checked if buyers can find you on Google.', cost: 'You do not know what a buyer sees when they search your product.' }] },
    { id: 'q8', area: 2, kind: 'tap', max: 10, text: 'What does your website bring?', options: [
      { t: 'Enquiries every week', p: 10 },
      { t: 'A few enquiries a month', p: 6, line: 'Your website brings a few enquiries a month.', share: 'Your website brings a few of your' },
      { t: 'It is there, but no enquiries come from it', p: 2, line: 'Your website is there, but no enquiries come from it.', share: 'Your website brings none of your' },
      { t: 'We do not have a website', p: 0, line: 'You do not have a website.', share: 'With no website, it brings none of your' }] },
    { id: 'q9', area: 3, kind: 'tap', max: 12, text: 'Where do enquiries get written down?', options: [
      { t: 'One list or CRM that everyone updates', p: 12 },
      { t: 'One person keeps an Excel sheet', p: 7, line: 'Enquiries sit in one person\'s Excel sheet.', cost: 'sit with one person. When that person is away, nobody else can see them.' },
      { t: 'A CRM we bought but barely use', p: 4, line: 'You have a CRM, but it is barely used.', cost: 'go past a CRM that is barely updated. Nobody can count how many were never called back.' },
      { t: 'Each person\'s WhatsApp, notebook or memory', p: 0, line: 'Enquiries sit in each person\'s WhatsApp, notebook or memory.', cost: 'are spread across phones and notebooks. Nobody can count how many were never called back.', year: true }] },
    { id: 'q10', area: 3, kind: 'tap', max: 8, text: 'Out of every 10 enquiries, how many become orders?', options: [
      { t: 'Less than 1', p: 8, rate: 0.05, say: 'less than 1 in 10', note: ' "Less than 1" is counted as 1 in 20.' },
      { t: '1', p: 8, rate: 0.1, say: '1 in 10' },
      { t: '2', p: 8, rate: 0.2, say: '2 in 10' },
      { t: '3', p: 8, rate: 0.3, say: '3 in 10' },
      { t: '4 or more', p: 8, rate: 0.4, say: '4 in 10', note: ' "4 or more" is counted as 4 in 10.' },
      { t: 'I do not know', p: 0, rate: null, line: 'You do not know how many enquiries become orders.' }] },
    { id: 'q11', area: 3, kind: 'money', max: 0, text: 'What is your average order value?', hint: 'In rupees. A rough number is fine. It is used only to show your own numbers back to you.' },
    { id: 'q12', area: 4, kind: 'tap', max: 7, text: 'How long does one quotation take?', options: [
      { t: 'Under 15 minutes', p: 7 },
      { t: '15 to 60 minutes', p: 4, line: 'One quotation takes 15 to 60 minutes.', hours: 0.25 },
      { t: 'More than an hour', p: 2, line: 'One quotation takes more than an hour.', hours: 1 },
      { t: 'It goes out the next day or later', p: 0, line: 'A quotation goes out the next day or later.' }] },
    { id: 'q13', area: 4, kind: 'tap', max: 7, text: 'Does your team use AI for real work every week?', options: [
      { t: 'Yes, for set tasks like quotations, follow ups or reports', p: 7 },
      { t: 'A few people try it sometimes', p: 3, line: 'A few people on your team try AI sometimes.' },
      { t: 'We tried once and stopped', p: 1, line: 'Your team tried AI once and stopped.' },
      { t: 'No', p: 0, line: 'Your team does not use AI.' }] },
    { id: 'q14', area: 4, kind: 'tap', max: 6, text: 'How many hours of your own week go into follow ups, reports and chasing the team?', options: [
      { t: 'Under 5 hours', p: 6 },
      { t: '5 to 10 hours', p: 3, line: '5 to 10 hours of your own week go into follow ups, reports and chasing the team.', cost: 'At least 5 hours a week. That is 20 hours a month.' },
      { t: 'More than 10 hours', p: 0, line: 'More than 10 hours of your own week go into follow ups, reports and chasing the team.', cost: 'More than 10 hours a week. That is more than 40 hours a month.' }] }
  ];
  var BY_ID = {}; QUESTIONS.forEach(function (q) { BY_ID[q.id] = q; });

  /* The leaks, in the order that decides which comes first (my judgement of what sits closest to the money).
     short = how the visitor would say it ("My biggest leak is ..."), keep = what the report says when this is done well. */
  var LEAKS = [
    { id: 'reply', q: 'q4', service: 'sales', title: 'Buyers wait for your first reply', short: 'slow first replies',
      fix: 'One person replies first. Set a 15 minute rule in working hours. Keep three saved replies ready.', time: '1 day to set up, 2 weeks to become a habit',
      tasks: ['Pick one person who replies first to every new enquiry.', 'Save 3 reply templates in WhatsApp Business.', 'Check reply times every Friday.'],
      keep: ['A fast first reply', 'You reply to a new enquiry within 15 minutes. Keep checking reply times every week.'] },
    { id: 'followups', q: 'q5', service: 'sales', title: 'Enquiries are dropped after one or two tries', short: 'too few follow ups',
      fix: 'Set your follow up days. Write the message for each day.', time: '2 days',
      tasks: ['Fix your follow up days and write them on one page.', 'Write one short message for each follow up day.', 'Every morning, list who is due a follow up today.'],
      keep: ['Follow ups on set days', 'You follow up 5 or more times, on set days. Keep those days written down.'] },
    { id: 'owner', q: 'q6', service: 'sales', title: 'Nobody owns the enquiry', short: 'no owner for enquiries',
      fix: 'Name one owner. Review open enquiries with that person every evening.', time: '1 day',
      tasks: ['Name one owner for every new enquiry.', 'Tell the team that every enquiry goes to that person first.', 'Review open enquiries with the owner every evening for 10 minutes.'],
      keep: ['One owner for every enquiry', 'One named person owns every enquiry. Keep it that way as the team grows.'] },
    { id: 'list', q: 'q9', service: 'sales', title: 'Enquiries live in chats and notebooks', short: 'no single lead list',
      fix: 'Keep one lead register and update it every day. A free template is at shubhamverma.in/tools/lead-register-template/', time: '3 days',
      tasks: ['Start one lead register. The free template is on shubhamverma.in/tools/', 'Enter every open enquiry from the last 30 days.', 'Update the register at a fixed time every day.'],
      keep: ['One shared list', 'Every enquiry goes into one list that everyone updates. Look at it every evening.'] },
    { id: 'rate', q: 'q10', service: 'sales', title: 'You do not know how many enquiries become orders', short: 'not knowing my close rate',
      fix: 'Count last month\'s enquiries and orders once. Then count them every month.', time: '1 hour',
      tasks: ['Count last month\'s enquiries.', 'Count last month\'s orders.', 'Write both numbers down on the first of every month.'],
      keep: ['You know your close rate', 'You know how many enquiries become orders. Count it again every month.'] },
    { id: 'source', q: 'q2', service: 'leads', title: 'Your enquiries depend on one source', short: 'depending on one source',
      fix: 'Add one more source and test it for 30 days.', time: '30 days',
      tasks: ['Write down where each of last month\'s enquiries came from.', 'Pick one new source and try it for 30 days.', 'At the end, count enquiries and orders from each source.'],
      keep: ['More than one source', 'Your enquiries come from two or three sources. Keep counting each one.'] },
    { id: 'sourceorders', q: 'q3', service: 'cmo', title: 'You do not know which source brings orders', short: 'not knowing which source brings orders',
      fix: 'Ask every buyer how they found you, and write it down.', time: '1 week',
      tasks: ['Ask every new enquiry "How did you find us?"', 'Write the answer next to the enquiry, every time.', 'At month end, count orders by source.'],
      keep: ['Orders counted by source', 'You count orders by source. Put your money where the orders come from.'] },
    { id: 'google', q: 'q7', service: 'leads', title: 'Buyers who search your product do not find you', short: 'not being found on Google',
      fix: 'Claim your Google Business Profile. Give each main product its own page.', time: '2 to 4 weeks',
      tasks: ['Search your main product on Google and note who shows up.', 'Claim your Google Business Profile, then add photos and products.', 'Give each main product its own page, with the product name in the title.'],
      keep: ['Found on Google', 'Buyers who search your main product find you. Check again every three months.'] },
    { id: 'website', q: 'q8', service: 'leads', title: 'Your website does not bring enquiries', short: 'a website that brings no enquiries',
      fix: 'Put WhatsApp and call buttons on every page. Keep the enquiry form short.', time: '1 week',
      tasks: ['Put a WhatsApp button and a call button on every page.', 'Cut the enquiry form to name, phone and requirement.', 'Send a test enquiry yourself and time the reply.'],
      keep: ['A website that brings enquiries', 'Your website brings enquiries every week. Keep the buttons and the form working.'] },
    { id: 'quotes', q: 'q12', service: 'ai', title: 'Quotations eat team hours', short: 'slow quotations',
      fix: 'One template for each product. AI writes the first draft and a person checks it.', time: '1 week',
      tasks: ['Make one quotation template for each main product.', 'Try an AI tool for the first draft, with a person checking every price.', 'Time 5 quotations before and 5 after.'],
      keep: ['Fast quotations', 'A quotation takes under 15 minutes. Keep the templates up to date.'] },
    { id: 'ai', q: 'q13', service: 'ai', title: 'AI is not part of anyone\'s weekly work', short: 'AI not in weekly use',
      fix: 'One task, one person, four weeks.', time: '4 weeks',
      tasks: ['Pick one task, such as quotations or follow up messages.', 'Pick one person to do that task with AI for four weeks.', 'Count the hours saved, then decide whether the team takes it up.'],
      keep: ['AI in weekly work', 'Your team uses AI for set tasks every week. Check once a month what is still in use.'] },
    { id: 'hours', q: 'q14', service: 'ai', title: 'Your own week goes into chasing', short: 'my own week going into chasing',
      fix: 'Hand over one report and one follow up list.', time: '2 weeks',
      tasks: ['List what you chase every week.', 'Hand one report and one follow up list to a named person.', 'Fix one weekly review, so updates come to you.'],
      keep: ['Your week is your own', 'Under 5 hours of your week go into chasing. Keep the weekly review.'] }
  ];
  /* Only when the visitor gets no new enquiries at all. It always comes first. */
  var ZERO = { id: 'zero', q: 'q1', service: 'leads', title: 'You need enquiries first', short: 'no new enquiries',
    fix: 'Start with the people who already know you. Then make it easy for new buyers to find you and contact you.', time: 'Start this week',
    tasks: ['Call your 10 best past customers and ask each for one referral.', 'Claim your Google Business Profile, then add photos and products.', 'Put a WhatsApp button and a call button on every page of your website.'] };
  /* With no enquiries, the leaks about getting found come before the leaks about follow up. */
  var ZERO_FIRST = ['source', 'google', 'website'];
  /* Weeks for a report with fewer than 3 leaks. */
  var HOLD = [
    { title: 'Check the basics still hold', tasks: ['Time the first reply to 10 new enquiries.', 'Count follow ups done against follow ups due.', 'Look for enquiries in your list with no next step.'] },
    { title: 'Write it down', tasks: ['Write your reply rule and your follow up days on one page.', 'Share the page with everyone who handles enquiries.', 'Ask one team member to follow it for a week and note where they get stuck.'] },
    { title: 'Find the next 5 points', tasks: ['Read the area scores in this report and pick the lowest one.', 'Pick one habit in that area and write it down for the team.', 'Put one name and one date next to it.'] }
  ];
  var MEASURE = { title: 'Measure', tasks: ['Count the month\'s enquiries.', 'Check the reply time on 10 enquiries.', 'Count the month\'s orders. Compare all three with the answers you gave today.'] };
  var BANDS = [
    { key: 'every_step', name: 'Leaking at every step', min: 0, line: ' is losing enquiries at almost every step, from the first reply to the order.' },
    { key: 'middle', name: 'Leaking in the middle', min: 40, line: ' gets enquiries, but too many go cold before they become orders.' },
    { key: 'tight', name: 'Mostly tight', min: 70, line: ' has the basics in place. The leaks that are left are small and quick to fix.' }
  ];
  var NO_ENQ = 'No number here yet, because you get no new enquiries in a month.';

  /* ── numbers and words ── */
  function inr(n) { var s = String(Math.round(n)); if (s.length <= 3) return s; return s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3); }
  function rs(n) { return 'Rs ' + inr(n); }
  /* a figure in a sentence: from Rs 1 lakh up it shows in lakh and crore (Rs 9.6 lakh, Rs 12.5 lakh, Rs 1.5 crore), as in the IndiaMART calculator */
  function money(v) {
    if (Math.round(v) < 100000) return rs(v);
    /* one decimal is kept (Rs 12.5 lakh), because these are the visitor's own figures said back to them */
    var unit = function (x, word) { return 'Rs ' + x.toFixed(1).replace(/\.0$/, '') + ' ' + word; };
    return v < 9995000 ? unit(v / 100000, 'lakh') : unit(v / 10000000, 'crore');
  }
  /* a count that may not be whole: 48, 2.5, "less than 1" */
  function cnt(n) { if (n <= 0) return '0'; if (n < 1) return 'less than 1'; if (n >= 10 || Math.abs(n - Math.round(n)) < 0.05) return inr(n); return (Math.round(n * 10) / 10).toFixed(1); }
  function plural(n, one, many) { return n === 1 ? one : many; }
  function lower(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function num(v) { if (typeof v === 'number') return isFinite(v) ? v : NaN; var s = String(v == null ? '' : v).replace(/[,\s]/g, '').replace(/^rs\.?/i, ''); if (!/^\d+(\.\d+)?$/.test(s)) return NaN; return parseFloat(s); }
  function replyMinutes(a) { var n = num(a.q4); return isNaN(n) ? NaN : n * (a.q4u === 'h' ? 60 : 1); }
  function replyWords(a) {
    var n = num(a.q4), h = a.q4u === 'h', v = String(Math.round(n * 10) / 10);
    if (!h && n >= 120 && n % 60 === 0) { v = String(n / 60); h = true; }
    return 'about ' + v + ' ' + (h ? plural(parseFloat(v), 'hour', 'hours') : plural(parseFloat(v), 'minute', 'minutes'));
  }
  function replyPoints(m) { return m <= 15 ? 8 : m <= 60 ? 6 : m <= 240 ? 3 : m <= 1440 ? 1 : 0; }

  /* Is this question answered well enough to move on? */
  function answered(a, q) {
    var v = a ? a[q.id] : undefined;
    if (q.kind === 'tap') return typeof v === 'number' && v >= 0 && v < q.options.length && v % 1 === 0;
    if (q.kind === 'money') return v === 'skip' || (num(v) > 0 && num(v) <= 1e12);
    if (q.kind === 'time') return num(v) >= 0 && num(v) <= 100000 && (a.q4u === 'm' || a.q4u === 'h');
    return num(v) >= 0 && num(v) <= 1e7 && num(v) % 1 === 0;
  }
  function complete(a) { return QUESTIONS.every(function (q) { return answered(a, q); }); }
  function firstOpen(a) { for (var i = 0; i < QUESTIONS.length; i++) if (!answered(a, QUESTIONS[i])) return i; return QUESTIONS.length; }
  /* the answer as words, for the Sheet and the PDF */
  function answerText(a, q) {
    if (!answered(a, q)) return '';
    if (q.kind === 'tap') return q.options[a[q.id]].t;
    if (q.kind === 'money') return a[q.id] === 'skip' ? 'Skipped' : rs(num(a[q.id]));
    if (q.kind === 'time') return replyWords(a).replace(/^about /, '');
    return inr(num(a[q.id]));
  }
  function points(a, q) {
    if (q.kind === 'tap') return q.options[a[q.id]].p;
    if (q.kind === 'time') return replyPoints(replyMinutes(a));
    return 0;
  }

  /* The visitor's own numbers, and the only sums the report makes from them. */
  function facts(a) {
    var E = num(a.q1), opt = BY_ID.q10.options[a.q10], c = opt.rate, V = a.q11 === 'skip' ? null : num(a.q11);
    return {
      E: E, rate: c, rateSay: opt.say || '', rateNote: opt.note || '', V: V,
      orders: c == null ? null : E * c,                 /* orders a month = enquiries x their "out of 10" answer */
      worth: c == null || V == null ? null : V * c,      /* what one enquiry is worth = order value x the same answer */
      reply: replyWords(a), minutes: replyMinutes(a)
    };
  }
  function enq(n) { return inr(n) + ' ' + plural(n, 'enquiry', 'enquiries'); }
  function whatIf(f) { return f.V == null || f.E === 0 ? '' : 'If just 1 of these comes back as an order each month, that is ' + money(f.V) + ' a month, ' + money(f.V * 12) + ' a year.'; }
  function noRupee(f) { return f.V == null ? 'You skipped order value, so there is no rupee figure.' : f.rate == null ? 'You do not know how many enquiries become orders, so there is no rupee figure.' : ''; }

  /* One leak, written out for this visitor: what is happening, what it costs (their numbers only), the assumption. */
  function writeLeak(def, a, f) {
    var q = BY_ID[def.q], o = q.kind === 'tap' ? q.options[a[def.q]] : null;
    var line = o ? o.line : '', cost = '', assume = '', whatif = '';
    switch (def.id) {
      case 'zero':
        line = 'You get no new enquiries in a month.';
        cost = 'With no new enquiries, there is nothing for follow up or a sales system to save. Enquiries come first.';
        break;
      case 'reply':
        line = 'A new enquiry waits ' + f.reply + ' for a first reply.';
        if (f.E === 0) { cost = NO_ENQ; break; }
        cost = 'That is ' + (f.E === 1 ? 'your 1 enquiry' : 'all ' + inr(f.E) + ' enquiries') + ' a month.';
        if (f.worth != null) { cost += ' At your numbers, one enquiry is worth about ' + money(f.worth) + ' (' + money(f.V) + ' x ' + f.rateSay + ').'; assume = 'Assumes every enquiry closes at your own rate.' + f.rateNote; }
        else assume = noRupee(f);
        whatif = whatIf(f);
        break;
      case 'followups':
        if (f.E === 0) { cost = NO_ENQ; break; }
        if (f.orders != null) { cost = 'About ' + cnt(f.E - f.orders) + ' of your ' + enq(f.E) + ' a month do not order. ' + o.after; assume = 'Uses your own answer: ' + f.rateSay + ' become orders.' + f.rateNote; }
        else { cost = 'You get ' + enq(f.E) + ' a month, and you do not know how many become orders. ' + o.after; assume = 'No count of lost enquiries, because the close rate is not known.'; }
        whatif = whatIf(f);
        break;
      case 'owner':
        if (f.E === 0) { cost = NO_ENQ; break; }
        cost = (o.self ? (f.E === 1 ? 'Your 1 enquiry a month waits' : 'All ' + inr(f.E) + ' enquiries a month wait') + ' for you to get time.' : enq(f.E) + ' a month ' + plural(f.E, 'has', 'have') + ' no single owner.') + ' No rupee figure for this one.';
        break;
      case 'list':
        if (f.E === 0) { cost = NO_ENQ; break; }
        cost = enq(f.E) + ' a month' + (o.year ? ', ' + inr(f.E * 12) + ' a year,' : '') + ' ' + (f.E === 1 && !o.year ? o.cost.replace(/^sit /, 'sits ').replace(/^go /, 'goes ') : o.cost) + ' No rupee figure for this one.';
        break;
      case 'rate':
        cost = 'Without this number, this report cannot put a rupee figure on any leak.';
        break;
      case 'source':
        if (f.E === 0) { cost = NO_ENQ; break; }
        cost = 'You get ' + enq(f.E) + ' a month.' + (f.worth != null ? ' At your numbers, that is about ' + money(f.E * f.worth) + ' of orders a month.' : '') + ' ' +
          ['', 'Most of it depends on one paid source.', 'Almost all of it depends on people who already know you.', 'You cannot say where it comes from.'][a.q2];
        assume = f.worth != null ? 'Assumes every enquiry closes at your own rate.' + f.rateNote : noRupee(f);
        break;
      case 'sourceorders':
        if (f.E === 0) { cost = NO_ENQ; break; }
        cost = f.orders != null ? 'You win about ' + cnt(f.orders) + ' ' + (f.orders >= 1 && f.orders < 1.05 ? 'order' : 'orders') + ' a month, and you cannot say for sure which source brought them.' : 'You get ' + enq(f.E) + ' a month, and you cannot say which source brings the orders.';
        if (f.orders != null) assume = 'Uses your own answer: ' + f.rateSay + ' become orders.' + f.rateNote;
        break;
      case 'google':
        cost = o.cost + ' No figure for this one.';
        break;
      case 'website':
        cost = f.E === 0 ? NO_ENQ : o.share + ' ' + enq(f.E) + ' a month. No rupee figure for this one.';
        break;
      case 'quotes':
        if (!o.hours) { cost = 'Every quotation reaches the buyer a day late or more. No figure for this one.'; break; }
        if (f.E === 0) { cost = NO_ENQ; break; }
        if (f.orders == null) { cost = 'No hours figure, because you do not know how many orders you win.'; break; }
        if (f.orders < 1) { cost = 'No hours figure, because you win less than 1 order a month.'; break; }
        cost = 'You win about ' + cnt(f.orders) + ' orders a month, so you send at least ' + cnt(f.orders) + ' quotations. ' + (f.orders * o.hours < 1 ? 'That is under 1 hour a month.' : 'That is at least ' + cnt(f.orders * o.hours) + ' ' + plural(Math.round(f.orders * o.hours * 10) / 10, 'hour', 'hours') + ' a month.');
        assume = 'Assumes one quotation per order, at the shortest time in your answer. The real count is higher, because lost enquiries got quotations too.';
        break;
      case 'ai':
        cost = 'No figure for this one. I will not invent one.';
        break;
      case 'hours':
        cost = o.cost; assume = 'Assumes a 4 week month.';
        break;
    }
    var s = SERVICES[def.service];
    return { id: def.id, q: def.q, area: q.area, title: def.title, short: def.short, line: line, what: 'You said ' + lower(line), cost: cost, assume: assume, whatif: whatif,
      fix: def.fix, time: def.time, tasks: def.tasks.slice(), service: { key: def.service, name: s.name, url: s.url } };
  }

  /* Points, areas, band, and the leaks in order. */
  function score(a) {
    var areas = [0, 0, 0, 0, 0], lost = {};
    QUESTIONS.forEach(function (q) { var p = points(a, q); areas[q.area] += p; if (q.max && p < q.max) lost[q.id] = { got: p, max: q.max, big: (q.max - p) / q.max >= 0.5 }; });
    var total = areas.reduce(function (x, y) { return x + y; }, 0);
    var band = BANDS[0]; BANDS.forEach(function (b) { if (total >= b.min) band = b; });
    return { total: total, areas: areas, lost: lost, band: band };
  }
  function rankLeaks(a, s, f) {
    var defs = LEAKS.filter(function (d) { return s.lost[d.q]; });
    if (f.E === 0) defs = defs.filter(function (d) { return ZERO_FIRST.indexOf(d.id) !== -1; }).concat(defs.filter(function (d) { return ZERO_FIRST.indexOf(d.id) === -1; }));
    var big = defs.filter(function (d) { return s.lost[d.q].big; }), small = defs.filter(function (d) { return !s.lost[d.q].big; });
    var out = big.concat(small).map(function (d) { var l = writeLeak(d, a, f); l.big = s.lost[d.q].big; return l; });
    if (f.E === 0) { var z = writeLeak(ZERO, a, f); z.big = true; out.unshift(z); }
    return out;
  }

  function clean(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 80); }
  /* The whole report for one set of answers. contact = { name, company } may be missing: the score screen shows before the form. */
  function report(a, contact, when) {
    var c = contact || {}, name = clean(c.name, 60), company = clean(c.company, 80);
    var s = score(a), f = facts(a), leaks = rankLeaks(a, s, f), top = leaks.slice(0, 3), who = company || 'Your business';
    var weakest = 0; s.areas.forEach(function (p, i) { if (p < s.areas[weakest]) weakest = i; });
    var areas = AREAS.map(function (n, i) {
      var first = leaks.filter(function (l) { return l.area === i; })[0];
      return { name: n, pts: s.areas[i], max: 20, weakest: i === weakest && s.total < 100, line: first ? first.line : 'Nothing is leaking here on your answers.' };
    });
    var keeps = LEAKS.filter(function (d) { return !s.lost[d.q]; }).slice(0, Math.max(0, 3 - top.length)).map(function (d) { return { title: d.keep[0], line: d.keep[1] }; });
    var weeks = top.map(function (l) { return { title: l.title, tasks: l.tasks }; });
    for (var h = 0; weeks.length < 3; h++) weeks.push(HOLD[h]);
    weeks.push(MEASURE);
    var plan = weeks.map(function (w, i) { return { label: 'Week ' + (i + 1), title: w.title, tasks: w.tasks.slice() }; });
    var numbers = [inr(f.E) + ' new ' + plural(f.E, 'enquiry', 'enquiries') + ' a month.', 'First reply in ' + f.reply + '.',
      f.rate == null ? 'You do not know how many enquiries become orders.' : lower(f.rateSay).replace(/^./, function (ch) { return ch.toUpperCase(); }) + ' become orders.',
      f.V == null ? 'Order value: skipped.' : 'Average order value ' + money(f.V) + '.'];
    var svcKey = top.length ? top[0].service.key : 'sales', svc = SERVICES[svcKey];
    var more = leaks.length - 1;
    return {
      name: name, company: company, date: dateWords(when || new Date()),
      score: s.total, band: { key: s.band.key, name: s.band.name },
      headline: f.E === 0 ? who + ' needs enquiries first. Follow up and systems come after.' : s.total === 100 ? who + ' has no leaks on these answers. The job now is to hold it.' : who + s.band.line,
      weakest: s.total === 100 ? 'No weak area on these answers.' : 'Your weakest area: ' + AREAS[weakest] + ', ' + s.areas[weakest] + ' of 20.',
      biggest: top.length ? 'Your biggest leak: ' + top[0].title + '.' : 'No leaks on these answers.',
      areas: areas, numbers: numbers, leaks: leaks, top: top, keeps: keeps, plan: plan,
      teaser: more >= 2 ? 'Your full report has 2 more leaks and a 30 day plan.' : more === 1 ? 'Your full report has 1 more leak and a 30 day plan.' : leaks.length ? 'Your full report has your score in each area and a 30 day plan.' : 'Your full report has what to keep doing and a 30 day plan.',
      service: { key: svcKey, name: svc.name, url: SITE + svc.url, how: svc.how.slice(), proof: svc.proof[0] + ' ' + svc.proof[1] + '. ' + svc.proof[2] },
      file: fileName(company)
    };
  }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function dateWords(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  /* Growth-Leak-Report-<Company>.pdf, with nothing a file system dislikes */
  function fileName(company) {
    var c = clean(company, 60), safe;
    try { safe = c.replace(new RegExp('[^\\p{L}\\p{N}]+', 'gu'), '-'); } catch (e) { safe = c.replace(/[^A-Za-z0-9]+/g, '-'); }
    safe = safe.replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
    return 'Growth-Leak-Report' + (safe ? '-' + safe : '') + '.pdf';
  }

  /* WhatsApp number. India: accepts +91, 91, 0091, a leading 0, spaces, dashes, dots and brackets, and returns the clean 10 digits.
     Any other country: it has to start with + or 00 and the country code, 8 to 15 digits in all, and returns + and the digits.
     The + is looked at first: +65 8123 4567 is Singapore, not an Indian number that starts with 65. phone_() in the
     Apps Script applies the same rule again. */
  var PHONE_ERR = 'Enter a 10 digit Indian mobile number, or start with + and your country code.';
  function cleanPhone(v) {
    var raw = String(v == null ? '' : v).trim(), d = raw.replace(/\D/g, ''), abroad = '';
    if (!d) return { ok: false, value: '', error: 'Enter your WhatsApp number.' };
    if (/[A-Za-z]/.test(raw)) return { ok: false, value: '', error: PHONE_ERR };
    if (/^[^\d]*\+/.test(raw) && d.charAt(0) !== '0') abroad = raw;
    else if (d.indexOf('00') === 0) abroad = raw.replace(/0\D*0/, '');
    if (abroad) {
      d = abroad.replace(/\(0\)/, '').replace(/\D/g, '');      /* +44 (0)7700 900123: the 0 in brackets is not dialled from abroad */
      if (d.indexOf('91') !== 0) return /^[1-9]\d{7,14}$/.test(d) ? { ok: true, value: '+' + d, error: '' } : { ok: false, value: '', error: PHONE_ERR };
      d = d.length === 12 ? d.slice(2) : '';
    } else if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
    else if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
    if (!/^[6-9]\d{9}$/.test(d)) return { ok: false, value: '', error: PHONE_ERR };
    return { ok: true, value: d, error: '' };
  }
  function cleanEmail(v) {
    var e = String(v == null ? '' : v).trim();
    if (!e) return { ok: true, value: '', error: '' };
    if (e.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return { ok: false, value: '', error: 'This email does not look right. Check it, or leave it empty.' };
    return { ok: true, value: e, error: '' };
  }
  /* The form. Returns the clean contact and one message per field that is wrong. */
  function checkForm(v) {
    var errors = {}, name = clean(v.name, 60), company = clean(v.company, 80), ph = cleanPhone(v.whatsapp), em = cleanEmail(v.email);
    if (name.length < 2) errors.name = 'Enter your name.';
    if (company.length < 2) errors.company = 'Enter your company name.';
    if (!ph.ok) errors.whatsapp = ph.error;
    if (!em.ok) errors.email = em.error;
    if (!v.consent) errors.consent = 'Tick the box so I can save your details and send the report.';
    return { ok: !Object.keys(errors).length, errors: errors, contact: { name: name, company: company, whatsapp: ph.value, email: em.value } };
  }

  /* The message the visitor sends me after the download. */
  function message(rep, url) {
    return 'Hi Shubham, I just got my Growth Leak Report for ' + rep.company + '. My score was ' + rep.score + '. ' +
      (rep.top.length ? 'My biggest leak is ' + rep.top[0].short + '.' : 'It found no leaks.') + ' Can we talk?\n\nSource: ' + url;
  }
  function newId() {
    var a = '';
    try { var b = new Uint8Array(12); (root.crypto || root.msCrypto).getRandomValues(b); for (var i = 0; i < b.length; i++) a += ('0' + b[i].toString(16)).slice(-2); } catch (e) { a = ''; }
    /* no crypto in this browser: one Math.random() in base 36 can come out short (about 1 in 130 gives 9 characters or fewer),
       so draw until there are 12 */
    if (!a) { for (var n = 0; a.length < 12 && n < 40; n++) a += Math.random().toString(36).slice(2); a = (a + '000000000000').slice(0, 12); }
    return 'glr-' + Date.now().toString(36) + '-' + a;
  }
  /* The row for the Sheet. where = { landing, source } from the visit. */
  function leadRow(a, rep, contact, where, id, when) {
    var row = { kind: 'lead', lead_id: id, sent_at: (when || new Date()).toISOString(), name: contact.name, company: contact.company, whatsapp: contact.whatsapp, email: contact.email,
      score: rep.score, band: rep.band.name, leak_1: rep.top[0] ? rep.top[0].title : '', leak_2: rep.top[1] ? rep.top[1].title : '', leak_3: rep.top[2] ? rep.top[2].title : '',
      leak_1_short: rep.top[0] ? rep.top[0].short : '',
      score_enquiries: rep.areas[0].pts, score_follow_up: rep.areas[1].pts, score_website: rep.areas[2].pts, score_system: rep.areas[3].pts, score_ai: rep.areas[4].pts,
      landing_page: clean(where && where.landing, 120) || '/tools/growth-leak-report/', source: clean(where && where.source, 160) || 'direct', consent: 'yes', page: PAGE, website: '',
      /* "How did you find me?" is optional. The script on the Sheet puts both answers in the Notes column. */
      found_via: clean(where && where.found, 60), found_asked: clean(where && where.asked, 200) };
    QUESTIONS.forEach(function (q) { row[q.id] = answerText(a, q); });
    return row;
  }

  var api = { money: money, ENDPOINT: ENDPOINT, PAGE: PAGE, WA_NUMBER: WA_NUMBER, AREAS: AREAS, QUESTIONS: QUESTIONS, LEAKS: LEAKS, ZERO: ZERO, BANDS: BANDS, SERVICES: SERVICES, HOLD: HOLD, MEASURE: MEASURE,
    inr: inr, rs: rs, num: num, answered: answered, complete: complete, firstOpen: firstOpen, answerText: answerText, score: score, facts: facts, report: report,
    fileName: fileName, cleanPhone: cleanPhone, cleanEmail: cleanEmail, checkForm: checkForm, message: message, leadRow: leadRow, newId: newId, replyWords: replyWords };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svGrowthLeak = api;

  /* ═══════════════ The page ═══════════════ */
  var box = document.getElementById('glr');
  if (!box) return;
  var $ = function (id) { return document.getElementById(id); };
  var STEPS = ['start'].concat(QUESTIONS.map(function (q) { return q.id; })).concat(['score', 'done']);
  var KEY = 'sv_glr', QUEUE = 'sv_glr_queue';
  var canonical = document.querySelector('link[rel="canonical"]'), pageUrl = canonical ? canonical.href : PAGE;
  var track = function (name, extra) { try { if (root.svTrack) root.svTrack(name, Object.assign({ location: 'tool', tool_name: 'growth-leak-report' }, extra || {})); } catch (e) { /* analytics never breaks the report */ } };
  var store = {
    get: function (area, key) { try { return JSON.parse(root[area].getItem(key) || 'null'); } catch (e) { return null; } },
    set: function (area, key, v) { try { root[area].setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  /* state: where the visitor is, their answers, and (after the form) who they are. It lives in sessionStorage, so a refresh keeps it. */
  var st = store.get('sessionStorage', KEY);
  if (!st || st.v !== 1 || typeof st.a !== 'object' || !st.a) st = { v: 1, i: 0, a: {}, started: false, completed: false, contact: null, id: '' };
  function save() { store.set('sessionStorage', KEY, st); }
  function stepIndex(name) { return STEPS.indexOf(name); }
  /* never show a screen the answers do not allow */
  function allowed(i) {
    var open = firstOpen(st.a), max = open < QUESTIONS.length ? open + 1 : (st.contact ? stepIndex('done') : stepIndex('score'));
    if (i > max) i = max;
    if (i === stepIndex('done') && !st.contact) i = stepIndex('score');
    return Math.max(0, i);
  }

  var top = $('glr-top'), fill = $('glr-fill'), counter = $('glr-count'), bar = $('glr-bar'), backBtn = $('glr-back');
  function show(i, opts) {
    opts = opts || {};
    i = allowed(i); st.i = i; save();
    var name = STEPS[i], qi = i - 1, inQ = qi >= 0 && qi < QUESTIONS.length;
    Array.prototype.forEach.call(box.querySelectorAll('[data-step]'), function (s) { s.hidden = s.getAttribute('data-step') !== name; });
    top.hidden = !inQ;
    if (inQ) {
      counter.textContent = 'Question ' + (qi + 1) + ' of ' + QUESTIONS.length;
      fill.style.width = Math.round(qi / QUESTIONS.length * 100) + '%';
      bar.setAttribute('aria-valuenow', String(qi));
      paintQuestion(QUESTIONS[qi]);
    }
    if (name === 'score') paintScore(opts.fresh);
    if (name === 'done') paintDone();
    if (name === 'start') paintStart();
    if (opts.push) { try { history.pushState({ glr: i }, ''); } catch (e) { /* history blocked: the Back button on the page still works */ } }
    if (!opts.quiet) {
      var sec = box.querySelector('[data-step="' + name + '"]'), h = sec && sec.querySelector('[data-focus]');
      var r = box.getBoundingClientRect();
      if (r.top < 0 || r.top > root.innerHeight * 0.5) { try { root.scrollTo({ top: root.pageYOffset + r.top - 90, behavior: 'auto' }); } catch (e) { root.scrollTo(0, root.pageYOffset + r.top - 90); } }
      if (h) { try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); } }
    }
    if (qi >= 7) preload();
  }
  function go(i) { show(i, { push: true }); }
  root.addEventListener('popstate', function (e) { var s = e.state; show(s && typeof s.glr === 'number' ? s.glr : 0, { quiet: false }); });
  backBtn.addEventListener('click', function () { if (st.i > 0) go(st.i - 1); });

  /* ── start ── */
  function paintStart() {
    var open = firstOpen(st.a), resume = $('glr-resume');
    if (resume) resume.hidden = !(st.started && open > 0);
    $('glr-go').querySelector('.btn-label').textContent = st.started && open > 0 ? 'Carry on' : 'Start';
  }
  $('glr-go').addEventListener('click', function () {
    if (!st.started) { st.started = true; track('report_started'); }
    var open = firstOpen(st.a);
    go(open < QUESTIONS.length ? open + 1 : stepIndex('score'));
  });
  var again = $('glr-again');
  if (again) again.addEventListener('click', function () {
    st = { v: 1, i: 0, a: {}, started: true, completed: false, contact: null, id: '' }; save(); lastReport = null; current = null;
    Array.prototype.forEach.call(box.querySelectorAll('input'), function (el) { if (el.type === 'checkbox') el.checked = false; else el.value = ''; });
    $('glr-mail-note').hidden = true;
    go(1);
  });

  /* ── questions ── */
  function paintQuestion(q) {
    var v = st.a[q.id];
    if (q.kind === 'tap') {
      Array.prototype.forEach.call(box.querySelectorAll('[data-q="' + q.id + '"]'), function (b) { var on = String(v) === b.getAttribute('data-o'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      return;
    }
    var input = $('glr-' + q.id);
    if (input && input.value === '' && v != null && v !== 'skip') input.value = String(v);
    if (q.kind === 'time') paintUnit();
    if (q.kind === 'money') paintMoney();
  }
  function paintUnit() {
    if (st.a.q4u !== 'm' && st.a.q4u !== 'h') st.a.q4u = 'm';
    Array.prototype.forEach.call(box.querySelectorAll('[data-unit]'), function (b) { var on = b.getAttribute('data-unit') === st.a.q4u; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  function paintMoney() { var n = num($('glr-q11').value), out = $('glr-q11-echo'); if (out) out.textContent = n > 0 ? rs(n) : ''; }
  function fieldError(id, text) { var el = $(id + '-err'), input = $(id); if (el) { el.textContent = text || ''; el.hidden = !text; } if (input) { if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); } }
  function next() { var open = firstOpen(st.a), n = st.i + 1; go(n > QUESTIONS.length && open < QUESTIONS.length ? open + 1 : n); }

  box.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('button') : null;
    if (!t || !box.contains(t)) return;
    if (t.hasAttribute('data-q')) {
      /* a tap answer: save it, show it as chosen, move on by itself */
      st.a[t.getAttribute('data-q')] = parseInt(t.getAttribute('data-o'), 10); save();
      paintQuestion(BY_ID[t.getAttribute('data-q')]);
      var at = st.i;
      setTimeout(function () { if (st.i === at) next(); }, 240);
    } else if (t.hasAttribute('data-unit')) {
      st.a.q4u = t.getAttribute('data-unit'); save(); paintUnit(); $('glr-q4').focus();
    } else if (t.hasAttribute('data-next')) {
      commit(BY_ID[t.getAttribute('data-next')]);
    } else if (t.hasAttribute('data-skip')) {
      st.a.q11 = 'skip'; $('glr-q11').value = ''; paintMoney(); fieldError('glr-q11', ''); save(); next();
    }
  });
  function commit(q) {
    var input = $('glr-' + q.id), raw = input.value.trim(), n = num(raw), err = '';
    if (q.kind === 'number') { if (raw === '' || isNaN(n) || n % 1 !== 0) err = 'Type a whole number. 0 is fine if you get none.'; else if (n > 1e7) err = 'That looks too high. Type your enquiries for one month.'; }
    else if (q.kind === 'time') { if (raw === '' || isNaN(n)) err = 'Type a number, then pick minutes or hours.'; else if (n > 100000) err = 'That looks too high. Type the usual wait.'; }
    else if (q.kind === 'money') { if (raw === '' || isNaN(n) || n <= 0) err = 'Type an amount in rupees, or press Skip.'; else if (n > 1e12) err = 'That looks too high. Type one order, in rupees.'; }
    fieldError('glr-' + q.id, err);
    if (err) { input.focus(); return; }
    st.a[q.id] = n; save(); next();
  }
  box.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !e.target || e.target.tagName !== 'INPUT') return;
    var id = e.target.id.replace('glr-', '');
    if (BY_ID[id]) { e.preventDefault(); commit(BY_ID[id]); }
  });
  box.addEventListener('input', function (e) { if (e.target && e.target.id === 'glr-q11') paintMoney(); if (e.target && /^glr-q(1|4|11)$/.test(e.target.id)) fieldError(e.target.id, ''); });

  /* ── score screen ── */
  var lastReport = null;
  function put(id, text) { var el = $(id); if (el && el.textContent !== text) el.textContent = text; }
  function paintScore(fresh) {
    if (!complete(st.a)) return;
    var rep = report(st.a, st.contact, new Date()); lastReport = rep;
    var n = $('glr-score-n');
    n.classList.remove('cu-on'); n.textContent = String(rep.score);
    /* the one effect on this page: the score counts up (portfolio.js leaves svCountUp unset under reduced motion) */
    if (fresh !== false && rep.score > 0 && root.svCountUp) root.svCountUp(n);
    put('glr-band', rep.band.name); put('glr-headline', rep.headline); put('glr-biggest', rep.biggest);
    var one = rep.top[0];
    $('glr-leak1').hidden = !one; $('glr-noleak').hidden = !!one;
    if (!one && rep.keeps[0]) { put('glr-nl-t', rep.keeps[0].title); put('glr-nl-d', rep.keeps[0].line); }
    if (one) { put('glr-l1-title', one.title); put('glr-l1-what', one.what); put('glr-l1-cost', one.cost + (one.whatif ? ' ' + one.whatif : '')); put('glr-l1-assume', one.assume); $('glr-l1-assume').hidden = !one.assume; put('glr-l1-fix', one.fix); put('glr-l1-time', one.time); }
    /* the locked cards hold real words from this report, blurred */
    [1, 2].forEach(function (k) { var l = rep.top[k], kp = rep.keeps[k - rep.top.length], card = $('glr-lock-' + k);
      put('glr-lock-' + k + '-k', l ? 'Leak ' + (k + 1) : 'Keep doing'); put('glr-lock-' + k + '-t', l ? l.title : kp ? kp.title : ''); put('glr-lock-' + k + '-d', l ? l.cost : kp ? kp.line : ''); card.hidden = !(l || kp); });
    put('glr-lock-plan-d', rep.plan.map(function (w) { return w.label + ': ' + w.title + '.'; }).join(' '));
    put('glr-teaser', rep.teaser);
    if (!st.completed) { st.completed = true; save(); track('report_completed', { band: rep.band.key }); }
    preload();
  }

  /* ── the form ── */
  var form = $('glr-form'), sendBtn = $('glr-send'), busy = false;
  var FIELDS = ['name', 'company', 'whatsapp', 'email'];
  function formErrors(errors) {
    var first = null;
    FIELDS.concat(['consent']).forEach(function (k) { fieldError('glr-' + k, errors[k] || ''); if (errors[k] && !first) first = $('glr-' + k); });
    if (first) first.focus();
  }
  FIELDS.forEach(function (k) { $('glr-' + k).addEventListener('input', function () { fieldError('glr-' + k, ''); }); });
  $('glr-consent').addEventListener('change', function () { fieldError('glr-consent', ''); });
  /* the optional question: the second field shows only for an AI assistant */
  var found = $('glr-found'), ASSISTANT = 'AI assistant';
  function showAsked() { $('glr-asked-box').hidden = found.value !== ASSISTANT; }
  found.addEventListener('change', showAsked); showAsked();
  function foundWords() { return { via: found.value, asked: found.value === ASSISTANT ? $('glr-asked').value : '' }; }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;                                   /* a second tap does nothing */
    var v = { name: $('glr-name').value, company: $('glr-company').value, whatsapp: $('glr-whatsapp').value, email: $('glr-email').value, consent: $('glr-consent').checked };
    var res = checkForm(v);
    formErrors(res.errors);
    if (!res.ok || !complete(st.a)) return;
    busy = true; sendBtn.disabled = true; sendBtn.classList.add('is-busy');
    var bot = $('glr-website').value !== '';            /* the hidden field: a person never fills it */
    st.contact = res.contact; st.id = newId(); save();
    var rep = report(st.a, st.contact, new Date()); lastReport = rep;
    /* 1. the lead is saved first: into this browser, then posted. 2. the PDF is made without waiting for the post. */
    var posted = Promise.resolve(false);
    if (!bot) {
      var row = leadRow(st.a, rep, st.contact, visit(), st.id, new Date());
      queueAdd({ id: st.id, row: row, a: st.a, contact: st.contact, lead: false, pdf: !st.contact.email });
      posted = sendLead(st.id);
    }
    current = null;
    var made = makeAndGive(rep, true);
    go(stepIndex('done'));
    made.then(function (pdf) { if (!bot && st.contact.email && pdf) posted.then(function () { sendPdf(st.id, rep, pdf.base64); }); });
    /* the button comes back after a pause, for someone who goes Back to correct a detail */
    setTimeout(function () { busy = false; sendBtn.disabled = false; sendBtn.classList.remove('is-busy'); }, 3000);
  });

  /* where the visit came from: portfolio.js keeps it in sessionStorage for the whole visit */
  function visit() {
    var d = store.get('sessionStorage', 'sv_lead') || {}, utm = [d.utm_source, d.utm_medium, d.utm_campaign].filter(Boolean).join(' / ');
    var how = foundWords();
    return { landing: d.landing || location.pathname, source: utm ? 'utm: ' + utm : (d.referrer || 'direct'), found: how.via, asked: how.asked };
  }

  /* ── saving the lead ── */
  function endpoint() { return (box.getAttribute('data-endpoint') || '').trim(); }
  function queue() { var q = store.get('localStorage', QUEUE); return Array.isArray(q) ? q : []; }
  function queueSave(q) { store.set('localStorage', QUEUE, q.slice(-20)); }
  function queueAdd(item) { var q = queue(); q.push(item); queueSave(q); }
  function queueMark(id, key) {
    var q = queue().map(function (it) { if (it.id === id) it[key] = true; return it; }).filter(function (it) { return !(it.lead && it.pdf); });
    queueSave(q);
  }
  /* text/plain keeps the browser from sending a preflight request, which Apps Script cannot answer */
  function post(body, ms) {
    var url = endpoint();
    if (!url || !root.fetch) return Promise.resolve(false);
    var ctl = root.AbortController ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, ms) : 0;
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', keepalive: JSON.stringify(body).length < 60000, signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { clearTimeout(timer); return !!(j && j.ok); })
      .catch(function () { clearTimeout(timer); return false; });
  }
  function sendLead(id) {
    var it = queue().filter(function (x) { return x.id === id; })[0];
    if (!it) return Promise.resolve(false);
    if (it.lead) return Promise.resolve(true);
    return post(it.row, 12000).then(function (ok) { if (ok) queueMark(id, 'lead'); return ok; });
  }
  function sendPdf(id, rep, base64) {
    var it = queue().filter(function (x) { return x.id === id; })[0], c = it ? it.contact : st.contact;
    if (!c || !c.email) return Promise.resolve(false);
    mailNote('sending', c.email);
    return post({ kind: 'pdf', lead_id: id, name: c.name, company: c.company, email: c.email, score: rep.score, file: rep.file, pdf: base64, website: '' }, 30000)
      .then(function (ok) { if (ok) queueMark(id, 'pdf'); mailNote(ok ? 'sent' : 'failed', c.email); return ok; });
  }
  function mailNote(state, email) {
    var el = $('glr-mail-note'); if (!el) return;
    el.hidden = false;
    el.textContent = state === 'sent' ? 'A copy is on its way to ' + email + '.' : state === 'failed' ? 'The email copy did not go through just now. The download above is your full report.' : 'Sending a copy to ' + email + '.';
  }
  /* anything that did not reach the Sheet earlier is sent again when the page next loads */
  function retry() {
    if (!endpoint()) return;
    queue().forEach(function (it) {
      if (!it || !it.id || !it.row) return;
      sendLead(it.id).then(function (ok) {
        if (!ok || it.pdf || !it.contact || !it.contact.email || !complete(it.a || {})) return;
        var rep = report(it.a, it.contact, new Date(it.row.sent_at || Date.now()));
        build(rep).then(function (pdf) { if (pdf) post({ kind: 'pdf', lead_id: it.id, name: it.contact.name, company: it.contact.company, email: it.contact.email, score: rep.score, file: rep.file, pdf: pdf.base64, website: '' }, 30000).then(function (done) { if (done) queueMark(it.id, 'pdf'); }); });
      });
    });
  }

  /* ── the PDF: jsPDF, the QR library and the fonts load only when they are about to be needed ── */
  var libs = null;
  function loadScript(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = function () { no(new Error('could not load ' + src)); }; document.head.appendChild(s); }); }
  function loadFont(src) {
    return fetch(src).then(function (r) { if (!r.ok) throw new Error('font'); return r.arrayBuffer(); }).then(function (buf) {
      var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s);
    }).catch(function () { return ''; });              /* a missing font is not fatal: the PDF falls back to a built in face */
  }
  function preload() {
    if (libs) return libs;
    libs = Promise.all([
      loadScript('/assets/vendor/jspdf.umd.min.js'), loadScript('/assets/vendor/qrcode.js'), loadScript('/js/growth-leak-pdf.js'),
      loadFont('/assets/fonts/BricolageGrotesque-Bold.ttf'), loadFont('/assets/fonts/Manrope-Medium.ttf'), loadFont('/assets/fonts/Manrope-Bold.ttf')
    ]).then(function (r) { return { fonts: { display: r[3], body: r[4], bold: r[5] } }; });
    libs.catch(function () { libs = null; });
    return libs;
  }
  function build(rep) {
    return preload().then(function (l) {
      var mail = document.querySelector('a[href^="mailto:"]'), email = mail ? mail.getAttribute('href').replace(/^mailto:/, '').split('?')[0] : '';
      return root.svGrowthLeakPdf.build(rep, { jsPDF: root.jspdf.jsPDF, qrcode: root.qrcode, fonts: l.fonts, email: email, wa: WA_NUMBER, site: SITE });
    }).catch(function () { return null; });
  }
  /* LinkedIn, WhatsApp, Instagram and Facebook open links inside their own browser, which often refuses downloads */
  function inApp() { return /LinkedInApp|FBAN|FBAV|FB_IAB|Instagram|WhatsApp|MicroMessenger|Line\/|Twitter|; wv\)/i.test(navigator.userAgent || ''); }
  var current = null, job = null;
  function download(pdf) {
    var a = document.createElement('a'); a.href = pdf.url; a.download = pdf.file; a.rel = 'noopener'; a.style.display = 'none';
    document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 1000);
  }
  function openPdf(pdf) {
    // a new tab, cut off from this page (what rel="noopener" does for a link). The window is still read first, so a blocked pop up is noticed.
    var w = null; try { w = root.open(pdf.url, '_blank'); } catch (e) { w = null; }
    if (w) { try { w.opener = null; } catch (e) { /* the tab is open either way */ } }
    if (!w) { try { root.location.assign(pdf.url); } catch (e) { /* nothing more to try: the note on the page says what to do */ } }
  }
  function makeAndGive(rep, auto) {
    doneState('making');
    job = build(rep).then(function (pdf) {
      job = null;
      if (!pdf) { doneState('failed'); return null; }
      if (current && current.url) { try { URL.revokeObjectURL(current.url); } catch (e) { /* old link already gone */ } }
      pdf.url = URL.createObjectURL(pdf.blob); pdf.file = rep.file; current = pdf;
      track('report_generated');
      var app = inApp();
      if (auto && !app) download(pdf);
      doneState(app ? 'open' : auto ? 'ready' : 'saved');
      return pdf;
    });
    return job;
  }
  function doneState(s) {
    var title = { making: 'Making your report', ready: 'Your report is downloading', saved: 'Your report is ready', open: 'Your report is ready', failed: 'The report could not be made on this device' }[s];
    put('glr-done-h', title);
    put('glr-done-p', s === 'making' ? 'This takes a moment.' : s === 'ready' ? 'Look in your downloads for ' + (lastReport ? lastReport.file : 'the PDF') + '.' : s === 'saved' ? 'Press the button to download it again.' : s === 'open' ? 'This app\'s browser may block downloads, so open the report with the button below.' : 'WhatsApp me with the button below and I will send it to you.');
    var has = s === 'ready' || s === 'saved';
    $('glr-dl').hidden = !has; $('glr-open').hidden = !(has || s === 'open'); $('glr-retry').hidden = s !== 'failed';
    $('glr-dl').querySelector('.btn-label').textContent = s === 'saved' ? 'Download your report' : 'Download again';
    $('glr-app-note').hidden = s !== 'open';
    $('glr-done').setAttribute('data-state', s);
  }
  function paintDone() {
    if (!st.contact || !complete(st.a)) return;
    var rep = lastReport && lastReport.company === st.contact.company ? lastReport : report(st.a, st.contact, new Date()); lastReport = rep;
    put('glr-done-score', String(rep.score)); put('glr-done-band', rep.band.name);
    var share = $('glr-share'), url = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(message(rep, pageUrl));
    /* the message names the company and the score, so it is handed to the page script and never written into the link */
    if (root.svShare) root.svShare(share, url); else share.setAttribute('href', url);
    if (st.contact.email && $('glr-mail-note').hidden) { $('glr-mail-note').hidden = false; put('glr-mail-note', 'A copy goes to ' + st.contact.email + ' as well.'); }
    if (!current && !job) makeAndGive(rep, false);
  }
  $('glr-dl').addEventListener('click', function () { if (current) download(current); });
  $('glr-open').addEventListener('click', function () { if (current) openPdf(current); });
  $('glr-retry').addEventListener('click', function () { if (lastReport) makeAndGive(lastReport, true); });

  /* ── begin ── */
  box.classList.add('glr-on');
  try { history.replaceState({ glr: allowed(st.i) }, ''); } catch (e) { /* history blocked */ }
  show(st.i, { quiet: true, fresh: false });
  retry();
})(typeof window !== 'undefined' ? window : this);
