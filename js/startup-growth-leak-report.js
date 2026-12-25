/* Startup Growth Leak Report: 15 questions for a founder (13 scored), a score out of 100, the leaks, a 30 day plan and a PDF.
   It is the Growth Leak Report engine with founder questions: the same screens, gate, PDF maker and Apps Script.
   The top half is plain data and sums with no DOM, so _qa/sglr-tests.js and scripts/tools.mjs can run it in Node.
   The bottom half is the page, kept in step with js/growth-leak-report.js.
   Rule for every figure: only the founder's own numbers, with the assumption written next to it. */
(function (root) {
  'use strict';

  /* The same Google Apps Script web app as the SME report (it ends in /exec). See seo/lead-capture-apps-script.gs.
     A lead id that starts with "sglr-" goes to the "Startup leads" tab of the same Sheet. */
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbx68H60uLhLPtzDNSQ2ycL-AI9pUpbrTnppL4D2z16SEIdb0crzW52CUAy2UdyOoULZnw/exec';

  var SITE = 'https://shubhamverma.in';
  var PAGE = SITE + '/tools/startup-growth-leak-report/';
  var TITLE = 'Startup Growth Leak Report';
  var WA_NUMBER = '919591111111';
  var AREAS = ['Positioning', 'Acquisition', 'Activation', 'Retention', 'Pricing'];

  /* Each service: the step names and one proof line with a result in it, word for word from the live startup service page.
     scripts/tools.mjs checks them against /content. say = the name inside a sentence. */
  var SERVICES = {
    gtm: { name: 'Startup go to market strategy', say: 'startup go to market', url: '/services/startup-go-to-market/', how: ['Talk to users first', 'Pick one narrow first segment', 'Set the price', 'Launch where they already are'], proof: ['Rs 5 crore', 'in creator sales (GMV) in 18 months', 'At Exly (YC W19). A new vertical, built from zero.'] },
    pricing: { name: 'Pricing and monetisation', say: 'pricing', url: '/services/pricing-and-monetisation/', how: ['Find what caps your revenue', 'Ask your best customers', 'Choose the model', 'Test on a few, then go wide'], proof: ['3.1% to 20%', 'blended take rate', 'At Exly, after it began to charge creators a share of their sales.'] },
    growth: { name: 'Fractional head of growth', say: 'fractional head of growth', url: '/services/fractional-growth-lead/', how: ['Audit and user calls', 'Fix the biggest leak first', 'Run it with your team', 'Hand over with a playbook'], proof: ['10 to 15%', 'of lapsed users came back every month', 'At Aspora, after we called them and heard them out.'] }
  };
  /* The pricing proof line uses "take rate", so the report says once what it means. */
  var TAKE_RATE = 'Take rate is the share of each sale a platform keeps.';
  var PITCH = { text: 'Raising in the next 6 months? My pitch deck review: shubhamverma.in/services/pitch-deck-review/', url: SITE + '/services/pitch-deck-review/' };

  /* Questions. kind: number, money (can be skipped), or tap. area -1 = asked but not scored (label is shown in place of the area).
     A tap option: t = the label, p = points, line = the plain sentence the report quotes back when the option loses points.
     An option can carry its own title and short, where the leak's usual name would not fit the answer.
     show = the words on the button, where they differ from t. t stays what is scored and what goes to the Sheet.
     The points on q7 and q8 are graded by the answer. The thresholds are my judgement and vary by type of product. */
  var QUESTIONS = [
    { id: 'b0', area: -1, label: 'About you', kind: 'tap', max: 0, text: 'What are you building?', options: [
      { t: 'Consumer app', p: 0 }, { t: 'Fintech', p: 0 }, { t: 'Creator or edtech', p: 0 }, { t: 'D2C', p: 0 }, { t: 'B2B SaaS', p: 0 }, { t: 'Other', p: 0 }] },
    { id: 'q1', area: 0, kind: 'tap', max: 10, text: 'Can you say who it is for and what problem it solves, in one sentence?', options: [
      { t: 'Yes, and customers say it back in their words', p: 10 },
      { t: 'Yes, but each founder says it differently', p: 5, line: 'Each founder says the one line differently.' },
      { t: 'It takes a paragraph', p: 2, line: 'It takes a paragraph to say who it is for and what it solves.' },
      { t: 'Not yet', p: 0, line: 'You cannot yet say who it is for and what it solves in one sentence.' }] },
    { id: 'q2', area: 0, kind: 'tap', max: 10, text: 'How many users or customers did you speak to in the last 30 days?', options: [
      { t: '10 or more', p: 10 },
      { t: '4 to 9', p: 6, line: 'You spoke to 4 to 9 users in the last 30 days.' },
      { t: '1 to 3', p: 3, line: 'You spoke to 1 to 3 users in the last 30 days.' },
      { t: 'None', p: 0, line: 'You spoke to no users in the last 30 days.' }] },
    { id: 'q3', area: 1, kind: 'number', max: 0, text: 'How many new users or customers do you get in a month?', hint: 'A rough number is fine. Count signups, installs or new customers, whichever you track. Type 0 if you have not launched.', unit: 'new users a month' },
    { id: 'q4', area: 1, kind: 'tap', max: 10, text: 'Where do most of them come from?', options: [
      { t: 'Two or three channels', p: 10 },
      { t: 'Mostly paid ads', p: 5, line: 'Most of your new users come from paid ads.', cost: 'Most of them depend on paid ads.' },
      { t: 'Mostly referrals and word of mouth', p: 5, line: 'Most of your new users come from referrals and word of mouth.', cost: 'Most of them depend on people who already know you.' },
      { t: 'Mostly the founders\' own network', p: 3, line: 'Most of your new users come from the founders\' own network.', cost: 'Most of them depend on who the founders know.' },
      { t: 'I am not sure', p: 0, line: 'You are not sure where your new users come from.', cost: 'You cannot say where they come from.' }] },
    { id: 'q5', area: 1, kind: 'tap', max: 10, text: 'Do you know what one new customer costs you?', options: [
      { t: 'Yes, by channel', p: 10 },
      { t: 'One blended number', p: 5, line: 'You know one blended cost for a new customer, not the cost by channel.', title: 'You do not know what a customer costs by channel', short: 'not knowing my customer cost by channel' },
      { t: 'No', p: 0, line: 'You do not know what one new customer costs you.' }] },
    { id: 'q6', area: 2, kind: 'tap', max: 10, text: 'Have you named the one action that shows a new user got value?', hint: 'For example: a first order, a first payment received, a first lesson finished.', options: [
      { t: 'Yes, and we track it', p: 10 },
      { t: 'We know it but do not track it', p: 5, line: 'You know your first value action but do not track it.', title: 'The first value moment is not tracked', short: 'not tracking first value' },
      { t: 'No', p: 0, line: 'You have not named the one action that shows a new user got value.' }] },
    { id: 'q7', area: 2, kind: 'tap', max: 10, text: 'Out of 10 people who sign up, how many reach that action?', options: [
      { t: '7 or more', p: 10, rate: 0.7, say: '7 in 10', note: ' "7 or more" is counted as 7 in 10.' },
      { t: '4 to 6', p: 7, rate: 0.5, say: '5 in 10', note: ' "4 to 6" is counted as 5 in 10.', line: '4 to 6 of every 10 signups reach first value.' },
      { t: '1 to 3', p: 4, rate: 0.2, say: '2 in 10', note: ' "1 to 3" is counted as 2 in 10.', line: '1 to 3 of every 10 signups reach first value.' },
      { t: 'Less than 1', p: 2, rate: 0.05, say: 'less than 1 in 10', note: ' "Less than 1" is counted as 1 in 20.', line: 'Less than 1 of every 10 signups reaches first value.' },
      { t: 'I do not know', p: 0, rate: null, line: 'You do not know how many signups reach first value.' }] },
    { id: 'q8', area: 3, kind: 'tap', max: 10, text: 'Out of 10 new users, how many are still active after 30 days?', options: [
      { t: '5 or more', p: 10, rate: 0.5, say: '5 in 10', note: ' "5 or more" is counted as 5 in 10.' },
      { t: '3 or 4', p: 7, rate: 0.35, say: '3 or 4 in 10', note: ' "3 or 4" is counted as 3.5 in 10.', line: '3 or 4 of every 10 new users are still active after 30 days.' },
      { t: '1 or 2', p: 4, rate: 0.15, say: '1 or 2 in 10', note: ' "1 or 2" is counted as 1.5 in 10.', line: '1 or 2 of every 10 new users are still active after 30 days.' },
      { t: 'Less than 1', p: 2, rate: 0.05, say: 'less than 1 in 10', note: ' "Less than 1" is counted as 1 in 20.', line: 'Less than 1 of every 10 new users is still active after 30 days.' },
      { t: 'I do not know', p: 0, rate: null, line: 'You do not know how many new users are still active after 30 days.' }] },
    { id: 'q9', area: 3, kind: 'tap', max: 10, text: 'A user goes quiet. What happens?', options: [
      { t: 'We contact them within a week and ask why', p: 10 },
      { t: 'Automated reminders only', p: 5, line: 'A quiet user gets automated reminders only.', after: 'They get a reminder, and nobody asks them why.' },
      { t: 'Nothing', p: 0, line: 'Nothing happens when a user goes quiet.', after: 'Nobody asks them why.' }] },
    { id: 'q10', area: 4, kind: 'tap', max: 6, text: 'How do you charge today?', options: [
      { t: 'Subscription', show: 'A monthly or yearly fee (subscription)', p: 6, paid: true },
      { t: 'Commission or revenue share', show: 'A cut of each sale (commission)', p: 6, paid: true },
      { t: 'A fee per use or per order', p: 6, paid: true },
      { t: 'A mix of these', p: 6, paid: true },
      { t: 'Free for now, with a date to start charging', p: 3, line: 'Your product is free for now, with a date to start charging.' },
      { t: 'Not charging, and no plan yet', p: 0, line: 'You are not charging, and there is no plan yet.' }] },
    { id: 'q11', area: 4, kind: 'money', max: 0, text: 'What does one paying customer pay you in a month, on average?', hint: 'In rupees. A rough number is fine. Skip it if you are not charging yet. It is used only to show your own numbers back to you.' },
    { id: 'q12', area: 4, kind: 'tap', max: 7, text: 'How was the price set?', options: [
      { t: 'From customer conversations, then tested', p: 7 },
      { t: 'Copied from a rival', p: 3, line: 'Your price was copied from a rival.', how: 'copied from a rival' },
      { t: 'A guess', p: 1, line: 'Your price was a guess.', how: 'a guess' },
      { t: 'No price yet', p: 0, line: 'There is no price yet.' }] },
    { id: 'q13', area: 4, kind: 'tap', max: 7, text: 'Does your revenue grow when your customer grows?', options: [
      { t: 'Yes, we earn more as they use or sell more', p: 7 },
      { t: 'Partly, through higher plans', p: 4, line: 'Your revenue grows with the customer only partly, through higher plans.', cap: ', and it rises only when they move to a higher plan.' },
      { t: 'No, every customer pays the same', p: 1, line: 'Every customer pays you the same, however much they grow.', cap: ', however much they grow.' },
      { t: 'Not charging yet', p: 0, line: 'You are not charging yet.' }] },
    { id: 'r1', area: -1, label: 'Fundraising', kind: 'tap', max: 0, text: 'Are you planning to raise in the next 6 months?', options: [
      { t: 'Yes', p: 0 }, { t: 'No', p: 0 }, { t: 'Not sure', p: 0 }] }
  ];
  var BY_ID = {}; QUESTIONS.forEach(function (q) { BY_ID[q.id] = q; });
  var SCORED = QUESTIONS.filter(function (q) { return q.area >= 0; });

  /* The leaks, in the order that decides which comes first (my judgement: users and retention before channels).
     short = how the founder would say it ("My biggest leak is ..."), keep = what the report says when this is done well. */
  var LEAKS = [
    { id: 'talk', q: 'q2', service: 'gtm', title: 'You are not talking to users', short: 'not talking to users',
      fix: 'Call 10 users in two weeks, including ones who left. Write down their exact words.', time: '2 weeks',
      tasks: ['List 10 users to call, including 3 who left or went quiet.', 'Call them and write down the exact words they use for the problem.', 'Share the notes with the whole team at the end of the week.'],
      keep: ['You talk to users', 'You spoke to 10 or more users in the last 30 days. Keep it a weekly habit.'] },
    { id: 'oneline', q: 'q1', service: 'gtm', title: 'The one line is not clear yet', short: 'an unclear one line pitch',
      fix: 'Write it from the words users used on calls. One sentence: who it is for, and the problem it solves.', time: '1 week',
      tasks: ['Collect the sentences users said about the problem on your last calls.', 'Write one sentence: who it is for and what problem it solves.', 'Say it to 5 users and note what they say back.'],
      keep: ['A clear one line', 'You can say who it is for and what it solves in one sentence, and customers say it back. Check it again after every 10 calls.'] },
    { id: 'retention', q: 'q8', service: 'growth', title: 'Users do not stay', short: 'users not staying',
      fix: 'Call users who left in the last 30 days and ask why. Fix the one reason you hear most.', time: '2 to 4 weeks',
      tasks: ['List the users who signed up last month and are not active now.', 'Call 10 of them and ask why they stopped.', 'Pick the reason you heard most and fix that one first.'],
      keep: ['Users who stay', '5 or more of every 10 new users are still active after 30 days. Keep counting it every month.'] },
    { id: 'quiet', q: 'q9', service: 'growth', title: 'Nobody contacts quiet users', short: 'nobody contacting quiet users',
      fix: 'One person calls or messages every quiet user within a week, and asks why.', time: '1 week',
      tasks: ['Decide how many days without activity counts as quiet for your product.', 'Name one person who contacts every quiet user within a week.', 'Keep one list of the reasons you hear.'],
      keep: ['Quiet users get a call', 'You contact quiet users within a week and ask why. Keep the list of reasons.'] },
    { id: 'valuename', q: 'q6', service: 'growth', title: 'No first value moment is named', short: 'no named first value moment',
      fix: 'Name one action that shows a new user got value. Count it every week.', time: '1 week',
      tasks: ['Ask 5 happy users what made them stay.', 'Name one action that shows a new user got value.', 'Count how many new users reach it, every week.'],
      keep: ['A named first value moment', 'You have named the action that shows a new user got value, and you track it. Review it every quarter.'] },
    { id: 'activation', q: 'q7', service: 'growth', title: 'Signups do not reach first value', short: 'signups not reaching first value',
      fix: 'Watch 5 new users try to reach that action. Remove one step.', time: '2 weeks',
      tasks: ['Watch 5 new users try to reach the first value action, without helping them.', 'Note where each one stops.', 'Remove or shorten the one step where most of them stop.'],
      keep: ['Signups reach first value', '7 or more of every 10 signups reach first value. Keep watching new users every month.'] },
    { id: 'pricebasis', q: 'q12', service: 'pricing', title: 'The price was not set with customers', short: 'a price not set with customers',
      fix: 'Ask your best customers what they would pay for. Then test the price on a few.', time: '2 to 3 weeks',
      tasks: ['Ask 5 of your best customers what they would pay for, and how much.', 'Write one new price or plan from what you heard.', 'Offer it to a few new customers and count who says yes.'],
      keep: ['A price set with customers', 'Your price came from customer conversations and a test. Test again when your product changes.'] },
    { id: 'capped', q: 'q13', service: 'pricing', title: 'Revenue is capped per customer', short: 'revenue capped per customer',
      fix: 'Test a share or usage based charge with a few customers. My free calculator for this is at shubhamverma.in/tools/take-rate-calculator/', time: '4 weeks',
      tasks: ['List your 10 biggest customers and what each pays you today.', 'Work out a share or usage based charge for them. My free calculator for this is on shubhamverma.in/tools/', 'Offer it to 3 of them and note what they say.'],
      keep: ['Revenue that grows with the customer', 'You earn more as your customers use or sell more. Check the share of each sale you keep every quarter.'] },
    { id: 'free', q: 'q10', service: 'pricing', title: 'You are not charging yet', short: 'not charging yet',
      fix: 'Put a price in front of 5 users this month.', time: '30 days',
      tasks: ['Pick the 5 users who use the product most.', 'Show each of them a price and ask them to pay.', 'Write down who paid, who refused, and why.'],
      keep: ['You charge for it', 'You are charging today. Review the price once every six months.'] },
    { id: 'channel', q: 'q4', service: 'gtm', title: 'Growth depends on one channel', short: 'depending on one channel',
      fix: 'Add one channel and test it for 30 days.', time: '30 days',
      tasks: ['Write down where each of last month\'s new users came from.', 'Pick one new channel and try it for 30 days.', 'At the end, count new users and paying customers from each channel.'],
      keep: ['More than one channel', 'Your new users come from two or three channels. Keep counting each one.'] },
    { id: 'cac', q: 'q5', service: 'growth', title: 'You do not know what a customer costs', short: 'not knowing what a customer costs',
      fix: 'Count last month\'s spend and new customers by channel.', time: '1 day',
      tasks: ['Add up last month\'s spend on each channel, with tools and people.', 'Count the new customers each channel brought.', 'Divide one by the other, and do it again on the first of every month.'],
      keep: ['You know what a customer costs', 'You know the cost of a new customer by channel. Put money where it is lowest.'] }
  ];
  /* Only when the founder gets no new users at all. It always comes first. */
  var ZERO = { id: 'zero', q: 'q3', service: 'gtm', title: 'You need users first', short: 'no new users yet',
    fix: 'Start with the people who have the problem today. Talk to them before you build more.', time: 'Start this week',
    tasks: ['List 20 people who have the problem today.', 'Call 10 of them and ask how they handle it now.', 'Offer the product to the 3 who feel it most, by hand if you have to.'] };
  /* With no users, the leaks about finding them come before the leaks about keeping them. */
  var ZERO_FIRST = ['talk', 'oneline', 'channel'];
  /* When nothing is charged, one leak says so. The two leaks about how the price works are left out. */
  var NEEDS_PRICE = ['pricebasis', 'capped'];
  /* Weeks for a report with fewer than 3 leaks. */
  var HOLD = [
    { title: 'Check the basics still hold', tasks: ['Count last month\'s new users and where each came from.', 'Count how many reached first value, and how many are still active.', 'Call 5 users, including one who went quiet.'] },
    { title: 'Write it down', tasks: ['Write your one line, your first value action and your price on one page.', 'Share the page with the whole team.', 'Ask one team member to explain it back, and note where they get stuck.'] },
    { title: 'Find the next 5 points', tasks: ['Read the area scores in this report and pick the lowest one.', 'Pick one habit in that area and write it down for the team.', 'Put one name and one date next to it.'] }
  ];
  var MEASURE = { title: 'Measure', tasks: ['Count the month\'s new users.', 'Count how many reached first value and how many are still active.', 'Count paying customers and revenue. Compare all three with the answers you gave today.'] };
  var BANDS = [
    { key: 'every_step', name: 'Leaking at every step', min: 0, line: ' is losing users at almost every stage, from the first visit to the first payment.' },
    { key: 'middle', name: 'Leaking in the middle', min: 40, line: ' gets users, but too many drop off before they stay and pay.' },
    { key: 'tight', name: 'Mostly tight', min: 70, line: ' has the basics in place. The leaks that are left are small and quick to fix.' }
  ];
  var NO_USERS = 'No number here yet, because you get no new users in a month.';

  /* ── numbers and words ── */
  function inr(n) { var s = String(Math.round(n)); if (s.length <= 3) return s; return s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3); }
  function rs(n) { return 'Rs ' + inr(n); }
  /* a figure in a sentence: from Rs 1 lakh up it shows in lakh and crore (Rs 9.6 lakh, Rs 1.5 crore) */
  function money(v) {
    if (Math.round(v) < 100000) return rs(v);
    var unit = function (x, word) { return 'Rs ' + x.toFixed(1).replace(/\.0$/, '') + ' ' + word; };
    return v < 9995000 ? unit(v / 100000, 'lakh') : unit(v / 10000000, 'crore');
  }
  /* a count that may not be whole: 48, 2.5, "less than 1" */
  function cnt(n) { if (n <= 0) return '0'; if (n < 1) return 'less than 1'; if (n >= 10 || Math.abs(n - Math.round(n)) < 0.05) return inr(n); return (Math.round(n * 10) / 10).toFixed(1); }
  function plural(n, one, many) { return n === 1 ? one : many; }
  function lower(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function upper(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function num(v) { if (typeof v === 'number') return isFinite(v) ? v : NaN; var s = String(v == null ? '' : v).replace(/[,\s]/g, '').replace(/^rs\.?/i, ''); if (!/^\d+(\.\d+)?$/.test(s)) return NaN; return parseFloat(s); }

  /* Is this question answered well enough to move on? */
  function answered(a, q) {
    var v = a ? a[q.id] : undefined;
    if (q.kind === 'tap') return typeof v === 'number' && v >= 0 && v < q.options.length && v % 1 === 0;
    if (q.kind === 'money') return v === 'skip' || (num(v) > 0 && num(v) <= 1e12);
    return num(v) >= 0 && num(v) <= 1e7 && num(v) % 1 === 0;
  }
  function complete(a) { return QUESTIONS.every(function (q) { return answered(a, q); }); }
  function firstOpen(a) { for (var i = 0; i < QUESTIONS.length; i++) if (!answered(a, QUESTIONS[i])) return i; return QUESTIONS.length; }
  /* the answer as words, for the Sheet and the PDF */
  function answerText(a, q) {
    if (!answered(a, q)) return '';
    if (q.kind === 'tap') return q.options[a[q.id]].t;
    if (q.kind === 'money') return a[q.id] === 'skip' ? 'Skipped' : rs(num(a[q.id]));
    return inr(num(a[q.id]));
  }
  function points(a, q) { return q.kind === 'tap' ? q.options[a[q.id]].p : 0; }

  /* The founder's own numbers, and the only sums the report makes from them. */
  function facts(a) {
    var N = num(a.q3), act = BY_ID.q7.options[a.q7], ret = BY_ID.q8.options[a.q8], paid = !!BY_ID.q10.options[a.q10].paid;
    var P = a.q11 === 'skip' ? null : num(a.q11);
    return {
      N: N, paid: paid, P: paid ? P : null,
      act: act.rate, actSay: act.say || '', actNote: act.note || '',
      ret: ret.rate, retSay: ret.say || '', retNote: ret.note || '',
      never: act.rate == null ? null : N * (1 - act.rate),     /* new users who never reach first value = new users x (1 - their "out of 10" answer) */
      stay: ret.rate == null ? null : N * ret.rate,            /* still active after 30 days = new users x their "out of 10" answer */
      gone: ret.rate == null ? null : N * (1 - ret.rate),
      onemore: paid && P != null ? N * 0.1 * P : null          /* "if 1 more in 10 stayed" = new users x 0.1 x what one paying customer pays in a month */
    };
  }
  function users(n) { return inr(n) + ' new ' + plural(n, 'user', 'users'); }
  function whatIf(f) { return f.onemore == null || f.N === 0 ? '' : 'If 1 more in every 10 new users stayed, and each paid your average of ' + money(f.P) + ' a month, that is ' + money(f.onemore) + ' a month.'; }
  var IF_NOTE = ' The "if" assumes each of them pays your average.';

  /* One leak, written out for this founder: what is happening, what it costs (their numbers only), the assumption. */
  function writeLeak(def, a, f) {
    var q = BY_ID[def.q], o = q.kind === 'tap' ? q.options[a[def.q]] : null;
    var line = o ? o.line : '', cost = '', assume = '', whatif = '';
    switch (def.id) {
      case 'zero':
        line = 'You get no new users in a month.';
        cost = 'With no new users, there is nothing for retention or pricing to work on. Users come first.';
        break;
      case 'talk':
        cost = 'Every other fix in this report starts from what users tell you. No figure for this one.';
        break;
      case 'oneline':
        cost = 'If you cannot say it in one line, a new user cannot repeat it to the next one. No figure for this one.';
        break;
      case 'retention':
        if (f.N === 0) { cost = NO_USERS; break; }
        if (f.ret == null) { cost = 'You get ' + users(f.N) + ' a month, and you do not know how many stay.'; assume = 'No count, because the 30 day number is not known.'; break; }
        cost = 'About ' + cnt(f.stay) + ' of your ' + users(f.N) + ' a month ' + (f.stay >= 1 && f.stay < 1.05 ? 'is' : 'are') + ' still active after 30 days. About ' + cnt(f.gone) + ' ' + (f.gone >= 1 && f.gone < 1.05 ? 'is' : 'are') + ' not.';
        assume = 'Uses your own answer: ' + f.retSay + ' still active.' + f.retNote;
        whatif = whatIf(f); if (whatif) assume += IF_NOTE;
        break;
      case 'quiet':
        if (f.N === 0) { cost = NO_USERS; break; }
        if (f.gone == null) { cost = 'You get ' + users(f.N) + ' a month, and you do not know how many go quiet. ' + o.after + ' No figure for this one.'; break; }
        cost = 'About ' + cnt(f.gone) + ' of your ' + users(f.N) + ' a month ' + (f.gone >= 1 && f.gone < 1.05 ? 'goes' : 'go') + ' quiet within 30 days. ' + o.after;
        assume = 'Uses your own answer: ' + f.retSay + ' still active.' + f.retNote;
        break;
      case 'valuename':
        cost = 'Until it is named and tracked, you cannot count how many new users get value. No figure for this one.';
        break;
      case 'activation':
        if (f.N === 0) { cost = NO_USERS; break; }
        if (f.never == null) { cost = 'You get ' + users(f.N) + ' a month, and you do not know how many reach first value.'; assume = 'No count, because the number is not known.'; break; }
        cost = 'About ' + cnt(f.never) + ' of your ' + users(f.N) + ' a month never ' + (f.never >= 1 && f.never < 1.05 ? 'reaches' : 'reach') + ' first value.';
        assume = 'Uses your own answer: ' + f.actSay + ' reach it.' + f.actNote;
        break;
      case 'pricebasis':
        cost = (f.P != null && o.how ? 'Each paying customer pays you about ' + money(f.P) + ' a month, at a price that was ' + o.how + '. ' : '') + 'No figure for what a tested price would bring. I will not invent one.';
        break;
      case 'capped':
        cost = (f.P != null && o.cap ? 'Each paying customer pays you about ' + money(f.P) + ' a month' + o.cap + ' ' : '') + 'No figure for what a share based charge would bring. I will not invent one.';
        break;
      case 'free':
        cost = (f.N > 0 ? 'You get ' + users(f.N) + ' a month, and none of them is asked to pay. ' : '') + 'No rupee figure, because there is no price yet.';
        break;
      case 'channel':
        cost = f.N === 0 ? NO_USERS : 'You get ' + users(f.N) + ' a month. ' + o.cost + ' No rupee figure for this one.';
        break;
      case 'cac':
        cost = 'Without a cost for each channel, you cannot tell which channel is worth more money. No figure for this one.';
        break;
    }
    var s = SERVICES[def.service];
    return { id: def.id, q: def.q, area: q.area, title: (o && o.title) || def.title, short: (o && o.short) || def.short, line: line, what: 'You said ' + lower(line), cost: cost, assume: assume, whatif: whatif,
      fix: def.fix, time: def.time, tasks: def.tasks.slice(), service: { key: def.service, name: s.name, url: s.url } };
  }

  /* Points, areas, band, and the leaks in order. */
  function score(a) {
    var areas = [0, 0, 0, 0, 0], lost = {};
    SCORED.forEach(function (q) { var p = points(a, q); areas[q.area] += p; if (q.max && p < q.max) lost[q.id] = { got: p, max: q.max, big: (q.max - p) / q.max >= 0.5 }; });
    var total = areas.reduce(function (x, y) { return x + y; }, 0);
    var band = BANDS[0]; BANDS.forEach(function (b) { if (total >= b.min) band = b; });
    return { total: total, areas: areas, lost: lost, band: band };
  }
  function rankLeaks(a, s, f) {
    var defs = LEAKS.filter(function (d) { return s.lost[d.q]; });
    if (!f.paid) defs = defs.filter(function (d) { return NEEDS_PRICE.indexOf(d.id) === -1; });
    if (f.N === 0) defs = defs.filter(function (d) { return ZERO_FIRST.indexOf(d.id) !== -1; }).concat(defs.filter(function (d) { return ZERO_FIRST.indexOf(d.id) === -1; }));
    var big = defs.filter(function (d) { return s.lost[d.q].big; }), small = defs.filter(function (d) { return !s.lost[d.q].big; });
    var out = big.concat(small).map(function (d) { var l = writeLeak(d, a, f); l.big = s.lost[d.q].big; return l; });
    if (f.N === 0) { var z = writeLeak(ZERO, a, f); z.big = true; out.unshift(z); }
    return out;
  }

  function clean(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 80); }
  /* The whole report for one set of answers. contact = { name, company } may be missing: the score screen shows before the form. */
  function report(a, contact, when) {
    var c = contact || {}, name = clean(c.name, 60), company = clean(c.company, 80);
    var s = score(a), f = facts(a), leaks = rankLeaks(a, s, f), top = leaks.slice(0, 3), who = company || 'Your startup';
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
    var numbers = [users(f.N) + ' a month.',
      f.act == null ? 'You do not know how many signups reach first value.' : upper(f.actSay) + ' signups reach first value.',
      f.ret == null ? 'You do not know how many new users stay 30 days.' : upper(f.retSay) + ' new users are still active after 30 days.',
      !f.paid ? 'Not charging yet.' : f.P == null ? 'Revenue per paying customer: skipped.' : 'A paying customer pays about ' + money(f.P) + ' a month.'];
    var svcKey = top.length ? top[0].service.key : 'growth', svc = SERVICES[svcKey];
    var more = leaks.length - 1;
    return {
      title: TITLE, fallback: 'Your startup',
      name: name, company: company, date: dateWords(when || new Date()),
      building: answerText(a, BY_ID.b0), raising: answerText(a, BY_ID.r1),
      score: s.total, band: { key: s.band.key, name: s.band.name },
      headline: f.N === 0 ? who + ' needs users first. Retention and pricing come after.' : s.total === 100 ? who + ' has no leaks on these answers. The job now is to hold it.' : who + s.band.line,
      weakest: s.total === 100 ? 'No weak area on these answers.' : 'Your weakest area: ' + AREAS[weakest] + ', ' + s.areas[weakest] + ' of 20.',
      biggest: top.length ? 'Your biggest leak: ' + top[0].title + '.' : 'No leaks on these answers.',
      areas: areas, numbers: numbers, leaks: leaks, top: top, keeps: keeps, plan: plan,
      teaser: more >= 2 ? 'Your full report has 2 more leaks and a 30 day plan.' : more === 1 ? 'Your full report has 1 more leak and a 30 day plan.' : leaks.length ? 'Your full report has your score in each area and a 30 day plan.' : 'Your full report has what to keep doing and a 30 day plan.',
      service: { key: svcKey, name: svc.name, url: SITE + svc.url, how: svc.how.slice(), proof: svc.proof[0] + ' ' + svc.proof[1] + '. ' + svc.proof[2] + (svcKey === 'pricing' ? ' ' + TAKE_RATE : ''),
        intro: top.length ? 'your biggest leak is covered by my ' + svc.say + ' offer. I do it with your own team, in this order.' : 'nothing is leaking on your answers. If you want a second pair of eyes, this is how my ' + svc.say + ' offer runs.' },
      /* a founder who plans to raise gets one more line on the last page */
      extra: a.r1 === 0 ? { text: PITCH.text, url: PITCH.url } : null,
      file: fileName(company)
    };
  }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function dateWords(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  /* Startup-Growth-Leak-Report-<Company>.pdf, with nothing a file system dislikes */
  function fileName(company) {
    var c = clean(company, 60), safe;
    try { safe = c.replace(new RegExp('[^\\p{L}\\p{N}]+', 'gu'), '-'); } catch (e) { safe = c.replace(/[^A-Za-z0-9]+/g, '-'); }
    safe = safe.replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
    return 'Startup-Growth-Leak-Report' + (safe ? '-' + safe : '') + '.pdf';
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
    if (company.length < 2) errors.company = 'Enter your startup or company name.';
    if (!ph.ok) errors.whatsapp = ph.error;
    if (!em.ok) errors.email = em.error;
    if (!v.consent) errors.consent = 'Tick the box so I can save your details and send the report.';
    return { ok: !Object.keys(errors).length, errors: errors, contact: { name: name, company: company, whatsapp: ph.value, email: em.value } };
  }

  /* The message the founder sends me after the download. */
  function message(rep, url) {
    return 'Hi Shubham, I just got my ' + TITLE + ' for ' + rep.company + '. My score was ' + rep.score + '. ' +
      (rep.top.length ? 'My biggest leak is ' + rep.top[0].short + '.' : 'It found no leaks.') + ' Can we talk?\n\nSource: ' + url;
  }
  function newId() {
    var a = '';
    try { var b = new Uint8Array(12); (root.crypto || root.msCrypto).getRandomValues(b); for (var i = 0; i < b.length; i++) a += ('0' + b[i].toString(16)).slice(-2); } catch (e) { a = ''; }
    /* no crypto in this browser: one Math.random() in base 36 can come out short (about 1 in 130 gives 9 characters or fewer),
       so draw until there are 12 */
    if (!a) { for (var n = 0; a.length < 12 && n < 40; n++) a += Math.random().toString(36).slice(2); a = (a + '000000000000').slice(0, 12); }
    return 'sglr-' + Date.now().toString(36) + '-' + a;
  }
  /* The row for the "Startup leads" tab of the Sheet. where = { landing, source } from the visit. */
  function leadRow(a, rep, contact, where, id, when) {
    var row = { kind: 'lead', report: 'startup', lead_id: id, sent_at: (when || new Date()).toISOString(), name: contact.name, company: contact.company, whatsapp: contact.whatsapp, email: contact.email,
      building: answerText(a, BY_ID.b0), raising: answerText(a, BY_ID.r1),
      score: rep.score, band: rep.band.name, leak_1: rep.top[0] ? rep.top[0].title : '', leak_2: rep.top[1] ? rep.top[1].title : '', leak_3: rep.top[2] ? rep.top[2].title : '',
      leak_1_short: rep.top[0] ? rep.top[0].short : '',
      score_positioning: rep.areas[0].pts, score_acquisition: rep.areas[1].pts, score_activation: rep.areas[2].pts, score_retention: rep.areas[3].pts, score_pricing: rep.areas[4].pts,
      landing_page: clean(where && where.landing, 120) || '/tools/startup-growth-leak-report/', source: clean(where && where.source, 160) || 'direct', consent: 'yes', page: PAGE, website: '',
      /* "How did you find me?" is optional. The script on the Sheet puts both answers in the Notes column. */
      found_via: clean(where && where.found, 60), found_asked: clean(where && where.asked, 200) };
    SCORED.forEach(function (q) { row[q.id] = answerText(a, q); });
    return row;
  }

  var api = { money: money, ENDPOINT: ENDPOINT, PAGE: PAGE, TITLE: TITLE, WA_NUMBER: WA_NUMBER, AREAS: AREAS, QUESTIONS: QUESTIONS, SCORED: SCORED, LEAKS: LEAKS, ZERO: ZERO, BANDS: BANDS, SERVICES: SERVICES, HOLD: HOLD, MEASURE: MEASURE, PITCH: PITCH,
    inr: inr, rs: rs, num: num, answered: answered, complete: complete, firstOpen: firstOpen, answerText: answerText, score: score, facts: facts, report: report,
    fileName: fileName, cleanPhone: cleanPhone, cleanEmail: cleanEmail, checkForm: checkForm, message: message, leadRow: leadRow, newId: newId };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svStartupLeak = api;

  /* ═══════════════ The page ═══════════════ */
  var box = document.getElementById('glr');
  if (!box) return;
  var $ = function (id) { return document.getElementById(id); };
  var STEPS = ['start'].concat(QUESTIONS.map(function (q) { return q.id; })).concat(['score', 'done']);
  var KEY = 'sv_sglr', QUEUE = 'sv_sglr_queue';
  var canonical = document.querySelector('link[rel="canonical"]'), pageUrl = canonical ? canonical.href : PAGE;
  var track = function (name, extra) { try { if (root.svTrack) root.svTrack(name, Object.assign({ location: 'tool', tool_name: 'startup-growth-leak-report' }, extra || {})); } catch (e) { /* analytics never breaks the report */ } };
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
    if (q.kind === 'money') paintMoney();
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
    } else if (t.hasAttribute('data-next')) {
      commit(BY_ID[t.getAttribute('data-next')]);
    } else if (t.hasAttribute('data-skip')) {
      st.a.q11 = 'skip'; $('glr-q11').value = ''; paintMoney(); fieldError('glr-q11', ''); save(); next();
    }
  });
  function commit(q) {
    var input = $('glr-' + q.id), raw = input.value.trim(), n = num(raw), err = '';
    if (q.kind === 'number') { if (raw === '' || isNaN(n) || n % 1 !== 0) err = 'Type a whole number. 0 is fine if you get none.'; else if (n > 1e7) err = 'That looks too high. Type your new users for one month.'; }
    else if (q.kind === 'money') { if (raw === '' || isNaN(n) || n <= 0) err = 'Type an amount in rupees, or press Skip.'; else if (n > 1e12) err = 'That looks too high. Type one month for one customer, in rupees.'; }
    fieldError('glr-' + q.id, err);
    if (err) { input.focus(); return; }
    st.a[q.id] = n; save(); next();
  }
  box.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !e.target || e.target.tagName !== 'INPUT') return;
    var id = e.target.id.replace('glr-', '');
    if (BY_ID[id]) { e.preventDefault(); commit(BY_ID[id]); }
  });
  box.addEventListener('input', function (e) { if (e.target && e.target.id === 'glr-q11') paintMoney(); if (e.target && /^glr-q(3|11)$/.test(e.target.id)) fieldError(e.target.id, ''); });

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
    return post({ kind: 'pdf', report: 'startup', lead_id: id, name: c.name, company: c.company, email: c.email, score: rep.score, file: rep.file, pdf: base64, website: '' }, 30000)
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
        build(rep).then(function (pdf) { if (pdf) post({ kind: 'pdf', report: 'startup', lead_id: it.id, name: it.contact.name, company: it.contact.company, email: it.contact.email, score: rep.score, file: rep.file, pdf: pdf.base64, website: '' }, 30000).then(function (done) { if (done) queueMark(it.id, 'pdf'); }); });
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
