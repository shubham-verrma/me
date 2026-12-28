// Builds the Markdown in /content into static pages.
//
//   npm run build     render everything, run the checks, write the files
//   npm run check     the same, but write nothing
//
// Every content file needs front matter with: layout, url, title, description, primary_query.
// A page is written to <url>/index.html. Nothing is written if any check fails.
//
// Also regenerated on every run: sitemap.xml, llms.txt (from layouts/llms.txt), /blog/index.html,
// feed.xml (once a post exists), the Resources column in every footer and the Guides strip on the
// home page. Those last two sit between <!-- build:... --> markers in the hand made pages.
//
// One rule for links the build writes: only pages that exist are linked. A topic hub exists once it
// has 3 posts. A list page that lists nothing yet (/blog/, /tools/, /case-studies/, /resources/) is
// still built, but with noindex, left out of sitemap.xml and linked from nowhere (footer, breadcrumbs,
// "All case notes", body text) until it lists one indexable page. Then its links come back by themselves.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import matter from 'gray-matter';
import { marked } from 'marked';
import { coverSpec, drawCover, COVER_DIR, MAX_BYTES } from './covers.mjs';
import { KEY as INDEXNOW_KEY, KEY_FILE as INDEXNOW_FILE } from './indexnow.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://shubhamverma.in';
const CHECK_ONLY = process.argv.includes('--check');
const at = (...p) => path.join(ROOT, ...p);
const read = (...p) => fs.readFileSync(at(...p), 'utf8');

const LAYOUTS = ['service', 'location', 'post', 'comparison', 'tool', 'hub', 'case', 'page'];
const READING = new Set(['post', 'comparison', 'case']);              // one calm text column
const AUTHORED = new Set(['service', 'location', 'post', 'comparison', 'case', 'tool', 'hub']);
const DATED = new Set(['post', 'comparison', 'case']);
const NO_RUPEE_PRICES = new Set(['service', 'location']);
// Urls that pages may link to before they are built: the build warns instead of failing. Empty now that /about/ exists.
const PENDING = new Set();
const BASED_URL = '/locations/gurugram/';           // the "Based in Gurugram" line on every service page for SME owners
const BASED_STARTUP_URL = '/locations/gurugram-startups/';   // the same line on a service page written only for founders
const REPORT_URL = '/tools/growth-leak-report/';   // the lead magnet: linked from every service page and the footer
const STARTUP_REPORT_URL = '/tools/startup-growth-leak-report/';   // the founders' lead magnet, once it is built: last in the Services menu's startup group
const SECTION_NAMES = { '/blog/': 'Guides', '/services/': 'Services', '/tools/': 'Free tools', '/case-studies/': 'Case notes', '/resources/': 'Resources' };
const KIND = {
  post: ['Guide', 'Read the guide'], comparison: ['Comparison', 'Read the comparison'], case: ['Case note', 'Read the case note'],
  tool: ['Free tool', 'Open the tool'], service: ['Service', 'See the service'], hub: ['Topic', 'See all guides'],
  location: ['Location', 'See the page'], page: ['Page', 'Open'],
};
const EYEBROW = { comparison: 'Comparison', case: 'Case note', tool: 'Free tool' };
// The footer's Resources column, in this order. A link shows only while its page exists and, for a list page, lists something.
// The column is fixed to these three. Topic hubs and case notes never go in the footer: hubs are linked from /resources/
// ("Guides by topic") and from each post's breadcrumb, case notes from /resources/ only.
const FOOTER_RESOURCES = [
  ['Guides', '/blog/'], ['Free tools', '/tools/'], ['Free Growth Leak Report', '/tools/growth-leak-report/'],
];
const FOOTER_FIXED = ['/blog/', '/tools/', '/tools/growth-leak-report/'];
// Short names for the topic filter chips on /blog/. A hub page can set its own with "chip:".
const HUB_CHIPS = {
  'b2b-leads': 'B2B leads', 'dealers-distributors': 'Dealers and distributors', 'sales-systems': 'Sales systems', 'gtm-strategy': 'Go to market',
  'ai-for-smes': 'AI for SMEs', 'family-business': 'Family business', 'msme-subsidies': 'MSME subsidies',
  'startup-growth': 'Startup growth', 'founder-playbook': 'Founder playbook',
};
const EMPTY_NOTE = 'Nothing is published here yet. If you have a question now, send it using the form below.';
const RESERVED_IDS = new Set(['nav', 'burger', 'mob-overlay', 'mob-cta-bar', 'cta-sec', 'hero', 'faq']);

const errors = [], warnings = [], waiting = new Set();
const fail = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);
// A link to a page that the plan names but that is not built yet is not a fault. Its card is left out, or its words show
// without a link, and it comes back by itself on the build that first has the page. So it is counted, never warned about.
const wait = (where, msg) => waiting.add(`${where}: ${msg}`);

/* ─── Small helpers ─────────────────────────────────── */
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const unesc = s => s.replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const plain = html => unesc(String(html).replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const inline = s => marked.parseInline(String(s ?? ''));
const slugify = s => plain(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function isoDate(v) {
  if (!v) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? m[0] : '';
}
const dateText = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

/* ─── Links that leave the site ─────────────────────── */
// Every link to another site opens in a new tab: target="_blank" rel="noopener". The build adds the two attributes to
// any outside link in a page it makes (a guide's sources, raw HTML in a post, a tool's own HTML), and then checks every
// finished page, the hand made ones too. WhatsApp links are left as they are because they open the app, and so are
// mailto: and tel: links. Links to this site's own pages are never touched, so they stay in the same tab.
const OWN_HOSTS = new Set(['shubhamverma.in', 'www.shubhamverma.in']);
const APP_HOSTS = new Set(['wa.me', 'api.whatsapp.com']);
const leavesSite = href => {
  const m = /^(?:https?:)?\/\/([^/?#]+)/i.exec(String(href).trim());
  return !!m && !OWN_HOSTS.has(m[1].toLowerCase()) && !APP_HOSTS.has(m[1].toLowerCase());
};
const outsideScripts = (html, fn) => html.split(/(<script\b[\s\S]*?<\/script>)/).map((part, i) => (i % 2 ? part : fn(part))).join('');
const hrefOf = tag => { const m = tag.match(/\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/); return m ? (m[1] ?? m[2]) : ''; };
function openOutside(html) {
  return outsideScripts(html, part => part.replace(/<a\b[^>]*>/g, tag => {
    if (!leavesSite(hrefOf(tag))) return tag;
    let t = tag;
    t = /\starget="[^"]*"/.test(t) ? t.replace(/\starget="[^"]*"/, ' target="_blank"') : t.replace(/>$/, ' target="_blank">');
    const rel = (t.match(/\srel="([^"]*)"/) || [])[1];
    if (rel === undefined) t = t.replace(/>$/, ' rel="noopener">');
    else if (!/\bnoopener\b/.test(rel)) t = t.replace(/\srel="[^"]*"/, ` rel="${`${rel} noopener`.trim()}"`);
    return t;
  }));
}
// the first outside link in a page that would open in the same tab, or lacks rel="noopener"; '' when there is none
function outsideLinkProblem(html) {
  let bad = '';
  outsideScripts(html, part => { for (const m of part.matchAll(/<a\b[^>]*>/g)) if (!bad && leavesSite(hrefOf(m[0])) && !(/\starget="_blank"/.test(m[0]) && /\srel="[^"]*\bnoopener\b[^"]*"/.test(m[0]))) bad = hrefOf(m[0]); return part; });
  return bad;
}
// the other half of the rule: a link to one of this site's own pages never opens a new tab ('' when none does)
function ownTabProblem(html) {
  let bad = '';
  outsideScripts(html, part => {
    for (const m of part.matchAll(/<a\b[^>]*>/g)) {
      const href = hrefOf(m[0]);
      const own = /^(?:https?:)?\/\//i.test(href) ? OWN_HOSTS.has((/^(?:https?:)?\/\/([^/?#]+)/i.exec(href) || [])[1]?.toLowerCase()) : /^[/#.]|^[a-z0-9_-]+\.html/i.test(href);
      const isPage = /(^|\/)[^/.?#]*([?#].*)?$|\.html([?#].*)?$/i.test(href);       // a page, not a file such as a PDF
      if (!bad && own && isPage && /\starget="_blank"/.test(m[0])) bad = href;
    }
    return part;
  });
  return bad;
}
// the same rule for links a script writes into the page: an <a ...> inside a .js file
function scriptLinkProblem(js) {
  for (const m of js.matchAll(/<a\b[^>]*>/g)) if (leavesSite(hrefOf(m[0])) && !(/target="_blank"/.test(m[0]) && /rel="[^"]*noopener/.test(m[0]))) return hrefOf(m[0]);
  return '';
}

/* ─── Templates: {{var}} escaped, {{{var}}} raw, {{> components/x}}, {{#if}} {{else}}, {{#each}} ── */
const tplCache = new Map();
function parseTpl(src, name) {
  const re = /\{\{\{\s*([^}]+?)\s*\}\}\}|\{\{\s*([#/>]?)\s*([^}]*?)\s*\}\}/g;
  const root = { children: [] };
  const stack = [root];
  const push = n => { const top = stack[stack.length - 1]; (top.inElse ? top.alt : top.children).push(n); };
  let last = 0, m;
  while ((m = re.exec(src))) {
    if (m.index > last) push({ t: 'text', v: src.slice(last, m.index) });
    last = re.lastIndex;
    if (m[1] !== undefined) { push({ t: 'raw', p: m[1] }); continue; }
    const sig = m[2], body = m[3];
    if (sig === '>') push({ t: 'partial', p: body });
    else if (sig === '#') {
      const [kind, ...rest] = body.split(/\s+/);
      if (kind !== 'if' && kind !== 'each') throw new Error(`${name}: unknown block {{#${kind}}}`);
      const node = { t: kind, p: rest.join(' '), children: [], alt: [], inElse: false };
      push(node); stack.push(node);
    } else if (sig === '/') {
      const node = stack.pop();
      if (!node || node.t !== body) throw new Error(`${name}: {{/${body}}} does not close anything`);
    } else if (body === 'else') stack[stack.length - 1].inElse = true;
    else push({ t: 'var', p: body });
  }
  if (last < src.length) push({ t: 'text', v: src.slice(last) });
  if (stack.length > 1) throw new Error(`${name}: a {{#${stack[stack.length - 1].t}}} block is not closed`);
  return root.children;
}
function tpl(name) {
  if (!tplCache.has(name)) tplCache.set(name, parseTpl(read('layouts', name + '.html'), name));
  return tplCache.get(name);
}
function lookup(scopes, p) {
  const parts = p.split('.');
  for (let i = scopes.length - 1; i >= 0; i--) {
    let v = scopes[i];
    if (v == null || typeof v !== 'object' || !(parts[0] in v)) continue;
    for (const k of parts) v = v == null ? undefined : v[k];
    return v;
  }
  return undefined;
}
const truthy = v => Array.isArray(v) ? v.length > 0 : !!v;
function run(nodes, scopes) {
  let out = '';
  for (const n of nodes) {
    if (n.t === 'text') out += n.v;
    else if (n.t === 'var') out += esc(lookup(scopes, n.p) ?? '');
    else if (n.t === 'raw') out += lookup(scopes, n.p) ?? '';
    else if (n.t === 'partial') out += run(tpl(n.p), scopes).replace(/\n$/, '');
    else if (n.t === 'if') out += run(truthy(lookup(scopes, n.p)) ? n.children : n.alt, scopes);
    else if (n.t === 'each') {
      const list = lookup(scopes, n.p) || [];
      list.forEach((item, i) => {
        const scope = (item && typeof item === 'object') ? { ...item, this: item, '@index': i } : { this: item, '@index': i };
        out += run(n.children, [...scopes, scope]);
      });
    }
  }
  return out;
}
const render = (name, data) => run(tpl(name), [data]);

/* ─── Markdown ──────────────────────────────────────── */
function md(text, ids) {
  let html = marked.parse(String(text ?? ''), { gfm: true });
  html = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, lvl, inner) => {
    let id = slugify(inner);
    if (RESERVED_IDS.has(id)) id = 's-' + id;
    let n = 2, base = id;
    while (ids.has(id)) id = `${base}-${n++}`;
    ids.add(id);
    return `<h${lvl} id="${id}">${inner}</h${lvl}>`;
  });
  // A short label in the first column ("31 to 60", "After day 7") stays on one line: on a phone it used to break into three.
  const firstCellOneLine = t => t.replace(/(<tr>\s*)<td>([^<]{1,12})<\/td>/g, (m, open, text) => (/\s/.test(text.trim()) ? `${open}<td class="cell-nw">${text}</td>` : m));
  html = html.replace(/<table>[\s\S]*?<\/table>/g, t => `<div class="table-wrap">${firstCellOneLine(t)}</div>`);
  // a link to this site's own page is written as a path. Links to other sites get target="_blank" rel="noopener" in openOutside().
  html = html.replace(/<a href="([^"]+)"/g, (_, href) => `<a href="${href.startsWith(SITE) ? href.slice(SITE.length) || '/' : href}"`);
  html = html.replace(/<img (?![^>]*\bloading=)/g, '<img loading="lazy" decoding="async" ');
  return html.trim();
}
const splitAtH2 = html => html.split(/(?=<h2[ >])/).map(s => s.trim()).filter(Boolean);
const indent = (html, n) => html.split('\n').map(l => (l ? ' '.repeat(n) + l : l)).join('\n');

/* ─── Site inputs ───────────────────────────────────── */
const partial = { nav: read('partials', 'nav.html'), contact: read('partials', 'contact.html'), footer: read('partials', 'footer.html') };
const WA = (partial.footer.match(/https:\/\/wa\.me\/(\d+)/) || [])[1];
const MAIL = (partial.footer.match(/mailto:([^"?]+)/) || [])[1];
const OFFICE = (() => {
  const m = partial.footer.match(/<address>([^<]+)<\/address>/), g = partial.footer.match(/<a class="f-google" href="([^"]+)"/);   // the address is plain text; the link is the Google Business Profile
  return m && g ? { profile: unesc(g[1]), address: unesc(m[1]).trim() } : null;
})();
const LINKEDIN = (partial.footer.match(/https:\/\/www\.linkedin\.com\/in\/[^"\/]+\//) || [])[0];
if (!WA || !MAIL || !LINKEDIN) throw new Error('build: could not read the WhatsApp number, email or LinkedIn link from partials/footer.html. Run `npm run partials`.');
// The author's portrait, 800 x 800: shown in the author box and on the home page, and the "image" of the Person in the structured data. Stays under 100 KB.
const AUTHOR_PHOTO = { photo: '/journey/shubham-verma.webp', photo_alt: 'Shubham Verma' };
const PERSON_IMAGE = AUTHOR_PHOTO.photo;
for (const f of [AUTHOR_PHOTO.photo, PERSON_IMAGE]) if (!fs.existsSync(at(...f.split('/').filter(Boolean)))) throw new Error(`build: ${f} is missing. The author box and the Person in the structured data both need it.`);
if (fs.statSync(at('journey', 'shubham-verma.webp')).size > 100 * 1024) throw new Error('build: journey/shubham-verma.webp is over 100 KB. The author photo on the page must stay under 100 KB.');

const manifestPath = at('scripts', 'build-manifest.json');
const manifestWas = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
const oldManifest = manifestWas.files || [];
const oldCovers = manifestWas.covers || {};        // cover file -> hash of the text and colours it was drawn from

/* ─── Read /content ─────────────────────────────────── */
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : (e.name.endsWith('.md') ? [p] : []);
  });
}
const pages = [];
for (const file of walk(at('content')).sort()) {
  const rel = path.relative(ROOT, file);
  const raw = fs.readFileSync(file, 'utf8');
  let parsed;
  try { parsed = matter(raw); } catch (e) { fail(rel, `front matter does not parse (${e.message.split('\n')[0]})`); continue; }
  const fm = parsed.data || {};
  if (fm.draft) { warn(rel, 'draft: true, skipped'); continue; }
  const p = { rel, raw, fm, body: parsed.content, layout: fm.layout, url: fm.url, auto: false };
  if (!LAYOUTS.includes(p.layout)) { fail(rel, `layout must be one of: ${LAYOUTS.join(', ')}`); continue; }
  if (typeof p.url !== 'string' || !/^\/([a-z0-9]+(-[a-z0-9]+)*\/)+$/.test(p.url)) { fail(rel, 'url must look like /blog/my-post/ (lower case, hyphens, starts and ends with a slash)'); continue; }
  pages.push(p);
}
// Last change of a file: its last commit, or the file date while it has uncommitted edits.
// The two lines the build stores in a content file by itself ("published_order" and "cover_theme", see "Stored once"
// below) are not a change to the page. An edit or a commit that only adds them does not move the date.
const withoutStored = text => text.replace(/^(published_order|cover_theme):.*\r?\n/gm, '');
function fileDate(file) {
  try {
    const git = args => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    // content files are read without the stored lines, hand made pages without the shared footer: a footer change is not a new version of the page
    const bare = text => file.endsWith('.md') ? withoutStored(text) : text.replace(/<footer>[\s\S]*?<\/footer>/, '');
    const at_ = rev => { try { return bare(git(['show', `${rev}:${file.split(path.sep).join('/')}`])); } catch { return null; } };
    const dirty = git(['status', '--porcelain', '--', file]).trim();
    if (!dirty || at_('HEAD') === bare(fs.readFileSync(at(file), 'utf8'))) {
      const log = git(['log', '--format=%H %cs', '--', file]).trim().split('\n').filter(Boolean).map(l => l.split(' '));
      for (const [i, [hash, day]] of log.entries()) {
        if (i === log.length - 1 || at_(hash) !== at_(log[i + 1][0])) return day;
      }
    }
  } catch { /* no git: fall through to the file date */ }
  const t = fs.statSync(at(file)).mtime;
  return new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function shape(p) {
  const fm = p.fm;
  p.title = String(fm.title ?? '').trim();
  p.description = String(fm.description ?? '').trim();
  p.query = String(fm.primary_query ?? '').trim();
  p.h1 = String(fm.h1 ?? fm.title ?? '').trim();
  p.h1Plain = plain(inline(p.h1));
  p.cardTitle = plain(inline(fm.card_title ?? p.h1));
  p.date = isoDate(fm.date);
  p.updated = isoDate(fm.updated);
  p.lastmod = p.updated || p.date || (p.auto ? '' : fileDate(p.rel));
  p.canonical = SITE + p.url;
  p.out = p.url.slice(1) + 'index.html';
  p.hub = fm.hub ? String(fm.hub) : (p.layout === 'hub' ? p.url.split('/').filter(Boolean).pop() : '');
  p.serviceName = p.layout === 'service' ? String(fm.service_name ?? p.h1Plain) : '';
  return p;
}
pages.forEach(shape);

// A url may be used once, and never on top of a file the build did not make.
const byUrl = new Map();
for (const p of pages) {
  if (byUrl.has(p.url)) fail(p.rel, `url ${p.url} is already used by ${byUrl.get(p.url).rel}`);
  else byUrl.set(p.url, p);
  if (fs.existsSync(at(p.out)) && !oldManifest.includes(p.out)) fail(p.rel, `${p.out} already exists and was not made by this build. Pick another url.`);
}

// A page that moved lists its earlier addresses under "redirect_from". Each gets a small page that forwards at once. It is
// not in the sitemap, the feed or any list, and no page may link to it.
const moved = new Map();       // old url -> page
for (const p of pages) for (const from of [].concat(p.fm.redirect_from || [])) {
  if (!/^\/[a-z0-9/-]+\/$/.test(from)) fail(p.rel, `redirect_from "${from}" has to look like /blog/old-name/`);
  else if (byUrl.has(from) || moved.has(from)) fail(p.rel, `redirect_from ${from} is already used by another page`);
  else moved.set(from, p);
}
const movedPage = p => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${esc(p.title)}</title>
  <link rel="canonical" href="${p.canonical}"/>
  <meta http-equiv="refresh" content="0; url=${p.url}"/>
</head>
<body>
  <p>This page has moved. Read it here: <a href="${p.url}">${esc(p.h1Plain)}</a></p>
</body>
</html>
`;

const isPost = p => p.layout === 'post' || p.layout === 'comparison';

/* ─── Stored once: publish order and cover colour ───── */
// The first time a page is built, the build writes two lines into its front matter. After that it only reads them, so
// neither can change by itself once the page is published (_qa/cover-freeze-check.js fails if one does).
//   published_order   guides, comparisons and case notes: 1 for the first one published, counting up. Lists show the
//                     newest date first and, within one date, the highest number first. So a new page always lands in
//                     front of the pages published before it, and never between two of them.
//   cover_theme       every page: black or bone, the background of its cover (see "Share covers" below).
// Do not edit either line by hand on a published page. To take a page out of the count, delete the page.
const stamps = new Map();      // page -> the lines this build adds to its front matter
const stamp = (p, key, value) => { p.fm[key] = value; stamps.set(p, { ...(stamps.get(p) || {}), [key]: value }); };
const hasOrder = p => isPost(p) || p.layout === 'case';
{
  const used = new Map();
  const fresh = [];
  for (const p of pages.filter(hasOrder)) {
    const n = p.fm.published_order;
    if (n === undefined || n === null) { fresh.push(p); continue; }
    if (!Number.isInteger(n) || n < 1) fail(p.rel, `published_order is "${n}". It is a whole number the build writes by itself. Leave the line out on a new page.`);
    else if (used.has(n)) fail(p.rel, `published_order ${n} is already used by ${used.get(n).rel}. Leave the line out on a new page and the build numbers it.`);
    else used.set(n, p);
  }
  // New pages of one build: the later date is the newer page. On one date they are numbered so they list in url order.
  let last = Math.max(0, ...used.keys());
  for (const p of fresh.sort((a, b) => (a.date || '').localeCompare(b.date || '') || b.url.localeCompare(a.url))) stamp(p, 'published_order', ++last);
}
const newest = (a, b) => (b.date || '').localeCompare(a.date || '') || (Number(b.fm.published_order) || 0) - (Number(a.fm.published_order) || 0) || a.url.localeCompare(b.url);
let posts = pages.filter(isPost).sort(newest);

// A hub ships only when 3 of its posts exist (brief, section 5).
for (const h of pages.filter(p => p.layout === 'hub')) {
  const n = posts.filter(p => p.hub === h.hub).length;
  if (n < 3) { warn(h.rel, `hub "${h.hub}" has ${n} post(s). It ships at 3, so it was not built.`); h.skip = true; }
}
const live = pages.filter(p => !p.skip);
const liveUrl = url => live.find(p => p.url === url);
const findService = ref => !ref ? null : live.find(p => p.layout === 'service' && (p.url === ref || p.url === `/services/${ref}/`));
const findHub = slug => !slug ? null : live.find(p => p.layout === 'hub' && p.hub === slug);

// /blog/ lists every post. It is made here until a content file claims the url.
if (!liveUrl('/blog/')) {
  live.push(shape({
    rel: '(generated) /blog/', raw: '', auto: true, layout: 'page', url: '/blog/', body: '[[list:posts]]',
    fm: {
      title: 'Guides for Indian {audience} | Shubham Verma',
      description: 'Guides on {topics} for Indian {audience}. Written by Shubham Verma.',
      h1: 'Guides for *{audience}*',
      answer: 'Plain answers to the questions {audience} ask about {topics}. Newest first.',
      cover_title: 'Guides for Indian *{audience}*',
      cover_theme: 'black',
      crumb: 'Guides',
      page_name: 'your guides',
      empty_note: 'No guides are published yet. If you have a question now, send it using the form below.',
    },
  }));
}
// A list page is a page layout built around [[list:...]] blocks.
for (const p of live) { p.isIndex = p.layout === 'page' && /^\[\[list:/m.test(p.body); p.listedPages = []; p.cardCount = 0; }
// A page counts as content only if it will be indexable: not marked noindex, and no open [NEED: ...] note
// (such a page is built with noindex). The note is looked for in the source, before anything is rendered.
const needSeen = new Map();
const openNeed = q => {
  if (!needSeen.has(q)) {
    const inc = [...String(q.body || '').matchAll(/^\[\[include:([^\]]+)\]\]/gm)].map(m => path.join(path.dirname(at(q.rel)), m[1].trim()));
    needSeen.set(q, /\[NEED:/.test(q.raw || '') || inc.some(f => fs.existsSync(f) && /\[NEED:/.test(fs.readFileSync(f, 'utf8'))));
  }
  return needSeen.get(q);
};
const isReal = q => !q.fm.noindex && !openNeed(q);

/* ─── The plan: seo/seo_page_map.csv ────────────────── */
// One row per page that is built or planned. The build reads three columns by name: url, status and lane.
function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const PLAN = (() => {
  if (!fs.existsSync(at('seo', 'seo_page_map.csv'))) return [];
  const [head = [], ...rows] = parseCsv(read('seo', 'seo_page_map.csv'));
  const col = name => head.indexOf(name);
  for (const name of ['url', 'status', 'lane']) if (col(name) < 0) fail('seo/seo_page_map.csv', `the "${name}" column is missing`);
  const cell = (r, name) => String(r[col(name)] ?? '').trim();
  return rows.filter(r => r.length > 1).map((r, order) => ({ url: cell(r, 'url'), status: cell(r, 'status'), lane: cell(r, 'lane'), order }));
})();

/* ─── Who a page is for: SME owners or founders ─────── */
// The "lane" column of the plan says who each page is written for: sme or startup. A url that sits in the plan under
// both lanes is for both. "lane: sme", "lane: startup" or "lane: both" in the front matter wins over the plan, and a
// page that is in neither place is an SME page. Lists, the Services menu and the word {audience} all follow from this,
// so a "For founders" group shows by itself on the build that first has a founder page to put in it.
const LANES = ['sme', 'startup'];
const LANE_NAME = { sme: 'For SME owners', startup: 'For founders' };
const LANE_ID = { sme: 'for-smes', startup: 'for-startups' };       // the two sections of /services/ that the home page and the nav link to
const AUDIENCE = { sme: 'SME owners', startup: 'founders' };
const planLanes = new Map(), planRank = new Map();
for (const r of PLAN) {
  if (!planRank.has(r.url)) planRank.set(r.url, r.order);
  if (r.lane) planLanes.set(r.url, [...new Set([...(planLanes.get(r.url) || []), r.lane])]);
}
for (const p of live) {
  const own = p.fm.lane ? (String(p.fm.lane) === 'both' ? LANES : [String(p.fm.lane)]) : (planLanes.get(p.url) || ['sme']);
  const bad = own.find(l => !LANES.includes(l));
  if (bad) fail(p.fm.lane ? p.rel : 'seo/seo_page_map.csv', `lane "${bad}"${p.fm.lane ? '' : ` for ${p.url}`} is not a lane. Use sme or startup${p.fm.lane ? ', or both' : ''}.`);
  p.lanes = LANES.filter(l => own.includes(l));
  if (!p.lanes.length) p.lanes = ['sme'];
}
const inLane = lane => q => q.lanes.includes(lane);
// what each kind of list holds, and the lists a page carries
const LIST_PICK = { guides: q => isPost(q), posts: q => isPost(q), tools: q => q.layout === 'tool', cases: q => q.layout === 'case', services: q => q.layout === 'service', hubs: q => q.layout === 'hub' };
const listKinds = p => [...p.body.matchAll(/^\[\[list:\s*(\w+)/gm)].map(m => m[1]);
// {audience} in a list page's title, description, h1, answer or cover_title: who the pages it lists are written for.
// "SME owners" while every listed page is an SME page, "SME owners and founders" from the build that lists both.
// A title that grows past 60 characters this way drops " | Shubham Verma".
for (const p of live.filter(q => q.isIndex)) {
  const keys = ['title', 'description', 'h1', 'answer', 'cover_title'].filter(k => /\{audience\}/.test(String(p.fm[k] ?? '')));
  if (!keys.length) continue;
  const kinds = listKinds(p);
  const listed = live.filter(q => q !== p && isReal(q) && kinds.some(k => LIST_PICK[k] && LIST_PICK[k](q)));
  const lanes = LANES.filter(l => listed.some(inLane(l)));
  const words = (lanes.length ? lanes : ['sme']).map(l => AUDIENCE[l]).join(' and ');
  for (const k of keys) {
    let v = String(p.fm[k]).replace(/\{audience\}/g, words);
    if (k === 'title' && v.length > 60) v = v.replace(/ \| Shubham Verma$/, '');
    p.fm[k] = v;
  }
  shape(p);
}

/* ─── What exists after this build (for link checks and breadcrumbs) ── */
const staticPages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));
const exists = new Set(['/', ...staticPages.map(f => '/' + f), ...live.map(p => p.url)]);
const hasFeed = posts.length > 0;
if (hasFeed) exists.add('/feed.xml');
function linkOk(href) {
  const clean = href.split('#')[0].split('?')[0];
  if (moved.has(clean)) return false;       // link to the new address
  if (!clean || exists.has(clean)) return true;
  let file;
  try { file = at(decodeURI(clean)); } catch { return false; }
  return fs.existsSync(file) && fs.statSync(file).isFile();
}

/* ─── Share covers (scripts/covers.mjs) ─────────────── */
// Guides, comparisons and case notes get the full set: the share picture, a WebP for the page and its card, and three
// shapes for the Article "image" field. Every other page that shows as a card (tool, service, location, topic) gets the
// share picture and the WebP for its card, so all the cards in a row look the same. Every other page gets the share
// picture alone, with the words of its "cover_title" or its h1. The hand made pages are in STATIC_COVERS below.
// Background: black or bone, read from "cover_theme" in the page's front matter. A page that has no such line yet is
// new: the build picks its colour once, here, and writes the line, so a published cover never changes colour again.
//   a guide or comparison   the other colour than the guide just behind it in its group on /blog/ (the guides for SME
//                           owners are one group, the guides for founders the other). A new guide is the newest of its
//                           group, so every group keeps alternating. The first guide of a group is black.
//   a case note             the same, among the case notes
//   a tool, a topic         black
//   a service, a location   bone
//   any other page          black
// The pages with no content file keep their colour in this file: /blog/ above, the hand made pages in STATIC_COVERS.
// "cover_title" gives the cover its own words, and a line break in "cover_title" starts a new line on the cover.
const COVER_SET = { post: 'article', comparison: 'article', case: 'article', tool: 'card', service: 'card', location: 'card', hub: 'card' };
const COVER_THEME = { tool: 'black', service: 'bone', location: 'bone', hub: 'black' };
const THEMES = ['black', 'bone'];
const themed = p => THEMES.includes(p.fm.cover_theme);
for (const p of live) if (p.fm.cover_theme !== undefined && !themed(p)) fail(p.rel, `cover_theme is "${p.fm.cover_theme}". It is black or bone, and the build writes it by itself. Leave the line out on a new page.`);
// each group, oldest first: a page with no colour yet takes the other colour than the page behind it
for (const group of [...LANES.map(l => posts.filter(q => q.lanes[0] === l)), live.filter(p => p.layout === 'case').sort(newest)]) {
  const turn = [...group].reverse();
  turn.forEach((p, i) => {
    if (p.fm.cover_theme !== undefined) return;
    const near = turn[i - 1] || (turn[i + 1] && themed(turn[i + 1]) ? turn[i + 1] : null);     // the page behind it, or for the very oldest the page in front
    stamp(p, 'cover_theme', near && themed(near) ? THEMES.find(t => t !== near.fm.cover_theme) : 'black');
  });
}
for (const p of live) if (p.fm.cover_theme === undefined) stamp(p, 'cover_theme', COVER_THEME[p.layout] || 'black');
const coverText = title => plain(inline(String(title).replace(/\s*\n\s*/g, ' ')));
for (const p of live) {
  const set = COVER_SET[p.layout] || 'share';     // every page shares with its own cover; there is no logo to fall back on
  const theme = themed(p) ? p.fm.cover_theme : 'black';     // not black or bone: the build has already failed above
  const title = p.fm.cover_title || p.h1;
  try {
    p.cover = coverSpec({ id: p.url.split('/').filter(Boolean).join('-'), title, label: COVER_SET[p.layout] ? KIND[p.layout][0] : '', theme, set });
    p.coverAlt = coverText(title);
    for (const f of Object.values(p.cover.files)) exists.add('/' + f);
  } catch (e) { fail(p.rel, e.message); }
}
// The hand made pages (the home page and the six venture pages) have their <head> written by hand, so the build cannot
// put the tags in. It draws each one's cover and fails if the page does not share with it. A new hand made page needs a line here.
// "theme" is the cover colour of the page. It is written down per page, like "cover_theme" in a content file, and is never changed.
const STATIC_COVERS = {
  'index.html': { id: 'home', theme: 'black', title: 'Growth for Indian SMEs and *startups*.\nShubham Verma.', alt: 'Growth for Indian SMEs and startups. Shubham Verma.' },
  'aspora.html': { id: 'aspora', theme: 'black', title: 'Aspora: what I *built*' },
  'aural.html': { id: 'aural', theme: 'black', title: 'Aural: what I *built*' },
  'exly.html': { id: 'exly', theme: 'black', title: 'Exly: what I *built*' },
  'gaps.html': { id: 'gaps', theme: 'black', title: 'GAPS: what I *built*' },
  'grantsetu.html': { id: 'grantsetu', theme: 'black', title: 'GrantSetu: what I *built*' },
  'shakti.html': { id: 'shakti', theme: 'black', title: 'The Shakti Collective: what I *built*' },
};
const staticCovers = [];
for (const f of staticPages) {
  const c = STATIC_COVERS[f];
  if (!c) { fail(f, 'no cover for this hand made page. Add a line for it to STATIC_COVERS in scripts/build.mjs, so it shares with its own picture.'); continue; }
  try {
    if (!THEMES.includes(c.theme)) throw new Error(`STATIC_COVERS in scripts/build.mjs has no cover colour for this page. Add theme: 'black' or theme: 'bone'.`);
    const cover = coverSpec({ id: c.id, title: c.title, label: '', theme: c.theme, set: 'share' });
    staticCovers.push({ where: f, alt: c.alt || coverText(c.title), cover });
    for (const file of Object.values(cover.files)) exists.add('/' + file);
  } catch (e) { fail(f, e.message); }
}
// the tags a hand made page has to carry in its <head>
const staticCoverTags = c => [`<meta property="og:image" content="${SITE}/${c.cover.files.og}"/>`, `<meta name="twitter:image" content="${SITE}/${c.cover.files.og}"/>`, `<meta property="og:image:alt" content="${c.alt}"/>`];
// what a page or a card shows: the WebP, with the page title as its alt text
const coverImg = p => p.cover && p.cover.files.webp ? { src: '/' + p.cover.files.webp, w: p.cover.shapes.webp.w, h: p.cover.shapes.webp.h, alt: p.fm.cover_title ? p.coverAlt : p.h1Plain } : null;      // the alt says the words on the cover

/* ─── Sections that are still empty ─────────────────── */
// A list page that lists no indexable page yet is "closed": built with noindex and linked from nowhere.
// Nothing here is switched by hand. The first build after one indexable page is listed opens it again.
const closed = new Set(live.filter(p => p.isIndex && !listKinds(p).some(k => LIST_PICK[k] && live.some(q => LIST_PICK[k](q) && isReal(q)))).map(p => p.url));
const linkable = url => exists.has(url) && !closed.has(url);
const linkToClosed = html => [...closed].find(url => new RegExp(`<a\\s[^>]*href="${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["#?]`).test(html)) || '';

/* ─── List pages that describe themselves ───────────── */
// A list page may write {sections}, {Sections} and {Actions} in its title, description, h1 and answer. The build fills
// them from the lists on that page that have something to show, so the words always match the page: "guides and free
// tools" today, and "topics" and "case notes" join by themselves on the build that first shows those sections.
const LIST_WORDS = { guides: ['guides', 'read a guide'], posts: ['guides', 'read a guide'], tools: ['free tools', 'open a tool'], hubs: ['topics', 'pick a topic'], cases: ['case notes', 'read how the work went'], services: ['services', 'see a service'] };
const listShows = kind => (kind === 'guides' ? posts.some(isReal) : !!LIST_PICK[kind] && live.some(LIST_PICK[kind]));
const inWords = (list, last) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} ${last} ${list[list.length - 1]}`);
const capital = s => s.charAt(0).toUpperCase() + s.slice(1);
for (const p of live.filter(q => q.isIndex)) {
  const keys = ['title', 'description', 'h1', 'answer'].filter(k => /\{(sections|Sections|Actions)\}/.test(String(p.fm[k] ?? '')));
  if (!keys.length) continue;
  const kinds = [...new Set(listKinds(p))].filter(k => LIST_WORDS[k]);
  const shown = kinds.filter(listShows);
  const use = shown.length ? shown : kinds;              // a page with nothing to list yet says what it is for
  const sections = inWords(use.map(k => LIST_WORDS[k][0]), 'and'), actions = inWords(use.map(k => LIST_WORDS[k][1]), 'or');
  for (const k of keys) p.fm[k] = String(p.fm[k]).replace(/\{sections\}/g, sections).replace(/\{Sections\}/g, capital(sections)).replace(/\{Actions\}/g, capital(actions));
  shape(p);
}

// {topics} in a description or an answer: the topics that are live on that page, in words. On a list of guides it is
// every topic with a published guide, on a list of tools every topic with a tool, and on a topic hub the sub questions
// that have a guide (their "short" words). So "dealer networks" is never promised before a dealer guide is live.
// a hub's sub question is a line of text, or { q: the question, short: a few words for the description }
const subQ = s => String(s && typeof s === 'object' ? s.q ?? '' : s ?? '');
const TOPIC_WORDS = { 'b2b-leads': 'B2B leads', 'dealers-distributors': 'dealer networks', 'sales-systems': 'sales systems', 'gtm-strategy': 'go to market', 'ai-for-smes': 'AI', 'family-business': 'family business', 'msme-subsidies': 'MSME subsidies', 'startup-growth': 'startup growth', 'founder-playbook': 'founder lessons' };
const BYLINE = / (By|Written by) Shubham Verma\.$/;
for (const p of live.filter(q => q.isIndex || q.layout === 'hub')) {
  const keys = ['description', 'answer'].filter(k => /\{topics\}/.test(String(p.fm[k] ?? '')));
  if (!keys.length) continue;
  let words = [];
  if (p.layout === 'hub') {
    const subs = [].concat(p.fm.subtopics || []);
    words = subs.filter(s => posts.some(q => q.hub === p.hub && isReal(q) && String(q.fm.subtopic || '') === subQ(s))).map(s => String(s.short || '')).filter(Boolean);
    if (!words.length) fail(p.rel, '{topics} needs sub questions with a "short" name and at least one published guide each');
  } else {
    const kinds = listKinds(p);
    const from = [...(kinds.some(k => k === 'guides' || k === 'posts') ? posts.filter(isReal) : []), ...(kinds.includes('tools') ? live.filter(q => q.layout === 'tool' && isReal(q)) : [])];
    words = Object.keys(TOPIC_WORDS).filter(h => from.some(q => q.hub === h)).map(h => TOPIC_WORDS[h]);
    if (!words.length) words = ['growth'];      // nothing is live yet: the page still reads as a sentence
  }
  for (const k of keys) {
    let s = String(p.fm[k]).replace(/\{topics\}/g, inWords(words, 'and'));
    if (k === 'description' && s.length > 155) s = s.replace(BYLINE, '');     // a long list of topics drops the byline first
    // still too long: the last topics give way to "and more", one at a time
    for (let n = words.length - 1; k === 'description' && s.length > 155 && n >= 2; n--) s = String(p.fm[k]).replace(/\{topics\}/g, words.slice(0, n).join(', ') + ' and more').replace(BYLINE, '');
    p.fm[k] = s;
  }
  shape(p);
}

/* ─── Regions the build fills in hand made pages ────── */
// <!-- build:name ... --> ... <!-- /build:name -->   Everything between the two markers is replaced.
function fillRegion(text, name, inner) {
  const re = new RegExp(`([ \\t]*)(<!-- build:${name}\\b[^>]*-->)[\\s\\S]*?<!-- /build:${name} -->`);
  if (!re.test(text)) return null;
  const body = inner ? inner.replace(/\n+$/, '') + '\n' : '';
  return text.replace(re, (m, pad, open) => `${pad}${open}\n${body}${pad}<!-- /build:${name} -->`);
}
for (const [label, url] of FOOTER_RESOURCES) if (!FOOTER_FIXED.includes(url)) fail('scripts/build.mjs', `the footer list holds ${url} ("${label}"). The footer's Resources column is fixed to Guides, Free tools and the Free Growth Leak Report. Topic hubs and case notes are linked from /resources/: take it out of FOOTER_RESOURCES.`);
const footerLinks = FOOTER_RESOURCES.filter(([, url]) => linkable(url)).map(([label, url]) => ({ label, url }));
const footerResources = () => footerLinks.length ? render('components/footer-resources', { links: footerLinks }) : '';
{
  const filled = fillRegion(partial.footer, 'footer-resources', footerResources());
  if (filled === null) fail('partials/footer.html', 'the <!-- build:footer-resources --> markers are missing. Add them to the footer in index.html, then run `npm run partials`.');
  else partial.footer = filled;
}

// The Services menu in the nav shows these six services and no others, in this order, then one link per group to the
// rest on /services/. One that is not built yet is left out, and joins by itself on the build that first has its page.
// A service that is not in the menu loses nothing else: /services/ still lists every one of them.
const NAV_MENU = {
  sme: ['/services/b2b-lead-generation-for-manufacturers/', '/services/sales-system-setup/', '/services/seo-and-ai-search/'],
  startup: ['/services/startup-go-to-market/', '/services/fractional-growth-lead/', '/services/education-growth-consultant/'],
};
const navLabel = p => String(p.fm.nav_label || p.cardTitle);
const navServices = (() => {
  const of = lane => NAV_MENU[lane].map(url => live.find(p => p.url === url)).filter(Boolean).map(p => ({ url: p.url, label: navLabel(p) }));
  const startup = of('startup');
  return render('components/nav-services', { sme: of('sme'), startup, has_startup: startup.length > 0 });
})();
// on a page that has no contact section of its own, the line that opens the form points at the home page's
const navServicesFor = (html, ownContact) => fillRegion(html, 'nav-services', ownContact ? navServices : navServices.replace(/href="#cta-sec"/g, 'href="/#cta-sec"'));
{
  const filled = navServicesFor(partial.nav, true);
  if (filled === null) fail('partials/nav.html', 'the <!-- build:nav-services --> markers are missing. Add them to the Services menu in index.html, then run `npm run partials`.');
  else partial.nav = filled;
}

/* ─── "What do you need?" in the enquiry form ───────── */
// The list is the services that exist, by audience, in the order of the plan. NEED_EXTRA holds a service that is offered
// but has no page yet: its line gives way to the page's own name on the build that first has the page.
const NEED_EXTRA = [{ lane: 'sme', url: '/services/seo-and-ai-search/', label: 'SEO and AI search' }];
const needOptions = (() => {
  const rank = p => (planRank.has(p.url) ? planRank.get(p.url) : 9999);
  const group = (lane, label) => {
    const names = live.filter(p => p.layout === 'service' && p.lanes.includes(lane)).sort((a, b) => rank(a) - rank(b) || a.url.localeCompare(b.url)).map(p => p.serviceName);
    for (const x of NEED_EXTRA) if (x.lane === lane && !liveUrl(x.url)) names.push(x.label);
    return `          <optgroup label="${label}">\n${names.map(n => `            <option>${esc(n)}</option>`).join('\n')}\n          </optgroup>`;
  };
  return `${group('sme', 'For SMEs')}\n${group('startup', 'For startups')}\n          <option>Something else</option>`;
})();
{
  const filled = fillRegion(partial.contact, 'need-options', needOptions);
  if (filled === null) fail('partials/contact.html', 'the <!-- build:need-options --> markers are missing from the "What do you need?" list. Add them to the form in index.html, then run `npm run partials`.');
  else partial.contact = filled;
}

/* ─── What a WhatsApp or email link opens with ──────── */
// One helper writes every plain WhatsApp and email link on the site: nav, footer, mobile bar, contact section, hero. The
// message names the page in ordinary words and stops where the visitor carries on typing, so an enquiry says by itself
// which page it came from. A tool's share button (data-tool-share) keeps its own message with the visitor's numbers, and
// so does a link marked data-own-message. "page_name" in the front matter sets the words when the crumb does not read
// well after "your page about". The hand made pages are in STATIC_NAMES.
const STATIC_NAMES = {
  'index.html': { name: 'home page', lane: 'both', home: true },
  'aspora.html': { name: 'your work at Aspora', lane: 'startup' },
  'aural.html': { name: 'Aural', lane: 'startup' },
  'exly.html': { name: 'your work at Exly', lane: 'startup' },
  'gaps.html': { name: 'your work at GAPS', lane: 'sme' },
  'grantsetu.html': { name: 'GrantSetu', lane: 'sme' },
  'shakti.html': { name: 'The Shakti Collective', lane: 'startup' },
};
// "Sales system setup" reads as "sales system setup" in the middle of a sentence; a name such as WhatsApp or GTM stays as it is
const KEEP_CAPITAL = new Set(['Growth Leak Report']);
const pageNameOf = p => {
  if (p.fm.page_name) return String(p.fm.page_name).trim();
  const crumb = plain(inline(p.fm.crumb || p.h1));
  const words = /^[A-Z][a-z]+(\s|$)/.test(crumb) && !KEEP_CAPITAL.has(crumb) ? crumb[0].toLowerCase() + crumb.slice(1) : crumb;
  return p.layout === 'tool' ? `the ${words}` : words;
};
const laneOf = p => (p.lanes.length > 1 ? 'both' : p.lanes[0]);
const openingLine = who => (who.home ? 'Hi Shubham, I found your website. I am looking for help with '
  : `Hi Shubham, I was on your page about ${who.name}. ${who.lane === 'startup' ? 'I am building' : 'My business is'} `);
const waLink = who => `https://wa.me/${WA}?text=${encodeURIComponent(openingLine(who))}`;
const mailLink = who => `mailto:${MAIL}?subject=${encodeURIComponent(`Enquiry: ${who.name.replace(/^(the|your) /, '')}`)}`;
function contactLinks(html, who) {
  return outsideScripts(html, part => part.replace(/<a\b[^>]*>/g, tag => {
    if (/\sdata-(tool-share|own-message)\b/.test(tag)) return tag;
    const href = unesc(hrefOf(tag));
    const next = href.startsWith(`https://wa.me/${WA}`) ? waLink(who) : href.startsWith(`mailto:${MAIL}`) ? mailLink(who) : '';
    return next ? tag.replace(/\shref\s*=\s*(?:"[^"]*"|'[^']*')/, () => ` href="${esc(next)}"`) : tag;
  }));
}
// portfolio.js reads the page's short name and its audience from <body>, for the enquiry form and the lead events
// data-form="sme": this page is written for SME owners, so its form starts on that side unless the visitor chose one. The
// pages for everybody (/services/, /tools/, /resources/, /blog/, /about/ and the like, layout "page") do not have it.
const bodyMarks = who => ` data-page-name="${esc(who.name)}" data-lane="${who.lane}"${who.lane === 'sme' && !who.general ? ' data-form="sme"' : ''}`;
const markBody = (html, who) => html.replace(/<body\b([^>]*)>/, (m, attrs) => `<body${attrs.replace(/\sdata-(?:page-name|lane|form)="[^"]*"/g, '')}${bodyMarks(who)}>`);

/* ─── Pages that are planned but not built yet ──────── */
// seo/seo_page_map.csv is the plan. A related link or tool card that points at a planned page is left
// out until that page exists, with a warning. A url that is in neither place is a mistake and fails.
// A row whose status starts with "dropped" will never be built: nothing may link to it or name its url.
const PLANNED = new Set(), DROPPED = new Map();
for (const r of PLAN) {
  if (!/^\/.*\/$/.test(r.url)) continue;
  if (/^dropped/i.test(r.status)) DROPPED.set(r.url, r.status); else PLANNED.add(r.url);
}
// the first dropped url a text names ('' when none)
const droppedIn = text => [...DROPPED.keys()].find(u => text.includes(u)) || '';
const droppedMsg = u => `${u} was taken out of the plan (${DROPPED.get(u)}), so nothing may link to it or name it. Take it out.`;
function whenLive(p, url, what) {
  url = String(url || '');
  const q = liveUrl(url);
  if (q) return q;
  if (DROPPED.has(url)) fail(p.rel, `${what}: ${droppedMsg(url)}`);
  else if (PLANNED.has(url)) wait(p.rel, `${what} ${url} is planned but not built yet, so it is left out for now`);
  else fail(p.rel, `${what} ${url} does not exist and is not in seo/seo_page_map.csv`);
  return null;
}

/* ─── Cards and related links ───────────────────────── */
// every card is the same .list-card, so the cursor spotlight (shared.css, portfolio.js) is on all of them
const card = p => ({ url: p.url, kind: KIND[p.layout][0], title: p.cardTitle, desc: p.description, go: KIND[p.layout][1], hub: isPost(p) ? p.hub : '', cover: coverImg(p) });
// No card sits alone on the last row of the 3 column grid: with 1 or 4 cards the first is the full row wide, with
// 2 or 5 it is 2 columns wide. Same rule as the lead card of the guides list.
const fillRow = cards => cards.map((c, i) => ({ ...c, wide: i === 0 && cards.length % 3 ? `span-${cards.length % 3 === 2 ? 2 : 3}` : '' }));
const hubLabel = slug => {
  const h = findHub(slug);
  if (h && h.fm.chip) return String(h.fm.chip);
  if (HUB_CHIPS[slug]) return HUB_CHIPS[slug];
  const words = slug.replace(/-/g, ' ');
  return words[0].toUpperCase() + words.slice(1);
};
/* The Related section of a guide or comparison: exactly 3 cards, never more and never fewer.
   Card 1 is another guide: the first published one named under "related", then one on the same topic, then the newest.
   Card 2 is the tool named in the page's row ("tool" in the front matter). Card 3 is its service.
   While no other guide is published, card 1 is a second free tool, so the row still holds 3. */
function postRelated(p) {
  const others = posts.filter(q => q.url !== p.url && isReal(q));
  const named = [].concat(p.fm.related || []).map(url => whenLive(p, url, 'related link')).filter(q => q && isPost(q) && isReal(q) && q.url !== p.url);
  const guide = named[0] || others.find(q => q.hub === p.hub) || others[0] || null;
  const tools = live.filter(q => q.layout === 'tool');
  const tool = (p.fm.tool && whenLive(p, String(p.fm.tool), 'tool')) || null;
  const service = findService(p.fm.service);
  const spare = guide ? null : (tool && tool.url !== REPORT_URL ? liveUrl(REPORT_URL) : tools.find(q => !tool || q.url !== tool.url)) || null;
  const cards = [guide || spare, tool, service].filter(Boolean).map(q => card(q));
  const mix = cards.map(c => c.kind).join(', ');
  if (cards.length !== 3 || new Set(cards.map(c => c.url)).size !== 3 || !(guide ? /^(Guide|Comparison), Free tool, Service$/ : /^Free tool, Free tool, Service$/).test(mix))
    fail(p.rel, `the Related section needs exactly 3 cards (a guide, then the tool named under "tool", then the service). It has ${cards.length}: ${mix || 'none'}. Check "tool" and "service" in the front matter.`);
  return cards;
}
function relatedFor(p) {
  const out = [], seen = new Set([p.url]);
  const add = q => { if (q && !seen.has(q.url)) { seen.add(q.url); out.push(card(q)); } };
  // links named in the front matter come first; each one shows once its page exists
  for (const url of [].concat(p.fm.related || [])) add(whenLive(p, url, 'related link'));
  if (p.hub) posts.filter(q => q.hub === p.hub && q.url !== p.url && !q.skip).slice(0, Math.max(0, 3 - out.filter(c => c.hub).length)).forEach(add);
  add(findHub(p.hub));
  if (p.layout === 'service') live.filter(q => q.layout === 'case' && findService(q.fm.service) === p).slice(0, 2).forEach(add);
  else add(findService(p.fm.service));
  if (p.layout === 'location') live.filter(q => q.layout === 'service' && q.lanes.includes(p.lanes[0])).slice(0, 3).forEach(add);      // services for the same reader: SME owners or founders
  if (READING.has(p.layout) && p.fm.tool) add(liveUrl(String(p.fm.tool)));
  return out;
}

/* The Related section of a tool page: always exactly 3 cards.
   Card 1 is a free tool: the Growth Leak Report on every tool, and on the report itself its first related tool.
   Card 2 is a guide once a related post is published (front matter "related" first, then the tool's topic), and until then the most related other tool.
   Card 3 is the matching service. Front matter "related_tools" names the most related tools; other tools fill in if one is missing.
   A tool written for founders leads with the Startup Growth Leak Report, and its other cards are founders' pages too.
   A tool written for both audiences (the GTM plan template) also leads with the founders' report, and may name the SME
   report under "related_tools" so that each audience finds its own. */
function toolRelated(p) {
  const st = inLane('startup'), forFounders = st(p), both = forFounders && p.lanes.includes('sme');
  const fits = q => !forFounders || st(q);                 // what may fill a founders' page by itself
  const seen = new Set([p.url]), others = live.filter(q => q.layout === 'tool' && q.url !== p.url && fits(q));
  const named = [].concat(p.fm.related_tools || []).map(url => whenLive(p, url, 'related tool')).filter(q => q && q.layout === 'tool' && (both || fits(q)));
  const queue = [...named, ...others.filter(q => q.hub === p.hub), ...others];
  const nextTool = () => { const q = queue.find(t => !seen.has(t.url)); if (q) seen.add(q.url); return q; };
  const reportUrl = forFounders ? STARTUP_REPORT_URL : REPORT_URL;
  const report = p.url === reportUrl ? null : liveUrl(reportUrl);
  if (report) seen.add(report.url);
  const published = q => q && isPost(q) && isReal(q) && fits(q);
  const post = [].concat(p.fm.related || []).map(url => whenLive(p, url, 'related link')).filter(published)[0] || posts.filter(q => q.hub === p.hub && published(q))[0] || null;
  const service = findService(p.fm.service);
  const cards = [report || nextTool(), post || nextTool(), service].filter(Boolean).map(q => card(q));
  const mix = cards.map(c => c.kind).join(', ');
  if (cards.length !== 3 || !(post ? /^Free tool, (Guide|Comparison), Service$/ : /^Free tool, Free tool, Service$/).test(mix))
    fail(p.rel, `the Related section needs exactly 3 cards (a free tool, then a guide or a second tool, then the service). It has ${cards.length}: ${mix || 'none'}. Check "service" and "related_tools" in the front matter.`);
  return { heading: post ? 'Keep *reading*' : 'Try another free *tool*', cards };
}

/* The Related section of a service page: always exactly 3 cards, picked by topic.
   Card 1 is a guide: the first published one named under "related", then one on the page's topic, then one written for this service, then the newest.
   Card 2 is a free tool: the one named under "related_tool", then the one under "tool", then one on the same topic, then the Growth Leak Report.
   Card 3 is another service on the same topic. Where there is none it is the Growth Leak Report, and if card 2 already is the report, another service. */
function serviceRelated(p) {
  if (p.lanes.includes('startup') && !p.lanes.includes('sme')) return startupServiceRelated(p);
  const published = q => q && isPost(q) && isReal(q);
  const named = [].concat(p.fm.related || []).map(url => whenLive(p, url, 'related link')).filter(Boolean);
  const guide = named.find(published) || posts.find(q => published(q) && q.hub === p.hub) || posts.find(q => published(q) && findService(q.fm.service) === p) || posts.find(published) || null;
  const tools = live.filter(q => q.layout === 'tool');
  const report = liveUrl(REPORT_URL) || null;
  const own = p.fm.tool ? liveUrl(String(p.fm.tool)) : null;      // the [[tool]] block has already said so if this one is not built yet
  const picked = p.fm.related_tool ? whenLive(p, String(p.fm.related_tool), 'related tool') : null;
  const tool = [picked, own].find(q => q && q.layout === 'tool') || tools.find(q => q.hub === p.hub && q !== report) || report || tools[0] || null;
  const services = live.filter(q => q.layout === 'service' && q.url !== p.url);
  const third = services.find(q => q.hub === p.hub) || (report && tool !== report ? report : null) || named.find(q => q.layout === 'service' && q.url !== p.url) || services[0] || null;
  const first = guide || tools.find(q => q !== tool && q !== third) || null;      // until a guide is published: a second tool
  const cards = [first, tool, third].filter(Boolean).map(q => card(q));
  const mix = cards.map(c => c.kind).join(', ');
  if (cards.length !== 3 || new Set(cards.map(c => c.url)).size !== 3 || !/^(Guide|Comparison|Free tool), Free tool, (Service|Free tool)$/.test(mix))
    fail(p.rel, `the Related section needs exactly 3 cards (a guide, then a free tool, then another service or the Growth Leak Report). It has ${cards.length}: ${mix || 'none'}. Check "related", "related_tool", "tool" and "hub" in the front matter.`);
  return cards;
}

/* The Related section of a startup service page: always exactly 3 cards, all written for founders.
   Card 1 is a startup guide once one is published, card 2 a startup tool once one is live. The other startup services
   fill the places that are left, same topic first, then in the order of the plan. The Growth Leak Report never shows
   here: its questions are written for SME owners. */
function startupServiceRelated(p) {
  const st = inLane('startup');
  const published = q => q && isPost(q) && isReal(q) && st(q);
  const named = [].concat(p.fm.related || []).map(url => whenLive(p, url, 'related link')).filter(Boolean);
  const guide = named.find(published) || posts.find(q => published(q) && q.hub === p.hub) || posts.find(published) || null;
  const tools = live.filter(q => q.layout === 'tool' && st(q));
  const picked = p.fm.related_tool ? whenLive(p, String(p.fm.related_tool), 'related tool') : null;
  const tool = [picked].find(q => q && q.layout === 'tool' && st(q)) || tools.find(q => q.hub === p.hub) || tools.find(q => q.url === STARTUP_REPORT_URL) || tools[0] || null;
  const rank = q => (q.hub === p.hub ? 0 : 10000) + (planRank.has(q.url) ? planRank.get(q.url) : 9999);
  // a service named under "related" comes first, then the services for founders outside India stay among themselves
  const own = q => (named.includes(q) ? 0 : 1);
  const services = live.filter(q => q.layout === 'service' && q.url !== p.url && st(q) && (named.includes(q) || (q.fm.group || '') === (p.fm.group || '') || !q.fm.group)).sort((a, b) => own(a) - own(b) || rank(a) - rank(b) || a.url.localeCompare(b.url));
  const cards = [guide, tool, ...services].filter(Boolean).slice(0, 3).map(q => card(q));
  const mix = cards.map(c => c.kind).join(', ');
  if (cards.length !== 3 || new Set(cards.map(c => c.url)).size !== 3 || !/^((Guide|Comparison), )?(Free tool, )?Service(, Service)*$/.test(mix))
    fail(p.rel, `the Related section of a startup service page needs exactly 3 cards (a startup guide and a startup tool once they exist, then other startup services). It has ${cards.length}: ${mix || 'none'}. It fills by itself once 3 other startup pages are live.`);
  return cards;
}

/* ─── Sections for the layouts that are built from blocks ── */
const NAV_OF = { black: 'dark', white: 'light', bone: 'light', orange: 'light' };
function wrapSections(list, prev) {
  let html = '';
  list.forEach((s, i) => {
    const join = s.surface === prev.surface;
    // the clip reveal frames a change of surface; the block right under the hero stays still
    const clip = !join && !(prev.first && i === 0);
    html += render('components/section', { surface: s.surface, nav: NAV_OF[s.surface], join, clip, cls: s.cls || '', id: s.id || '', inner: s.inner.replace(/\n$/, '') });
    prev = { surface: s.surface };
  });
  return { html, prev };
}
function cardsData(heading, groups, chips = [], more = null, intro = '') {
  groups = groups.filter(g => g.cards.length);
  if (!groups.length) return null;
  // a group's name sits one level under the section heading, or is the section's own heading when there is none
  groups.forEach(g => { g.gh = heading ? 'h3' : 'h2'; });
  groups.forEach((g, i) => { g.flush = !heading && !chips.length && !g.name && i === 0; });
  // card titles sit one level under whatever heading is above them, so a list with no heading does not jump from h1 to h3
  groups.forEach(g => { g.cards = g.cards.map(c => ({ ...c, h: !heading && !g.name ? 'h2' : 'h3' })); });
  return { heading_html: heading ? inline(heading) : '', intro_html: intro ? inline(intro) : '', groups, chips, chips_flush: !heading, filterable: chips.length > 0, more };
}
function cardsSection(heading, groups, chips, more, intro, id) {
  const data = cardsData(heading, groups, chips, more, intro);
  return data ? { surface: 'black', id: id || '', inner: render('components/cards', data) } : null;
}
// A list that holds pages for SME owners and pages for founders shows them as two named groups, SME owners first.
// A list with one kind only reads as it always has, with no group name.
function byLane(set, toCards) {
  const lanes = LANES.filter(l => set.some(inLane(l)));
  if (lanes.length < 2) return [{ name: '', cards: toCards(set) }];
  return lanes.map(l => ({ name: LANE_NAME[l], cards: toCards(set.filter(inLane(l))) }));
}
function listSection(p, kind, heading, opts = []) {
  // what a list page lists decides whether it is indexed (see the rule at the top of this file)
  const note = set => { p.cardCount += set.length; p.listedPages.push(...set.filter(isReal)); return set; };
  if (kind === 'posts') {
    const set = note(p.layout === 'hub' ? posts.filter(q => q.hub === p.hub) : posts);
    if (p.layout === 'hub') {
      // grouped by sub question. The hub lists its sub questions in order ("subtopics"), and every post of the hub
      // carries one of them ("subtopic"), so a post can never drop out of its hub or land in an unnamed group.
      const order = [].concat(p.fm.subtopics || []).map(subQ);
      for (const q of set) {
        const s = String(q.fm.subtopic || '');
        if (!s) fail(q.rel, `this post is in the hub "${p.hub}", which is live, so it needs a "subtopic": one of ${order.map(o => `"${o}"`).join(', ') || 'the sub questions in the hub file'}`);
        else if (order.length && !order.includes(s)) fail(q.rel, `subtopic "${s}" is not one of the sub questions in ${p.rel}: ${order.map(o => `"${o}"`).join(', ')}`);
      }
      const names = order.length ? order : [...new Set(set.map(q => q.fm.subtopic || ''))];
      return cardsSection(heading, names.map(name => ({ name, cards: fillRow(set.filter(q => String(q.fm.subtopic || '') === name).map(q => card(q))) })));
    }
    // filter chips: one per topic that has a post here, in the order of HUB_CHIPS, once there are two topics
    const order = Object.keys(HUB_CHIPS);
    const rank = h => (order.indexOf(h) + 1) || order.length + 1;
    const hubs = [...new Set(set.map(q => q.hub).filter(Boolean))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    const chips = hubs.length < 2 ? [] : [{ slug: '', label: 'All', on: true }, ...hubs.map(h => ({ slug: h, label: hubLabel(h), on: false }))];
    return cardsSection(heading, byLane(set, list => list.map(q => card(q))), chips);
  }
  if (kind === 'guides') {
    // The newest published guides and comparisons, 7 at most, then a link to all of them. The lead card is the newest
    // post marked "featured: true", or the newest post. It is as wide as it takes for the 3 column grid to end on a full
    // row, so there is never an empty slot: the full row for 1, 4 or 7 cards, 2 columns for 2 or 5, and a plain card for
    // 3 or 6. With 7 the rows are also full on the 2 column tablet grid.
    // Once there are guides for founders too, each audience gets its own group of 4 at most, built the same way.
    const real = posts.filter(isReal);
    const lanes = LANES.filter(l => real.some(inLane(l)));
    const pick = (list, max) => { const lead = list.find(q => q.fm.featured) || list[0]; return note(lead ? [lead, ...list.filter(q => q !== lead)].slice(0, max) : []); };
    const widen = set => { const span = 3 - ((set.length - 1) % 3); return set.map((q, i) => ({ ...card(q), wide: i === 0 && span > 1 ? `span-${span}` : '' })); };
    const groups = lanes.length < 2 ? [{ name: '', cards: widen(pick(real, 7)) }] : lanes.map(l => ({ name: LANE_NAME[l], cards: widen(pick(real.filter(inLane(l)), 4)) }));
    const more = real.length && linkable('/blog/') && p.url !== '/blog/' ? { url: '/blog/', label: 'All guides' } : null;
    return cardsSection(heading, groups, [], more);
  }
  const pick = LIST_PICK[kind];
  if (!pick) { fail(p.rel, `[[list:${kind}]] is not a list. Use guides, posts, tools, cases, services or hubs.`); return null; }
  // "report-first" after the heading puts the Growth Leak Report at the head of a tool list
  const lead = q => (opts.includes('report-first') && q.url === REPORT_URL ? 0 : 1);
  // topic hubs keep the order of the plan (the same order the descriptions name them in), every other list is by URL
  const planOrder = Object.keys(TOPIC_WORDS);
  const rank = q => (kind === 'hubs' ? (planOrder.indexOf(q.hub) + 1) || planOrder.length + 1 : 0);
  const sorted = live.filter(pick).sort((a, b) => lead(a) - lead(b) || rank(a) - rank(b) || a.url.localeCompare(b.url));
  // "lane:sme" or "lane:startup" after the heading: this section lists that audience's pages only. It always shows, takes
  // the id the home page and the nav link to, and opens with its line from "lane_intro" in the front matter. While it has
  // no page to list it shows what "lane_empty" names: a card to that tool once it is built, and until then a line of
  // text with a button that opens the contact form.
  // "group:abroad" lists the services written for founders outside India ("group: abroad" in their front matter). They are
  // startup services everywhere else, but on /services/ they stand under their own heading and not in the startup list.
  const group = (opts.find(o => /^group:/.test(o)) || '').slice(6).trim();
  if (group) {
    const set = note(sorted.filter(q => q.fm.group === group).sort((a, b) => (planRank.get(a.url) ?? 9999) - (planRank.get(b.url) ?? 9999)));
    return set.length ? cardsSection(heading, [{ name: '', cards: set.length % 3 === 1 ? fillRow(set.map(q => card(q))) : set.map(q => card(q)) }], [], null, String((p.fm.group_intro || {})[group] || ''), 'for-' + group) : null;
  }
  const lane = (opts.find(o => /^lane:/.test(o)) || '').slice(5).trim();
  if (!lane) return cardsSection(heading, byLane(note(sorted), list => list.map(q => card(q))));
  if (!LANES.includes(lane)) { fail(p.rel, `[[list:${kind} | ... | lane:${lane}]]: the lane is sme or startup`); return null; }
  const intro = String((p.fm.lane_intro || {})[lane] || '');
  // The founders' services follow the order of the plan, like the Services menu; the SME section keeps the order it went
  // live with. A card never sits alone on the last row: with 4 or 7 cards the first one is the full row wide.
  const planned = q => (planRank.has(q.url) ? planRank.get(q.url) : 9999);
  const inOrder = kind === 'services' && lane === 'startup' ? sorted.filter(q => inLane(lane)(q) && !q.fm.group).sort((a, b) => planned(a) - planned(b)) : sorted.filter(inLane(lane));
  const set = note(inOrder);
  const laid = list => (list.length % 3 === 1 ? fillRow(list) : list);
  if (set.length) return cardsSection(heading, [{ name: '', cards: laid(set.map(q => card(q))) }], [], null, intro, LANE_ID[lane]);
  const spare = (p.fm.lane_empty || {})[lane] || {};
  const tool = spare.tool ? whenLive(p, String(spare.tool), 'tool card') : null;
  if (tool) return cardsSection(heading, [{ name: '', cards: fillRow(note([tool]).map(q => card(q))) }], [], null, intro, LANE_ID[lane]);
  if (!spare.text || !spare.label) { fail(p.rel, `[[list:${kind} | ... | lane:${lane}]] has nothing to list yet. Give it "lane_empty: ${lane}:" in the front matter, with "text" and "label" (the button), and "tool" if a tool should stand in.`); return null; }
  return { surface: 'black', id: LANE_ID[lane], inner: render('components/lane-empty', { heading_html: heading ? inline(heading) : '', intro_html: intro ? inline(intro) : '', text_html: inline(String(spare.text)), label: String(spare.label), who: lane === 'startup' ? 'founder' : 'sme' }) };
}
/* Reviews: data/reviews.json, a list of { name, role, company, words, link }. Every entry is a real person's own words and links to the
   original on Google or LinkedIn, so a visitor can check it. No stars, and no review data for search engines. */
const REVIEW_SITES = [[/^https:\/\/(?:[a-z]+\.)?linkedin\.com\//, 'LinkedIn'], [/^https:\/\/(?:(?:www|maps|search)\.)?google\.(?:com|co\.in)\/|^https:\/\/(?:maps\.app\.goo\.gl|share\.google|g\.co|g\.page)\//, 'Google']];
const REVIEWS = (() => {
  const file = 'data/reviews.json'; let list = [];
  try { list = JSON.parse(read(file)); if (!Array.isArray(list)) throw new Error('it has to be a list'); } catch (e) { fail(file, `could not be read: ${e.message}`); return []; }
  return list.map((r, i) => {
    for (const k of ['name', 'role', 'company', 'words', 'link']) if (!r || typeof r[k] !== 'string' || !r[k].trim()) fail(file, `review ${i + 1} has no "${k}". Every review needs name, role, company, words and link.`);
    const site = (REVIEW_SITES.find(([re]) => re.test(String(r?.link || ''))) || [])[1];
    if (!site) fail(file, `review ${i + 1} must link to the original on Google or LinkedIn`);
    return { ...r, site };
  });
})();
function blockSection(p, name, arg, ids) {
  const fm = p.fm;
  const need = (key) => { if (!Array.isArray(fm[key]) || !fm[key].length) { fail(p.rel, `[[${name}]] needs a "${key}" list in the front matter`); return false; } return true; };
  switch (name) {
    case 'proof':
      if (!need('proof')) return null;
      return { surface: 'black', inner: render('components/proof', { proof: fm.proof, proof_title_html: fm.proof_title ? inline(fm.proof_title) : '' }) };
    case 'pains':
      if (!need('pains')) return null;
      return { surface: 'bone', inner: render('components/pains', { pains_label: fm.pains_label || 'Is this you?', pains: fm.pains.map((text, i) => ({ text, dim: i % 2 === 1 })) }) };
    case 'steps':
      if (!need('steps')) return null;
      return { surface: 'white', inner: render('components/steps', { steps_title_html: inline(fm.steps_title || 'How it *works*'), steps_intro: fm.steps_intro || '', steps: fm.steps.map((s, i) => ({ ...s, d_html: inline(s.d), num: String(i + 1).padStart(2, '0') })) }) };
    case 'cases':
      if (!need('cases')) return null;
      return { surface: 'black', inner: render('components/cases', {
        cases_title_html: inline(fm.cases_title || 'Case *notes*'),
        // a case with no number carries a short "label" (and a "label_note" under it) in the number's place, so no card is half empty
        cases: fm.cases.map(c => {
          const x = { cat: '', url: '', more: '', nums: [], ...c };
          if (!Array.isArray(x.nums) || !x.nums.length) {
            if (!x.label) fail(p.rel, `the case "${x.title}" has no number. Give it a short "label" (and a "label_note" if it needs one), so its card is not half empty.`);
            x.nums = x.label ? [{ v: String(x.label), l: String(x.label_note || ''), word: true }] : [];
          }
          return x;
        }),
        all_cases: p.url !== '/case-studies/' && linkable('/case-studies/') ? '/case-studies/' : '',
      }) };
    case 'reviews':
      // real reviews only, from data/reviews.json. The block shows nothing while the file has no entry.
      return REVIEWS.length ? { surface: 'bone', inner: render('components/reviews', { reviews_title_html: inline(fm.reviews_title || 'What people I worked with *say*'), reviews: REVIEWS }) } : null;
    case 'faq':
      if (!need('faq')) return null;
      return { surface: 'white', inner: render('components/faq', { faq_title_html: inline(fm.faq_title || 'Questions owners *ask*'), faq: fm.faq.map(f => ({ q: f.q, a_html: md(f.a, ids) })) }) };
    case 'tool': {
      if (!fm.tool) { fail(p.rel, `[[tool]] needs "tool: /tools/<slug>/" in the front matter`); return null; }
      const t = whenLive(p, fm.tool, 'tool card');
      // every service page also points to the Growth Leak Report: as a line under its own tool card, or as the card when that tool is not built yet.
      // A page written only for founders points to the Startup Growth Leak Report in the same way.
      const founders = p.lanes.includes('startup') && !p.lanes.includes('sme');
      const repUrl = founders ? STARTUP_REPORT_URL : REPORT_URL;
      const rep = p.url === repUrl ? null : liveUrl(repUrl);
      const main = t || rep;
      if (!main) return null;
      const line = founders ? { ask: 'Not sure where your startup leaks?', name: 'Startup Growth Leak Report', count: 15 } : { ask: 'Not sure where your business leaks?', name: 'Growth Leak Report', count: 14 };
      return { surface: 'black', inner: render('components/tool-card', { tool: { url: main.url, title: main.cardTitle, desc: main.description }, report: t && rep && t !== rep ? { url: rep.url, ...line } : null }) };
    }
    case 'strip': {
      // one slim band of text links, not a card grid: "strip:" in the front matter has title, links (label and url) and more
      const st = fm.strip || {};
      if (!st.title || !Array.isArray(st.links) || !st.links.length) { fail(p.rel, '[[strip]] needs "strip:" in the front matter, with a title and a list of links (label and url)'); return null; }
      const links = st.links.map(l => ({ label: String(l.label || ''), url: String(l.url || '') })).filter(l => l.label && whenLive(p, l.url, 'strip link'));
      const more = st.more && st.more.url && linkable(String(st.more.url)) ? { label: String(st.more.label || 'See all'), url: String(st.more.url) } : null;
      if (!links.length) return null;
      return { surface: 'white', cls: 'sec-strip', inner: render('components/strip', { title_html: inline(st.title), links, more }) };
    }
    case 'office':
      if (!OFFICE) { fail(p.rel, '[[office]] could not find the registered office and the Google profile link in partials/footer.html'); return null; }
      return { surface: 'white', inner: render('components/office', { office: OFFICE, office_title_html: fm.office_title ? inline(fm.office_title) : '', office_intro: fm.office_intro || '' }) };
    case 'list': {
      const [kind, heading, ...opts] = String(arg || '').split('|').map(s => s.trim());
      return listSection(p, kind, heading, opts);
    }
    case 'include': {
      const file = path.join(path.dirname(at(p.rel)), String(arg || '').trim());
      if (!arg || !fs.existsSync(file)) { fail(p.rel, `[[include:${arg || ''}]] file not found next to the content file`); return null; }
      return { surface: 'white', inner: indent(fs.readFileSync(file, 'utf8').trim(), 4) };
    }
    default:
      fail(p.rel, `[[${name}]] is not a block. Blocks: proof, pains, steps, cases, faq, tool, office, strip, list:<kind>, include:<file>`);
      return null;
  }
}
const SHORT = /^\[\[([a-z]+)(?::\s*([^\]]+?))?\]\]\s*$/;
function bodySections(p, ids) {
  const out = [];
  let buf = [], fence = false;
  const flush = () => {
    const text = buf.join('\n'); buf = [];
    if (!text.trim()) return;
    for (const part of splitAtH2(md(text, ids))) {
      const h = part.match(/^<h2 id="([^"]+)">([\s\S]*?)<\/h2>/);
      if (h) out.push({ surface: 'white', inner: render('components/split', { id: h[1], heading_html: h[2], html: indent(part.slice(h[0].length).trim(), 8) }) });
      else out.push({ surface: 'white', inner: render('components/lede', { html: indent(part, 8) }) });
    }
  };
  for (const line of p.body.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const m = !fence && line.match(SHORT);
    if (!m) { buf.push(line); continue; }
    flush();
    const s = blockSection(p, m[1], m[2], ids);
    if (s) out.push(s);
  }
  flush();
  return out;
}

/* ─── Shared partials, adjusted for the page they land on ── */
function fitPartials(p, mainHtml, serviceName) {
  let { nav, contact, footer } = partial;
  // 1. the enquiry form says which page it was sent from
  const src = 'class="eq-source" value="https://shubhamverma.in/"';
  if (!contact.includes(src)) fail('partials/contact.html', 'the hidden eq-source input is missing. Run `npm run partials`.');
  contact = contact.replace(src, `class="eq-source" value="${esc(p.canonical)}"`);
  // 2. "What do you need?" starts on this page's service
  if (serviceName) {
    const ph = '<option value="" disabled selected>What do you need?</option>';
    if (!contact.includes(ph)) fail('partials/contact.html', 'the "What do you need?" option is missing, so the service could not be preselected');
    else {
      const opt = `<option>${esc(serviceName)}</option>`, sel = `<option selected>${esc(serviceName)}</option>`;
      // Not "disabled" here: with a disabled first option, Safari drops the preselected
      // service and starts the list on "Something else".
      contact = contact.replace(ph, '<option value="">What do you need?</option>');
      if (contact.includes(opt)) contact = contact.replace(opt, sel);
      else fail(p.rel, `"${serviceName}" is not in the "What do you need?" list, so the form could not start on it.`);
    }
  }
  // 3. the home page's own anchors (#about, #work) point back at the home page
  const idsHere = new Set([...(mainHtml + contact + nav + footer).matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  const fix = html => html.replace(/href="#([^"]*)"/g, (m, id) => id === 'hero' ? 'href="/"' : (idsHere.has(id) ? m : `href="/#${id}"`));
  return { nav: fix(nav), contact: fix(contact), footer: fix(footer) };
}

/* ─── JSON-LD (brief, section 7). One graph, the #person id reused everywhere. ── */
const servicePages = () => live.filter(q => q.layout === 'service' && !q.noindex).sort((a, b) => a.url.localeCompare(b.url));
const aboutLive = () => exists.has('/about/');
// The Person on the home page is the one record of who Shubham is. A ProfilePage repeats it under the same @id.
// The practice, "Shubham Verma Consulting", stands next to the Person in the same way: written once in index.html, repeated on About.
function homeBusiness() {
  const m = read('index.html').match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  try { return JSON.parse(m[1])['@graph'].find(n => n['@id'] === `${SITE}/#business`) || null; } catch { return null; }
}
function homePerson() {
  const m = read('index.html').match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  let person = null;
  try { person = (JSON.parse(m[1])['@graph'] || []).find(n => n['@type'] === 'Person' && n['@id'] === `${SITE}/#person`); } catch { /* reported below */ }
  return person || null;
}
// where a service is offered, in the words of its own page: India, and the places abroad when the page names them
const ABROAD = 'US, UK, EU, Canada and Australia';
const areasOf = p => ((String(p.body || '') + JSON.stringify(p.fm)).includes(ABROAD) ? ['India', 'United States', 'United Kingdom', 'European Union', 'Canada', 'Australia'] : 'India');
const personRef = () => ({ '@type': 'Person', '@id': `${SITE}/#person`, name: 'Shubham Verma', url: aboutLive() ? `${SITE}/about/` : `${SITE}/`, image: SITE + PERSON_IMAGE });
// Google wants a full date on a ProfilePage: day, time and time zone. The sitemap, the feed and the visible dates keep the day only.
const profileDate = day => /^\d{4}-\d{2}-\d{2}$/.test(day) ? `${day}T09:00:00+05:30` : day;
const FULL_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
function checkProfileDates(p, graph) {
  for (const node of graph.filter(n => n['@type'] === 'ProfilePage'))
    for (const key of ['dateCreated', 'datePublished', 'dateModified'])
      if (key in node && (!FULL_DATE.test(node[key]) || isNaN(Date.parse(node[key]))))
        fail(p.rel, `${key} of the ProfilePage is "${node[key]}". It needs a time and a time zone, like 2026-12-28T09:00:00+05:30`);
}
function jsonld(p, crumbs, image) {
  const graph = [];
  const base = { '@id': p.canonical + '#main', url: p.canonical, name: p.h1Plain, description: p.description };
  if (isPost(p) || p.layout === 'case') {
    graph.push({
      '@type': p.layout === 'case' ? 'Article' : 'BlogPosting', '@id': p.canonical + '#main',
      headline: p.h1Plain, description: p.description,
      datePublished: p.date, dateModified: p.updated || p.date, image,
      author: personRef(), publisher: personRef(),
      mainEntityOfPage: { '@type': 'WebPage', '@id': p.canonical },
    });
  } else if (p.layout === 'service') {
    graph.push({ '@type': 'Service', ...base, name: p.serviceName, serviceType: p.serviceName, provider: personRef(), areaServed: areasOf(p) });
  } else {
    const type = p.fm.schema === 'ProfilePage' ? 'ProfilePage' : (p.layout === 'hub' || p.isIndex ? 'CollectionPage' : 'WebPage');
    const node = { '@type': type, ...base, isPartOf: { '@id': `${SITE}/#website` } };
    if (type === 'ProfilePage') {
      node.mainEntity = { '@id': `${SITE}/#person` };
      if (p.lastmod) node.dateModified = profileDate(p.lastmod);
      graph.push(node);
      const person = homePerson();
      if (!person) fail(p.rel, 'could not read the Person from the structured data in index.html, so the ProfilePage has no one to point at');
      else graph.push({ ...person, url: p.canonical });
      const business = homeBusiness();
      if (!business) fail(p.rel, 'could not read "Shubham Verma Consulting" (#business) from the structured data in index.html');
      else {
        graph.push(business);
        // the services in the data are exactly the service pages
        const listed = business.hasOfferCatalog.itemListElement.map(o => `${o.itemOffered.name} ${o.itemOffered.url}`).sort().join('\n');
        const wanted = servicePages().map(q => `${q.serviceName} ${q.canonical}`).sort().join('\n');
        if (listed !== wanted) fail('index.html', 'the services of #business in the structured data are not the same as the service pages. Add, remove or rename them there.');
      }
    } else {
      node.author = personRef();
      if (p.layout === 'location') node.about = personRef();
      // a free tool is also described as a web application (no price, no rating: it is free and has no reviews)
      if (p.layout === 'tool') graph.push({ '@type': 'WebApplication', '@id': p.canonical + '#app', name: p.h1Plain, url: p.canonical, description: p.description, applicationCategory: 'BusinessApplication', operatingSystem: 'Any', isAccessibleForFree: true, inLanguage: 'en-IN', author: personRef() });   // the Person on the home page carries the Gurugram address
      graph.push(node);
    }
  }
  graph.push({
    '@type': 'BreadcrumbList', '@id': p.canonical + '#breadcrumb',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE + (c.url || p.url) })),
  });
  checkProfileDates(p, graph);
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

/* ─── Render one page ───────────────────────────────── */
function renderPage(p) {
  const fm = p.fm, ids = new Set();
  const reading = READING.has(p.layout);
  const hub = findHub(p.hub);

  const crumbs = [{ name: 'Home', url: '/' }];
  const sectionUrl = '/' + p.url.split('/')[1] + '/';
  if (sectionUrl !== p.url && linkable(sectionUrl)) crumbs.push({ name: SECTION_NAMES[sectionUrl] || liveUrl(sectionUrl)?.h1Plain || sectionUrl, url: sectionUrl });
  if (isPost(p) && hub) crumbs.push({ name: plain(inline(hub.fm.crumb || hub.h1)), url: hub.url });
  crumbs.push({ name: plain(inline(fm.crumb || p.h1)), url: '' });

  const author = { name: 'Shubham Verma', url: '/about/', linkedin: LINKEDIN, ...AUTHOR_PHOTO };
  const showAuthor = fm.author === false ? false : (fm.author === true || AUTHORED.has(p.layout));
  const service = p.layout === 'service' ? p : findService(fm.service);
  const serviceName = service ? service.serviceName : '';

  const data = {
    reading, crumbs, author,
    eyebrow: fm.eyebrow || EYEBROW[p.layout] || (isPost(p) && hub ? plain(inline(hub.fm.crumb || hub.h1)) : ''),
    h1_html: inline(p.h1),
    answer_html: fm.answer ? inline(fm.answer) : '',
    byline: reading,
    cover: reading ? coverImg(p) : null,          // under the title, first thing in the reading column
    date: p.date, date_text: p.date ? dateText(p.date) : '',
    updated: p.updated, updated_text: p.updated ? dateText(p.updated) : '',
    box_updated_text: !reading && p.updated ? dateText(p.updated) : '',
    show_author: showAuthor,
  };
  if (p.layout === 'service' || p.layout === 'location' || fm.hero_cta === true) {
    const who = { name: pageNameOf(p), lane: laneOf(p) };
    data.cta = { wa: waLink(who), wa_label: fm.cta_label || 'WhatsApp me your current numbers', mail: mailLink(who), mail_label: 'Email me instead' };
  }

  // one line under the buttons that sends the other kind of reader to their own page ("cross: { text, url }" in the front matter)
  if (fm.cross && whenLive(p, String(fm.cross.url), 'cross link')) data.cross = { text: fm.cross.text, url: fm.cross.url };

  // every service page says in its first lines who I am, that I am independent, where I am based and who the page is for
  if (p.layout === 'service') {
    if (!fm.who_for) fail(p.rel, 'a service page needs "who_for" in the front matter: who it is for, in one short line');
    data.who_line = `Shubham Verma, independent consultant, based in Gurugram. For ${fm.who_for}`;
    const first = `${plain(inline(p.h1))} ${plain(inline(String(fm.answer || '')))} ${data.who_line}`.split(/\s+/).length + crumbs.length;
    if (first > 100) fail(p.rel, `who I am and who the page is for must stand in the first 100 words. It ends at word ${first}: shorten the answer or "who_for".`);
  }

  let linkRegion = '';
  let prev = { surface: 'black', first: true };       // the hero is black
  if (reading || p.layout === 'hub') {
    if (p.body.split('\n').some(l => SHORT.test(l))) fail(p.rel, `[[blocks]] are for service, location, tool and page layouts. A ${p.layout} is plain Markdown.`);
    const parts = splitAtH2(md(p.body, ids));
    data.content_html = parts.map((part, i) => `          <div class="md${i ? ' rv' : ''}">\n${indent(part, 12)}\n          </div>`).join('\n');
    const heads = [...parts.join('\n').matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map(m => ({ id: m[1], text: plain(m[2]) }));
    data.toc = reading && heads.length >= 3 ? heads : [];
    linkRegion += data.content_html;
    prev = { surface: 'white' };
  }
  if (p.layout === 'hub') {
    // the matching service page is the first card, then every guide and comparison by sub question, then the tools
    const named = fm.service ? [findService(fm.service) || whenLive(p, `/services/${fm.service}/`, 'service card')].filter(Boolean) : [];
    const services = [...new Set([...named, ...live.filter(q => q.layout === 'service' && q.hub === p.hub)])];
    if (!services.length) fail(p.rel, `no live service page for the hub "${p.hub}". A hub opens with its service card: set "service" in the front matter.`);
    const hubTools = Array.isArray(fm.tools) ? fm.tools.map(u => whenLive(p, u, 'tool card')).filter(Boolean) : live.filter(q => q.layout === 'tool' && q.hub === p.hub);
    p.listedPages.push(...services, ...hubTools);
    const blocks = [cardsSection(fm.service_title || 'Where I can *help*', [{ name: '', cards: fillRow(services.map(q => card(q))) }])];
    blocks.push(listSection(p, 'posts', fm.list_title || 'Every guide on this *topic*'));
    blocks.push(cardsSection(fm.tools_title || 'Free tools for this *topic*', [{ name: '', cards: fillRow(hubTools.map(q => card(q))) }]));
    const w = wrapSections(blocks.filter(Boolean), prev);
    data.sections = w.html; prev = w.prev;
  } else if (!reading) {
    const blocks = bodySections(p, ids);
    if (p.isIndex && p.cardCount === 0) blocks.push({ surface: 'white', inner: render('components/empty', { note_html: inline(fm.empty_note || EMPTY_NOTE) }) });
    const w = wrapSections(blocks, prev);
    data.sections = w.html; prev = w.prev;
    if (showAuthor) {
      const a = wrapSections([{ surface: 'white', inner: render('components/author', data) }], prev);
      data.author_section = a.html; prev = a.prev;
    }
  }
  linkRegion += data.sections || '';
  if ((p.layout !== 'hub' && p.layout !== 'page') || (p.layout === 'page' && Array.isArray(fm.related))) {
    const tr = p.layout === 'tool' ? toolRelated(p) : isPost(p) ? { heading: fm.related_title || 'Keep *reading*', cards: postRelated(p) }
      : p.layout === 'service' ? { heading: fm.related_title || 'Keep *reading*', cards: serviceRelated(p) } : null;
    const rel = tr ? cardsSection(tr.heading, [{ name: '', cards: tr.cards }]) : cardsSection(fm.related_title || 'Keep *reading*', [{ name: '', cards: relatedFor(p) }]);
    // every service page says where I am based, in one line under its related cards, once the Gurugram page exists.
    // A page written only for founders says where, and leaves out the words about SMEs.
    const basedText = p.lanes.includes('sme') ? 'Based in Gurugram, working with SMEs across India' : 'Based in Gurugram';
    const basedUrl = !p.lanes.includes('sme') && linkable(BASED_STARTUP_URL) ? BASED_STARTUP_URL : BASED_URL;
    if (rel && p.layout === 'service' && linkable(basedUrl)) rel.inner = rel.inner.replace(/\n*$/, '\n') + render('components/based', { url: basedUrl, text: basedText });
    if (rel) { data.related_section = wrapSections([rel], prev).html; linkRegion += data.related_section; }
    // the same rule on the finished HTML: a tool page, a guide, a comparison or a service page never goes out with fewer or more than 3 related cards
    if (tr && ((data.related_section || '').match(/class="list-card/g) || []).length !== 3) fail(p.rel, `the Related section of a ${p.layout} page must render exactly 3 cards`);
  }

  // An open [NEED: ...] note is a note to the owner. It goes into the page as an HTML comment, so a visitor never sees it.
  // portfolio.js shows these comments as yellow boxes on localhost only. The note still keeps the page out of search (below).
  const rendered = render(p.layout, data);
  p.needs = [...rendered.matchAll(/\[NEED:\s*([^\]]*)\]/g)].map(m => unesc(m[1]).trim());
  let main = rendered.replace(/\[NEED:\s*([^\]]*)\]/g, (m, t) => `<!--NEED: ${unesc(t).trim().replace(/-{2,}/g, '-').replace(/>/g, '')}-->`);
  // [[if:/url/]] words [[/if]] in the text: the words show only while that page can be linked. For a sentence that
  // would make no sense without its link, such as "See the case notes."
  main = main.replace(/(\s*)\[\[if:\s*(\/[^\]\s]*)\s*\]\]([\s\S]*?)\[\[\/if\]\]/g, (all, gap, url, inner) => linkable(url) ? gap + inner : '');
  // a text link to a planned page, or to a list page that lists nothing yet, shows as plain words until that page is ready
  main = main.replace(/<a href="(\/[^"#?]*)"[^>]*>([\s\S]*?)<\/a>/g, (all, href, inner) => {
    if (closed.has(href) && href !== p.url) { warn(p.rel, `text link to ${href}, which lists nothing yet, so the words show without a link for now. Wrap the sentence in [[if:${href}]] ... [[/if]] to hide it whole.`); return inner; }
    if (exists.has(href) || !PLANNED.has(href)) return all;
    wait(p.rel, `text link to ${href} is planned but not built yet, so the words show without a link for now`);
    return inner;
  });
  const fitted = fitPartials(p, main, serviceName);
  // og:image and twitter:image: "image" in the front matter, else the cover the build draws. There is no fallback.
  const ownCover = !fm.image && p.cover ? p.cover : null;
  const image = fm.image ? SITE + encodeURI(String(fm.image)) : ownCover ? `${SITE}/${ownCover.files.og}` : '';
  if (!image) fail(p.rel, 'no cover was drawn for this page, so it has nothing to share with');
  // the Article "image" field: the 1x1, 4x3 and 16x9 shapes, as Google recommends
  const schemaImage = ownCover && ownCover.set === 'article' ? ['1x1', '4x3', '16x9'].map(k => `${SITE}/${ownCover.files[k]}`) : image;
  if (fm.image && !linkOk(String(fm.image))) fail(p.rel, `image ${fm.image} does not exist`);
  const script = fm.script ? String(fm.script) : '';
  if (script && !linkOk(script)) fail(p.rel, `script ${script} does not exist`);

  // an open [NEED: ...] note keeps the page out of search until it is answered
  for (const n of p.needs) warn(p.rel, `open [NEED: ${n}]. The page is built with noindex until it is filled in.`);
  // a list page with nothing real to list stays out of search until it has something
  p.noindex = !!fm.noindex || p.needs.length > 0 || (p.isIndex && p.listedPages.length === 0);
  // the two facts the "closed section" rule was worked out from before rendering have to match what rendering found
  if ((p.needs.length > 0) !== openNeed(p)) fail(p.rel, 'a [NEED: ...] note was found in the built page but not in the content file (or the other way round). Notes have to sit in the content file or a file it includes, so empty sections can be worked out before pages are built.');
  if (p.isIndex && closed.has(p.url) !== (p.listedPages.length === 0)) fail(p.rel, 'build error: this list page was judged empty before rendering and not empty after (or the other way round). See "Sections that are still empty" in scripts/build.mjs.');
  const who = { name: pageNameOf(p), lane: laneOf(p), general: p.layout === 'page' };
  const html = contactLinks(openOutside(render('base', {
    title: p.title, description: p.description, canonical: p.canonical,
    robots: p.noindex ? 'noindex, follow' : 'index, follow',
    og_type: reading ? 'article' : 'website', og_image: image,
    og_cover: ownCover ? { w: ownCover.shapes.og.w, h: ownCover.shapes.og.h, alt: p.coverAlt } : null,
    has_feed: hasFeed, jsonld: jsonld(p, crumbs, schemaImage), page_script: script,
    tool_name: p.layout === 'tool' ? p.url.split('/').filter(Boolean).pop() : '',   // read by the analytics code in portfolio.js
    clarity_on: !clarityOff(p),   // "clarity: off" in the front matter leaves Microsoft Clarity out of that one page
    page_marks: bodyMarks(who),
    main, ...fitted,
  })), who);
  // On a list page the first card's cover is the largest thing on a phone's first screen (it was the slow element in
  // Lighthouse on /resources/), so that one image does not wait for the lazy loader. Every other cover stays lazy.
  const firstCoverNow = s => (p.isIndex ? s.replace(/(<img class="list-cover"[^>]*?) loading="lazy"/, '$1 loading="eager" fetchpriority="high"') : s);
  return { html: firstCoverNow(html), main: firstCoverNow(main), linkRegion };
}

/* ─── Checks ────────────────────────────────────────── */
const GA_TAG = /googletagmanager\.com\/gtag\/js\?id=G-/g;   // the analytics tag: once per page, never twice
const CLARITY_TAG = /clarity\.ms\/tag\//g;                  // Microsoft Clarity: the same rule
const inHead = (html, re) => ((html.split('</head>')[0] || '').match(re) || []).length;
const inPage = (html, re) => (html.match(re) || []).length;
const clarityOff = p => String(p.fm.clarity ?? '').toLowerCase() === 'off' || p.fm.clarity === false;

/* The three tracking lines at the top of <head>, read from layouts/base.html: the "ignore me" switch, GA4, Clarity.
   Every page has to carry them word for word, the switch first. They are also run here, in a pretend browser, on every
   build: a visitor without the flag must get both tags exactly once, the flag must switch both off, and a browser that
   blocks localStorage must still be tracked as normal and must never see an error. */
const headLine = marker => (read('layouts', 'base.html').split('\n').find(l => l.includes(marker)) || '').replace(/^\{\{#if clarity_on\}\}/, '');
const HEAD = { sw: headLine('/* Ignore me switch'), ga: headLine('/* GA4:'), clarity: headLine('/* Microsoft Clarity:') };
const headJs = line => line.replace(/^<script>/, '').replace(/<\/script>$/, '');
function headRun({ host = 'shubhamverma.in', search = '', store = {}, blocked = '' }, lines = [HEAD.sw, HEAD.ga, HEAD.clarity]) {
  const made = [], logs = [];
  const no = () => { throw new Error('storage blocked'); };
  const ls = blocked === 'calls' ? { getItem: no, setItem: no, removeItem: no }
    : { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const add = n => { made.push(String(n.src || '')); };
  const document = { createElement: () => ({}), head: { appendChild: add }, getElementsByTagName: () => [{ parentNode: { insertBefore: add } }] };
  const win = { location: { hostname: host, search }, console: { log: (...a) => logs.push(a.join(' ')) }, document, Date };
  if (blocked === 'access') Object.defineProperty(win, 'localStorage', { get: no }); else win.localStorage = ls;
  win.window = win;
  let error = '';
  try { vm.createContext(win); for (const l of lines) vm.runInContext(headJs(l), win); } catch (e) { error = e.message; }
  return { error, off: win.svInternal === true, ga: made.filter(x => /googletagmanager\.com\/gtag\/js/.test(x)).length, clarity: made.filter(x => /clarity\.ms\/tag\//.test(x)).length, said: logs.some(l => l.includes('[Tracking off: internal visitor]')), flag: store.sv_internal || '' };
}
function checkHeadLines() {
  const where = 'layouts/base.html';
  if (!HEAD.sw || !HEAD.ga || !HEAD.clarity) { fail(where, 'the "ignore me" switch, the GA4 line or the Clarity line is missing from <head>'); return; }
  const want = (name, got, exp) => { for (const k of Object.keys(exp)) if (got[k] !== exp[k]) fail(where, `tracking check "${name}": ${k} is ${JSON.stringify(got[k])}, expected ${JSON.stringify(exp[k])}${got.error ? ' (error: ' + got.error + ')' : ''}`); };
  const on = { error: '', off: false, ga: 1, clarity: 1, said: false }, off = { error: '', off: true, ga: 0, clarity: 0, said: true };
  want('a normal visitor is tracked', headRun({}), { ...on, flag: '' });
  want('www host, normal visitor', headRun({ host: 'www.shubhamverma.in' }), on);
  want('?me=1 switches tracking off and saves the flag', headRun({ search: '?me=1' }), { ...off, flag: '1' });
  want('?me=1 after another parameter', headRun({ search: '?utm_source=x&me=1' }), { ...off, flag: '1' });
  want('the saved flag keeps tracking off on later pages', headRun({ store: { sv_internal: '1' } }), { ...off, flag: '1' });
  want('?me=0 clears the flag and tracking is back', headRun({ search: '?me=0', store: { sv_internal: '1' } }), { ...on, flag: '' });
  want('a similar parameter does nothing', headRun({ search: '?name=1&theme=1' }), { ...on, flag: '' });
  want('localStorage calls blocked: tracked as normal, no error', headRun({ blocked: 'calls' }), on);
  want('localStorage itself blocked: tracked as normal, no error', headRun({ blocked: 'access' }), on);
  want('localStorage blocked with ?me=1: off for this page, no error', headRun({ search: '?me=1', blocked: 'access' }), off);
  want('off the live site nothing loads', headRun({ host: 'localhost' }), { error: '', ga: 0, clarity: 0 });
  want('Clarity left out of a page: GA4 still loads', headRun({}, [HEAD.sw, HEAD.ga]), { error: '', ga: 1, clarity: 0 });
}
checkHeadLines();
// the three lines in one page: all there, word for word, the switch above the two tags (Clarity may be left out on purpose)
function headProblem(html, noClarity) {
  const head = html.split('</head>')[0] || '';
  const count = l => html.split(l).length - 1;
  if (count(HEAD.sw) !== 1 || !head.includes(HEAD.sw)) return 'the "ignore me" switch has to be in <head> exactly once, word for word as in layouts/base.html';
  if (count(HEAD.ga) !== 1 || !head.includes(HEAD.ga) || inPage(html, GA_TAG) !== 1) return 'the GA4 line has to be in <head> exactly once, word for word as in layouts/base.html';
  if (noClarity) { if (inPage(html, CLARITY_TAG) !== 0) return 'this page has "clarity: off", but the Microsoft Clarity tag is in it'; }
  else if (count(HEAD.clarity) !== 1 || !head.includes(HEAD.clarity) || inPage(html, CLARITY_TAG) !== 1) return 'the Microsoft Clarity line has to be in <head> exactly once, word for word as in layouts/base.html';
  if (head.indexOf(HEAD.sw) > head.indexOf(HEAD.ga) || (!noClarity && head.indexOf(HEAD.sw) > head.indexOf(HEAD.clarity))) return 'the "ignore me" switch has to come before the GA4 and Clarity lines';
  if (html.split('sv_internal').length !== HEAD.sw.split('sv_internal').length) return 'sv_internal should appear only in the "ignore me" switch';
  return '';
}
const DASH = /[\u2013\u2014]/;
function dashWhere(text) {
  const i = text.search(DASH);
  return text.slice(Math.max(0, i - 30), i + 20).replace(/\s+/g, ' ').trim();
}

// Company names: every capitalised name on a page has to be in seo/allowed-names.json.
// The build cannot know what is a company, so it asks about every name it does not recognise.
function loadNames() {
  const file = at('seo', 'allowed-names.json');
  if (!fs.existsSync(file)) {
    if (!fs.existsSync(at('seo', 'FACTS.md'))) return null;
    execFileSync(process.execPath, [at('scripts', 'names.mjs')], { stdio: 'inherit' });
  }
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const words = new Set();
  const addAll = list => (list || []).forEach(n => String(n).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).forEach(w => words.add(w)));
  addAll(data.facts); addAll(data.nac_credits); addAll(data.third_party); addAll(data.ordinary);
  if (OFFICE) addAll([OFFICE.address]);            // the registered office, as the footer prints it
  return { words, nac: data.nac_credits || [], caution: data.caution || {} };
}
function loadDict() {
  const file = '/usr/share/dict/words';
  if (!fs.existsSync(file)) return null;
  const set = new Set();
  for (const w of fs.readFileSync(file, 'utf8').split('\n')) if (w && w[0] === w[0].toLowerCase()) set.add(w);
  return set;
}
const NAMES = loadNames(), DICT = loadDict();
if (!NAMES) warn('seo/allowed-names.json', 'not found, and seo/FACTS.md is missing too, so the company name check did not run');
if (!DICT) warn('/usr/share/dict/words', 'not found. Words that start a sentence were not checked as names.');
function isCommonWord(w) {
  if (!DICT) return true;
  const stems = [w, w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ies$/, 'y'), w.replace(/ed$/, ''), w.replace(/d$/, ''), w.replace(/ied$/, 'y'),
    w.replace(/ing$/, ''), w.replace(/ing$/, 'e'), w.replace(/ly$/, ''), w.replace(/er$/, ''), w.replace(/est$/, ''), w.replace(/(.)\1ing$/, '$1'), w.replace(/(.)\1ed$/, '$1')];
  return stems.some(s => DICT.has(s));
}
function visibleText(html) {
  return unesc(html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')                                                  // comments, which is where [NEED] notes to the owner live
    .replace(/<\/(p|h[1-6]|li|td|th|div|blockquote|tr|figcaption|ol|ul|section|option|label|button|dt|dd|summary|legend|caption)>|<br\s*\/?>/g, '\n')
    .replace(/<[^>]+>/g, ' '))
    .replace(/https?:\/\/\S+/g, ' ').replace(/\S+@\S+\.\S+/g, ' ');
}
function unknownNames(text) {
  if (!NAMES) return [];
  const lower = new Set((text.match(/\b[a-z][a-z0-9]+\b/g) || []));
  const found = new Map();
  const re = /[A-Za-z][A-Za-z0-9]*/g;
  let m;
  while ((m = re.exec(text))) {
    let w = m[0];
    if (w.length < 2 || !/[A-Z]/.test(w)) continue;
    if (text[m.index - 1] === "'" || text[m.index - 1] === '\u2019') continue;          // the s in Bagrry's
    const lw = w.toLowerCase();
    if (NAMES.words.has(lw)) continue;
    const shouty = /[a-z][A-Z]/.test(w) || /[A-Z]{2}/.test(w);                          // HubSpot, IBM
    if (!shouty) {
      const gap = text.slice(Math.max(0, m.index - 40), m.index).match(/[\s"'(\[\u201c\u2018*]*$/)[0];
      const before = text.slice(Math.max(0, m.index - gap.length - 6), m.index - gap.length);
      const starts = m.index === gap.length || gap.includes('\n') || /[.!?:;|]$/.test(before) || /(^|\s)(\d+[.)]|[-*])$/.test(before);
      if (starts && (isCommonWord(lw) || lower.has(lw))) continue;                      // an ordinary word opening a sentence
    }
    if (!found.has(w)) found.set(w, text.slice(Math.max(0, m.index - 30), m.index + w.length + 20).replace(/\s+/g, ' ').trim());
  }
  return [...found];
}
const RUPEE = /(?:₹|\bRs\.?|\bINR)\s?\d[\d,.]*(?:\s?(?:crores?|cr|lakhs?|lacs?|l|k)\b)?|\b\d[\d,.]*\s?(?:rupees\b|\/-)/gi;
const norm = s => String(s).toLowerCase().replace(/\s+/g, ' ').trim();

/* ─── FACTS wording: every page, the hand made ones too ── */
// seo/FACTS.md holds the approved names, numbers and wording. Below are the wordings it retired. A page that carries
// one fails the build, wherever it sits: title, descriptions, share text, structured data, alt text or body. The home
// page and the venture pages were written before FACTS.md existed, so they are checked here like every built page.
// [pattern, what to write instead]. "strict" rules run on the hand made pages only, where no context can excuse them.
const FACTS_RULES = [
  [/\bfinalists?\b|\bfinals\b/i, 'Shark Tank India is "the in person final", never "finalist" or "finals" (FACTS C10)'],
  [/\b200,000\b/, 'the Shark Tank figure is "about 2,00,000 applicants" (FACTS C10)'],
  [/\brun[- ]rate\b/i, 'no run rate figure is approved. Exly is "Rs 5 crore in creator sales (GMV) in 18 months" (FACTS C1)'],
  [/\bprogramme/i, 'the spelling is "program" (FACTS Part 5 rule 9)'],
  [/Grantsetu/, 'the spelling is "GrantSetu" (FACTS C20)'],
  [/I [Aa]m SME of India|IamSME of India/, 'the spelling is "IamSMEofIndia" (FACTS C21)'],
  [/\b30[- ]person\b/i, 'the Aural team is "a team of 30+" (FACTS C6)'],
  [/\b2x Corridors/i, 'Aspora is "2 corridors", never "2x" (FACTS C4)'],
  [/lakh crore|\b5L Cr\b|lakhs of crores/i, 'the Rs 5 lakh crore figure has no source and is never used (FACTS C7)'],
  [/\b1B\+|billion streams/i, 'the Spotify streams claim is removed until there is a source (FACTS C15)'],
  [/India.s (?:first|premier|premium) music/i, 'The Shakti Collective is "a music education platform" (FACTS C14)'],
  [/PLG waitlist engine/i, 'Aspora work is "Built the waitlist community for the NRE/NRO account launch" (FACTS C2)'],
  [/\$10M\+|over \$10 ?(?:M\b|million)/i, 'Aspora is "USD 10M growth in money sent in 4 months", with "helped grow" (FACTS C2)'],
  [/(?<!co)(?<!co-)(?<!Co)(?<!Co-)\bfounded Aural/, 'write "I cofounded Aural" (FACTS Part 5 rule 10)'],
  [/\bIt failed\b|Aural failed/i, 'Aural "paused", never "failed" (FACTS C11)'],
  [/2022 to 2024/, 'Aural ran 2022 to 2023 (FACTS C5)'],
  [/engagements this quarter/i, 'availability is "Taking select consulting engagements", with no number of slots (FACTS C26)'],
  [/\b200\+\s+(?:government\s+|active\s+)?schemes/i, 'GrantSetu is "68+ central and Haryana schemes mapped", never "200+" (FACTS Part 5 rule 11)'],
  [/years of experience/i, 'no length of experience is approved (FACTS, left open on 8 Dec 2026)'],
  [/(?<!Aspora \(then )\bVance\b/, '"Vance" only as "Aspora (then Vance)" (FACTS 6f rule 7)'],
  [/serial founder|GTM architect|revenue operator/i, 'the labels are "Growth and GTM consultant", "Cofounder, Aural" and "Ex Exly (YC W19), Aspora" (FACTS 6i rule 11)'],
  [/world[- ]class/i, 'no "world-class": say the specific thing that was learned or done (FACTS 6i rule 15)'],
  [/leading creator economy|India.s leading creator/i, 'Exly is "a creator platform used by 100,000+ creators" (FACTS 6i rule 16)'],
  [/before anyone else (?:did|saw)|identified this opportunity|identified the revenue ceiling|Pitched, got buy-in/i, 'it is "Exly\'s Chief Strategy Officer and I spotted the revenue ceiling", then "I built" (FACTS 6h rule 10, 6i rule 12)'],
];
const FACTS_STRICT = [
  [/(?:₹|\bRs\.?|\bINR)\s?1[02]\s?(?:cr\b|crores?\b)/i, 'Exly is "Rs 5 crore in creator sales (GMV)", never Rs 10 or 12 crore (FACTS C1)'],
];
// the words a visitor, a search engine or a share preview can read: head text, structured data, alt text and the body
function factsHead(html) {
  const parts = [];
  const keep = v => { if (v && !/^https?:\/\//.test(v)) parts.push(v); };
  for (const m of html.matchAll(/<title>([\s\S]*?)<\/title>/g)) keep(m[1]);
  for (const m of html.matchAll(/<meta\s+(?:name|property)="[^"]+"\s+content="([^"]*)"/g)) keep(m[1]);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { (function walk(o) { if (typeof o === 'string') keep(o); else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => { if (!k.startsWith('@')) walk(v); }); })(JSON.parse(m[1])); } catch { keep(m[1]); }
  }
  for (const m of html.matchAll(/\s(?:alt|aria-label|title|placeholder)="([^"]*)"/g)) keep(m[1]);
  return parts.map(unesc);
}
const bodyOf = html => (html.indexOf('<body') < 0 ? html : html.slice(html.indexOf('<body')));
const factsText = html => [...factsHead(html), visibleText(bodyOf(html))].join('\n');
// the same words, one entry per block of the page: a paragraph, a heading, a list item, a table row, one cell of a stat
const factsBlocks = html => [...factsHead(html), ...bodyOf(html).replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
  .split(/<\/(?:p|h[1-6]|li|tr|div|blockquote|figcaption|dt|dd|summary|caption)>|<br\s*\/?>/)
  .map(b => unesc(b.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()).filter(Boolean)];
function factsProblems(html, strict) {
  const isPage = /<html[\s>]/i.test(html);
  const text = isPage ? factsText(html) : html, out = [];
  const near = i => text.slice(Math.max(0, i - 40), i + 60).replace(/\s+/g, ' ').trim();
  for (const [re, rule] of [...FACTS_RULES, ...(strict ? FACTS_STRICT : [])]) {
    const m = re.exec(text);
    if (m) out.push(`FACTS: ${rule}. Found near "${near(m.index)}"`);
  }
  // On a built page Rs 10 crore can be someone else's number (a turnover band, say). It fails only next to Exly's sales.
  if (!strict) for (const m of text.matchAll(new RegExp(FACTS_STRICT[0][0].source, 'gi'))) {
    if (/Exly|GMV|creator sales/i.test(text.slice(Math.max(0, m.index - 160), m.index + 160))) { out.push(`FACTS: ${FACTS_STRICT[0][1]}. Found near "${near(m.index)}"`); break; }
  }
  // The take rate is measured on the creators in the incubation vertical, and every mention says so (FACTS 6g rule 1).
  // The base has to be in the same block as the figure, or in the label or detail right under a stat.
  const lines = isPage ? factsBlocks(html) : text.split('\n').map(l => l.trim()).filter(Boolean);
  const bare = lines.findIndex((l, i) => /3\.1%/.test(l) && !/vertical/i.test(lines.slice(i, i + 3).join(' ')));
  if (bare >= 0) out.push(`FACTS: the 3.1% to 20% take rate is "on the creators in the incubation vertical" (or "in my vertical") every time it appears (FACTS 6g rule 1). Found near "${lines.slice(bare, bare + 2).join(' / ').slice(0, 110)}"`);
  // No keyword lists and no text that only a search engine can see.
  if (/<meta\s+name="keywords"/i.test(html)) out.push('a keywords tag is in <head>. The site carries no keyword lists.');
  const hidden = /style="[^"]*(?:clip:\s*rect|(?:width|height):\s*1px|(?:left|top|text-indent):\s*-\d{3,}|font-size:\s*0[;"]|visibility:\s*hidden|opacity:\s*0[;"])[^"]*"[^>]*>\s*[^<\s][^<]{20,}/i.exec(html);
  if (hidden) out.push(`text is hidden from visitors with an inline style, near "${hidden[0].slice(-60)}". No hidden text anywhere on the site.`);
  return out;
}
// "Gurugram" is the spelling. People also search "Gurgaon", so the home page and the about page say it once, in a sentence.
function bothCityNames(html) {
  const body = visibleText(html.slice(Math.max(0, html.indexOf('<body'))));
  const n = (body.match(/\bGurgaon\b/g) || []).length;
  if (n !== 1) return `"Gurgaon" appears ${n} time(s) in the page text. This page says it once, in a sentence, next to "Gurugram".`;
  return /\bGurugram\b/.test(body) ? '' : '"Gurugram" is missing from the page text.';
}

// The home page, About, the Aural page, service pages, location pages and llms.txt speak from the founder's side (decided 26 Dec 2026).
// What a buyer needs to know about limits stands once under "not done yet", in other words than these.
const FOUNDER_SIDE = /\b(?:is|was|now|currently|we|I|and|then) paused\b|\bpaused (?:it|in|Aural|GrantSetu)\b|\bshut (?:down|it)\b|\bdid not raise\b|\bnever raised\b|\bcould not raise\b/i;
const founderSide = text => { const m = FOUNDER_SIDE.exec(text); return m ? `"${m[0]}" does not belong here. This page speaks from the founder's side: give the dates, and put a limit a buyer needs under "not done yet".` : ''; };

// Guides may tell the story, but none says a round was not raised (decided 27 Dec 2026).
const GUIDE_RAISE = /\b(?:never raised|could not raise)\b/i;

function checkPage(p, r) {
  const where = p.rel;
  if (p.url.startsWith('/blog/') && GUIDE_RAISE.test(p.raw + ' ' + visibleText(r.html))) fail(where, `"${GUIDE_RAISE.exec(p.raw + ' ' + visibleText(r.html))[0]}" does not belong in a guide. Say what the pitches taught you instead.`);
  if (p.layout === 'service' || p.layout === 'location' || p.url === '/about/') { const w = founderSide(p.raw); if (w) fail(where, w); }
  if (!p.title) fail(where, 'title is missing');
  else if (p.title.length > 60) fail(where, `title is ${p.title.length} characters (limit 60): "${p.title}"`);
  if (!p.description) fail(where, 'description is missing');
  else if (p.description.length > 155) fail(where, `description is ${p.description.length} characters (limit 155)`);
  if (DATED.has(p.layout) && !p.date) fail(where, `a ${p.layout} needs "date: YYYY-MM-DD"`);
  if (/<h1[\s>]/.test(r.main.replace(/<h1 class="pg-h1">[\s\S]*?<\/h1>/, ''))) fail(where, 'the body has a second H1. The page title comes from the front matter; start body headings at ##.');
  if (/<i[\s>]|font-style\s*:\s*italic/i.test(r.main)) fail(where, 'italics found. The site never uses italic text.');
  // a [NEED] note may only ever reach a visitor's browser inside an HTML comment
  if (/\[NEED\b/.test(r.html.replace(/<!--[\s\S]*?-->/g, ''))) fail(where, 'a [NEED: ...] note would be visible in the built page. Notes work in the page body only, not in the title, description or other front matter.');
  if (/="[^"<>]*<!--NEED/.test(r.html)) fail(where, 'a [NEED: ...] note sits inside an HTML attribute. Move it into the text.');
  const headBad = headProblem(r.html, clarityOff(p));
  if (headBad) fail(where, headBad + '.');
  if (DASH.test(p.raw)) fail(where, `an em dash or en dash appears in the source, near "${dashWhere(p.raw)}"`);
  else if (DASH.test(r.html)) fail(where, `an em dash or en dash appears in the built page, near "${dashWhere(r.html)}"`);

  // every card in a row looks the same: in one list, either every card shows its cover or none does
  for (const grid of r.main.split('<div class="list-grid').slice(1)) {
    const cards = (grid.match(/class="list-card/g) || []).length, covers = (grid.match(/class="list-cover"/g) || []).length;
    if (covers && covers !== cards) fail(where, `a row of cards mixes cards with a cover and cards without one (${covers} of ${cards} have one). Every page that shows as a card there needs a cover: see COVER_SET in scripts/build.mjs.`);
  }
  // a link to another site opens in a new tab
  const sameTab = outsideLinkProblem(r.html);
  if (sameTab) fail(where, `the link to ${sameTab} leaves the site but would open in the same tab. It needs target="_blank" rel="noopener".`);
  if (droppedIn(r.html)) fail(where, droppedMsg(droppedIn(r.html)));
  if (ownTabProblem(r.html)) fail(where, `the link to ${ownTabProblem(r.html)} is one of this site's own pages, so it has to open in the same tab. Take target="_blank" off it.`);
  // links: everything internal has to exist
  const hrefs = [...r.html.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)].map(m => m[1]);
  for (const href of new Set(hrefs)) {
    if (linkOk(href)) continue;
    const clean = href.split('#')[0].split('?')[0];
    if (PENDING.has(clean)) warn(where, `links to ${clean}, which is not built yet`);
    else fail(where, `broken internal link: ${href}`);
  }
  const shut = linkToClosed(r.html);
  if (shut) fail(where, `links to ${shut}, which lists nothing yet. No page may link there until it has one published page. If the link is in partials/nav.html, take it out; the footer link comes back by itself.`);
  if (!p.auto) {
    if (!p.query) fail(where, 'primary_query is missing');
    const internal = new Set([...r.linkRegion.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)].map(m => m[1]).filter(h => h !== p.url));
    if (!p.isIndex && internal.size < 3) fail(where, `${internal.size} internal link(s) in the page body and related links. The minimum is 3.`);
    if (!fm_answerOk(p)) warn(where, 'no "answer" in the front matter. Posts, comparisons and service pages open with a 40 to 60 word answer.');
  }

  for (const msg of factsProblems(r.html, false)) fail(where, msg);
  if (p.url === '/about/' && bothCityNames(r.html)) fail(where, bothCityNames(r.html));
  const text = visibleText(r.main);
  if (NO_RUPEE_PRICES.has(p.layout)) {
    const ok = new Set((p.fm.rupee_figures_ok || []).map(norm));
    for (const hit of new Set((text.match(RUPEE) || []).map(norm))) {
      if (!ok.has(hit)) fail(where, `rupee amount "${hit}" on a ${p.layout} page. Prices never go on these pages. If it is not a price (a turnover band, say), add it to rupee_figures_ok in the front matter.`);
    }
  }
  // a reviewer's name and company are their own and link to the original, so data/reviews.json does not go through the name list
  const checked = `${p.title}\n${p.description}\n${REVIEWS.length ? visibleText(r.main.replace(/<div class="reviews">[\s\S]*?<\/figure>\s*<\/div>/, ' ')) : text}`;
  for (const [name, near] of unknownNames(checked)) {
    fail(where, `"${name}" is not in seo/allowed-names.json (near "${near}"). A client or company has to be in FACTS.md Part 1. An outside product goes in third_party, an ordinary word or place in ordinary.`);
  }
  if (NAMES) {
    for (const n of NAMES.nac) if (new RegExp(`\\b${escRe(n)}\\b`).test(checked)) warn(where, `names ${n}. That is a Not A Certified credit: only as NAC's work, never as a client of Shubham's.`);
    for (const [n, rule] of Object.entries(NAMES.caution)) if (checked.includes(n)) warn(where, `names ${n}: ${rule}.`);
  }
}
function fm_answerOk(p) { return !(isPost(p) || p.layout === 'service') || !!p.fm.answer; }

/* ─── Build ─────────────────────────────────────────── */
const outputs = new Map();     // relative path -> file text
// "[[service-links]]" in the text: every service page, by name
for (const p of live) if (p.body && p.body.includes('[[service-links]]')) p.body = p.body.replace('[[service-links]]', servicePages().map(q => `[${q.serviceName}](${q.url})`).join(', '));
for (const p of live) {
  let r;
  try { r = renderPage(p); } catch (e) { fail(p.rel, `could not render: ${e.message}`); continue; }
  checkPage(p, r);
  outputs.set(p.out, r.html);
}
for (const [from, p] of moved) if (live.includes(p)) outputs.set(from.slice(1) + 'index.html', movedPage(p));
// primary_query: one page per query
const queries = new Map();
for (const p of live.filter(p => !p.auto && p.query)) {
  const k = norm(p.query);
  if (queries.has(k)) fail(p.rel, `primary_query "${p.query}" is already used by ${queries.get(k)}`);
  else queries.set(k, p.rel);
}

/* Hand made pages: the footer's Resources column everywhere, the Guides strip on the home page */
const featured = posts.filter(p => p.fm.featured && isReal(p)).slice(0, 3);
const guidesStrip = featured.length < 3 ? '' : render('components/home-guides', cardsData('Guides for *SME owners*', [{ name: '', cards: featured.map(q => card(q)) }]));
if (featured.length && featured.length < 3) warn('index.html', `${featured.length} featured post(s). The home page Guides strip shows at 3, so it is hidden.`);
for (const f of staticPages) {
  const before = read(f);
  let text = fillRegion(before, 'footer-resources', footerResources());
  if (text === null) { warn(f, 'no <!-- build:footer-resources --> markers in the footer, so it has no Resources column'); text = before; }
  const own = staticCovers.find(c => c.where === f);
  if (own) for (const tag of staticCoverTags(own))
    if (!text.includes(tag)) fail(f, `this page has to share with its own cover. This line is missing from <head>: ${tag}`);
  const withMenu = navServicesFor(text, f === 'index.html');
  if (withMenu === null) fail(f, 'the <!-- build:nav-services --> markers are missing from the Services menu in the nav. Copy the Services <li> from index.html.');
  else text = withMenu;
  const withNeeds = fillRegion(text, 'need-options', needOptions);
  if (withNeeds === null) fail(f, 'the <!-- build:need-options --> markers are missing from the "What do you need?" list. Copy the enquiry form from index.html.');
  else text = withNeeds;
  if (!STATIC_NAMES[f]) fail(f, 'no short name for this hand made page. Add a line for it to STATIC_NAMES in scripts/build.mjs, so its WhatsApp and email links can name it.');
  else text = markBody(contactLinks(text, STATIC_NAMES[f]), STATIC_NAMES[f]);
  if (f === 'index.html') {
    const withStrip = fillRegion(text, 'guides', guidesStrip);
    if (withStrip === null) fail(f, 'the <!-- build:guides --> markers are missing. They go right above the contact section.');
    else text = withStrip;
  }
  if (DASH.test(text) && !DASH.test(before)) fail(f, `the build would add an em dash or en dash, near "${dashWhere(text)}"`);
  if (linkToClosed(text)) fail(f, `links to ${linkToClosed(text)}, which lists nothing yet. Take the link out; the footer link comes back by itself once that section has a published page.`);
  if (headProblem(text, false)) fail(f, headProblem(text, false) + '. Copy the first three <script> lines of <head> from layouts/base.html.');
  if (outsideLinkProblem(text)) fail(f, `the link to ${outsideLinkProblem(text)} leaves the site but would open in the same tab. Add target="_blank" rel="noopener" to it.`);
  if (droppedIn(text)) fail(f, droppedMsg(droppedIn(text)));
  if (ownTabProblem(text)) fail(f, `the link to ${ownTabProblem(text)} is one of this site's own pages, so it has to open in the same tab. Take target="_blank" off it.`);
  // the same FACTS and name checks a built page gets
  for (const msg of factsProblems(text, true)) fail(f, msg);
  if (f === 'index.html' && bothCityNames(text)) fail(f, bothCityNames(text));
  if ((f === 'index.html' || f === 'aural.html') && founderSide(visibleText(text))) fail(f, founderSide(visibleText(text)));
  for (const [name, near] of unknownNames(factsText(text))) fail(f, `"${name}" is not in seo/allowed-names.json (near "${near}"). A client or company has to be in FACTS.md Part 1. An outside product goes in third_party, an ordinary word or place in ordinary.`);
  outputs.set(f, text);
}
outputs.set('partials/footer.html', partial.footer);
outputs.set('partials/nav.html', partial.nav);
outputs.set('partials/contact.html', partial.contact);
// IndexNow: search engines only accept what the workflow sends while the key file sits at the site root and holds the key
if (!fs.existsSync(at(INDEXNOW_FILE)) || read(INDEXNOW_FILE).trim() !== INDEXNOW_KEY) fail(INDEXNOW_FILE, 'the IndexNow key file is missing or does not hold the key. It has to contain exactly the KEY from scripts/indexnow.mjs.');
// links that scripts write into a page follow the same rule
for (const f of ['portfolio.js', ...(fs.existsSync(at('js')) ? fs.readdirSync(at('js')).filter(n => n.endsWith('.js')).map(n => `js/${n}`) : [])]) {
  const bad = fs.existsSync(at(f)) ? scriptLinkProblem(read(f)) : '';
  if (bad) fail(f, `this script writes a link to ${bad} that would open in the same tab. Add target="_blank" rel="noopener" to it.`);
}

/* sitemap.xml: the hand made pages, then everything built */
const urls = [];
for (const f of staticPages) {
  if (/<meta name="robots" content="noindex/i.test(read(f))) continue;
  urls.push({ loc: SITE + (f === 'index.html' ? '/' : '/' + f), lastmod: fileDate(f) });
}
const latest = list => list.map(q => q.lastmod).filter(Boolean).sort().pop() || today();
for (const p of [...live].sort((a, b) => a.url.localeCompare(b.url))) {
  if (p.noindex) continue;
  // a list page is as fresh as the newest thing it lists
  const lastmod = p.isIndex ? latest([p, ...p.listedPages]) : (p.layout === 'hub' ? latest([p, ...posts.filter(q => q.hub === p.hub)]) : p.lastmod);
  urls.push({ loc: p.canonical, lastmod });
}
outputs.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`);

/* feed.xml: posts and comparisons, newest first */
if (hasFeed) {
  const rfc = iso => new Date(`${iso}T00:00:00+05:30`).toUTCString();
  const items = posts.filter(isReal).slice(0, 100).map(p => `    <item>\n      <title>${esc(p.h1Plain)}</title>\n      <link>${p.canonical}</link>\n      <guid isPermaLink="true">${p.canonical}</guid>\n      <pubDate>${rfc(p.date || today())}</pubDate>\n      <description>${esc(p.description)}</description>\n    </item>`).join('\n');
  outputs.set('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>Shubham Verma: guides</title>\n    <link>${SITE}/blog/</link>\n    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>\n    <description>Guides on growth and go to market for Indian SMEs and startups.</description>\n    <language>en-IN</language>\n${items}\n  </channel>\n</rss>\n`);
}

/* llms.txt: layouts/llms.txt, plus a link list for each kind of page that exists */
{
  const line = p => `- [${p.cardTitle}](${p.canonical}): ${p.description}`;
  const block = (title, list) => list.length ? `## ${title}\n${list.map(line).join('\n')}\n\n` : '';
  const of = layout => live.filter(p => p.layout === layout && !p.fm.noindex && !p.noindex).sort((a, b) => a.url.localeCompare(b.url));
  const best = [...posts.filter(p => p.fm.featured), ...posts.filter(p => !p.fm.featured)].filter(p => !p.fm.noindex && !p.noindex).slice(0, 10);
  const generated = block('Service pages', of('service')) + block('Location pages', of('location')) + block('Topics', of('hub')) + block('Free tools', of('tool')) + block('Case studies', of('case')) + block('Best posts', best);
  const src = read('layouts', 'llms.txt');
  if (founderSide(src)) fail('layouts/llms.txt', founderSide(src));
  if (!src.includes('{{{generated}}}')) fail('layouts/llms.txt', 'the {{{generated}}} marker is missing');
  const text = src.replace('{{{generated}}}', generated).replace('{{{service_names}}}', of('service').map(q => q.serviceName).join(', '));
  if (DASH.test(text)) fail('layouts/llms.txt', `an em dash or en dash appears near "${dashWhere(text)}"`);
  for (const msg of factsProblems(text, true)) fail('layouts/llms.txt', msg);
  outputs.set('llms.txt', text);
}

/* ─── Share covers: draw the ones that changed ──────── */
// A cover is drawn again only when its text, colours or scripts/covers.mjs change. `npm run check` draws in memory.
const coverBytes = new Map();     // cover file -> Buffer, for the covers drawn in this run
const coverHashes = {};           // cover file -> hash, kept in the manifest
for (const { where, cover } of [...live.filter(q => q.cover).map(q => ({ where: q.rel, cover: q.cover })), ...staticCovers].filter(c => c.cover)) {
  const files = Object.values(cover.files);
  for (const f of files) coverHashes[f] = cover.hash;
  if (files.every(f => oldCovers[f] === cover.hash && fs.existsSync(at(f)))) continue;
  try { for (const [f, buf] of await drawCover(cover)) coverBytes.set(f, buf); }
  catch (e) { fail(where, `cover: ${e.message}`); }
}

/* Every page that can be indexed has to share with a picture: an og:image that is a PNG or JPG file on this site,
   exists, and is no heavier than 300 KB (LinkedIn's limit). The same file has to be the twitter:image. */
{
  const relOf = new Map(live.map(p => [p.out, p.rel]));
  const ogSeen = new Map();         // og:image -> the first page that uses it
  const bytesOf = f => coverBytes.has(f) ? coverBytes.get(f).length : (fs.existsSync(at(f)) && fs.statSync(at(f)).isFile() ? fs.statSync(at(f)).size : -1);
  for (const [file, text] of outputs) {
    if (!file.endsWith('.html') || file.startsWith('partials/')) continue;
    if (/<meta name="robots" content="noindex/i.test(text)) continue;
    if (/<meta http-equiv="refresh"/.test(text)) continue;      // a page that moved only forwards
    const where = relOf.get(file) || file;
    const og = (text.match(/<meta property="og:image" content="([^"]*)"/) || [])[1] || '';
    const tw = (text.match(/<meta name="twitter:image" content="([^"]*)"/) || [])[1] || '';
    if (!og) { fail(where, 'no og:image. Every page that can be indexed needs one, so it shares with a picture on LinkedIn and WhatsApp.'); continue; }
    if (tw !== og) fail(where, 'twitter:image has to be the same file as og:image');
    if (!og.startsWith(SITE + '/')) { fail(where, `og:image has to be a file on ${SITE}. It is ${og}`); continue; }
    let rel = '';
    try { rel = decodeURI(og.slice(SITE.length + 1)); } catch { /* reported as missing below */ }
    const bytes = rel ? bytesOf(rel) : -1;
    // its own picture: never the logo, and never the picture of another page
    if (/logo/i.test(rel)) fail(where, `the og:image is the logo (${rel}). Every page that can be indexed shares with a cover of its own.`);
    if (ogSeen.has(og)) fail(where, `the og:image is also the og:image of ${ogSeen.get(og)}. Every page that can be indexed needs a cover of its own.`);
    else ogSeen.set(og, where);
    if (bytes < 0) fail(where, `the og:image file is missing: ${rel || og}`);
    else if (!/\.(png|jpe?g)$/i.test(rel)) fail(where, `the og:image has to be a PNG or JPG (LinkedIn does not take other kinds): ${rel}`);
    else if (bytes > MAX_BYTES) fail(where, `the og:image is ${Math.round(bytes / 1024)} KB (limit ${MAX_BYTES / 1024} KB): ${rel}`);
  }
}

/* ─── Nothing internal gets published ───────────────── */
// The repository is public, and scripts/publish.mjs sends only the public files to the live site: it stops on a file it
// does not know. So every file git tracks (or is about to: new
// files that are not git-ignored count too) has to be one of these:
//   a page                 the hand made pages and everything this build writes
//   what a page loads      stylesheets, scripts, pictures, fonts and their licence texts, the tool data file
//   what a crawler reads   robots.txt, sitemap.xml, feed.xml, llms.txt, the IndexNow key file, CNAME
//   the build's sources    /content, /layouts, /partials, /scripts, package.json and its lock, requirements-dev.txt
// Anything else fails the build: a brief, a note, a spreadsheet, an export. Those belong in seo/ (git-ignored).
const PICTURE = /\.(png|webp|jpe?g|svg|ico|gif|avif)$/i;
const PUBLISHED_OK = [
  f => ['.gitignore', '.nojekyll', 'CNAME', 'robots.txt', 'sitemap.xml', 'feed.xml', 'llms.txt', INDEXNOW_FILE, 'package.json', 'package-lock.json', 'requirements-dev.txt', 'shared.css', 'pages.css', 'portfolio.js'].includes(f),
  f => staticPages.includes(f) || outputs.has(f),
  f => /^(logos|journey|website logo)\//.test(f) && PICTURE.test(f),
  f => /^assets\/covers\//.test(f) && PICTURE.test(f),
  f => /^assets\/fonts\/[^/]+\.(ttf|otf|woff2?)$/.test(f) || /^assets\/fonts\/OFL-[^/]+\.txt$/.test(f),
  f => /^assets\/vendor\/[^/]+\.js$/.test(f) || /^assets\/vendor\/LICENSE-[^/]+\.txt$/.test(f),
  f => /^assets\//.test(f) && PICTURE.test(f),
  f => f === 'assets/shubham-verma-profile.pdf',      // the profile people download. This one file, not every PDF
  f => /^js\/[^/]+\.js$/.test(f),
  f => /^data\/[^/]+\.json$/.test(f),
  f => /^content\/(?:.+\/)?[^/]+\.(md|html)$/.test(f) || f === 'content/.gitkeep' || /^content\/(?:.+\/)?\.gitkeep$/.test(f),
  f => /^layouts\/(?:.+\/)?[^/]+\.html$/.test(f) || f === 'layouts/llms.txt',
  f => /^partials\/[^/]+\.html$/.test(f),
  f => /^scripts\/[^/]+\.mjs$/.test(f) || f === 'scripts/build-manifest.json',
  f => /^\.github\//.test(f),
];
{
  let tracked = null;
  try { tracked = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }).split('\0').filter(Boolean); } catch { warn('git', 'not available, so the check for internal files that would be published did not run'); }
  for (const f of tracked || []) {
    if (!fs.existsSync(at(f))) continue;                       // deleted, and the deletion is not committed yet
    if (PUBLISHED_OK.some(ok => ok(f))) continue;
    fail(f, 'this file is not a page, something a page loads, a crawler file or a build source. The repository is public, and the publish step (scripts/publish.mjs) stops on a file it does not know. An internal brief or note belongs in seo/, which is git-ignored. If the site needs this file, add it to PUBLISHED_OK in scripts/build.mjs.');
  }
  // a content file has to be a page source: a brief saved under /content would be served as it is
  for (const f of (tracked || []).filter(f => /^content\/.+\.md$/.test(f) && fs.existsSync(at(f)))) {
    if (!/^---\r?\n[\s\S]*?^layout:\s*\S+/m.test(read(f))) fail(f, 'a .md file under /content has to be a page source with front matter and a layout. The repository is public. Notes belong in seo/.');
  }
}

/* ─── Report, then write ────────────────────────────── */
for (const w of warnings) console.warn(`  warning  ${w}`);
// links held back for planned pages: one line, or the whole list with --planned
if (waiting.size && process.argv.includes('--planned')) for (const w of waiting) console.log(`  planned  ${w}`);
else if (waiting.size) console.log(`  ${waiting.size} link(s) to planned pages are held back until those pages are built (see them with: node scripts/build.mjs --check --planned)`);
if (errors.length) {
  console.error(`\nBuild failed. ${errors.length} problem(s), nothing was written:\n`);
  for (const e of errors) console.error(`  x  ${e}`);
  console.error('');
  process.exit(1);
}
// never listed in the manifest, so never removed: the files the build edits but does not own
const ALWAYS = new Set(['sitemap.xml', 'llms.txt', 'partials/footer.html', 'partials/nav.html', 'partials/contact.html', ...staticPages]);
const made = [...outputs.keys()].filter(f => !ALWAYS.has(f)).sort();
const stale = oldManifest.filter(f => !outputs.has(f));
const staleCovers = Object.keys(oldCovers).filter(f => !coverHashes[f] && f.startsWith(COVER_DIR + '/'));
// The lines a new page gets in its front matter, added at the end of the block. The generated /blog/ page has no file.
const stampLines = add => ['published_order', 'cover_theme'].filter(k => add[k] !== undefined).map(k => `${k}: ${add[k]}`);
const toStamp = [...stamps].filter(([p]) => !p.auto && live.includes(p));
if (CHECK_ONLY) {
  for (const [p, add] of toStamp) console.log(`  would store  ${p.rel}: ${stampLines(add).join(', ')}`);
  console.log(`Check passed. ${live.length} page(s) would be built, ${coverBytes.size} cover file(s) drawn, ${stale.length + staleCovers.length} old file(s) removed. Nothing was written.`);
  process.exit(0);
}
for (const [p, add] of toStamp) {
  const head = p.raw.match(/^---\r?\n[\s\S]*?\r?\n(?=---[ \t]*(\r?\n|$))/);
  if (!head) { console.error(`\nBuild failed: ${p.rel} has no front matter block to store ${stampLines(add).join(', ')} in. Nothing was written.\n`); process.exit(1); }
  const eol = head[0].includes('\r\n') ? '\r\n' : '\n';
  fs.writeFileSync(at(p.rel), p.raw.slice(0, head[0].length) + stampLines(add).join(eol) + eol + p.raw.slice(head[0].length));
  console.log(`  stored   ${p.rel}: ${stampLines(add).join(', ')}`);
}
let written = 0;
for (const [file, text] of outputs) {
  const full = at(file);
  if (fs.existsSync(full) && fs.readFileSync(full, 'utf8') === text) continue;
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text);
  written++;
  console.log(`  wrote    ${file}`);
}
for (const [file, buf] of coverBytes) {
  const full = at(file);
  if (fs.existsSync(full) && fs.readFileSync(full).equals(buf)) continue;
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, buf);
  written++;
  console.log(`  wrote    ${file}`);
}
// covers of pages that are gone, or that no longer get one. Only files this build drew are ever removed.
for (const file of staleCovers) {
  if (!fs.existsSync(at(file))) continue;
  fs.rmSync(at(file));
  console.log(`  removed  ${file}`);
}
// pages whose content file is gone: remove the page, then any folder left empty
for (const file of stale) {
  const full = at(file);
  if (ALWAYS.has(file) || !/(^|\/)index\.html$|^feed\.xml$/.test(file) || !fs.existsSync(full)) continue;
  fs.rmSync(full);
  console.log(`  removed  ${file}`);
  let dir = path.dirname(full);
  while (dir !== ROOT && dir.startsWith(ROOT) && fs.readdirSync(dir).filter(f => f !== '.DS_Store').length === 0) {
    fs.rmSync(dir, { recursive: true });
    dir = path.dirname(dir);
  }
}
fs.writeFileSync(manifestPath, JSON.stringify({ _about: 'Files made by scripts/build.mjs. The build removes a file listed here when its content file is deleted. Do not edit.', files: made, covers: Object.fromEntries(Object.entries(coverHashes).sort(([a], [b]) => a.localeCompare(b))) }, null, 2) + '\n');
console.log(`Build done. ${live.length} page(s) from /content, ${written} file(s) changed, ${stale.length + staleCovers.length} removed.`);
