// Writes the markup for each free tool into content/tools/<slug>.html, with the starting result already in it,
// using the tool's own sums from /js. That keeps the HTML a crawler sees and the numbers the script shows in step.
// Run `npm run tools` after changing a tool's starting values or data/whatsapp-rates.json, then `npm run build`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const at = (...p) => path.join(root, ...p);
const SITE = 'https://shubhamverma.in';
const WA = 'https://wa.me/919591111111';
const ARROW = fs.readFileSync(at('layouts', 'components', 'arrow.html'), 'utf8').trim();
const EXAMPLE = 'Example values. Put in your own numbers for a real answer.';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const field = (id, label, value, attrs = '', hint = '') => `<div class="tool-field">
  <label for="${id}">${label}</label>
  <input id="${id}" name="${id}" type="number" inputmode="decimal" min="0" ${attrs} value="${value}"${hint ? ` aria-describedby="${id}-hint"` : ''}/>
${hint ? `  <p class="calc-hint" id="${id}-hint">${hint}</p>\n` : ''}</div>`;
const shareBtn = (id, text, label = 'Send my numbers to Shubham') => `<a class="btn btn-dk" id="${id}" data-tool-share href="${WA}?text=${esc(encodeURIComponent(text))}" target="_blank" rel="noopener"><span class="btn-label">${label}</span>${ARROW}</a>`;
const pad = (html, n) => html.split('\n').map(l => l ? ' '.repeat(n) + l : l).join('\n');
const out = (slug, html) => { fs.writeFileSync(at('content', 'tools', slug + '.html'), html.replace(/[ \t]+$/gm, '')); console.log('tools: content/tools/' + slug + '.html'); };

/* ── T01 IndiaMART vs your own website ── */
{
  const slug = 'indiamart-vs-website-calculator', T = require(at('js', slug + '.js')), d = T.DEFAULTS;
  const r = T.calc(d), h = T.hints(r), g = T.gains(r), run = T.runLine(r), hl = T.headline(r, true), sp = T.spend(r);
  const table = n => {
    const y = 'y' + n, p = r[y], a = T.show(p.im), b = T.show(p.web), w = T.winners(p);
    const row = (text, k, key) => `    <tr><th scope="row">${text}</th><td id="imw-${y}-im-${k}">${a[key]}</td><td id="imw-${y}-web-${k}"${w[key] === 'web' ? ' class="calc-win"' : ''}>${b[key]}</td></tr>`;
    return `<table class="calc-table">
  <caption>Over ${n} ${n === 1 ? 'year' : 'years'}</caption>
  <thead><tr><th scope="col">&nbsp;</th><th scope="col">IndiaMART</th><th scope="col">Your website</th></tr></thead>
  <tbody>
${row('Total cost', 'cost', 'cost')}
${row('Cost per real enquiry', 'real', 'costPerReal')}
${row('Orders', 'orders', 'orders')}
${row('Cost per order', 'order', 'costPerOrder')}
${row('Sales', 'sales', 'sales')}
${row('Revenue per rupee spent', 'rev', 'revenuePerRupee')}
  </tbody>
</table>`;
  };
  const w5 = T.winners(r.y5), a5 = T.show(r.y5.im), b5 = T.show(r.y5.web), off = v => v ? '' : ' hidden';
  out(slug, `    <div class="calc rv" data-clarity-mask="true">
      <h2 class="pg-h2 calc-title" id="calculator">Put in your <em>numbers</em></h2>
      <p class="calc-example" id="imw-example">${EXAMPLE}</p>
      <form class="tool-panel calc-panel" id="imw-form" novalidate>
        <div class="calc-group" role="group" aria-labelledby="imw-im-h">
          <h3 class="calc-group-h" id="imw-im-h">IndiaMART</h3>
${pad(field('imw-im-cost', 'IndiaMART package per year (Rs)', d.imCostYear, 'step="1000"'), 10)}
${pad(field('imw-im-enq', 'Enquiries per month from IndiaMART', d.imEnquiries, 'step="1"'), 10)}
        </div>
        <div class="calc-group" role="group" aria-labelledby="imw-web-h">
          <h3 class="calc-group-h" id="imw-web-h">Your own website</h3>
${pad(field('imw-web-build', 'Website one time build cost (Rs)', d.webBuild, 'step="1000"', h.webBuild), 10)}
${pad(field('imw-web-upkeep', 'Upkeep and basic SEO per month (Rs)', d.webUpkeep, 'step="500"', h.webUpkeep), 10)}
${pad(field('imw-web-enq', 'Enquiries per month from your website', d.webEnquiries, 'step="1"'), 10)}
        </div>
        <div class="calc-wide">
${pad(field('imw-aov', 'Average order value (Rs)', d.aov, 'step="1000"'), 10)}
        </div>
        <details class="calc-more">
          <summary>Adjust assumptions</summary>
          <div class="calc-more-grid">
${pad(field('imw-web-ads', 'Ads per month, if you run any (Rs)', d.webAds, 'step="1000"', h.webAds), 12)}
${pad(field('imw-web-growth', 'Assumption: website enquiries grow each year as Google finds you (%)', d.webGrowth, 'max="200" step="1"', h.webGrowth), 12)}
            <p class="calc-more-note">The close rate for IndiaMART starts lower than for your website. IndiaMART says a <a href="https://help.indiamart.com/knowledge-base/buy-lead" target="_blank" rel="noopener">BuyLead</a> is shared with the suppliers dealing in that product. An enquiry on your own website comes only to you.</p>
${pad(field('imw-im-junk', 'IndiaMART: junk or price only enquiries (%)', d.imJunk, 'max="100" step="1"'), 12)}
${pad(field('imw-web-junk', 'Website: junk enquiries (%)', d.webJunk, 'max="100" step="1"'), 12)}
${pad(field('imw-im-close', 'IndiaMART: close rate on real enquiries (%)', d.imClose, 'max="100" step="0.5"'), 12)}
${pad(field('imw-web-close', 'Website: close rate on real enquiries (%)', d.webClose, 'max="100" step="0.5"'), 12)}
${pad(field('imw-minutes', 'Time spent on each enquiry (minutes)', d.minutes, 'step="1"'), 12)}
${pad(field('imw-staff', 'Monthly cost of the person handling leads (Rs)', d.staffCost, 'step="1000"', h.staff), 12)}
          </div>
        </details>
        <div class="tool-result calc-compare" id="imw-result" role="region" aria-label="Result">
          <p class="calc-kicker" id="imw-kicker"${off(hl.kicker)}>${hl.kicker}</p>
          <p class="calc-headline${hl.win === 'web' ? ' calc-win' : ''}" id="imw-headline" aria-live="polite"><span id="imw-head-pre">${hl.pre}</span> <span class="calc-headline-n" id="imw-head-n" data-count${off(hl.amount)}>${hl.amount}</span> <span id="imw-head-post">${hl.post}</span></p>
          <p class="calc-keep" id="imw-keep"${off(hl.keep)}>${hl.keep}</p>
          <p class="calc-spend" id="imw-spend"><span id="imw-spend-lead">${sp.lead}</span> <span class="calc-win" id="imw-spend-more">${sp.more}</span><span id="imw-spend-tail">${sp.tail}</span></p>
          <p class="calc-assumes" id="imw-assumes">${T.assumes(r)}</p>
          <div class="calc-cpo">
            <p class="calc-cpo-h">Cost per order over 5 years</p>
            <p class="calc-cpo-i"><span class="calc-cpo-k">IndiaMART</span> <span class="calc-cpo-n" id="imw-cpo-im">${a5.costPerOrder}</span></p>
            <p class="calc-cpo-i"><span class="calc-cpo-k">Your own website</span> <span class="calc-cpo-n${w5.costPerOrder === 'web' ? ' calc-win' : ''}" id="imw-cpo-web">${b5.costPerOrder}</span></p>
          </div>
          <div class="calc-periods">
${T.PERIODS.map(n => pad(table(n), 12)).join('\n')}
          </div>
          <p class="calc-run${run.win ? ' calc-win' : ''}" id="imw-run">${run.text}</p>
          <p class="calc-run-note" id="imw-run-note">${run.note}</p>
          <div class="calc-gains">
            <h3 class="calc-gains-h">What your website gives you that IndiaMART cannot</h3>
            <ul>
              <li><strong>Leads that come only to you</strong><br/><b id="imw-gain-year">${g.yearOnly}</b> enquiries in the first year from your own website, not shared with other suppliers.</li>
              <li><strong>Enquiries keep coming if you stop paying</strong><br/>Your IndiaMART package brings <b id="imw-gain-im">${g.imMonth}</b> enquiries a month, and it ends when you stop paying. Your website stays yours.</li>
              <li><strong>You own the list</strong><br/><b id="imw-gain-list">${g.list}</b> contacts over 3 years that you can follow up and remarket to.</li>
              <li><strong>Every rupee also builds your brand on Google</strong></li>
            </ul>
          </div>
          <div class="btn-row">
            ${shareBtn('imw-share', T.message(r, `${SITE}/tools/${slug}/`))}
          </div>
        </div>
      </form>
    </div>
`);
}

/* ── T02 slow follow up ── */
{
  const slug = 'follow-up-leak-calculator', T = require(at('js', slug + '.js')), d = T.DEFAULTS;
  const r = T.calc(d), s = T.show(r), h = T.hints(r);
  const row = (text, id, v) => `              <tr><th scope="row">${text}</th><td id="${id}">${v}</td></tr>`;
  out(slug, `    <div class="calc rv" data-clarity-mask="true">
      <h2 class="pg-h2 calc-title" id="calculator">Put in your <em>numbers</em></h2>
      <p class="calc-example" id="ful-example">${EXAMPLE}</p>
      <form class="tool-panel calc-panel" id="ful-form" novalidate>
${pad(field('ful-enq', 'New enquiries per month', d.enquiries, 'step="1"'), 8)}
${pad(field('ful-fast', 'Contacted within 1 hour (%)', d.fastPct, 'max="100" step="1"', h.fast), 8)}
${pad(field('ful-close-fast', 'Close rate when contacted within 1 hour (%)', d.closeFast, 'max="100" step="0.5"'), 8)}
${pad(field('ful-close-late', 'Close rate when contacted later (%)', d.closeLate, 'max="100" step="0.5"'), 8)}
        <div class="calc-wide">
${pad(field('ful-aov', 'Average order value (Rs)', d.aov, 'step="1000"', h.aov), 10)}
        </div>
        <div class="tool-result" id="ful-result" role="region" aria-label="Result">
          <div class="calc-heads">
            <div>
              <p class="calc-head-k">Lost each month</p>
              <p class="tool-result-n${s.lostRevenueMonth.length >= 9 ? ' calc-len-m' : ''}" id="ful-out-month" data-count>${s.lostRevenueMonth}</p>
              <p class="tool-result-l">in orders that slow follow up cost you</p>
            </div>
            <div>
              <p class="calc-head-k">Lost each year</p>
              <p class="tool-result-n${s.lostRevenueYear.length >= 12 ? ' calc-len-l' : s.lostRevenueYear.length >= 9 ? ' calc-len-m' : ''}" id="ful-out-year" data-count>${s.lostRevenueYear}</p>
              <p class="tool-result-l">if nothing changes</p>
            </div>
          </div>
          <table class="calc-table calc-table-2">
            <tbody>
${row('Enquiries contacted late each month', 'ful-out-late', s.late)}
${row('Orders you get now each month', 'ful-out-now', s.ordersNow)}
${row('Orders if every enquiry got a reply within 1 hour', 'ful-out-iffast', s.ordersIfFast)}
${row('Orders lost each month', 'ful-out-lost-m', s.lostOrdersMonth)}
${row('Orders lost each year', 'ful-out-lost-y', s.lostOrdersYear)}
            </tbody>
          </table>
          <p class="calc-verdict" id="ful-verdict" aria-live="polite">${T.verdict(r, true)}</p>
          <div class="btn-row">
            ${shareBtn('ful-share', T.message(r, `${SITE}/tools/${slug}/`))}
          </div>
        </div>
      </form>
    </div>
`);
}

/* ── LT2 one city launch planner ── */
{
  const slug = 'city-launch-planner', T = require(at('js', slug + '.js')), d = T.DEFAULTS;
  const r = T.calc(d), s = T.show(r);
  const names = [['requests', 'Requests a day'], ['busyPct', 'Share in the busiest hour'], ['jobs', 'Jobs finished in an hour'], ['acceptPct', 'Offered jobs accepted'], ['onlinePct', 'Signed up providers online']];
  out(slug, `    <div class="calc rv" data-clarity-mask="true">
      <h2 class="pg-h2 calc-title" id="calculator">Put in your <em>numbers</em></h2>
      <p class="calc-example" id="clp-example">${EXAMPLE}</p>
      <form class="tool-panel calc-panel" id="clp-form" novalidate>
${pad(field('clp-requests', 'Requests a day in the launch area', d.requests, 'step="1"', 'Rides, bookings, orders or sessions people ask for'), 8)}
${pad(field('clp-busy', 'Share of them in the busiest hour (%)', d.busyPct, 'max="100" step="1"', 'If you have no data, start with the hour you expect to be fullest'), 8)}
${pad(field('clp-jobs', 'Jobs one provider can finish in an hour', d.jobs, 'step="0.25"', 'Count travel and waiting time too'), 8)}
${pad(field('clp-accept', 'Share of offered jobs they accept (%)', d.acceptPct, 'max="100" step="1"', 'Not every job you offer is taken'), 8)}
        <div class="calc-wide">
${pad(field('clp-online', 'Share of signed up providers online in that hour (%)', d.onlinePct, 'max="100" step="1"', 'Most people who sign up are not online at the same time'), 10)}
        </div>
        <div class="tool-result" id="clp-result" role="region" aria-label="Result">
          <div class="calc-heads">
            <div>
              <p class="calc-head-k">Online in the busiest hour</p>
              <p class="tool-result-n" id="clp-out-online" data-count>${s.online}</p>
              <p class="tool-result-l">providers, ready to take a job</p>
            </div>
            <div>
              <p class="calc-head-k">Signed up in this area</p>
              <p class="tool-result-n" id="clp-out-signed" data-count>${s.signed}</p>
              <p class="tool-result-l">providers, before you invite users</p>
            </div>
          </div>
          <table class="calc-table">
            <caption>If one guess turns out worse</caption>
            <thead><tr><th scope="col">Your guess</th><th scope="col">What changes</th><th scope="col">Sign up instead</th></tr></thead>
            <tbody>
${names.map(([k, t]) => `              <tr><th scope="row">${t}</th><td id="clp-w-${k}-c">${s.worse[k].change}</td><td id="clp-w-${k}"${r.top.key === k ? ' class="calc-top"' : ''}>${s.worse[k].signed}</td></tr>`).join('\n')}
            </tbody>
          </table>
          <p class="calc-verdict" id="clp-verdict" aria-live="polite">${esc(T.verdict(r, true))}</p>
          <p class="calc-assumes">A planning estimate, not a forecast. The busiest hour has <span id="clp-out-busy">${s.busy}</span> requests, and one provider online serves <span id="clp-out-each">${s.each}</span> of them.</p>
          <div class="btn-row">
            ${shareBtn('clp-share', T.message(r, `${SITE}/tools/${slug}/`))}
          </div>
        </div>
      </form>
    </div>
`);
}

/* ── LT1 student acquisition cost ── */
{
  const slug = 'student-acquisition-cost-calculator', T = require(at('js', slug + '.js')), d = T.DEFAULTS, r = T.calc(d), s = T.show(r);
  const top = k => s.drop === k ? ' class="calc-top"' : '', big = Math.max(s.perStudent.length, s.profit.length) >= 9 ? ' calc-len-m' : '';
  out(slug, `    <div class="calc rv" data-clarity-mask="true">
      <h2 class="pg-h2 calc-title" id="calculator">Put in your <em>numbers</em></h2>
      <p class="calc-example" id="sac-example">${EXAMPLE}</p>
      <form class="tool-panel calc-panel" id="sac-form" novalidate>
        <div class="calc-wide">
          <div class="tool-field">
            <label for="sac-currency">Currency</label>
            <select id="sac-currency" name="sac-currency" aria-describedby="sac-currency-hint">${Object.entries(T.CUR).map(([k, v]) => `<option value="${k}">${v[1]}</option>`).join('')}</select>
            <p class="calc-hint" id="sac-currency-hint">Changes the symbol only. Amounts are not converted</p>
          </div>
        </div>
        <div class="calc-group" role="group" aria-labelledby="sac-g1">
          <h3 class="calc-group-h" id="sac-g1">This term</h3>
${pad(field('sac-spend', 'Spent on marketing', d.spend, 'step="1"', 'Ads, agency, content and paid staff time'), 10)}
${pad(field('sac-enq', 'Enquiries', d.enquiries, 'step="1"'), 10)}
${pad(field('sac-trials', 'Trials or demo classes taken', d.trials, 'step="1"'), 10)}
${pad(field('sac-marketing', 'New students from marketing', d.marketing, 'step="1"'), 10)}
${pad(field('sac-referrals', 'New students from referrals', d.referrals, 'step="1"', 'Sent by a student, a parent or a teacher'), 10)}
        </div>
        <div class="calc-group" role="group" aria-labelledby="sac-g2">
          <h3 class="calc-group-h" id="sac-g2">One student</h3>
${pad(field('sac-fee', 'Fee per term', d.fee, 'step="1"'), 10)}
${pad(field('sac-terms', 'Terms a student stays', d.terms, 'step="0.5"', 'An average. A guess is fine to start'), 10)}
${pad(field('sac-keep', 'Share of the fee left after teaching costs (%)', d.keepPct, 'max="100" step="1"', 'After paying teachers and for material'), 10)}
        </div>
        <div class="tool-result" id="sac-result" role="region" aria-label="Result">
          <div class="calc-heads">
            <div>
              <p class="calc-head-k">Cost per student from marketing</p>
              <p class="tool-result-n${big}" id="sac-out-student" data-count>${s.perStudent}</p>
              <p class="tool-result-l">what you spend to win one</p>
            </div>
            <div>
              <p class="calc-head-k">Left from one student</p>
              <p class="tool-result-n${big}" id="sac-out-profit" data-count>${s.profit}</p>
              <p class="tool-result-l">over their stay, before marketing</p>
            </div>
          </div>
          <p class="calc-verdict" id="sac-verdict" aria-live="polite">${esc(T.verdict(r, true))}</p>
          <table class="calc-table sac-table">
            <caption>The rest of the picture</caption>
            <thead><tr><th scope="col">What</th><th scope="col">Result</th></tr></thead>
            <tbody>
              <tr><th scope="row">Cost per enquiry</th><td id="sac-out-enquiry">${s.perEnquiry}</td></tr>
              <tr><th scope="row">Cost across all new students, referrals too</th><td id="sac-out-all">${s.perAll}</td></tr>
              <tr><th scope="row">Time to earn the cost back</th><td id="sac-out-payback">${s.payback}</td></tr>
              <tr><th scope="row">Enquiries that took a trial</th><td id="sac-out-trial"${top('trial')}>${s.trial}</td></tr>
              <tr><th scope="row">Trials that joined</th><td id="sac-out-join"${top('join')}>${s.join}</td></tr>
            </tbody>
          </table>
          <p class="calc-assumes">The biggest drop is in orange. Nothing you type leaves this page unless you send it.</p>
          <div class="btn-row">
            ${shareBtn('sac-share', T.message(r, `${SITE}/tools/${slug}/`))}
          </div>
        </div>
      </form>
    </div>
`);
}

/* ── LT3 AI answer tracker ── */
{
  const slug = 'ai-answer-tracker', T = require(at('js', slug + '.js')), none = [], r = T.tally(none), q = T.questions({});
  const text = (id, label, hint, ph) => `<div class="tool-field">
  <label for="${id}">${label}</label>
  <input id="${id}" name="${id}" type="text" maxlength="60" autocomplete="off" placeholder="${ph}" aria-describedby="${id}-hint"/>
  <p class="calc-hint" id="${id}-hint">${hint}</p>
</div>`;
  const plain = (id, label, cls = 'btn-out') => `<button type="button" class="btn ${cls}" id="${id}"><span class="btn-label">${label}</span>${ARROW}</button>`;
  out(slug, `    <div class="calc rv" data-clarity-mask="true">
      <h2 class="pg-h2 calc-title" id="tracker">Get your <em>12 questions</em></h2>
      <p class="calc-note">This page does not ask the assistants for you. It writes the questions, you ask them, and it keeps the count.</p>
      <form class="tool-panel calc-panel" id="aat-form" novalidate>
${pad(text('aat-name', 'Your business name', 'Left out of every question, so the answer is a fair test', 'Your company'), 8)}
        <div class="tool-field">
          <label for="aat-type">Type of business</label>
          <select id="aat-type" name="aat-type">${T.TYPES.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
        </div>
${pad(text('aat-sell', 'What you sell', 'Say it the way a buyer would', 'ready mix concrete'), 8)}
${pad(text('aat-city', 'City', 'Or the country, if you sell everywhere', 'Gurugram'), 8)}
        <div class="calc-wide">
${pad(text('aat-buyers', 'Who buys it', 'More than one of them: builders, dentists, parents', 'builders'), 10)}
        </div>
        <div class="calc-wide aat-how">
          <h3 class="calc-group-h">Ask, then mark</h3>
          <p class="calc-example" id="aat-example">Example questions. Fill in the boxes and they change to yours.</p>
          <ol class="aat-rules">
            <li>Open a fresh chat for each question, with memory off if you can.</li>
            <li id="aat-look">Look for your business name in each answer.</li>
            <li>Tap the box once if you were named, twice if you were not.</li>
          </ol>
          <div class="btn-row">${plain('aat-copy-q', 'Copy all 12 questions')}</div>
        </div>
        <ol class="calc-wide aat-list">
${q.map((t, n) => `          <li class="aat-row">
            <div class="aat-q"><span class="aat-n" aria-hidden="true">${n + 1}</span><p id="aat-q-${n + 1}">${esc(t)}</p><button type="button" class="aat-copy" data-aat-copy="${n + 1}" aria-label="Copy question ${n + 1}">Copy</button></div>
            <div class="aat-cells" role="group" aria-label="Question ${n + 1}: who named you">
${T.ASSISTANTS.map(a => `              <button type="button" class="aat-cell" data-state="0"><span class="aat-cell-a">${a}</span> <span class="aat-cell-s">${T.STATES[0]}</span></button>`).join('\n')}
            </div>
          </li>`).join('\n')}
        </ol>
        <div class="calc-wide tool-field">
          <label for="aat-others">Who was named instead of you?</label>
          <textarea id="aat-others" name="aat-others" rows="4" maxlength="1000" aria-describedby="aat-others-hint"></textarea>
          <p class="calc-hint" id="aat-others-hint">One name on each line</p>
        </div>
        <div class="tool-result" id="aat-result" role="region" aria-label="Result">
          <p class="calc-head-k">Answers that named you</p>
          <p class="tool-result-n calc-words" id="aat-out-share">${r.share}</p>
          <p class="calc-verdict" id="aat-verdict" aria-live="polite">${T.verdict(r)}</p>
          <p class="calc-keep" id="aat-gaps" hidden></p>
          <table class="calc-table aat-table">
            <caption>By assistant</caption>
            <thead><tr><th scope="col">Assistant</th><th scope="col">Named</th><th scope="col">Tested</th><th scope="col">Share</th></tr></thead>
            <tbody>
${r.by.map((x, n) => `              <tr><th scope="row">${x.name}</th><td id="aat-r-${n}-n">${x.named}</td><td id="aat-r-${n}-t">${x.tested}</td><td id="aat-r-${n}-s">${x.share}</td></tr>`).join('\n')}
            </tbody>
          </table>
          <div class="btn-row">
            ${shareBtn('aat-share', T.message({}, none, '', `${SITE}/tools/${slug}/`))}
          </div>
        </div>
        <div class="calc-wide">
          <div class="calc-actions">
            ${plain('aat-copy-r', 'Copy the result')}
            ${plain('aat-print', 'Print it')}
            ${plain('aat-clear', 'Clear everything')}
          </div>
          <p class="calc-actions-note">Your answers stay in this browser, on this device. I cannot see them. Clear everything removes them.</p>
          <p class="calc-actions-note" id="aat-note" role="status"></p>
        </div>
      </form>
    </div>
`);
}

/* ── T03 AI readiness scorecard ── */
{
  const slug = 'ai-readiness-scorecard', T = require(at('js', slug + '.js'));
  const Q = [
    ['Data', 'Our quotations, orders and customer list are in a spreadsheet or software, not only on paper.', 'Enquiries from every source go into one list.', 'We can pull last year\'s sales by product or by customer in under an hour.'],
    ['Processes', 'Our quotations follow one format.', 'One person owns follow up, and there is a rule for how fast we reply.', 'The same reports are made every week or every month.'],
    ['People', 'At least one person on the team already uses ChatGPT or a similar assistant for work.', 'One person can give two hours a week to learn this and set it up.', 'I, the owner, will check what the team builds.'],
    ['Tools', 'Our customer WhatsApp chats run on a business number, not on staff personal phones.', 'We know roughly how many hours a week go into quotes, follow ups or reports.', 'We already use at least one business software, for accounts, stock or customers.'],
    ['Budget', 'We can pay for one or two software subscriptions every month.', 'We can spare team time for this for four weeks.', 'We have picked one task where saved hours or faster replies would matter.'],
  ];
  const r = T.score([]);
  let n = 0;
  const groups = Q.map(([area, ...qs], gi) => `        <div class="calc-group calc-checks" role="group" aria-labelledby="air-g${gi}">
          <h3 class="calc-group-h" id="air-g${gi}">${area}</h3>
${qs.map(q => { n++; return `          <label class="calc-check" for="air-q${n}"><input type="checkbox" id="air-q${n}" name="air-q${n}"/><span>${n}. ${esc(q)}</span></label>`; }).join('\n')}
        </div>`).join('\n');
  out(slug, `    <div class="calc rv" data-clarity-mask="true">
      <h2 class="pg-h2 calc-title" id="scorecard">Tick what is <em>true</em> for your business</h2>
      <p class="calc-note">15 lines, about two minutes. Your score updates as you tick, and this site does not save your ticks.</p>
      <form class="tool-panel calc-panel" id="air-form" novalidate>
${groups}
        <div class="tool-result" id="air-result" role="region" aria-label="Result">
          <p class="calc-head-k">Your AI readiness score</p>
          <div class="calc-score"><p class="tool-result-n" id="air-out-score" data-count>${r.score}</p><p class="tool-result-l">out of 100</p></div>
          <p class="calc-band" id="air-out-band">Nothing ticked yet</p>
          <p class="calc-cap" id="air-cap" hidden>${T.CAP}</p>
          <p class="calc-verdict" id="air-line" aria-live="polite">${T.line(r)}</p>
          <table class="calc-table calc-table-2">
            <tbody>
${T.AREAS.map((a, i) => `              <tr><th scope="row">${a}</th><td id="air-area-${i}">${r.areas[i]} of 3</td></tr>`).join('\n')}
            </tbody>
          </table>
          <div class="calc-uses" id="air-uses" hidden>
            <p class="calc-uses-h">Your first three uses to try</p>
            <ol>
${r.band.uses.map((u, i) => `              <li id="air-use-${i}">${esc(u)}</li>`).join('\n')}
            </ol>
          </div>
          <p class="calc-next">To get this set up inside your own work, see <a href="/services/ai-adoption-for-msme/">AI adoption for MSME owners</a>, or send me your score.</p>
          <div class="btn-row">
            ${shareBtn('air-share', T.message(r, `${SITE}/tools/${slug}/`))}
          </div>
        </div>
      </form>
    </div>
`);
}

/* ── T04 WhatsApp Business API cost ── */
{
  const slug = 'whatsapp-api-cost-calculator', T = require(at('js', slug + '.js')), d = T.DEFAULTS;
  const cfg = JSON.parse(fs.readFileSync(at('data', 'whatsapp-rates.json'), 'utf8'));
  const r = T.calc(d, cfg), s = T.show(r);
  const date = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const forPage = { rates: cfg.rates, free_service_messages_per_month: cfg.free_service_messages_per_month, gst_percent: cfg.gst_percent };
  const row = (text, k) => `              <tr><th scope="row">${text}</th><td id="wac-out-${k}">${s[k]}</td></tr>`;
  const rate = v => 'Rs ' + String(v);
  out(slug, `    <div class="calc rv" data-clarity-mask="true">
      <h2 class="pg-h2 calc-title" id="calculator">Put in your <em>messages</em></h2>
      <p class="calc-example" id="wac-example">${EXAMPLE}</p>
      <form class="tool-panel calc-panel" id="wac-form" novalidate data-rates="${esc(JSON.stringify(forPage))}">
${pad(field('wac-marketing', 'Marketing messages per month', d.marketing, 'step="100"'), 8)}
${pad(field('wac-utility', 'Utility messages per month', d.utility, 'step="100"'), 8)}
${pad(field('wac-auth', 'Authentication messages per month', d.authentication, 'step="100"'), 8)}
${pad(field('wac-service', 'Service messages per month', d.service, 'step="100"', T.hints(r).service), 8)}
${pad(field('wac-markup', 'Provider markup on message charges (%)', d.markup, 'step="1"'), 8)}
        <div class="tool-field">
          <label class="calc-check" for="wac-gst"><input type="checkbox" id="wac-gst" name="wac-gst"${d.gst ? ' checked' : ''}/><span>Add ${cfg.gst_percent}% GST</span></label>
        </div>
        <div class="tool-result" id="wac-result" role="region" aria-label="Result">
          <div class="calc-heads">
            <div>
              <p class="calc-head-k">Each month</p>
              <p class="tool-result-n" id="wac-out-month" data-count>${s.month}</p>
              <p class="tool-result-l">for these messages</p>
            </div>
            <div>
              <p class="calc-head-k">Each year</p>
              <p class="tool-result-n${s.year.length >= 9 ? ' calc-len-m' : ''}" id="wac-out-year" data-count>${s.year}</p>
              <p class="tool-result-l">at the same volume</p>
            </div>
          </div>
          <table class="calc-table calc-table-2">
            <tbody>
${row('Marketing', 'marketing')}
${row('Utility', 'utility')}
${row('Authentication', 'authentication')}
${row('Service, after the free messages', 'service')}
${row('Meta charges', 'meta')}
${row('Provider markup', 'markup')}
${row('GST', 'gst')}
${row('Average for each message', 'perMessage')}
            </tbody>
          </table>
          <p class="calc-verdict" id="wac-verdict" aria-live="polite">${T.verdict(r, true)}</p>
          <div class="btn-row">
            ${shareBtn('wac-share', T.message(r, `${SITE}/tools/${slug}/`))}
          </div>
        </div>
      </form>
      <p class="calc-source" id="wac-source">Rates checked on <a href="${cfg.source}" target="_blank" rel="noopener">Meta's WhatsApp Business Platform INR rate card</a> on ${date(cfg.checked_on)}.</p>
      <div class="calc-rates md" id="rates">
        <h3>Rates used, for messages to India, from ${date(cfg.effective_from)}</h3>
        <div class="table-wrap"><table>
          <thead><tr><th>Message type</th><th>Rate for each message, before GST</th></tr></thead>
          <tbody>
            <tr><td>Marketing</td><td>${rate(cfg.rates.marketing)}</td></tr>
            <tr><td>Utility</td><td>${rate(cfg.rates.utility)}</td></tr>
            <tr><td>Authentication</td><td>${rate(cfg.rates.authentication)}</td></tr>
            <tr><td>Service</td><td>${rate(cfg.rates.service)}, after the first ${T.rupees(cfg.free_service_messages_per_month).replace('Rs ', '')} each month</td></tr>
          </tbody>
        </table></div>
      </div>
    </div>
`);
}

/* ── T05 lead register template ── */
{
  const slug = 'lead-register-template', T = require(at('js', slug + '.js'));
  const WHAT = {
    'Date': 'The day the enquiry came in.',
    'Source': 'Where it came from: IndiaMART, website, WhatsApp, a call, a trade fair, a referral.',
    'Company': 'The buyer\'s company, with the contact person and phone number.',
    'Product': 'What they asked for.',
    'Quantity': 'How much, in the unit you sell in.',
    'City': 'Where it has to be delivered.',
    'Owner': 'The one person on your team who owns this enquiry.',
    'Next action': 'The next thing to do: call, send a quotation, send a sample, visit.',
    'Next action date': 'The day it will be done. No open row is left without one.',
    'Status': 'One of five: New, Contacted, Quoted, Won, Lost.',
    'Lost reason': 'Only for lost rows: price, no reply, bought elsewhere, not a fit, or timing.',
  };
  const SHEET = 'https://docs.google.com/spreadsheets/d/1HGPW0GPqYwdFXHRZH7-yYwwBtvpymOQyPtNbknjyWXc/copy';
  const text = `Hi Shubham. I am setting up a lead register from your template. Can you take a look at it?\n\nSource: ${SITE}/tools/${slug}/`;
  out(slug, `    <div class="calc rv" data-clarity-mask="true">
      <h2 class="pg-h2 calc-title" id="template">Get the <em>template</em></h2>
      <div class="calc-actions">
        <a class="btn btn-dk" id="lrt-copy" href="${SHEET}" target="_blank" rel="noopener"><span class="btn-label">Make a copy in Google Sheets</span>${ARROW}</a>
        <button type="button" class="btn btn-out" id="lrt-download"><span class="btn-label">Download the CSV</span>${ARROW}</button>
        ${shareBtn('lrt-share', text, 'Ask Shubham to look at it').replace('class="btn btn-dk"', 'class="btn btn-out"')}
      </div>
      <p class="calc-actions-note">Make a copy opens Google Sheets and asks you to sign in. The copy is yours. I cannot see it.</p>
      <p class="calc-actions-note" id="lrt-note" aria-live="polite">The CSV is made in your browser. It opens in Excel. In Google Sheets, use the import option in the file menu.</p>
      <div class="calc-rates md" id="columns">
        <h3>The ${T.COLUMNS.length} columns</h3>
        <div class="table-wrap"><table>
          <thead><tr><th>Column</th><th>What goes in it</th><th>Example</th></tr></thead>
          <tbody>
${T.COLUMNS.map((c, i) => `            <tr><td>${c}</td><td>${esc(WHAT[c])}</td><td>${esc(T.EXAMPLE[0][i]) || '(blank until lost)'}</td></tr>`).join('\n')}
          </tbody>
        </table></div>
      </div>
    </div>
`);
}

/* ── The two Growth Leak Reports: T06 for SME owners and ST1 for founders. One engine, one markup, different questions. ── */
function reportTool(slug, o) {
  const T = require(at('js', slug + '.js'));
  /* the step names and proof lines the PDF quotes have to be on the service pages, word for word */
  for (const [key, s] of Object.entries(T.SERVICES)) {
    const page = url => fs.readFileSync(at('content', ...url.split('/').filter(Boolean)) + '.md', 'utf8');
    const md = page(s.url), from = s.proofFrom || s.url, proofMd = page(from);
    for (const piece of s.how) if (!md.includes(piece)) throw new Error(`tools: ${slug}.js quotes "${piece}" for the ${key} service, but content${s.url.replace(/\/$/, '')}.md does not say that any more`);
    for (const piece of s.proof) if (!proofMd.includes(piece)) throw new Error(`tools: ${slug}.js quotes the proof "${piece}" for the ${key} service, but content${from.replace(/\/$/, '')}.md does not say that any more`);
    /* a proof line has to carry a result. These are effort only lines from the service pages and may never be used. */
    for (const banned of ['SME founders spoken to', 'leads followed up', 'manufacturers reached', 'and a team of 3', 'schemes mapped']) if (s.proof.join(' ').includes(banned)) throw new Error(`tools: the ${key} proof line "${s.proof.join(' ')}" is an effort only line. Use a line with a result.`);
  }
  /* the Related section shows the service the leaks point to most: the page's front matter has to name that one */
  {
    const count = {}; for (const l of T.LEAKS) count[l.service] = (count[l.service] || 0) + 1;
    const most = Object.keys(count).sort((a, b) => count[b] - count[a])[0], want = T.SERVICES[most].url.split('/').filter(Boolean).pop();
    const fmService = (fs.readFileSync(at('content', 'tools', slug + '.md'), 'utf8').match(/^service:\s*(\S+)/m) || [])[1];
    if (fmService !== want) throw new Error(`tools: most leaks point to ${want}, but content/tools/${slug}.md has service: ${fmService}`);
  }
  const btn = (attrs, label, cls = 'btn-dk') => `<button type="button" class="btn ${cls}" ${attrs}><span class="btn-label">${label}</span>${ARROW}</button>`;
  const err = id => `<p class="glr-err" id="${id}-err" role="alert" hidden></p>`;
  const step = (q, i) => {
    const head = `      <section class="glr-step" data-step="${q.id}" hidden>
        <p class="glr-area">${q.label || T.AREAS[q.area]}</p>
        <h3 class="glr-q" id="glr-${q.id}-h" data-focus tabindex="-1">${esc(q.text)}</h3>`;
    if (q.kind === 'tap') return `${head}${q.hint ? `\n        <p class="calc-hint glr-tap-hint" id="glr-${q.id}-hint">${esc(q.hint)}</p>` : ''}
        <div class="glr-opts" role="group" aria-labelledby="glr-${q.id}-h"${q.hint ? ` aria-describedby="glr-${q.id}-hint"` : ''}>
${q.options.map((o, k) => `          <button type="button" class="glr-opt" data-q="${q.id}" data-o="${k}" aria-pressed="false">${esc(o.show || o.t)}</button>`).join('\n')}
        </div>
      </section>`;
    const input = (extra = '') => `<input id="glr-${q.id}" name="glr-${q.id}" type="text" inputmode="${q.kind === 'time' ? 'decimal' : 'numeric'}" autocomplete="off" aria-labelledby="glr-${q.id}-h" aria-describedby="glr-${q.id}-hint glr-${q.id}-err"${extra}/>`;
    const hint = `        <p class="calc-hint" id="glr-${q.id}-hint">${esc(q.hint)}</p>`;
    if (q.kind === 'time') return `${head}
        <div class="glr-num">
          ${input()}
          <div class="glr-units" role="group" aria-label="Minutes or hours">
            <button type="button" class="glr-unit" data-unit="m" aria-pressed="true">Minutes</button>
            <button type="button" class="glr-unit" data-unit="h" aria-pressed="false">Hours</button>
          </div>
        </div>
${hint}
        ${err('glr-' + q.id)}
        <div class="glr-go">${btn(`data-next="${q.id}"`, 'Next')}</div>
      </section>`;
    if (q.kind === 'money') return `${head}
        <div class="glr-num"><span class="glr-pre" aria-hidden="true">Rs</span>${input()}</div>
        <p class="glr-echo" id="glr-${q.id}-echo" aria-live="polite"></p>
${hint}
        ${err('glr-' + q.id)}
        <div class="glr-go">${btn(`data-next="${q.id}"`, 'Next')}<button type="button" class="glr-link" data-skip>Skip this question</button></div>
      </section>`;
    return `${head}
        <div class="glr-num">${input()}<span class="glr-post" aria-hidden="true">${q.unit}</span></div>
${hint}
        ${err('glr-' + q.id)}
        <div class="glr-go">${btn(`data-next="${q.id}"`, 'Next')}</div>
      </section>`;
  };
  const gate = (id, label, attrs, hint) => `          <div class="tool-field">
            <label for="glr-${id}">${label}</label>
            <input id="glr-${id}" name="${id}" ${attrs} aria-describedby="${hint ? `glr-${id}-hint ` : ''}glr-${id}-err"/>${hint ? `
            <p class="calc-hint" id="glr-${id}-hint">${hint}</p>` : ''}
            ${err('glr-' + id)}
          </div>`;
  const lock = (id, k, t) => `            <div class="glr-lock" id="glr-lock-${id}"><p class="glr-leak-k" id="glr-lock-${id}-k">${k}</p><p class="glr-lock-t" id="glr-lock-${id}-t">${t}</p><p class="glr-lock-d" id="glr-lock-${id}-d"></p></div>`;
  const generic = `Hi Shubham, I just took the ${o.name}. Can we talk?\n\nSource: ${T.PAGE}`;
  /* until the Apps Script URL is in, the page stays out of search and the build says so */
  const need = T.ENDPOINT ? '' : `\n      [NEED: paste the Apps Script web app URL into ENDPOINT at the top of js/${slug}.js, then run npm run tools and npm run build. Until then leads are not saved to the Sheet.]`;
  out(slug, `    <div class="calc rv glr" id="glr" data-clarity-mask="true" data-endpoint="${esc(T.ENDPOINT)}">
      <noscript><p class="calc-note">This report needs JavaScript to ask the questions. If it is switched off, <a href="${WA}?text=${esc(encodeURIComponent(generic))}">message me on WhatsApp</a> and I will ask you the same ${T.QUESTIONS.length} questions.</p></noscript>
      <div class="glr-card">
        <div class="glr-top" id="glr-top" hidden>
          <div class="glr-top-row">
            <button type="button" class="glr-back" id="glr-back">Back</button>
            <p class="glr-count" id="glr-count">Question 1 of ${T.QUESTIONS.length}</p>
          </div>
          <div class="glr-bar" id="glr-bar" role="progressbar" aria-label="Questions answered" aria-valuemin="0" aria-valuemax="${T.QUESTIONS.length}" aria-valuenow="0"><span id="glr-fill"></span></div>
        </div>
      <section class="glr-step glr-start" data-step="start">
        <h2 class="pg-h2 calc-title" id="report">${o.startH}</h2>
        <p class="calc-note">${T.QUESTIONS.length} quick questions about ${o.about}. You get a score out of 100, your biggest leak, and a PDF report with a 30 day plan.</p>
        <p class="glr-mins">Takes 2 minutes</p>
        <div class="glr-go">${btn('id="glr-go"', 'Start')}</div>
        <p class="glr-free">Free. Your score shows before any form.</p>
        <p class="glr-free" id="glr-resume" hidden>Your earlier answers are still here.</p>
      </section>
${T.QUESTIONS.map(step).join('\n')}
      <section class="glr-step" data-step="score" hidden>
        <div class="glr-res" role="region" aria-label="Your score">
          <p class="calc-head-k">${o.scoreLabel}</p>
          <div class="calc-score"><p class="tool-result-n" id="glr-score-n" data-focus tabindex="-1">0</p><p class="tool-result-l">out of 100</p></div>
          <p class="calc-band" id="glr-band"></p>
          <p class="glr-headline" id="glr-headline"></p>
          <p class="glr-biggest" id="glr-biggest"></p>
          <div class="glr-leak" id="glr-leak1">
            <p class="glr-leak-k">Your number 1 leak</p>
            <h3 class="glr-leak-t" id="glr-l1-title"></h3>
            <dl class="glr-dl">
              <dt>What is happening</dt><dd id="glr-l1-what"></dd>
              <dt>What it is costing you</dt><dd><span id="glr-l1-cost"></span> <span class="glr-assume" id="glr-l1-assume"></span></dd>
              <dt>The fix</dt><dd id="glr-l1-fix"></dd>
              <dt>Time to fix</dt><dd id="glr-l1-time"></dd>
            </dl>
          </div>
          <div class="glr-leak" id="glr-noleak" hidden>
            <p class="glr-leak-k">No leaks on these answers</p>
            <h3 class="glr-leak-t" id="glr-nl-t"></h3>
            <p class="glr-nl-d" id="glr-nl-d"></p>
          </div>
          <div class="glr-locked">
            <div class="glr-locks" aria-hidden="true">
${lock('1', 'Leak 2', '')}
${lock('2', 'Leak 3', '')}
${lock('plan', '30 day plan', 'A checklist for each week')}
            </div>
            <p class="glr-teaser" id="glr-teaser">Your full report has 2 more leaks and a 30 day plan.</p>
          </div>
        </div>
        <form class="glr-gate" id="glr-form" novalidate>
          <h3 class="calc-group-h glr-wide">Get the full report as a <em>PDF</em></h3>
          <p class="glr-gate-note glr-wide">Five pages: your score in each area, your top 3 leaks and a 30 day plan. It downloads on this page.</p>
${gate('name', 'Your name', 'type="text" autocomplete="name" maxlength="60"')}
${gate('company', o.company, 'type="text" autocomplete="organization" maxlength="80"')}
${gate('whatsapp', 'WhatsApp number', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="24"', 'Outside India? Start with + and your country code.')}
${gate('email', 'Email (optional, to get a copy in your inbox)', 'type="email" inputmode="email" autocomplete="email" maxlength="120"')}
          <div class="tool-field glr-found">
            <label for="glr-found">How did you find me? (optional)</label>
            <select id="glr-found" name="found">
              <option value="" selected>Pick one</option>
              <option>Google</option>
              <option value="AI assistant">ChatGPT or another AI assistant</option>
              <option>LinkedIn</option>
              <option>Instagram</option>
              <option>Someone referred me</option>
              <option>Other</option>
            </select>
          </div>
          <div class="tool-field" id="glr-asked-box" hidden>
            <label for="glr-asked">What did you ask it? (optional)</label>
            <input id="glr-asked" name="asked" type="text" autocomplete="off" maxlength="200"/>
          </div>
          <div class="glr-hp" aria-hidden="true"><label for="glr-website">Leave this empty</label><input id="glr-website" name="website" type="text" tabindex="-1" autocomplete="off"/></div>
          <div class="glr-wide">
            <label class="calc-check" for="glr-consent"><input type="checkbox" id="glr-consent" name="consent" aria-describedby="glr-consent-err"/><span>Shubham Verma can save these details and contact me on WhatsApp or email about this report. <a href="/privacy/">How my details are used</a></span></label>
            ${err('glr-consent')}
          </div>
          <div class="glr-wide glr-go"><button type="submit" class="btn btn-dk" id="glr-send"><span class="btn-label">Get my report</span>${ARROW}</button></div>
        </form>
      </section>
      <section class="glr-step" data-step="done" id="glr-done" hidden>
        <div class="glr-res" role="region" aria-label="Your report">
          <h3 class="glr-done-h" id="glr-done-h" data-focus tabindex="-1" aria-live="polite">Making your report</h3>
          <p class="glr-done-p" id="glr-done-p" aria-live="polite">This takes a moment.</p>
          <p class="glr-done-meta">Score <span id="glr-done-score"></span> out of 100. <span id="glr-done-band"></span>.</p>
          <div class="btn-row glr-done-btns">
            ${btn('id="glr-dl" hidden', 'Download again')}
            ${btn('id="glr-open" hidden', 'Open your report', 'btn-out')}
            ${btn('id="glr-retry" hidden', 'Try again')}
          </div>
          <p class="glr-note" id="glr-app-note" hidden>If nothing opens, this app is blocking it. Tap the menu in the corner, choose "Open in browser" and take the report there. If you gave your email, a copy is coming to your inbox too.</p>
          <p class="glr-note" id="glr-mail-note" aria-live="polite" hidden></p>
          <div class="glr-leak">
            <p class="glr-leak-k">Want to talk it through?</p>
            <p class="glr-nl-d">Send me your score on WhatsApp and we can go through your biggest leak.</p>
            <div class="glr-go"><a class="btn btn-dk" id="glr-share" data-tool-share href="${WA}?text=${esc(encodeURIComponent(generic))}" target="_blank" rel="noopener"><span class="btn-label">Message me on WhatsApp</span>${ARROW}</a></div>
          </div>
          <button type="button" class="glr-link" id="glr-again">Start again with new answers</button>
        </div>
      </section>
      </div>${need}
    </div>
`);
}
reportTool('growth-leak-report', { name: 'Growth Leak Report', startH: 'Find where your business <em>leaks growth</em>', about: 'your enquiries, follow up, website, sales system and your team\'s time', scoreLabel: 'Your Growth Leak score', company: 'Company' });
/* ST1: the same report for founders. Its leads go to the "Startup leads" tab of the same Sheet. */
reportTool('startup-growth-leak-report', { name: 'Startup Growth Leak Report', startH: 'Find where your startup <em>leaks growth</em>', about: 'your positioning, acquisition, activation, retention and pricing', scoreLabel: 'Your Startup Growth Leak score', company: 'Startup or company' });

/* ── ST2 Take rate calculator ── */
{
  const slug = 'take-rate-calculator', T = require(at('js', slug + '.js')), d = T.DEFAULTS;
  const r = T.calc(d), s = T.show(r), h = T.hints(r);
  const date = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  /* the two worked examples in the method text have to be this script's own answers */
  {
    const md = fs.readFileSync(at('content', 'tools', slug + '.md'), 'utf8');
    for (const [name, input] of [['example 1', d], ['example 2', T.EXAMPLE_2]]) {
      const x = T.calc(input), v = T.show(x);
      for (const piece of [v.sub, v.share, v.hybrid, v.subTake, v.shareTake, v.hybridTake, v.breakEven, T.money(x.gmv)]) if (!md.includes(piece)) throw new Error(`tools: content/tools/${slug}.md does not show "${piece}" for ${name}. The worked examples have to match js/${slug}.js.`);
    }
    for (const src of T.FEE_SOURCES.list) if (!md.includes(src.url)) throw new Error(`tools: content/tools/${slug}.md has to link ${src.url}, where the starting gateway fee comes from`);
    if (!md.includes(date(T.FEE_SOURCES.checked_on))) throw new Error(`tools: content/tools/${slug}.md has to say the gateway fee pages were checked on ${date(T.FEE_SOURCES.checked_on)}`);
  }
  const check = (id, on, label) => `              <label class="calc-check" for="${id}"><input type="checkbox" id="${id}" name="${id}"${on ? ' checked' : ''}/><span>${label}</span></label>`;
  /* one result card: "Monthly fee: you earn Rs X a month", and under it the share of each sale that is */
  const all = T.cards(r, true);
  const card = (c, hidden) => `            <div class="trc-card" id="trc-card-${c.key}"${hidden ? ' hidden' : ''}>
              <p class="trc-card-k">${c.name}</p>
              <p class="trc-card-l"><span id="trc-out-${c.key}-verb">${c.verb}</span> <strong class="trc-card-n" id="trc-out-${c.key}"${hidden ? '' : ' data-count'}>${c.amount}</strong> ${c.per}</p>
              <p class="trc-card-r" id="trc-out-${c.key}-rate"${c.rate ? '' : ' hidden'}>${c.rate}</p>
            </div>`;
  const [rz, pu] = T.FEE_SOURCES.list;
  out(slug, `    <div class="calc rv" data-clarity-mask="true">
      <h2 class="pg-h2 calc-title" id="calculator">Put in your <em>numbers</em></h2>
      <p class="calc-note trc-intro">Two ways to charge sellers or creators: a fixed monthly fee, or a % of what they sell through you. Put in your numbers to see which earns you more.</p>
      <p class="calc-example" id="trc-example">${EXAMPLE}</p>
      <form class="tool-panel calc-panel" id="trc-form" novalidate>
${pad(field('trc-sellers', 'Number of sellers or creators', d.sellers, 'step="1"'), 8)}
${pad(field('trc-sales', 'One seller\'s monthly sales through you (Rs)', d.sales, 'step="1000"', h.sales), 8)}
${pad(field('trc-sub', 'Monthly fee per seller (Rs)', d.sub, 'step="100"', h.sub), 8)}
${pad(field('trc-share', 'Your cut of sales (%)', d.share, 'max="100" step="0.5"'), 8)}
        <details class="calc-more" id="trc-mix">
          <summary>Also try a mix (smaller fee plus smaller cut)</summary>
          <div class="calc-more-grid">
${pad(field('trc-hsub', 'Mix: monthly fee per seller (Rs)', d.hSub, 'step="100"', h.hSub), 12)}
${pad(field('trc-hshare', 'Mix: your cut of sales (%)', d.hShare, 'max="100" step="0.5"'), 12)}
          </div>
        </details>
        <details class="calc-more" id="trc-fine">
          <summary>Fine print</summary>
          <div class="calc-more-grid">
${pad(field('trc-fee', 'Payment gateway fee (%)', d.fee, 'max="100" step="0.05"', h.fee), 12)}
            <div class="calc-checks">
${check('trc-gst-incl', d.gstIncl, `My prices already include ${T.GST}% GST`)}
${check('trc-fee-gst', d.feeGst, `I pay the ${T.GST}% GST on the gateway fee and do not claim it back`)}
${check('trc-platform-pays', d.platformPays, 'I pay the gateway fee on sellers\' sales')}
            </div>
            <p class="calc-more-note" id="trc-source">The gateway fee starts at ${d.fee}%, with ${T.GST}% GST on it. That is what the <a href="${rz.url}" target="_blank" rel="noopener">${rz.name} pricing page</a> and the <a href="${pu.url}" target="_blank" rel="noopener">${pu.name} pricing page</a> listed on ${date(T.FEE_SOURCES.checked_on)}. Every seller is taken to sell the same amount.</p>
          </div>
        </details>
        <div class="tool-result" id="trc-result" role="region" aria-label="Result">
          <p class="trc-winner" id="trc-winner" aria-live="polite">${T.winner(r, false, true)}</p>
          <div class="trc-cards" id="trc-cards">
${card(all[0], false)}
${card(all[1], false)}
${card(all[2], true)}
          </div>
          <p class="trc-be" id="trc-be">${T.breakEvenLine(r)}</p>
          <div class="btn-row">
            ${shareBtn('trc-share-btn', T.message(r, `${SITE}/tools/${slug}/`, false))}
          </div>
        </div>
      </form>
    </div>
`);
}

/* ── ST3 and T08: one page GTM plan template, a founder version and an SME version ── */
{
  const slug = 'gtm-plan-template', T = require(at('js', slug + '.js'));
  const text = `Hi Shubham. I am filling in your one page GTM plan template. Can you take a look at it?\n\nSource: ${SITE}/tools/${slug}/`;
  const cell = list => list.map(esc).join('<br/>');
  const rows = T.SECTIONS.map(x => [x.n + '. ' + x.name, cell(x.founder), cell(x.sme)])
    .concat([[T.WEEKS.n + '. ' + T.WEEKS.name, `${T.WEEKS.founder.length} rows, one for each week. Week 1 example: ${esc(T.WEEKS.founder[0])}`, `${T.WEEKS.sme.length} rows, one for each week. Week 1 example: ${esc(T.WEEKS.sme[0])}`],
      [T.MEASURES.n + '. ' + T.MEASURES.name, cell(T.MEASURES.founder), cell(T.MEASURES.sme)]]);
  out(slug, `    <div class="calc rv" id="gtm" data-clarity-mask="true">
      <h2 class="pg-h2 calc-title" id="template">Get the <em>template</em></h2>
      <div class="calc-actions">
        <a class="btn btn-dk" id="gtm-copy" href="${T.SHEET}" target="_blank" rel="noopener"><span class="btn-label">Make a copy in Google Sheets</span>${ARROW}</a>
        <button type="button" class="btn btn-out" data-gtm-pdf="founder"><span class="btn-label">Download the founder PDF</span>${ARROW}</button>
        <button type="button" class="btn btn-out" data-gtm-pdf="sme"><span class="btn-label">Download the SME PDF</span>${ARROW}</button>
        ${shareBtn('gtm-share', text, 'Ask Shubham to look at it').replace('class="btn btn-dk"', 'class="btn btn-out"')}
      </div>
      <p class="calc-actions-note">Make a copy opens Google Sheets and asks you to sign in. The Sheet has two tabs: ${T.VERSIONS.founder.tab} and ${T.VERSIONS.sme.tab}. The copy is yours. I cannot see it.</p>
      <p class="calc-actions-note" id="gtm-note" aria-live="polite">Each PDF is one A4 page, made in your browser, to print and fill in by hand.</p>
      <div class="calc-rates md" id="sections">
        <h3>The ${rows.length} sections</h3>
        <div class="table-wrap"><table>
          <thead><tr><th>Section</th><th>${T.VERSIONS.founder.name}</th><th>${T.VERSIONS.sme.name}</th></tr></thead>
          <tbody>
${rows.map(x => `            <tr><td>${esc(x[0])}</td><td>${x[1]}</td><td>${x[2]}</td></tr>`).join('\n')}
          </tbody>
        </table></div>
      </div>
    </div>
`);
}
