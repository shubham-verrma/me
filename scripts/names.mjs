// Builds seo/allowed-names.json, the list of names a built page may use.
//
//   facts        every name in FACTS.md Part 1 (1a, 1b, 1d, 1e). Regenerated on every run.
//   nac_credits  FACTS.md 1c. Not A Certified's credits: allowed only as NAC's work. Regenerated.
//   caution      people who may be named only the way FACTS.md allows. Regenerated.
//   third_party  outside products a page may name (IndiaMART and so on). Kept by hand.
//   ordinary     capitalised words that are not companies (places, months, acronyms). Kept by hand.
//
// Run: npm run names
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FACTS = join(ROOT, 'seo', 'FACTS.md');
const OUT = join(ROOT, 'seo', 'allowed-names.json');

const SEED_THIRD_PARTY = [
  'IndiaMART', 'TradeIndia', 'JustDial', 'Mini Dynamic Catalogue', 'BuyLead', 'WhatsApp', 'ChatGPT', 'Google', 'Google Maps',
  'Meta', 'Microsoft', 'NITI Aayog', 'LinkedIn', 'Zoho', 'AiSensy', 'Shark Tank India', 'Sony', 'Y Combinator',
  // named in seo/PROOF_BRIEFS.md Part 1
  'GeM', 'Google Ads', 'Google Business Profile', 'Meta ads', 'IIT', 'CSIR', 'The Camellias Club', 'Google Analytics', 'Microsoft Clarity', 'Clarity', 'Microsoft', 'ChatGPT', 'Samhita-CGF', 'Atal Innovation Mission', 'Business Today', 'CyberMedia Research', 'CIOL', 'Gmail', 'JavaScript',
  // named on the free tool pages
  'Google Sheet', 'Google Sheets', 'Excel', 'WhatsApp Business Platform', 'WhatsApp Business',
  // named on the comparison pages (outside products and plans, as market data)
  'Lead Manager', 'BuyLeads', 'TrustSEAL Pro', 'Maximiser Pro', 'SME Biz Connect', 'SME Biz Plus', 'SME Biz Growth', 'SME Biz PRO', 'JD Mart', 'Business Standard', 'Zoho CRM', 'Zoho CRM Standard', 'Zoho CRM Professional', 'Zoho Marketplace', 'Bigin', 'Bigin Express', 'TeleCRM', 'Meta Verified', 'GB WhatsApp',
  // named on the guide pages (sources, and IndiaMART and Google screens)
  'Gartner', 'Wunderman Thompson', 'B2B Future Shopper Report', 'PIB', 'Udyam', 'Udyam Assist Platform', 'PNS', 'BuyLead Preferences', 'Not Relevant', 'Search Console', 'URL Inspection', 'PageSpeed Insights',
  // named on the AI, family business and subsidy guides (tools, laws, forms, offices and surveys, each cited with a link)
  'OpenAI', 'ChatGPT Go', 'ChatGPT Free', 'ChatGPT Business and Enterprise', 'ChatGPT Business', 'Gemini', 'Google AI Plus', 'Google AI Pro', 'Google Workspace Starter', 'Google Workspace', 'Microsoft 365 Copilot', 'Microsoft Graph', 'Microsoft Learn', 'Improve the model for everyone', 'Settings', 'Data controls',
  'Digital Personal Data Protection Act', 'Schedule', 'Rules', 'YUVA AI for ALL', 'SOAR', 'Skill India Digital Hub', 'AI for Manufacturing', 'Microsoft AI Enablement for MSMEs', 'Vi Business',
  'SPJIMR', 'PwC India', 'PwC', 'John Ward', 'Family Business Magazine', 'Virasat', 'RBI', 'KYC Directions', 'KYC', 'Director Identification Number', 'Registrar', 'LLP', 'LLP Act', 'Partnership Act', 'Companies Act', 'Acts', 'Permanent Account Number',
  'Notification 05/2026 Central Tax', 'Central Tax', 'FORM GST ITC', 'FORM GST REG', 'Circular', 'CA', 'GSTIN',
  'CGTMSE', 'PMEGP', 'ZED', 'Haryana Interest Subsidy Scheme', 'Haryana Capital Investment Subsidy Scheme', 'Directorate of MSME', 'Directorate', 'Director General', 'Administrative Secretary', 'Industries and Commerce', 'Haryana Government Gazette',
  'Harvard Business Review', 'How Part-Time Senior Leaders Can Help Your Business', "Employees' Provident Funds Scheme", 'Code on Social Security', 'Code', 'Labour Codes', 'Ministry of Labour and Employment', 'Press Information Bureau',
  'TRAI', 'BIS', 'CBIC', 'CGST Act', 'Lok Sabha', 'Quality Control Order', 'Procurement and Marketing Support', 'Development Commissioner', 'Lead Response Management Study', 'InsideSales', 'InsideSales.com', 'National Sales Executives Association', 'Sales and Marketing Executives International', 'Set Reminder', 'Remind',
  // named on the startup guides (platforms, filings, studies and regulations, each cited with a link)
  'Etsy', 'Swiggy', 'GMS', 'GOV', 'Adjusted Revenue', 'YouTube', 'YouTube Help', 'Substack', 'Patreon', 'Apple', 'App Store', 'Apple App Store', 'Small Business Program', 'App Store Small Business Program',
  'Google Play', 'Play Console Help', 'MeitY', 'Ministry of Electronics and Information Technology', 'Journal of Marketing', 'Kumar', 'Yashoda Bhagwat', 'Xi', 'Alan', 'Zhang',
  'World Bank', 'Remittance Prices Worldwide', 'UN', 'United Nations', 'Sustainable Development Goal', 'Second Amendment', 'Promotional Voice Call', 'Voice Call', 'Consent Register', 'Subscribers', 'Consent',
  'Notification 11/2017 Central Tax (Rate)', 'Rate', 'Ministry of Finance', 'Central Goods and Services Tax Act',
  // named on the founder guides of step 6 (authors, papers and Sony's own documents, each cited with a link)
  'Paul Graham', 'How to Convince Investors', 'Jean-Charles Rochet', 'Jean Tirole', 'Rochet', 'Tirole', 'Journal of the European Economic Association', 'Platform Competition in Two-Sided Markets',
  'Bernard Caillaud', 'Bruno Jullien', 'Caillaud', 'Jullien', 'RAND Journal of Economics', 'Chicken & Egg: Competition among Intermediation Service Providers',
  'SonyLIV', 'CMEPL', 'CFR', 'Culver Max Entertainment Private Limited', 'Sony Pictures Networks India Private Limited', 'Campus Special', 'Sharks',
  'Gérard Cachon', 'Gérard P. Cachon', 'Martin Lariviere', 'Martin A. Lariviere', 'Cachon', 'Lariviere', 'Management Science', 'Supply Chain Coordination with Revenue-Sharing Contracts: Strengths and Limitations',
  // a Not A Certified credit on the home page: the tour, next to Anuv Jain (FACTS 1c)
  'Dastakhat Tour',
];
const SEED_ORDINARY = [
  // places
  'India', 'Indian', 'Indians', 'Bharat', 'Delhi', 'NCR', 'Haryana', 'Gurugram', 'Gurgaon', 'Manesar', 'Udyog Vihar', 'Faridabad', 'Sonipat', 'Bawal', 'Maharashtra',
  // Shubham's own role titles, as FACTS.md writes them (Part 1a and Part 3)
  'Co-Founder', 'Founder', 'CEO', 'Consultant', 'Growth Consultant', 'Intern', 'Strategy Associate', 'New Verticals', 'Founding Team', 'Lead',
  // events Shubham ran, as PROOF_BRIEFS.md Part 1 names them
  'The Rise', 'The Opportunity Exchange', 'Building Wealth That Lasts',
  // language and calendar
  'English', 'Hindi', 'Hinglish', 'Diwali',
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
  'Jan', 'Feb', 'Mar', 'Apr', 'Jun', 'Jul', 'Aug', 'Sep', 'Sept', 'Oct', 'Nov', 'Dec',
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
  // business shorthand
  'MSME', 'MSMEs', 'SME', 'SMEs', 'GTM', 'B2B', 'B2C', 'D2C', 'CRM', 'ERP', 'AI', 'API', 'OEM', 'OEMs', 'ROI', 'GST', 'KPI', 'KPIs',
  'FAQ', 'FAQs', 'CMO', 'CEO', 'CFO', 'COO', 'HR', 'IT', 'PDF', 'SEO', 'URL', 'USD', 'INR', 'Rs', 'Cr', 'OK', 'PLG', 'GMV', 'SaaS',
  'NRI', 'NRE', 'NRO', 'GovTech', 'FMCG', 'SOP', 'SOPs', 'ICP', 'RFQ', 'RFQs', 'PO', 'UPI', 'PAN', 'Udyam', 'Tier', 'Q1', 'Q2', 'Q3', 'Q4',
  // words on the site that take a capital
  'Creator Incubation', 'Digital Growth', 'S2', 'Adjust', 'Start', 'Leak', 'Report', 'Free', 'Open',
  // Hinglish words that open a question or a sentence
  'kya', 'kaise', 'kaisa', 'kaisi', 'kyun', 'kyon', 'kab', 'kahan', 'kitna', 'kitne', 'kitni', 'kaun', 'kaunsa', 'kis', 'kisko', 'kiska',
  'yeh', 'ye', 'woh', 'aap', 'aapka', 'aapke', 'aapki', 'apna', 'apne', 'apni', 'hum', 'humara', 'sabse', 'agar', 'lekin', 'aur', 'toh',
  'bina', 'sirf', 'pehle', 'abhi', 'ab', 'jab', 'kuch', 'koi', 'haan', 'nahi', 'kyunki', 'isliye', 'matlab',
  // everyday words too new for the system dictionary
  'email', 'emails', 'website', 'websites', 'online', 'offline', 'internet', 'app', 'apps', 'startup', 'startups', 'blog', 'software',
  'spreadsheet', 'spreadsheets', 'dashboard', 'dashboards', 'workflow', 'workflows', 'chatbot', 'chatbots', 'smartphone', 'onboarding',
  'download', 'downloads', 'upload', 'CSV', 'HDPE',
  // capitalised words inside outside product pages quoted on the comparison pages
  'SMS', 'CRMs', 'Paid', 'Send', 'Suppliers',
  // the five statuses in the lead register template
  'New', 'Contacted', 'Quoted', 'Won', 'Lost',
  'automation', 'automations', 'telecalling', 'telecaller', 'telecallers', 'upsell', 'checklist', 'checklists', 'webinar', 'webinars',
  // short forms and screen labels on the guide pages
  'OTP', 'FY',
  'US', 'SC', 'ST', 'Gazette', 'Long Island', 'New York', 'Illinois',
  // words that open a quoted line on the startup guides, and one more Hinglish opener
  'Offers', 'Other', 'States', 'purane',
  'Company', 'MB', 'Chief Strategy Officer', 'Winter', 'TV',
  // The home page and the six venture pages (hand made, checked by the build since 14 Dec 2026) write headings and stat
  // labels in Title Case. These are the ordinary words in them. 'Setu' is the second half of the GrantSetu wordmark.
  'ABM', 'Access', 'Achieved', 'Achievers', 'Activated', 'Activation', 'Advisory', 'Agentic', 'Agents', 'Architect', 'Architecture', 'Artist', 'Assisted', 'At',
  'Attribution', 'Audio', 'BUILD', 'Banking', 'Before', 'Believed', 'Beneficiaries', 'Billion', 'Brand', 'Built', 'CBO', 'Chairman', 'Channels', 'Coaches',
  'Coaching', 'Cofounded', 'Collaborations', 'Community', 'Conversion', 'Credibility', 'Crore', 'CxO', 'Defined', 'Deployed', 'Discipline', 'Economy', 'Education', 'Empathy',
  'Events', 'Executive', 'Expansion', 'FOMO', 'Filing', 'Final', 'First', 'Follow', 'Forecasting', 'Founders', 'GDP', 'Generation', 'Had', 'Human',
  'IPO', 'Infrastructure', 'LLM', 'LMS', 'LTV', 'Launch', 'Launched', 'Led', 'Length', 'Level', 'Leveraged', 'Localisation', 'MBA', 'Man',
  'Manufacturers', 'Mapped', 'Match', 'Member', 'Messaging', 'Million', 'Money', 'Months', 'NRIs', 'Neobank', 'Operations', 'Operator', 'Outbound', 'Pages',
  'Panel', 'Pedigree', 'Person', 'Portfolio', 'Positioning', 'Premium', 'Prep', 'Preparation', 'President', 'Privacy', 'Project', 'RECEIPTS', 'Salary', 'Say',
  'Schemes', 'Sent', 'Setu', 'Stack', 'Status', 'Story', 'Summary', 'Supervised', 'Taking', 'Talk', 'Tea', 'Tech', 'Through', 'Trainers',
  'Training', 'Underserved', 'Users', 'VP', 'Venue', 'Vertical', 'Vice', 'WHAT', 'WORK', 'Waitlists', 'Who', 'Zero',
];
const CAUTION = {
  'Kush Mehra': 'photo caption only, never as a client',
  'Shyam Bagri': 'photo caption only, never as a client',
  'Pine Labs': 'only as Kush Mehra\'s company in a photo caption',
  "Bagrry's": 'only as Shyam Bagri\'s company in a photo caption',
};

if (!existsSync(FACTS)) {
  console.error('names: seo/FACTS.md not found. It is the source for the names list.');
  process.exit(1);
}
const lines = readFileSync(FACTS, 'utf8').split('\n');
const start = lines.findIndex(l => /^## Part 1\b/.test(l));
const end = lines.findIndex((l, i) => i > start && /^## Part 2\b/.test(l));
if (start < 0 || end < 0) {
  console.error('names: could not find "## Part 1" and "## Part 2" in seo/FACTS.md.');
  process.exit(1);
}

// One table cell can hold several spellings: GAPS, also "Growth Accelerator Program for SMEs"
function variants(cell) {
  let s = cell.replace(/\(see [^)]*\)/gi, '').replace(/`/g, '');
  const out = [];
  s = s.replace(/"([^"]+)"/g, (_, q) => { out.push(q); return ','; });
  s = s.replace(/[()]/g, ',');
  // a full stop ends a name, except after an initial (Rajiv K. Chawla)
  for (const part of s.split(/,|(?<!\b[A-Z])\.\s|:|\balso\b|\bwritten\b|\bshort form\b/)) out.push(part);
  return out
    .map(v => v.replace(/^\s*(and|or)\s+/i, '').replace(/\s+/g, ' ').trim().replace(/\.$/, ''))
    .filter(v => v && /[A-Z0-9]/.test(v));
}

const facts = [], nac = [];
let sub = '', rowInTable = 0;
for (let i = start; i < end; i++) {
  const l = lines[i];
  const h = l.match(/^### (1[a-z])\./);
  if (h) { sub = h[1]; rowInTable = 0; continue; }
  if (!l.startsWith('|')) { rowInTable = 0; continue; }
  rowInTable++;
  if (rowInTable <= 2) continue;                 // header row and the |---| row
  if (sub === '1f' || !sub) continue;            // 1f is "mentioned without a name"
  const first = l.split('|')[1] || '';
  (sub === '1c' ? nac : facts).push(...variants(first));
}
const uniq = a => Array.from(new Set(a));

let kept = { third_party: SEED_THIRD_PARTY, ordinary: SEED_ORDINARY };
if (existsSync(OUT)) {
  try {
    const old = JSON.parse(readFileSync(OUT, 'utf8'));
    // hand edits are kept; anything new in the seed lists above is added to them
    if (Array.isArray(old.third_party)) kept.third_party = [...old.third_party, ...SEED_THIRD_PARTY];
    if (Array.isArray(old.ordinary)) kept.ordinary = [...old.ordinary, ...SEED_ORDINARY];
  } catch { console.warn('names: seo/allowed-names.json was not valid JSON, starting again from the seed lists.'); }
}

const data = {
  _about: [
    'Names a built page may use. scripts/build.mjs fails when a page uses a capitalised name that is not here.',
    'facts, nac_credits and caution are regenerated from seo/FACTS.md Part 1 by `npm run names`. Do not edit them here: fix FACTS.md.',
    'third_party is for outside products a page compares or mentions. ordinary is for capitalised words that are not companies. Edit those two by hand.',
    'A client name never goes in third_party. Clients are named only if they are in FACTS.md Part 1.',
  ],
  generated_from: 'seo/FACTS.md, Part 1',
  facts: uniq(facts),
  nac_credits: uniq(nac),
  caution: CAUTION,
  third_party: uniq(kept.third_party),
  ordinary: uniq(kept.ordinary),
};
writeFileSync(OUT, JSON.stringify(data, null, 2) + '\n');
console.log(`names: seo/allowed-names.json  ${data.facts.length} from FACTS.md, ${data.nac_credits.length} NAC credits, ${data.third_party.length} third party, ${data.ordinary.length} ordinary`);
