/* ═══════════════════════════════════════════════════
   PORTFOLIO.JS — motion system (GSAP + ScrollTrigger + Lenis)
════════════════════════════════════════════════════ */

const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE = window.matchMedia('(max-width: 767px)').matches;
const HAS_GSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

/* ─── Nav scroll state ─────────────────────────────── */
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  if (nav) nav.classList.toggle('s', window.scrollY > 60);
}, { passive: true });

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

/* ─── Stat count-up (kept) ─────────────────────────── */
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
const statEls = document.querySelectorAll('.num-n, .co-stat-n');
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

/* ─── Motion (skipped entirely for reduced motion) ── */
if (HAS_GSAP && !REDUCE) {
  gsap.registerPlugin(ScrollTrigger);

  /* Lenis smooth scroll */
  let lenis = null;
  if (typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const target = document.querySelector(a.getAttribute('href'));
        if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: -60 }); closeMob(); }
      });
    });
  }

  /* Hero load: line wipes, then the block under the headline */
  const heroLines = gsap.utils.toArray('.hero-h1 .hm');
  if (heroLines.length) {
    gsap.from(heroLines, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.12 });
  }
  const heroSub = document.querySelector('.hero-sub');
  if (heroSub) gsap.from(heroSub, { autoAlpha: 0, y: 24, duration: 0.9, ease: 'power3.out', delay: 0.5 });

  /* Generic reveal (outside pinned sections) */
  gsap.utils.toArray('.rv, .rv-l, .rv-r, .rv-sc').forEach(el => {
    gsap.from(el, {
      autoAlpha: 0, y: 40, duration: 0.7, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true }
    });
  });

  /* Section clip-path reveal frames (desktop only, no gradients) */
  if (!MOBILE) {
    gsap.utils.toArray('section.clip-reveal').forEach(sec => {
      gsap.fromTo(sec,
        { clipPath: 'inset(8% 4% 0 4% round 32px)' },
        {
          clipPath: 'inset(0% 0% 0 0% round 0px)', ease: 'none',
          scrollTrigger: { trigger: sec, start: 'top 95%', end: 'top 40%', scrub: true }
        });
    });
  }

  /* Pinned sequences are desktop only */
  if (!MOBILE) {
    document.documentElement.classList.add('pin-mode');

    /* 3.2 — About pinned story (orange) */
    const storySec = document.getElementById('about-story');
    if (storySec) {
      const lineEls = gsap.utils.toArray('#about-story .story-line');
      const lines = lineEls.map(el => el.querySelector('p'));
      gsap.set(lines, { autoAlpha: 0, y: 30 });
      const tl = gsap.timeline({
        scrollTrigger: { trigger: storySec, start: 'top top', end: '+=300%', pin: true, scrub: 0.6 }
      });
      lineEls.forEach((el, i) => {
        tl.to(lines[i], { autoAlpha: 1, y: 0, color: '#060606', duration: 1 }, i);
        if (i > 0) tl.to(lines[i - 1], { color: 'rgba(6,6,6,.18)', duration: 1 }, i);
        /* a photo only enters on the lines that actually have one;
           on other lines the previous photo simply stays on top */
        const ph = el.querySelector('.story-photo');
        if (ph) {
          const rot = parseFloat(ph.dataset.rot || 0);
          tl.fromTo(ph,
            { autoAlpha: 0, y: 60, rotation: rot - 3 },
            { autoAlpha: 1, y: 0, rotation: rot, duration: 1 }, i);
        }
      });
    }

    /* 3.3 — Numbers horizontal track */
    const numWrap = document.querySelector('.num-wrap');
    const numTrack = document.querySelector('.num-track');
    if (numWrap && numTrack) {
      const dist = () => numTrack.scrollWidth - window.innerWidth;
      gsap.to(numTrack, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: numWrap, start: 'top top', pin: true, scrub: 1,
          end: () => '+=' + dist(), invalidateOnRefresh: true
        }
      });
    }

    /* 3.7 — "What I don't do" lines slide in */
    gsap.utils.toArray('.dont-line').forEach((line, i) => {
      gsap.from(line, {
        x: -80, autoAlpha: 0, ease: 'none',
        scrollTrigger: {
          trigger: line, start: 'top 92%', end: 'top 62%', scrub: true
        }
      });
    });

    /* 3.8 — Work stacked cards: previous scales down and dims */
    const cases = gsap.utils.toArray('.case-row');
    cases.forEach((card, i) => {
      const next = cases[i + 1];
      if (!next) return;
      gsap.to(card, {
        scale: 0.94, opacity: 0.5, transformOrigin: 'center top', ease: 'none',
        scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 140px', scrub: true }
      });
    });

    /* 3.9 — Process rules draw in sequence */
    const rules = gsap.utils.toArray('.pstep-rule');
    if (rules.length) {
      gsap.set(rules, { scaleX: 0 });
      gsap.to(rules, {
        scaleX: 1, ease: 'none', stagger: 0.25,
        scrollTrigger: {
          trigger: '.proc-steps', start: 'top 85%', end: 'top 35%', scrub: true
        }
      });
    }
  }
} else {
  document.documentElement.classList.add('no-anim');
}
