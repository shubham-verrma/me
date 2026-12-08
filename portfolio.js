/* ═══════════════════════════════════════════════════
   PORTFOLIO.JS — motion system (GSAP + ScrollTrigger + Lenis)
════════════════════════════════════════════════════ */

const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE = window.matchMedia('(max-width: 767px)').matches;
const COARSE = window.matchMedia('(pointer: coarse)').matches;
const HAS_GSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

/* ─── Nav surface: solid black over dark sections, white over light ── */
const navEl = document.getElementById('nav');
const navH = () => (navEl ? navEl.offsetHeight : 72);
const setNavhVar = () => document.documentElement.style.setProperty('--navh', navH() + 'px');
setNavhVar();
window.addEventListener('resize', setNavhVar);

/* ─── Hero headline fit: binary-search the font-size so the widest line
   fills 100% of the left column (±2px). scrollWidth misses nested text
   overflow, so real widths come from a Range. Clamped 3rem–9.5rem. */
const heroH1El = document.querySelector('.hero-h1');
const heroLineEls = Array.from(document.querySelectorAll('.hero-h1 .hline'));
const heroColEl = document.querySelector('.hero-left');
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
  if (window.innerWidth <= 900) { heroH1El.style.fontSize = ''; return; }
  const target = heroColEl.clientWidth;
  const MIN = 48, MAX = 152;                    /* 3rem .. 9.5rem */
  let lo = MIN, hi = MAX, best = MIN;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    heroH1El.style.fontSize = mid + 'px';
    const w = heroWidestLine();
    if (w <= target) { best = mid; lo = mid; } else { hi = mid; }
    if (Math.abs(w - target) <= 2) { best = mid; break; }
  }
  heroH1El.style.fontSize = Math.min(MAX, Math.max(MIN, best)) + 'px';
}
fitHeroLines();
window.addEventListener('load', fitHeroLines);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHeroLines);
let heroFitT;
window.addEventListener('resize', () => { clearTimeout(heroFitT); heroFitT = setTimeout(fitHeroLines, 120); });
const surfEls = Array.from(document.querySelectorAll('body > section, footer'));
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
  if (!els.length || REDUCE || !('IntersectionObserver' in window)) return;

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
      return { target: parseFloat(str.replace(/,/g, '')), dec, grouped: str.includes(',') };
    });
    const render = k => parts.map(part => {
      if (part.str !== undefined) return part.str;
      const v = part.target * k;
      if (part.dec) return v.toFixed(part.dec);
      return part.grouped ? Math.round(v).toLocaleString('en-US') : String(Math.round(v));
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
})();

/* ─── Receipts spotlight: a soft glow follows the cursor ──
   Mouse only. Touch devices and reduced motion get no element at all.
   The glow is one fixed-size disc moved with transform, so following the
   cursor never repaints the card. */
(function () {
  const cards = document.querySelectorAll('.num-card, .spot-card');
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

/* ─── Plain WhatsApp links ────────────────────────────
   Nav, footer, mobile bar and any other bare wa.me link open the chat
   with the page it came from. Links that already carry a message are left alone. */
(() => {
  const canon = document.querySelector('link[rel="canonical"]');
  const page = (canon && canon.href) || window.location.href;
  const text = encodeURIComponent('Hi Shubham, I found you on ' + page);
  document.querySelectorAll('a[href^="https://wa.me/"]').forEach(a => {
    if (a.getAttribute('href').indexOf('?') === -1) a.setAttribute('href', a.getAttribute('href') + '?text=' + text);
  });
})();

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
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }));
});

/* ─── Enquiry form (no backend) ────────────────────── */
document.querySelectorAll('.enquiry').forEach(form => {
  const toggles = form.querySelectorAll('.eq-toggle');
  toggles.forEach(t => t.addEventListener('click', () => {
    toggles.forEach(x => x.classList.remove('on'));
    t.classList.add('on');
  }));
  const val = sel => {
    const el = form.querySelector(sel);
    return el ? el.value.trim() : '';
  };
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
    /* which page the enquiry came from: the form's hidden value, else the canonical URL */
    const canon = document.querySelector('link[rel="canonical"]');
    const source = val('.eq-source') || (canon && canon.href) || window.location.href;
    text += '\n\nSource: ' + source;
    return text;
  };
  const wa = form.querySelector('.eq-wa');
  if (wa) wa.addEventListener('click', () => {
    window.open('https://wa.me/919591111111?text=' + encodeURIComponent(buildMessage()), '_blank', 'noopener');
  });
  const mail = form.querySelector('.eq-mail');
  if (mail) mail.addEventListener('click', () => {
    const name = val('.eq-name');
    const subject = 'Enquiry' + (name ? ' from ' + name : '') + ' via shubhamverma.in';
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
      const frame = storySec.querySelector('.story-frame');
      const photoFor = i => (i <= 4 ? 0 : (i === 5 ? 1 : 2));
      storySec.classList.add('story-ready');
      let curLine = -1;
      const setActive = idx => {
        if (idx === curLine) return;
        curLine = idx;
        lineEls.forEach((el, i) => el.classList.toggle('act', i === idx));
        if (media) media.dataset.photo = String(photoFor(idx));
        if (frame) frame.classList.toggle('zoom', idx === 2);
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

    /* "What I don't do" lines slide in */
    gsap.utils.toArray('.dont-line').forEach(line => {
      gsap.from(line, {
        x: -80, autoAlpha: 0, ease: 'none',
        scrollTrigger: { trigger: line, start: 'top 92%', end: 'top 62%', scrub: true }
      });
    });

    /* Work stacked cards: previous scales down and dims */
    const cases = gsap.utils.toArray('.case-row');
    cases.forEach((card, i) => {
      const next = cases[i + 1];
      if (!next) return;
      gsap.to(card, {
        scale: 0.94, opacity: 0.5, transformOrigin: 'center top', ease: 'none',
        scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 140px', scrub: true }
      });
    });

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
    gsap.utils.toArray('#about-story .story-line, .dont-line').forEach(el => {
      gsap.from(el, {
        autoAlpha: 0, y: 24, duration: 0.6, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });
  }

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
