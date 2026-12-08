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
const shareBtn = (id, text) => `<a class="btn btn-dk" id="${id}" data-tool-share href="${WA}?text=${esc(encodeURIComponent(text))}" target="_blank" rel="noopener"><span class="btn-label">Send me this on WhatsApp</span>${ARROW}</a>`;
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
      <p class="calc-source" id="wac-source">Rates for India as published for ${date(cfg.effective_from)} (<a href="${cfg.source}" target="_blank" rel="noopener">Meta WhatsApp Business Platform</a>). Confirm with your provider before budgeting.</p>
      <div class="calc-rates md" id="rates">
        <h3>Rates used, for messages to India</h3>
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
        ${shareBtn('lrt-share', text).replace('class="btn btn-dk"', 'class="btn btn-out"')}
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
