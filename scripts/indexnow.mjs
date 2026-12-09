#!/usr/bin/env node
// IndexNow: tells search engines which pages are new or changed, so they fetch them sooner.
//
//   npm run indexnow                    shows what the next push would send. Sends nothing.
//   node scripts/indexnow.mjs --send    what the GitHub workflow runs after every push to main.
//
// What gets sent: pages that were added or changed between two commits, and only when the page
// is listed in sitemap.xml and carries no "noindex" tag. Before sending, the script waits until
// the live site serves the new version of each page, so the search engine never fetches a stale copy.
//
// Options: --from <commit>  --to <commit>  --before <commit>  --log <file>  --wait <seconds>
// Uses only what ships with Node 18 or later: no packages to install.

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const HOST = 'shubhamverma.in';
export const KEY = '783f499c596a4a084b1c21958f69c67d';          // public by design: the same text sits in the key file
export const KEY_FILE = `${KEY}.txt`;                            // served at the site root
export const ENDPOINT = process.env.INDEXNOW_ENDPOINT || 'https://api.indexnow.org/indexnow';   // the override is for the test only
const ORIGIN = `https://${HOST}`;
const LIVE = process.env.INDEXNOW_LIVE || ORIGIN;                 // where to read the live pages from; the override is for the test only
const SOURCE_DIRS = /^(layouts|partials|content|scripts|seo|_qa|_backup_pre_redesign|node_modules|\.github)\//;

/* ------------------------------------------------------------------ pure helpers (also used by the test) */

// index.html -> /   blog/x/index.html -> /blog/x/   gaps.html -> /gaps.html
export const urlOf = file => `${ORIGIN}/${file.replace(/(^|\/)index\.html$/, '$1')}`;

// true when the page tells search engines to stay away
export function isNoindex(html) {
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const name = (/\bname\s*=\s*["']?([^"'\s>]+)/i.exec(m[0]) || [])[1] || '';
    const content = (/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[0]) || []).slice(1).find(Boolean) || '';
    if (/^(robots|googlebot|bingbot)$/i.test(name) && /\b(noindex|none)\b/i.test(content)) return true;
  }
  return false;
}

export const sitemapUrls = xml => new Set([...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => m[1]));

// changed: [{ status: 'A' | 'M' | 'D', file }]   read(file): the page's HTML at the new commit
// returns { send: [url], skipped: [{ url, why }] }
export function pick(changed, sitemap, read) {
  const send = [], skipped = [];
  for (const { status, file } of changed) {
    if (!file.endsWith('.html') || SOURCE_DIRS.test(file)) continue;
    const url = urlOf(file);
    if (status === 'D') skipped.push({ url, why: 'page removed' });
    else if (isNoindex(read(file))) skipped.push({ url, why: 'noindex' });
    else if (!sitemap.has(url)) skipped.push({ url, why: 'not in sitemap.xml' });
    else send.push(url);
  }
  return { send: [...new Set(send)].sort(), skipped };
}

// the commit the last successful send reached, read from the log ('' when there is none)
export function lastSent(log) {
  const done = [...log.matchAll(/^\S+ sent=\d+ status=(?:200|202|none) from=\S+ to=([0-9a-f]{40})\s*$/gm)];
  return done.length ? done[done.length - 1][1] : '';
}

export function entry({ when, status, from, to, send, skipped, note }) {
  return [
    `${when} sent=${status === 200 || status === 202 ? send.length : 0} status=${status} from=${from} to=${to}`,
    ...(note ? [`  note ${note}`] : []),
    ...send.map(u => `  ${status === 200 || status === 202 ? 'sent' : 'not sent'} ${u}`),
    ...skipped.map(s => `  skipped ${s.url} (${s.why})`),
    '',
  ].join('\n');
}

/* ------------------------------------------------------------------ the run */

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) await main();

async function main() {
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const argv = process.argv.slice(2);
  const opt = name => { const i = argv.indexOf(`--${name}`); return i < 0 ? '' : argv[i + 1] || ''; };
  const SEND = argv.includes('--send');
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const gitBytes = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
  const commit = ref => { try { return git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`).trim(); } catch { return ''; } };
  const say = s => console.log(s);

  const to = commit(opt('to') || 'HEAD');
  if (!to) throw new Error('Cannot find the commit to send. Check --to.');
  const logFile = opt('log');
  const log = logFile && fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8') : '';
  const before = /^0*$/.test(opt('before')) ? '' : opt('before');

  // where the last send stopped: asked for, else the log, else what the push replaced, else what is on GitHub, else one commit back
  const from = [opt('from'), lastSent(log), before, SEND ? '' : 'origin/main', `${to}~1`].map(r => r && commit(r)).find(Boolean);
  if (!from) throw new Error('Cannot find a commit to compare with. Pass --from.');
  if (from === to) { say(`Nothing new since ${from.slice(0, 7)}, the last commit that was sent or pushed.`); return; }

  const changed = git('diff', '--name-status', '--no-renames', '-z', from, to).split('\0').filter(Boolean)
    .reduce((list, part, i, all) => (i % 2 ? list : [...list, { status: part[0], file: all[i + 1] }]), []);
  const show = file => gitBytes('show', `${to}:${file}`);
  const sitemap = sitemapUrls(show('sitemap.xml').toString('utf8'));
  const { send, skipped } = pick(changed, sitemap, file => show(file).toString('utf8'));
  const fileOf = url => { const p = url.slice(ORIGIN.length + 1); return p === '' || p.endsWith('/') ? `${p}index.html` : p; };

  say(`From ${from.slice(0, 7)} to ${to.slice(0, 7)}: ${changed.length} files changed, ${send.length} pages to send, ${skipped.length} skipped.`);
  send.forEach(u => say(`  send     ${u}`));
  skipped.forEach(s => say(`  skip     ${s.url} (${s.why})`));

  const record = (status, note) => {
    const text = entry({ when: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), status, from, to, send, skipped, note });
    if (logFile) { fs.mkdirSync(path.dirname(path.resolve(logFile)), { recursive: true }); fs.appendFileSync(logFile, text); }
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### IndexNow\n\n\`\`\`\n${text}\`\`\`\n`);
  };

  if (!SEND) { say('\nPreview only. Nothing was sent. The GitHub workflow sends after a push to main.'); return; }
  if (!send.length) { record('none'); say('No pages to send for this push.'); return; }

  // wait for the live site: the key file, then every page byte for byte
  const sha = buf => createHash('sha256').update(buf).digest('hex');
  const live = async url => { try { const r = await fetch(url, { cache: 'no-store', redirect: 'manual' }); return r.status === 200 ? Buffer.from(await r.arrayBuffer()) : null; } catch { return null; } };
  const liveUrl = u => LIVE + u.slice(ORIGIN.length);
  const want = new Map(send.map(u => [u, sha(show(fileOf(u)))]));
  const limit = Date.now() + (Number(opt('wait')) || 900) * 1000;
  let keyLive = false;
  for (;;) {
    if (!keyLive) { const k = await live(liveUrl(`${ORIGIN}/${KEY_FILE}`)); keyLive = !!k && k.toString('utf8').trim() === KEY; }
    for (const [u, hash] of [...want]) { const b = await live(liveUrl(u)); if (b && sha(b) === hash) want.delete(u); }
    if (keyLive && !want.size) break;
    if (Date.now() > limit) {
      const why = !keyLive ? `the key file ${ORIGIN}/${KEY_FILE} is not live` : `${want.size} pages are not live yet, first ${[...want.keys()][0]}`;
      record('not-live', why);
      throw new Error(`Gave up waiting for the live site: ${why}. Nothing was sent; the next run sends these pages.`);
    }
    say(`  waiting for the live site (${keyLive ? want.size + ' pages left' : 'key file not live'})`);
    await new Promise(r => setTimeout(r, 15000));
  }

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${ORIGIN}/${KEY_FILE}`, urlList: send }),
  });
  const reply = (await res.text().catch(() => '')).trim().slice(0, 300);
  record(res.status, reply && res.status !== 200 ? `reply: ${reply.replace(/\s+/g, ' ')}` : '');
  if (res.status !== 200 && res.status !== 202) throw new Error(`IndexNow answered ${res.status}${reply ? `: ${reply}` : ''}. Nothing counts as sent; the next run tries again.`);
  say(`Sent ${send.length} pages to ${ENDPOINT}. Answer: ${res.status}${res.status === 202 ? ' (accepted, key check pending)' : ''}.`);
}
