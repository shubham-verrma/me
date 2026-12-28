#!/usr/bin/env node
// Puts together the folder that goes live: only what a visitor or a crawler needs, nothing else.
//
//   node scripts/publish.mjs            build the folder _site/
//   node scripts/publish.mjs --check    sort every file and check every link, write nothing
//   node scripts/publish.mjs --list     also print every file that is published and every file that is dropped
//
// The workflow .github/workflows/pages.yml runs this after each push to main and publishes _site/.
// Every file git tracks has to be one of two things:
//   public   a page, what a page loads (stylesheets, scripts, pictures, fonts and their licence texts), or what a
//            crawler reads (robots.txt, sitemap.xml, feed.xml, llms.txt, the IndexNow key file)
//   source   what the build and the repository need, and no visitor does: /content, /layouts, /partials, /scripts,
//            /data, package.json and its lock, requirements-dev.txt, .gitignore, .nojekyll, CNAME, .github
// A file that is neither stops the publish. So does a page that links to, or loads, a file that is not public.
// Node built ins only: the workflow runs it without npm install.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { KEY_FILE as INDEXNOW_FILE, HOST } from './indexnow.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(ROOT, ...p);
const args = process.argv.slice(2);
const CHECK = args.includes('--check'), LIST = args.includes('--list');
const OUT = args.find(a => !a.startsWith('--')) || '_site';
const ORIGIN = `https://${HOST}`;

const PICTURE = /\.(png|webp|jpe?g|svg|ico|gif|avif)$/i;
const SOURCE_DIRS = /^(content|layouts|partials|scripts|data|\.github)\//;
const PUBLIC = [
  f => ['robots.txt', 'sitemap.xml', 'feed.xml', 'llms.txt', INDEXNOW_FILE, 'shared.css', 'pages.css', 'portfolio.js'].includes(f),
  f => !SOURCE_DIRS.test(f) && (/^[^/]+\.html$/.test(f) || /\/index\.html$/.test(f)),        // the hand made pages and the built ones
  f => /^(logos|journey|website logo|assets)\//.test(f) && PICTURE.test(f),
  f => /^assets\/fonts\/[^/]+\.(ttf|otf|woff2?)$/.test(f) || /^assets\/fonts\/OFL-[^/]+\.txt$/.test(f),
  f => /^assets\/vendor\/[^/]+\.js$/.test(f) || /^assets\/vendor\/LICENSE-[^/]+\.txt$/.test(f),
  f => f === 'assets/shubham-verma-profile.pdf',      // the profile people download. This one file, not every PDF
  f => /^js\/[^/]+\.js$/.test(f),
];
const SOURCE = [
  f => ['.gitignore', '.nojekyll', 'CNAME', 'package.json', 'package-lock.json', 'requirements-dev.txt'].includes(f),
  f => SOURCE_DIRS.test(f),
];
export const sortFile = f => PUBLIC.some(ok => ok(f)) ? 'public' : SOURCE.some(ok => ok(f)) ? 'source' : null;

const problems = [];
const tracked = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  .split('\0').filter(f => f && fs.existsSync(at(f))).sort();
const pub = [], dropped = [];
for (const f of tracked) {
  const kind = sortFile(f);
  if (kind === 'public') pub.push(f);
  else if (kind === 'source') dropped.push(f);
  else problems.push(`${f}: not a public file and not a known source file. Nothing is published until it is one or the other (the lists are at the top of scripts/publish.mjs). A note or a brief belongs in seo/.`);
}
if (pub.some(f => f.split('/').some(part => part.startsWith('.')))) problems.push('a public file sits in a folder or has a name that starts with a dot. The upload step leaves those out.');

/* ─── every link and every file a page loads has to be public ─── */
const pubSet = new Set(pub);
// a site path, as a visitor asks for it, to the file that answers it
function answers(p) {
  let rel; try { rel = decodeURIComponent(p).replace(/^\/+/, ''); } catch { return false; }
  if (rel === '' || rel.endsWith('/')) return pubSet.has(rel + 'index.html');
  return pubSet.has(rel) || pubSet.has(rel + '.html') || pubSet.has(rel + '/index.html');
}
const missing = new Map();          // site path → the first file that asks for it
function ask(ref, from) {
  ref = ref.trim().replace(/&amp;/g, '&');
  if (!ref || /^(#|mailto:|tel:|sms:|javascript:|data:|blob:|about:|\{|\$)/i.test(ref)) return;
  let u; try { u = new URL(ref, `${ORIGIN}/${from.split('/').map(encodeURIComponent).join('/')}`); } catch { return; }
  if (u.origin !== ORIGIN) return;
  if (!answers(u.pathname) && !missing.has(u.pathname)) missing.set(u.pathname, from);
}
const cssUrls = (text, from) => { for (const m of text.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) ask(m[2], from); };
// a path written out in a script: '/assets/fonts/Manrope-Bold.ttf'
const scriptPaths = (text, from) => { for (const m of text.matchAll(/(['"`])(\/(?:[\w .-]+\/)*[\w .-]+\.[a-z0-9]{2,5})\1/g)) ask(m[2], from); };
let refsChecked = 0;
for (const f of pub) {
  if (!/\.(html|css|js|xml|txt)$/.test(f) || /^assets\/vendor\//.test(f) || /^assets\/fonts\//.test(f)) continue;
  const text = fs.readFileSync(at(f), 'utf8');
  if (f.endsWith('.html')) {
    const html = text.replace(/<!--[\s\S]*?-->/g, ' ');
    for (const m of html.matchAll(/\s(?:href|src|poster|data-src|action)="([^"]*)"/g)) ask(m[1], f);
    for (const m of html.matchAll(/\s(?:srcset|imagesrcset)="([^"]*)"/g)) for (const part of m[1].split(',')) ask(part.trim().split(/\s+/)[0], f);
    for (const m of html.matchAll(new RegExp(`${ORIGIN.replace(/\./g, '\\.')}(/[^"'<>\\s)]*)?`, 'g'))) ask(m[0], f);
    cssUrls(html, f);
    for (const m of html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)) scriptPaths(m[1], f);
  } else if (f.endsWith('.css')) cssUrls(text, f);
  else if (f.endsWith('.js')) scriptPaths(text, f);
  else for (const m of text.matchAll(new RegExp(`${ORIGIN.replace(/\./g, '\\.')}(/[^"'<>\\s)\\]]*)?`, 'g'))) ask(m[0].replace(/[.,;]+$/, ''), f);
  refsChecked++;
}
for (const [p, from] of missing) problems.push(`${from} links to or loads ${p}, which is not in the published folder.`);

/* ─── report ─── */
const size = list => list.reduce((n, f) => n + fs.statSync(at(f)).size, 0);
const mb = n => (n / 1048576).toFixed(1) + ' MB';
const group = f => f.includes('/') ? f.split('/')[0] + '/' : '(root)';
const tally = list => { const t = new Map(); for (const f of list) t.set(group(f), (t.get(group(f)) || 0) + 1); return [...t].sort((a, b) => a[0].localeCompare(b[0])); };
console.log(`Published: ${pub.length} file(s), ${mb(size(pub))}`);
for (const [g, n] of tally(pub)) console.log(`  ${String(n).padStart(4)}  ${g}`);
if (LIST) for (const f of pub) console.log(`  + ${f}`);
console.log(`Kept in the repository, not published: ${dropped.length} file(s), ${mb(size(dropped))}`);
for (const [g, n] of tally(dropped)) console.log(`  ${String(n).padStart(4)}  ${g}`);
if (LIST) for (const f of dropped) console.log(`  - ${f}`);
console.log(`Links and loaded files checked in ${refsChecked} page(s), stylesheet(s), script(s) and crawler file(s).`);

if (problems.length) {
  console.error(`\nNothing was published. ${problems.length} problem(s):\n`);
  for (const p of problems) console.error(`  x  ${p}`);
  process.exit(1);
}
if (CHECK) { console.log('Publish check passed. Nothing was written.'); process.exit(0); }

/* ─── write the folder ─── */
const out = path.resolve(ROOT, OUT);
if (path.basename(out) !== '_site') { console.error(`\nThe folder has to be named _site (got ${OUT}). It is emptied before it is filled, so no other name is accepted.`); process.exit(1); }
fs.rmSync(out, { recursive: true, force: true });
for (const f of pub) {
  fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true });
  fs.copyFileSync(at(f), path.join(out, f));
}
console.log(`Wrote ${pub.length} file(s) to ${path.relative(ROOT, out) || out}/`);
