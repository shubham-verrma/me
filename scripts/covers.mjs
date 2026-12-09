// Share covers, made by the build from each page's front matter. No photos, no drawn pictures: type only.
//
//   background   black or bone: guides and comparisons take turns by publish date, tools are black, services bone (build.mjs)
//   label        the page type (Comparison, Guide, Free tool, Service) in Manrope Bold; none on the home page and About
//   title        the page's h1 in Bricolage Grotesque Bold, with the *marked* word in orange
//   footer       shubhamverma.in in Manrope Medium
//
// Files, all in /assets/covers/:
//   <id>.png          1200 x 630, for og:image and twitter:image (LinkedIn and WhatsApp want PNG or JPG, under 300 KB)
//   <id>.webp         1200 x 630, for the page and its card             (every page that shows as a card)
//   <id>-1x1.webp, <id>-4x3.webp, <id>-16x9.webp   for the Article "image" field, as Google recommends   (guides, comparisons, case notes)
//
// A line break in the title ("\n") is kept: "Shubham Verma.\nGrowth consultant, *Gurugram*." starts its second sentence on a new line.
// A cover with no label (the home page, About) has none drawn, and the title sits in the space above the rule.
//
// Each shape is laid out afresh, so the title is never cut by a crop. A cover is drawn again only when its text,
// colours or this file's VERSION change; the build keeps a short hash of each one in scripts/build-manifest.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FONT_DIR = path.join(ROOT, 'assets', 'fonts');
const FONT_FILES = ['BricolageGrotesque-Bold.ttf', 'Manrope-Bold.ttf', 'Manrope-Medium.ttf'].map(f => path.join(FONT_DIR, f));
export const COVER_DIR = 'assets/covers';
export const MAX_BYTES = 300 * 1024;
const VERSION = 'cover-1';                 // change this to redraw every cover
const DOMAIN = 'shubhamverma.in';

// Colours from shared.css. Orange on bone uses the darker shades, so the text passes on that surface.
const THEMES = {
  black: { bg: '#060606', title: '#FFFFFF', accent: '#FF5A1F', label: '#FF5A1F', foot: '#FFFFFF', footOpacity: 0.72, rule: '#FFFFFF', ruleOpacity: 0.16 },
  bone: { bg: '#F0EBE1', title: '#060606', accent: '#D54100', label: '#BD3900', foot: '#6B6864', footOpacity: 1, rule: '#060606', ruleOpacity: 0.14 },
};
const SHAPES = {
  og: { w: 1200, h: 630, maxSize: 88, maxLines: 4, small: 26, foot: 28 },
  '16x9': { w: 1200, h: 675, maxSize: 92, maxLines: 4, small: 26, foot: 28 },
  '4x3': { w: 1200, h: 900, maxSize: 108, maxLines: 6, small: 30, foot: 32 },
  '1x1': { w: 1200, h: 1200, maxSize: 120, maxLines: 7, small: 32, foot: 34 },
};
const PAD = 80, LINE = 1.04, TRACK = -0.035, CAP = 0.72, DESC = 0.2, MIN_SIZE = 44;   // CAP and DESC: cap height and descender, in em

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let libs = null;
async function load() {
  if (libs) return libs;
  try {
    const [{ Resvg }, sharp] = await Promise.all([import('@resvg/resvg-js'), import('sharp')]);
    libs = { Resvg, sharp: sharp.default };
  } catch (e) {
    throw new Error('covers: the image tools are not installed. Run `npm install` once, then build again. (' + e.message.split('\n')[0] + ')');
  }
  for (const f of FONT_FILES) if (!fs.existsSync(f)) throw new Error(`covers: font file missing: ${path.relative(ROOT, f)}`);
  return libs;
}
const fontOpts = { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'Manrope' };

/* Width of a piece of title text at 100px, read from the renderer itself so it matches what gets drawn. */
const seen = new Map();
function width100(text) {
  if (seen.has(text)) return seen.get(text);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="6000" height="300"><text x="200" y="200" font-family="Bricolage Grotesque" font-weight="700" font-size="100" letter-spacing="${100 * TRACK}" xml:space="preserve">${esc(text)}</text></svg>`;
  const box = new libs.Resvg(svg, { font: fontOpts }).getBBox();
  const w = box ? box.width : 0;
  seen.set(text, w);
  return w;
}

/* "IndiaMART vs own *website*?" -> words, each a list of runs: [{ t: 'website', a: true }, { t: '?', a: false }] */
export function titleWords(marked) {
  const words = [];
  let word = [], accent = false;
  const push = () => { if (word.length) { words.push(word); word = []; } };
  for (const ch of String(marked)) {
    if (ch === '*') { accent = !accent; continue; }
    if (/\s/.test(ch)) { push(); continue; }
    const last = word[word.length - 1];
    if (last && last.a === accent) last.t += ch; else word.push({ t: ch, a: accent });
  }
  push();
  return words;
}
const wordText = w => w.map(r => r.t).join('');

function breakLines(widths, space, maxW) {
  const lines = [[]];
  let used = 0;
  widths.forEach((w, i) => {
    const line = lines[lines.length - 1];
    const next = line.length ? used + space + w : w;
    if (line.length && next > maxW) { lines.push([i]); used = w; } else { line.push(i); used = next; }
  });
  return lines;
}
/* The fewest lines that fit, then the narrowest column that still gives that many lines: an even block, no lone last word. */
function balance(widths, space, maxW) {
  const first = breakLines(widths, space, maxW);
  let lo = Math.max(...widths), hi = maxW, best = first;
  for (let i = 0; i < 18 && hi - lo > 2; i++) {
    const mid = (lo + hi) / 2, tryLines = breakLines(widths, space, mid);
    if (tryLines.length === first.length) { best = tryLines; hi = mid; } else lo = mid;
  }
  return best;
}

function coverSvg(spec, shape) {
  const S = SHAPES[shape], T = THEMES[spec.theme];
  const parts = spec.title.split('\n').map(titleWords).filter(w => w.length);      // each part starts on its own line
  const space100 = Math.max(0, width100('n n') - width100('nn'));
  const maxW = S.w - PAD * 2;
  const labelBase = PAD + S.small * 0.74;                         // the label's baseline: its cap top sits on the top margin
  const footBase = S.h - 62;
  const ruleY = footBase - S.foot - 28;
  const zoneTop = spec.label ? labelBase + 40 : PAD - 8, zoneBottom = ruleY - 40;      // the title block is centred between the label and the rule
  let pick = null;
  for (let size = S.maxSize; size >= MIN_SIZE; size -= 4) {
    const k = size / 100;
    const lines = parts.flatMap(words => balance(words.map(w => width100(wordText(w)) * k), space100 * k, maxW).map(l => l.map(i => words[i])));
    const blockH = (lines.length - 1) * size * LINE + size * (CAP + DESC);
    if (lines.length > S.maxLines || blockH > zoneBottom - zoneTop) continue;
    // the true width of each finished line, measured whole (kerning and spacing included)
    const widest = Math.max(...lines.map(l => width100(l.map(wordText).join(' ')) * k));
    if (widest > maxW) continue;
    pick = { size, lines, blockH };
    break;
  }
  if (!pick) throw new Error(`the title is too long for the ${shape} cover: "${spec.title.replace(/\*/g, '').replace(/\n/g, ' ')}". Add a shorter "cover_title" to the front matter.`);
  const { size, lines, blockH } = pick;
  const firstBase = zoneTop + (zoneBottom - zoneTop - blockH) / 2 + size * CAP;
  const titleLines = lines.map((l, n) => {
    const runs = l.map(word => word.map(r => `<tspan fill="${r.a ? T.accent : T.title}">${esc(r.t)}</tspan>`).join('')).join(' ');
    return `<text x="${PAD}" y="${(firstBase + n * size * LINE).toFixed(1)}" font-family="Bricolage Grotesque" font-weight="700" font-size="${size}" letter-spacing="${(size * TRACK).toFixed(2)}" fill="${T.title}" xml:space="preserve">${runs}</text>`;
  }).join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S.w}" height="${S.h}" viewBox="0 0 ${S.w} ${S.h}">
  <rect width="${S.w}" height="${S.h}" fill="${T.bg}"/>
  ${spec.label ? `<text x="${PAD}" y="${labelBase.toFixed(1)}" font-family="Manrope" font-weight="700" font-size="${S.small}" fill="${T.label}">${esc(spec.label)}</text>` : ''}
  ${titleLines}
  <rect x="${PAD}" y="${ruleY}" width="${S.w - PAD * 2}" height="2" fill="${T.rule}" fill-opacity="${T.ruleOpacity}"/>
  <text x="${PAD}" y="${footBase}" font-family="Manrope" font-weight="500" font-size="${S.foot}" fill="${T.foot}" fill-opacity="${T.footOpacity}">${DOMAIN}</text>
</svg>`;
}

/* What a page's cover is made of. `set` says which files it gets:
     share     the PNG only                                  (the home page, About)
     card      the PNG and the WebP its card shows           (tools, services, locations, topics)
     article   those two and the three schema shapes         (guides, comparisons, case notes) */
export function coverSpec({ id, title, label, theme, set }) {
  const spec = { id, title: String(title).split('\n').map(t => t.trim()).filter(Boolean).join('\n'), label: String(label || '').trim(), theme: THEMES[theme] ? theme : 'black', set: ['share', 'card', 'article'].includes(set) ? set : 'share' };
  if (/[–—]/.test(spec.title + spec.label)) throw new Error(`the cover text for ${id} has an em dash or en dash`);
  const odd = (spec.title + spec.label).match(/[^\x20-\x7E\n]/);
  if (odd) throw new Error(`the cover text for ${id} has a character the title font cannot draw: "${odd[0]}". Add a plain "cover_title" to the front matter.`);
  const files = { og: `${COVER_DIR}/${id}.png` };
  if (spec.set !== 'share') files.webp = `${COVER_DIR}/${id}.webp`;
  if (spec.set === 'article') Object.assign(files, { '1x1': `${COVER_DIR}/${id}-1x1.webp`, '4x3': `${COVER_DIR}/${id}-4x3.webp`, '16x9': `${COVER_DIR}/${id}-16x9.webp` });
  const fontStamp = FONT_FILES.map(f => (fs.existsSync(f) ? fs.statSync(f).size : 0)).join('.');
  const hash = crypto.createHash('sha1').update(JSON.stringify([VERSION, spec, THEMES[spec.theme], SHAPES, fontStamp])).digest('hex').slice(0, 12);
  return { ...spec, files, hash, shapes: Object.fromEntries(Object.entries(files).map(([k, f]) => [k, { file: f, w: SHAPES[k === 'webp' ? 'og' : k].w, h: SHAPES[k === 'webp' ? 'og' : k].h }])) };
}

/* Draw one cover. Returns a Map of relative path -> Buffer. */
export async function drawCover(spec) {
  const { Resvg, sharp } = await load();
  const out = new Map();
  const raster = shape => new Resvg(coverSvg(spec, shape), { font: fontOpts, fitTo: { mode: 'original' } }).render().asPng();
  const og = raster('og');
  out.set(spec.files.og, await sharp(og).png({ compressionLevel: 9, effort: 10 }).toBuffer());
  if (spec.files.webp) out.set(spec.files.webp, await sharp(og).webp({ lossless: true, effort: 6 }).toBuffer());
  for (const shape of ['1x1', '4x3', '16x9']) if (spec.files[shape]) out.set(spec.files[shape], await sharp(raster(shape)).webp({ lossless: true, effort: 6 }).toBuffer());
  return out;
}
