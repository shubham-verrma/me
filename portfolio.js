/* ═══════════════════════════════════════════════════
   PORTFOLIO.JS — motion system (GSAP + ScrollTrigger + Lenis)
════════════════════════════════════════════════════ */

const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE = window.matchMedia('(max-width: 767px)').matches;
const COARSE = window.matchMedia('(pointer: coarse)').matches;
const HAS_GSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

/* ─── Analytics events (GA4 and Microsoft Clarity) ────
   Both tags sit in each page's <head> and load only on shubhamverma.in. Anywhere
   else window.gtag sends nothing and prints the event in the console, and Clarity
   is not loaded at all (its calls print in the console too).
   Clarity gets the event name, plus "location" and "visitor_type" as tags when an event has them.
   Every event carries page_path and "location": where on the page it happened
   (contact_form, nav, footer, mobile_bar, tool, service_cta, or body for anything else).
   generate_lead goes out by itself after form_send and report_completed, with the page's lane (sme, startup or
   both) and the method (whatsapp, email or report). ai_source goes with whatsapp_click, email_click,
   shubhve_click, profile_download and generate_lead when the visit started from an AI assistant: the assistant's name and nothing else.
   Tool pages: <body data-tool="slug"> names the tool, and the share button carries
   data-tool-share. Tool scripts can call window.svTrack and window.svLeadLine. */
const LIVE_HOST = /^(www\.)?shubhamverma\.in$/.test(window.location.hostname);
const CLARITY_EVENTS = ['whatsapp_click', 'email_click', 'form_send', 'phone_click', 'shubhve_click', 'profile_download', 'tool_used', 'tool_share_whatsapp', 'report_generated'];
/* a page built with clarity: off (the Growth Leak Report) carries data-no-clarity on <html>: nothing is sent to Clarity from it */
const NO_CLARITY = document.documentElement.hasAttribute('data-no-clarity');
const clarity = (...args) => {
  try {
    if (NO_CLARITY) return;
    if (typeof window.clarity === 'function') window.clarity(...args);
    else if (!LIVE_HOST && window.console) console.log('[Clarity test]', args.join(' '));
  } catch (e) { /* Clarity blocked, missing or broken: the page carries on */ }
};
const LEAD_EVENTS = ['form_send', 'report_completed'];
const AI_EVENTS = ['whatsapp_click', 'email_click', 'shubhve_click', 'profile_download', 'generate_lead'];
const PAGE_NAME = (document.body && document.body.getAttribute('data-page-name')) || '';
const LANE = (document.body && document.body.getAttribute('data-lane')) || 'sme';
const track = (name, params) => {
  let p = params || {};
  if (AI_EVENTS.indexOf(name) !== -1) { const ai = aiSource(); if (ai) p = Object.assign({}, p, { ai_source: ai }); }
  try {
    if (typeof window.gtag === 'function') window.gtag('event', name, Object.assign({ page_path: window.location.pathname }, p));
  } catch (e) { /* analytics must never break the page */ }
  if (p.location) clarity('set', 'location', String(p.location));
  if (p.visitor_type) clarity('set', 'visitor_type', String(p.visitor_type));
  if (CLARITY_EVENTS.indexOf(name) !== -1) clarity('event', name);
  if (LEAD_EVENTS.indexOf(name) !== -1) track('generate_lead', { lane: LANE, method: p.method || 'report' });
};
const TOOL_NAME = (document.body && document.body.getAttribute('data-tool')) || '';
const placeOf = el => {
  if (!el || !el.closest) return 'body';
  if (el.closest('#cta-sec')) return 'contact_form';
  if (el.closest('#mob-cta-bar')) return 'mobile_bar';
  if (el.closest('#nav, #mob-overlay')) return 'nav';
  if (el.closest('footer')) return 'footer';
  if (TOOL_NAME) return 'tool';
  if (el.closest('.pg-hero')) return 'service_cta';
  return 'body';
};

/* ─── Lead source ─────────────────────────────────────
   On the first page of a visit, remember where the visitor landed and where they
   came from. It lives in sessionStorage, so it is gone when the tab closes. One line
   of it goes into emails, the enquiry form's message and a tool's share message. */
const lead = (() => {
  const KEY = 'sv_lead';
  const tidy = s => String(s || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 80);
  let d = null;
  try { d = JSON.parse(window.sessionStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
  if (!d || !d.landing) {
    let ref = '';
    try {
      const own = window.location.hostname.replace(/^www\./, '');
      const host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '';
      if (host && host !== own) ref = host;
    } catch (e) { ref = ''; }
    let q = { get: () => '' };
    try { q = new URLSearchParams(window.location.search); } catch (e) { /* keep the empty reader */ }
    d = {
      landing: window.location.pathname, referrer: ref,
      utm_source: tidy(q.get('utm_source')), utm_medium: tidy(q.get('utm_medium')), utm_campaign: tidy(q.get('utm_campaign'))
    };
    try { window.sessionStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* storage blocked: the line still works on this page */ }
  }
  return { data: d, line: () => 'Came via: ' + (tidy(d.utm_source) || tidy(d.referrer) || 'direct') + ', landed on ' + tidy(d.landing) };
})();
/* The assistant a visit started from, or '' for any other visit. Read from the same note as the line above, so it is
   gone when the tab closes. ChatGPT also marks its links with utm_source=chatgpt.com. */
const AI_HOSTS = { 'chatgpt.com': 'chatgpt', 'chat.openai.com': 'chatgpt', 'perplexity.ai': 'perplexity', 'gemini.google.com': 'gemini', 'copilot.microsoft.com': 'copilot', 'claude.ai': 'claude' };
function aiSource() {
  const from = h => AI_HOSTS[String(h || '').toLowerCase().replace(/^www\./, '')] || '';
  return from(lead.data.referrer) || from(lead.data.utm_source);
}
window.svTrack = track;
window.svLeadLine = lead.line;

/* ─── Nav surface: solid black over dark sections, white over light ── */
const navEl = document.getElementById('nav');
const navH = () => (navEl ? navEl.offsetHeight : 72);
const setNavhVar = () => document.documentElement.style.setProperty('--navh', navH() + 'px');
setNavhVar();
window.addEventListener('resize', setNavhVar);

/* ─── Hero headline size (desktop): 94px at 1440 wide and up, in proportion
   to the screen below that. Where the right block's minimum width squeezes
   the left column (shared.css), binary-search the size so the widest line
   fills that column (±2px). scrollWidth misses nested text overflow, so
   real widths come from a Range. Never under 3rem. */
const heroH1El = document.querySelector('.hero-h1');
const heroLineEls = Array.from(document.querySelectorAll('.hero-h1 .hline'));
const heroColEl = document.querySelector('.hero-left');
/* below this width the hero is one column (shared.css), so there is nothing to fit */
const HERO_TWO_COLS = 1024;
function heroWidestLine() {
  return Math.max(...heroLineEls.map(l => {
    const hm = l.querySelector('.hm');
    if (!hm) return 0;
    const range = document.createRange();
    range.selectNodeContents(hm);
    return range.getBoundingClientRect().width;
  }));
}
function fitHeroLines() {
  if (!heroH1El || !heroLineEls.length || !heroColEl) return;
  if (window.innerWidth < HERO_TWO_COLS) { heroH1El.style.fontSize = ''; return; }
  const MIN = 48, FULL = 94 * Math.min(window.innerWidth, 1440) / 1440;
  heroH1El.style.fontSize = FULL + 'px';
  const target = heroColEl.clientWidth;
  if (FULL <= MIN || heroWidestLine() <= target + 1) return;   /* the column is as wide as the headline: nothing to fit */
  let lo = MIN, hi = FULL, best = MIN;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    heroH1El.style.fontSize = mid + 'px';
    const w = heroWidestLine();
    if (w <= target) { best = mid; lo = mid; } else { hi = mid; }
    if (Math.abs(w - target) <= 2) { best = mid; break; }
  }
  heroH1El.style.fontSize = Math.max(MIN, best) + 'px';
}
fitHeroLines();
window.addEventListener('load', fitHeroLines);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHeroLines);
let heroFitT;
window.addEventListener('resize', () => { clearTimeout(heroFitT); heroFitT = setTimeout(fitHeroLines, 120); });
/* the page's sections sit inside <main>, the footer after it */
const surfEls = Array.from(document.querySelectorAll('main > section, footer'));
const isDarkSurface = el =>
  el.tagName === 'FOOTER' || el.classList.contains('sec-black') || el.classList.contains('sec-vc');
const navThemeOf = el =>
  (el.dataset && el.dataset.nav) ? el.dataset.nav : (isDarkSurface(el) ? 'dark' : 'light');
function setNavSurface(dark) {
  if (navEl) navEl.classList.toggle('nav-light', !dark);
}
function navSurfaceFallback() {
  const y = 40;
  let dark = true;
  for (const el of surfEls) {
    const r = el.getBoundingClientRect();
    if (r.top <= y && r.bottom > y) { dark = navThemeOf(el) === 'dark'; break; }
  }
  setNavSurface(dark);
}

/* ─── Mobile menu ──────────────────────────────────── */
const burger     = document.getElementById('burger');
const mobOverlay = document.getElementById('mob-overlay');
let mobOpen = false;

function closeMob() {
  mobOpen = false;
  if (burger)     burger.classList.remove('open');
  if (mobOverlay) mobOverlay.classList.remove('open');
  document.body.style.overflow = '';
}

if (burger) {
  burger.addEventListener('click', () => {
    mobOpen = !mobOpen;
    burger.classList.toggle('open', mobOpen);
    if (mobOverlay) mobOverlay.classList.toggle('open', mobOpen);
    document.body.style.overflow = mobOpen ? 'hidden' : '';
  });
}

/* ─── Sticky mobile CTA bar ────────────────────────── */
const ctaBar = document.getElementById('mob-cta-bar');
if (ctaBar && MOBILE) {
  const heroEl = document.querySelector('#hero, .co-hero, .pg-hero');
  const ctaSec = document.querySelector('#cta-sec, .co-cta');
  let ctaInView = false;
  const updateBar = () => {
    const past = heroEl ? window.scrollY > heroEl.offsetHeight - 80 : window.scrollY > 400;
    ctaBar.classList.toggle('on', past && !ctaInView);
  };
  if (ctaSec) {
    new IntersectionObserver(es => {
      es.forEach(e => { ctaInView = e.isIntersecting; updateBar(); });
    }, { threshold: 0.05 }).observe(ctaSec);
  }
  window.addEventListener('scroll', updateBar, { passive: true });
  updateBar();
}

/* ─── Receipts dot indicator (mobile swipe) ────────── */
const numWrapEl = document.querySelector('.num-wrap');
const numDots = document.querySelector('.num-dots');
if (numWrapEl && numDots && MOBILE) {
  const cards = numWrapEl.querySelectorAll('.num-card');
  const dots = numDots.querySelectorAll('span');
  const mark = i => dots.forEach((d, j) => d.classList.toggle('on', j === i));
  numWrapEl.addEventListener('scroll', () => {
    if (!cards.length) return;
    const step = cards[0].offsetWidth + 16;
    const i = Math.min(Math.round(numWrapEl.scrollLeft / step), dots.length - 1);
    mark(Math.max(0, i));
  }, { passive: true });
  mark(0);
}

/* ─── Stat count-up (venture pages: .co-stat-n) ────── */
function animateStat(el) {
  for (const node of el.childNodes) {
    if (node.nodeType === 3 && /\d/.test(node.textContent)) {
      const m = node.textContent.match(/^(\D*)([\d,]+)(.*)$/);
      if (!m) return;
      const target = parseInt(m[2].replace(/,/g, ''), 10);
      const grouped = m[2].includes(',');
      const t0 = performance.now(), dur = 1400;
      const tick = now => {
        const p = Math.min((now - t0) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        const v = Math.round(target * eased);
        node.textContent = m[1] + (grouped ? v.toLocaleString('en-US') : v) + m[3];
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      return;
    }
  }
}
const statEls = document.querySelectorAll('.co-stat-n');
if (statEls.length && !REDUCE) {
  const statIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        animateStat(e.target);
        statIO.unobserve(e.target);
      }
    });
  }, { threshold: 0.4 });
  statEls.forEach(el => statIO.observe(el));
}

/* ─── Home count-up: THE RECEIPTS + THE WORK ───────────
   Each figure counts from 0 once, when it scrolls into view (1.2s, ease-out).
   The real value never leaves the DOM: it turns transparent and keeps holding
   the layout and the accessible text, while an aria-hidden overlay does the
   counting. When the count lands the overlay is removed and the original
   node is back untouched, so nothing shifts and nothing reads a partial
   number. Labels marked data-nocount (0 to 1, YC W19, S2) are not
   quantities and stay still. No IntersectionObserver or reduced motion:
   the final value simply shows. */
(function () {
  const els = Array.from(document.querySelectorAll('#numbers .num-n, #numbers .nc-sn, #work .cn-v, [data-count]'))
    .filter(el => !el.hasAttribute('data-nocount') && /\d/.test(el.textContent));
  /* no figures on this page is fine: a tool script may still call svCountUp later (the Growth Leak Report score) */
  if (REDUCE || !('IntersectionObserver' in window)) return;

  const DUR = 1200;
  const SNAP = 0.9995;   /* 0.05% short of the target counts as landed */
  const NUM = /(\d[\d,]*(?:\.\d+)?)/;
  const easeOut = p => 1 - Math.pow(1 - p, 3);

  function countUp(el) {
    const finalText = el.textContent;
    /* a figure that wraps onto two lines cannot be overlaid cleanly: leave it */
    const range = document.createRange();
    range.selectNodeContents(el);
    const tops = new Set(Array.from(range.getClientRects()).map(r => Math.round(r.top)));
    if (tops.size > 1) return;

    /* odd indexes are numbers, even indexes the text around them */
    const parts = finalText.split(NUM).map((str, i) => {
      if (i % 2 === 0) return { str };
      const dec = str.includes('.') ? str.split('.')[1].length : 0;
      /* 1,25,000 is grouped the Indian way, so it counts up the Indian way too */
      return { target: parseFloat(str.replace(/,/g, '')), dec, grouped: str.includes(','), locale: /\d,\d\d,/.test(str) ? 'en-IN' : 'en-US' };
    });
    const render = k => parts.map(part => {
      if (part.str !== undefined) return part.str;
      const v = part.target * k;
      if (part.dec) return v.toFixed(part.dec);
      return part.grouped ? Math.round(v).toLocaleString(part.locale) : String(Math.round(v));
    }).join('');

    const real = document.createElement('span');
    real.className = 'cu-real';
    while (el.firstChild) real.appendChild(el.firstChild);
    const live = document.createElement('span');
    live.className = 'cu-live';
    live.setAttribute('aria-hidden', 'true');
    live.textContent = render(0);
    el.append(real, live);
    el.classList.add('cu-on');

    let t0 = 0;
    const tick = now => {
      /* a tool can write a new result over the figure while it is still counting: stop quietly */
      if (live.parentNode !== el) { if (!el.querySelector(':scope > .cu-live')) el.classList.remove('cu-on'); return; }   /* unless a new count has already started on it */
      if (!t0) t0 = now;
      const p = Math.min((now - t0) / DUR, 1);
      if (p < 1) {
        /* the slow tail of the ease would crawl through 199,998, 199,999:
           once the count is within SNAP of the target it shows the final text */
        const k = easeOut(p);
        live.textContent = k >= SNAP ? finalText : render(k);
        requestAnimationFrame(tick);
        return;
      }
      live.remove();
      while (real.firstChild) el.insertBefore(real.firstChild, real);
      real.remove();
      el.classList.remove('cu-on');
    };
    requestAnimationFrame(tick);
  }

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      countUp(e.target);
    });
  }, { threshold: 0.6, rootMargin: '0px 0px -8% 0px' });
  els.forEach(el => io.observe(el));
  /* a tool whose result starts at 0 (the scorecard) counts again when its number changes.
     Not set under reduced motion, so the new number simply shows. */
  window.svCountUp = countUp;
})();

/* ─── [NEED] notes: for the owner only ───────────────
   The build writes an open [NEED: ...] note into the page as an HTML comment, so a
   visitor never sees it. On localhost the notes show as yellow boxes, so an
   unfinished page is easy to spot before it goes live. */
(function () {
  if (!/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_COMMENT);
  const notes = [];
  while (walker.nextNode()) if (/^NEED:/.test(walker.currentNode.data)) notes.push(walker.currentNode);
  notes.forEach(c => {
    const mark = document.createElement('mark');
    mark.className = 'need';
    mark.textContent = '[' + c.data + ']';
    c.parentNode.insertBefore(mark, c);
  });
})();

/* ─── Spotlight: a soft glow follows the cursor ──────────
   On the receipts cards and on every link card (.list-card) sitewide.
   Mouse only. Touch devices and reduced motion get no element at all.
   The glow is one fixed-size disc moved with transform, so following the
   cursor never repaints the card. */
(function () {
  const cards = document.querySelectorAll('.num-card, .list-card');
  if (!cards.length || REDUCE) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  cards.forEach(card => {
    const glow = document.createElement('span');
    glow.className = 'nc-glow';
    glow.setAttribute('aria-hidden', 'true');
    card.prepend(glow);
    let raf = 0, cx = 0, cy = 0;
    const place = () => {
      raf = 0;
      const r = card.getBoundingClientRect();
      glow.style.transform = 'translate3d(' + (cx - r.left).toFixed(1) + 'px,' + (cy - r.top).toFixed(1) + 'px,0)';
    };
    const track = e => {
      if (e.pointerType !== 'mouse') return;
      cx = e.clientX; cy = e.clientY;
      if (!raf) raf = requestAnimationFrame(place);
    };
    card.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      cx = e.clientX; cy = e.clientY;
      place();                       /* in position before it fades in */
      card.classList.add('is-lit');
    });
    card.addEventListener('pointermove', track);
    card.addEventListener('pointerleave', () => card.classList.remove('is-lit'));
  });
})();

/* ─── Hero loops rest when the hero is out of view ────
   The rotating roles and the button's border arc are CSS animations;
   this only pauses them while nobody can see them. */
(function () {
  const hero = document.getElementById('hero');
  if (!hero || REDUCE || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(entries => {
    entries.forEach(e => hero.classList.toggle('hero-idle', !e.isIntersecting));
  }, { threshold: 0 }).observe(hero);
})();

/* ─── Partner roll call reveal (IntersectionObserver, pin-proof) ──
   Rows are fully visible with no JS. Hiding only happens after this
   block adds "reveal-ready", and never under prefers-reduced-motion. */
(function () {
  const partner = document.getElementById('partner');
  const roll = document.querySelector('.nac-roll');
  if (!partner || !roll) return;
  if (REDUCE || !('IntersectionObserver' in window)) return;
  const rows = Array.from(roll.querySelectorAll('.nac-row'));
  partner.classList.add('reveal-ready');
  const showAll = () => rows.forEach(r => r.classList.add('is-in'));
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      rows.forEach((row, i) => setTimeout(() => row.classList.add('is-in'), i * 80));
      setTimeout(showAll, 2500); /* safety net: nothing stays hidden */
      io.unobserve(roll);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
  io.observe(roll);
})();

/* ─── Bento tiles reveal (IntersectionObserver) ────── */
(function () {
  const grid = document.querySelector('.bento');
  if (!grid) return;
  if (REDUCE || !('IntersectionObserver' in window)) return;
  const tiles = Array.from(grid.querySelectorAll('.bento-tile'));
  grid.classList.add('reveal-ready');
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      tiles.forEach((t, i) => setTimeout(() => t.classList.add('is-in'), i * 80));
      setTimeout(() => tiles.forEach(t => t.classList.add('is-in')), 2500);
      io.unobserve(grid);
    });
  }, { threshold: 0.15 });
  io.observe(grid);
})();

/* ─── WhatsApp and email links ────────────────────────
   The build writes the opening message of every plain WhatsApp link and the subject of every plain email link: they
   name the page in ordinary words. A WhatsApp message ends where the visitor carries on typing, so nothing is added
   after it. An email, and a tool's share message, still end with the "Came via" line. Done on load and again on
   click, so a link that a script builds later gets the same. A bare link gets this page's opening message. */
const openingLine = () => (PAGE_NAME && PAGE_NAME !== 'home page'
  ? 'Hi Shubham, I was on your page about ' + PAGE_NAME + '. ' + (LANE === 'startup' ? 'I am building ' : 'My business is ')
  : 'Hi Shubham, I found your website. I am looking for help with ');
const leadHref = (href, share) => {
  href = href || '';
  const isWa = /^https:\/\/wa\.me\//i.test(href), isMail = /^mailto:/i.test(href);
  if (!isWa && !isMail) return href;
  const cut = href.indexOf('?');
  const base = cut < 0 ? href : href.slice(0, cut);
  let params;
  try { params = new URLSearchParams(cut < 0 ? '' : href.slice(cut + 1)); } catch (e) { return href; }
  const key = isWa ? 'text' : 'body';
  let text = params.get(key) || '';
  if (text.indexOf('Came via: ') !== -1) return href;
  if (isWa && !share) {
    if (text) return href;
    params.set(key, openingLine());
  } else {
    /* an empty email keeps two blank lines on top for the visitor to write in */
    text += (text ? '\n' : '\n\n') + lead.line();
    params.set(key, text);
  }
  const out = [];
  params.forEach((v, k) => out.push(encodeURIComponent(k) + '=' + encodeURIComponent(v)));
  return base + '?' + out.join('&');
};
const withLeadLine = a => {
  const href = a.getAttribute('href') || '', next = leadHref(href);
  if (next !== href) a.setAttribute('href', next);
};

/* ─── Tool share buttons ──────────────────────────────
   A tool's "Send my numbers to Shubham" message holds the visitor's numbers and result. Analytics tools read
   link addresses (GA4 on an outbound click, Clarity on a click and in its page recording), so that message is
   never left in the link. It is kept here in memory, the link in the page stays a plain WhatsApp link, and the
   message is put together only when the visitor presses the button. With JavaScript off the link in the HTML
   still carries the example result, and no analytics runs. */
const setShare = (a, url) => { if (a) a.svHref = String(url || ''); };
document.querySelectorAll('a[data-tool-share]').forEach(a => {
  const href = a.getAttribute('href') || '';
  if (!a.svHref) setShare(a, href);
  a.setAttribute('href', href.split('?')[0]);
});
window.svShare = setShare;
document.querySelectorAll('a[href^="https://wa.me/"], a[href^="mailto:"]').forEach(withLeadLine);

/* ─── Click events ────────────────────────────────────
   One listener for the whole page, in the capture phase so nothing can swallow it. */
document.addEventListener('click', e => {
  const t = e.target;
  if (!t || !t.closest) return;
  const share = t.closest('a[data-tool-share]');
  if (share) {
    track('tool_share_whatsapp', { location: 'tool', tool_name: TOOL_NAME });
    track('whatsapp_click', { location: placeOf(share) });
    if (share.svHref) {
      e.preventDefault();
      share.svSent = leadHref(share.svHref, true);
      window.open(share.svSent, '_blank', 'noopener');
    }
    return;
  }
  const a = t.closest('a[href]');
  if (!a) return;
  const href = a.getAttribute('href') || '';
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(href)) { withLeadLine(a); track('whatsapp_click', { location: placeOf(a) }); }
  else if (/^mailto:/i.test(href)) { withLeadLine(a); track('email_click', { location: placeOf(a) }); }
  else if (/^tel:/i.test(href)) track('phone_click', { location: placeOf(a) });
  else if (/^https:\/\/chatgpt\.com\/b\/shubham-verma-consulting/i.test(href)) track('shubhve_click', { location: placeOf(a) });
  else if (/^\/assets\/shubham-verma-profile\.pdf$/i.test(href)) track('profile_download', { location: placeOf(a) });
}, true);

/* ─── Tool pages: the first change to any input ──────
   Once per visit per tool. The numbers a visitor types are never sent. */
if (TOOL_NAME) {
  const FLAG = 'sv_tool_' + TOOL_NAME;
  let used = false;
  try { used = window.sessionStorage.getItem(FLAG) === '1'; } catch (e) { used = false; }
  const firstChange = e => {
    const t = e.target;
    if (used || !t || !t.closest || !/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
    if (t.closest('#cta-sec, #nav, #mob-overlay, footer')) return;
    used = true;
    try { window.sessionStorage.setItem(FLAG, '1'); } catch (err) { /* storage blocked: counted once per page */ }
    track('tool_used', { location: 'tool', tool_name: TOOL_NAME });
  };
  document.addEventListener('input', firstChange, true);
  document.addEventListener('change', firstChange, true);
}

/* ─── Topic filter chips (guides index) ──────────────
   A chip shows the cards of one topic. "All" shows everything.
   Without this script every card simply stays visible. */
document.querySelectorAll('.filter-chips').forEach(group => {
  const sec = group.closest('.sec-inner') || document;
  const cards = sec.querySelectorAll('[data-filter-list] > .list-card');
  const chips = group.querySelectorAll('.chip');
  let settled = false;
  chips.forEach(chip => chip.addEventListener('click', () => {
    const want = chip.dataset.filter;
    chips.forEach(c => { const on = c === chip; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    /* cards still waiting for their scroll reveal are shown at once, so none stays invisible */
    if (!settled && window.gsap) { gsap.killTweensOf(cards); gsap.set(cards, { clearProps: 'opacity,visibility,transform' }); }
    settled = true;
    cards.forEach(card => { card.hidden = !!want && card.dataset.hub !== want; });
    /* a group left with no card (a topic that only one audience has) hides with its name */
    sec.querySelectorAll('[data-filter-list]').forEach(grid => {
      const empty = !grid.querySelector('.list-card:not([hidden])');
      grid.hidden = empty;
      const name = grid.previousElementSibling;
      if (name && name.classList.contains('list-group')) name.hidden = empty;
    });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }));
});

/* ─── Services menu in the nav ───────────────────────
   Hover opens it in CSS. This adds the rest: it opens while the keyboard is inside it, the small arrow opens and
   closes it (the way in on a touch screen), and Escape or a click anywhere else closes it. */
document.querySelectorAll('.nav-has-menu').forEach(li => {
  const caret = li.querySelector('.nav-caret');
  const set = open => {
    li.classList.toggle('open', open);
    if (caret) caret.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  let wasOpen = false;
  if (caret) {
    /* a press on the arrow also moves focus into the menu, which opens it: so the press goes by how it stood before */
    caret.addEventListener('pointerdown', () => { wasOpen = li.classList.contains('open'); });
    caret.addEventListener('click', e => {
      const byKeyboard = e.detail === 0;
      li.classList.remove('shut');
      set(byKeyboard ? !li.classList.contains('open') : !wasOpen);
    });
  }
  li.addEventListener('focusin', () => { if (!li.classList.contains('shut')) set(true); });
  li.addEventListener('focusout', e => { if (!li.contains(e.relatedTarget)) { set(false); li.classList.remove('shut'); } });
  li.addEventListener('mouseleave', () => li.classList.remove('shut'));
  li.addEventListener('keydown', e => { if (e.key === 'Escape') { li.classList.add('shut'); set(false); } });
  document.addEventListener('click', e => { if (!li.contains(e.target)) set(false); });
});

/* ─── "I run an SME" or "I am building a startup" ──────
   A link marked data-who="sme" or data-who="founder" says who the visitor is, and so does landing on one of the two
   sections of /services/. The choice is kept for this tab only (sessionStorage) and is never sent anywhere. Every
   enquiry form then opens on that side. A visitor who picks the other side on the form changes it the same way. */
const WHO_KEY = 'sv_who';
const whoOf = toggle => (/sme/i.test(toggle.textContent) ? 'sme' : 'founder');
function applyWho(who) {
  document.querySelectorAll('.enquiry .eq-toggle').forEach(t => t.classList.toggle('on', whoOf(t) === who));
}
function rememberWho(who) {
  if (who !== 'sme' && who !== 'founder') return;
  try { window.sessionStorage.setItem(WHO_KEY, who); } catch (e) { /* storage blocked: the choice still holds on this page */ }
  applyWho(who);
}
document.addEventListener('click', e => {
  const el = e.target.closest ? e.target.closest('[data-who]') : null;
  if (el) rememberWho(el.dataset.who);
});
{
  let who = null;
  try { who = window.sessionStorage.getItem(WHO_KEY); } catch (e) { who = null; }
  if (window.location.hash === '#for-startups') who = 'founder';
  else if (window.location.hash === '#for-smes') who = 'sme';
  if (who) rememberWho(who);
  /* no choice yet: a page written for SME owners starts on their side. This is not a choice, so it is not kept */
  else if (document.body.getAttribute('data-form') === 'sme') applyWho('sme');
}

/* ─── Enquiry form (no backend) ────────────────────── */
document.querySelectorAll('.enquiry').forEach(form => {
  const toggles = form.querySelectorAll('.eq-toggle');
  toggles.forEach(t => t.addEventListener('click', () => rememberWho(whoOf(t))));
  const val = sel => {
    const el = form.querySelector(sel);
    return el ? el.value.trim() : '';
  };
  /* "How did you find me?" is optional. The second question shows only for an AI assistant. */
  const found = form.querySelector('.eq-found'), asked = form.querySelector('.eq-asked'), ASSISTANT = 'AI assistant';
  if (found && asked) {
    const showAsked = () => { asked.hidden = found.value !== ASSISTANT; };
    found.addEventListener('change', showAsked);
    showAsked();
  }
  const buildMessage = () => {
    const role = (form.querySelector('.eq-toggle.on') || toggles[0]).textContent.trim();
    const name = val('.eq-name'), company = val('.eq-company');
    const need = val('.eq-need'), budget = val('.eq-budget'), msg = val('.eq-msg');
    let text = 'Hi Shubham. ' + role + '.';
    if (name) text += ' My name is ' + name + '.';
    if (company) text += ' Company: ' + company + '.';
    if (need) text += ' I need help with: ' + need + '.';
    if (budget) text += ' Budget range: ' + budget + '.';
    if (msg) text += ' ' + msg;
    if (found && found.value) text += ' I found you through: ' + found.options[found.selectedIndex].textContent.trim() + '.';
    if (found && found.value === ASSISTANT && val('.eq-asked')) text += ' I asked it: ' + val('.eq-asked');
    /* which page the enquiry came from: the form's hidden value, else the canonical URL */
    const canon = document.querySelector('link[rel="canonical"]');
    const source = val('.eq-source') || (canon && canon.href) || window.location.href;
    text += '\n\nSource: ' + source;
    text += '\n' + lead.line();
    return text;
  };
  /* "I'm a founder" or "I'm an SME owner", as the toggle stands when the form is sent */
  const visitorType = () => {
    const on = form.querySelector('.eq-toggle.on') || toggles[0];
    return /sme/i.test(on ? on.textContent : '') ? 'sme' : 'founder';
  };
  const wa = form.querySelector('.eq-wa');
  if (wa) wa.addEventListener('click', () => {
    track('whatsapp_click', { location: 'contact_form' });
    track('form_send', { location: 'contact_form', visitor_type: visitorType(), method: 'whatsapp' });
    window.open('https://wa.me/919591111111?text=' + encodeURIComponent(buildMessage()), '_blank', 'noopener');
  });
  const mail = form.querySelector('.eq-mail');
  if (mail) mail.addEventListener('click', () => {
    track('email_click', { location: 'contact_form' });
    track('form_send', { location: 'contact_form', visitor_type: visitorType(), method: 'email' });
    const name = val('.eq-name');
    const subject = 'Enquiry: ' + (PAGE_NAME || 'home page').replace(/^(the|your) /, '') + (name ? ', from ' + name : '');
    window.location.href = 'mailto:shubh.ve@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(buildMessage());
  });
});

/* ─── Motion (skipped entirely for reduced motion) ──
   ScrollTriggers are created in page order with pins first,
   then sorted and refreshed so no start sits off by a pin distance. */
if (HAS_GSAP && !REDUCE) {
  gsap.registerPlugin(ScrollTrigger);

  /* Lenis smooth scroll: pointer-fine devices only, native scroll on touch */
  let lenis = null;
  if (!COARSE && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        closeMob();
        if (lenis) lenis.scrollTo(target, { offset: -70 });
        else target.scrollIntoView(true);
      }
    });
  });

  /* Hero load tween (no ScrollTrigger involved). The headline's word-by-word
     reveal is pure CSS (.hw in shared.css), so it is not tweened here. */
  const heroSub = document.querySelector('.hero-sub');
  if (heroSub) gsap.from(heroSub, { autoAlpha: 0, y: 24, duration: 0.9, ease: 'power3.out', delay: 0.5 });

  const numTrackEl = document.querySelector('.num-track');
  /* track padding-right already provides the end gutter, so the distance is
     simply how far the track's right edge sits past the viewport */
  const numDist = () => numTrackEl ? Math.max(0, numTrackEl.scrollWidth - window.innerWidth) : 0;

  /* ── 1. Pins first: they change every position below them ── */
  if (!MOBILE) {
    document.documentElement.classList.add('pin-mode');

    /* About pinned story (orange): class-driven active line + crossfade */
    const storySec = document.getElementById('about-story');
    if (storySec) {
      const lineEls = gsap.utils.toArray('#about-story .story-line');
      const media = storySec.querySelector('.story-media');
      const frame = storySec.querySelector('.story-frame:not(.sf-tall)');
      const photoFor = i => (i === 0 ? 0 : (i <= 3 ? 1 : i - 2));   /* line 0: portrait, lines 1 to 3: Shark Tank photo, line 4: Kush Mehra, line 5: Shyam Bagri */
      storySec.classList.add('story-ready');
      let curLine = -1;
      const setActive = idx => {
        if (idx === curLine) return;
        curLine = idx;
        lineEls.forEach((el, i) => el.classList.toggle('act', i === idx));
        if (media) media.dataset.photo = String(photoFor(idx));
        if (frame) frame.classList.toggle('zoom', idx === 1);   /* the Shark Tank line */
      };
      setActive(0); /* line 1 active from the moment the pin starts */
      ScrollTrigger.create({
        trigger: storySec, start: 'top top', end: '+=300%', pin: true, scrub: 0.6,
        onUpdate: self => setActive(Math.min(lineEls.length - 1, Math.floor(self.progress * lineEls.length)))
      });
    }

    /* Numbers: pin the whole section under the nav, timeline with holds
       (still on entry, slide, still on exit) and snap to each card */
    const numSec = document.getElementById('numbers');
    if (numSec && numTrackEl) {
      const numTl = gsap.timeline({
        scrollTrigger: {
          trigger: numSec, start: () => 'top ' + navH(),
          pin: true, scrub: 1.2, anticipatePin: 1,
          end: () => '+=' + Math.round(numDist() * 1.8),
          invalidateOnRefresh: true,
          snap: {
            snapTo: 'labels',
            duration: { min: 0.3, max: 0.7 },
            delay: 0.12,
            ease: 'power2.inOut'
          }
        }
      });
      numTl.addLabel('start')
        .to({}, { duration: 0.35 })   /* hold: heading + card 1 sit still */
        .addLabel('c1')
        .to(numTrackEl, { x: () => -numDist(), ease: 'none', duration: 1 })
        .addLabel('c4')
        .to({}, { duration: 0.25 })   /* hold: last card sits still */
        .addLabel('end');
      /* labels where cards 2 and 3 sit aligned with the heading edge
         (rect difference is transform-independent, so safe at load) */
      const numD = numDist();
      if (numD > 0) {
        const trackRect = numTrackEl.getBoundingClientRect();
        const padL = parseFloat(getComputedStyle(numTrackEl).paddingLeft) || 0;
        gsap.utils.toArray('.num-card', numTrackEl).slice(1, -1).forEach((card, i) => {
          const shift = card.getBoundingClientRect().left - trackRect.left - padL;
          numTl.addLabel('c' + (i + 2), 0.35 + Math.min(1, shift / numD));
        });
      }
    }
  }

  /* ── 2. Everything else, top to bottom ── */

  /* Nav theme per section (data-nav), measured against the real nav height */
  const pinExtra = sec => {
    if (MOBILE) return 0;
    if (sec.id === 'numbers') return Math.round(numDist() * 1.8);
    if (sec.id === 'about-story') return window.innerHeight * 3;
    return 0;
  };
  surfEls.forEach(sec => {
    const theme = navThemeOf(sec);
    ScrollTrigger.create({
      trigger: sec,
      start: () => 'top ' + navH(),
      end: () => '+=' + (sec.offsetHeight + pinExtra(sec)),
      invalidateOnRefresh: true,
      onEnter: () => setNavSurface(theme === 'dark'),
      onEnterBack: () => setNavSurface(theme === 'dark')
    });
  });
  if (surfEls.length) setNavSurface(navThemeOf(surfEls[0]) === 'dark');

  /* Generic reveal (outside pinned sections) */
  gsap.utils.toArray('.rv, .rv-l, .rv-r, .rv-sc').forEach(el => {
    gsap.from(el, {
      autoAlpha: 0, y: 40, duration: 0.7, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true }
    });
  });

  if (!MOBILE) {
    /* Section clip-path reveal frames (desktop only) */
    gsap.utils.toArray('section.clip-reveal').forEach(sec => {
      gsap.fromTo(sec,
        { clipPath: 'inset(8% 4% 0 4% round 32px)' },
        {
          clipPath: 'inset(0% 0% 0 0% round 0px)', ease: 'none',
          scrollTrigger: { trigger: sec, start: 'top 95%', end: 'top 40%', scrub: true }
        });
    });

    /* Case cards (.case-row), on the home page and on built pages, are a normal list.
       Their only motion is the generic .rv reveal above. */

    /* Process rules draw in sequence */
    const rules = gsap.utils.toArray('.pstep-rule');
    if (rules.length) {
      gsap.set(rules, { scaleX: 0 });
      gsap.to(rules, {
        scaleX: 1, ease: 'none', stagger: 0.25, transformOrigin: 'left center',
        scrollTrigger: { trigger: '.proc-steps', start: 'top 85%', end: 'top 35%', scrub: true }
      });
    }
  } else {
    /* Mobile: simple one-time fades instead of pins and scrubs */
    gsap.utils.toArray('#about-story .story-line').forEach(el => {
      gsap.from(el, {
        autoAlpha: 0, y: 24, duration: 0.6, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });
  }

  /* Home page "Things I'm not great at" lines: one short fade up each, once, on every
     screen size. No line sits half faded or shifted while it is on screen. */
  gsap.utils.toArray('#dont .dont-line').forEach(el => {
    gsap.from(el, {
      autoAlpha: 0, y: 24, duration: 0.6, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });

  /* ── 3. Sort by document position, then settle layout ── */
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  window.addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
} else {
  document.documentElement.classList.add('no-anim');
  navSurfaceFallback();
  window.addEventListener('scroll', navSurfaceFallback, { passive: true });
}
