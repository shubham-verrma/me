// Copies the nav, contact section and footer out of index.html into /partials/. Only the message in the WhatsApp and
// email links is left out: the build writes that per page.
// index.html is the single source: edit it there, then run `npm run partials`.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');

function slice(startMark, endMark, label) {
  const a = html.indexOf(startMark);
  if (a < 0) throw new Error(`sync-partials: start of ${label} not found`);
  const b = html.indexOf(endMark, a);
  if (b < 0) throw new Error(`sync-partials: end of ${label} not found`);
  // the build writes each page's own opening message into its WhatsApp and email links, so the partials keep the bare links
  return html.slice(a, b + endMark.length).replace(/href="(https:\/\/wa\.me\/\d+|mailto:[^"?]+)\?[^"]*"/g, 'href="$1"') + '\n';
}

const parts = {
  // the mobile menu has to sit before <nav> (see THEME.md section 1), so it travels with it
  'nav.html': slice('<div id="mob-overlay">', '</nav>', 'nav'),
  'contact.html': slice('<section id="cta-sec"', '</section>', 'contact section'),
  // the sticky mobile bar follows the footer on every page
  'footer.html': slice('<footer>', '</footer>', 'footer') + '\n' + slice('<div id="mob-cta-bar">', '</div>', 'mobile bar'),
};

mkdirSync(join(ROOT, 'partials'), { recursive: true });
for (const [name, text] of Object.entries(parts)) {
  writeFileSync(join(ROOT, 'partials', name), text);
  console.log(`partials/${name}  ${text.split('\n').length - 1} lines`);
}
