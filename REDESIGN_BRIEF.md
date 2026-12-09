# Redesign brief: shubhamverma.in

You are redesigning the site in the consulting_portfolio folder. Read this whole brief before touching any file. Then read shared.css, portfolio.js, index.html and every subpage in full before making a change.

Reference point: opraah.in. A scroll driven, poster like design language. Flat bold colour surfaces, one expressive grotesk typeface, big confident type, sticky pinned storytelling, real photography, no decoration for its own sake.

This is a visual and motion rebuild. The copy stays. Every word of existing text, every link, every href, every meta tag, the JSON-LD schema, the favicon, the OG tags, the footer contact links (LinkedIn 13k+, WhatsApp, GrantSetu) and all image files stay exactly as they are unless this brief says otherwise.

---

## 0. Before you start

- Make a backup copy of every file you will edit into a folder called `_backup_pre_redesign/` in the project root.
- Stack stays vanilla HTML, CSS and JS. No framework, no build step. The site deploys on GitHub Pages.
- You may load exactly these from CDN, nothing else:
  - `https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js`
  - `https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js`
  - `https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js`
  - Google Fonts (see section 2)

---

## 1. Colour system

Replace every colour variable in shared.css `:root` with this set. Delete any variable not in this list and remap its usages to the closest one here.

```css
:root {
  --black: #060606;
  --white: #FFFFFF;
  --bone: #F0EBE1;          /* warm neutral, used in ONE section only */
  --orange: #FF5A1F;        /* signal orange */
  --orange-deep: #E0470F;   /* hover / pressed */
  --orange-wash: #FFECE0;   /* tint for chips on white */

  --ink: #060606;
  --ink-60: rgba(6,6,6,.60);
  --ink-40: rgba(6,6,6,.40);
  --ink-12: rgba(6,6,6,.12);
  --paper: #FFFFFF;
  --paper-60: rgba(255,255,255,.60);
  --paper-40: rgba(255,255,255,.40);
  --paper-12: rgba(255,255,255,.12);

  --r-card: 16px;
  --r-card-lg: 20px;
  --r-pill: 100px;
  --ease: cubic-bezier(.22,1,.36,1);
}
```

Rules:
- **Orange is a surface, not an accent.** It is used as a full bleed section background in the places listed below, plus button fills and service titles. It is NOT sprinkled on random words.
- **No gradients anywhere.** No radial glows, no linear washes, no noise overlays, no glass blur. Every fill is flat. Delete every `gradient`, `backdrop-filter`, `::after` glow and noise texture currently in the CSS.
- **No box shadows** except one: primary button hover (section 5).
- Black is `#060606`. White is `#FFFFFF`. No off greys as section backgrounds.

---

## 2. Typography

In every HTML file, replace the Google Fonts link with:

```html
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,300;12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
```

- **Bricolage Grotesque** is the primary face. Every heading, every big number, every service title, nav, buttons.
- **Manrope** is the functional face. Body paragraphs, labels, stat captions, form fields, footer.
- Remove Poppins, Instrument Serif and Inter everywhere. No serif, no italics anywhere on the site.
- Heading `em` tags: `font-style: normal; color: var(--orange);` on white and black sections. On orange sections `em` becomes `color: var(--black)`. That is the only emphasis device.

Type scale (desktop, use `clamp()` so it scales down):

| Element | Font | Size | Weight | Tracking | Line height |
|---|---|---|---|---|---|
| Hero h1 | Bricolage | clamp(3.4rem, 8vw, 8.5rem) | 700 | -0.045em | 0.95 |
| Poster heading (see 3.3, 3.6) | Bricolage | clamp(3.5rem, 10vw, 10rem) | 800 | +0.02em, UPPERCASE | 1.0 |
| Section h2 | Bricolage | clamp(2.4rem, 5vw, 5rem) | 700 | -0.035em | 1.0 |
| Pinned story lines (3.2) | Bricolage | clamp(2.2rem, 5.2vw, 5.4rem) | 700 | -0.03em | 1.08 |
| Service title | Bricolage | clamp(1.6rem, 2.4vw, 2.3rem) | 700 | -0.01em | 1.15 |
| Big numbers | Bricolage | clamp(4rem, 9vw, 9rem) | 800 | -0.05em | 0.9 |
| Lead paragraph | Manrope | clamp(1.15rem, 1.6vw, 1.5rem) | 500 | -0.01em | 1.5 |
| Body | Manrope | 1.05rem | 400 | 0 | 1.7 |
| Labels / captions | Manrope | 0.85rem | 600 | 0 | 1.4 |

Labels are sentence case. The only uppercase text on the site is the poster headings in 3.3 and 3.6.

---

## 3. index.html, section by section

Keep every section's existing copy. The changes are layout, colour and motion.

### 3.1 Hero (black)
- Background `--black`, text white.
- Behind the headline, a slow drifting **photo wall**: take 8 to 10 photos from the `journey/` folder and all its subfolders. Arrange them in 3 staggered vertical columns on the right 45% of the viewport. Each column scrolls upward continuously at a different speed (40s, 55s, 48s loops, CSS keyframes, seamless by duplicating the set). Photos: `border-radius: var(--r-card)`, `object-fit: cover`, 220px wide, mixed heights 260 to 340px, `opacity: .55`. A solid black block (not a gradient) covers the left 55% so the headline sits on pure black.
- Headline on the left, three lines, lines wipe up from a clipped container on load (GSAP, 0.12s stagger, 1.1s, `--ease`). This is the only load animation.
- Eyebrow above the headline: keep the text, Manrope 600, `--paper-60`, sentence case.
- Hero description, buttons, availability dot, LinkedIn and WhatsApp lines sit under the headline in the left column, not in a separate right column.
- Availability dot becomes `--orange` with a 2s CSS pulse ring.
- Stat bar: move it OUT of the hero. It becomes section 3.3.

### 3.2 About: the pinned story (ORANGE, full bleed)
This is the signature moment of the site. Build it exactly like opraah.in's "We started in 2017 / With One Belief" sequence.
- Section background `--orange`, text `--black`.
- Pin the section (GSAP ScrollTrigger, `pin: true`, `end: "+=300%"`).
- Left 60%: the story told one line at a time. Use these lines, built only from facts already on the site:
  1. "Started at 19."
  2. "Manipal. Engineering. And a startup on the side."
  3. "Selected from 200,000+ applications for Shark Tank India Season 2."
  4. "Incubated by Microsoft."
  5. "Then Exly, Aspora, GAPS, The Shakti Collective."
  6. "Now building Grantsetu."
- As the user scrolls, the active line is `--black` at full opacity, previous lines drop to `rgba(6,6,6,.18)`, upcoming lines are hidden. Each line fades and rises 30px in. Scrub the timeline to scroll (`scrub: 0.6`).
- Right 40%: an image stack of photos from `journey/` (Shark Tank first, then GAPS event photos). Each line swaps the top image: the new image slides up from 60px below with a slight rotation (random between -4deg and 4deg) and lands on top of the stack. Images `border-radius: var(--r-card-lg)`, 360px wide, and a 6px white border so they read like printed photos on the orange.
- After the pin releases, the existing About content (paragraphs, pull quote, the three pillars Builder First / GTM as a Discipline / Founder Empathy) follows on a WHITE section below. Pillars become three columns with no card boxes: a thick 3px black top rule, title in Bricolage 700, text in Manrope.

### 3.3 Numbers (white)
- Poster heading in huge uppercase Bricolage: "THE RECEIPTS". Black.
- Below it, a horizontal scroll track pinned to the viewport (ScrollTrigger pin plus a horizontal `xPercent` tween, `scrub: 1`). Four big cards slide left as the user scrolls down:
  - "2" / "Companies founded"
  - "₹10Cr" / "GMV built at Exly"
  - "$10M+" / "Remittances driven at Aspora"
  - "200,000+" / "Applicants. We made the Shark Tank finals."
- Each card is 80vw on mobile and 42vw on desktop, 70vh tall, `border-radius: var(--r-card-lg)`, background alternating `--black` and `--orange`. The number sits top left in the big number style, the caption bottom left in Manrope 600. Behind the number, 3 to 4 small photos from `journey/` are scattered at slight rotations inside the card, like a collage (the Opraah counter cards).
- Numbers count up from 0 when the card enters (1.4s). Prefix and suffix symbols stay static, only the digits animate.

### 3.4 Photo ticker (black)
- Remove the current photo carousel section and replace it with a single row of 10 to 14 photos from `journey/`, 180px tall, natural width, `border-radius: 12px`, 12px gap, looping left over 50s. Full colour, no grayscale, no mask fade. Pause on hover.
- Directly under it, a text ticker in Bricolage 700 at 2.2rem, white, looping right to left over 30s. Text: `Taking 2 new engagements this quarter  ✦  WhatsApp me to talk  ✦  ` repeated. The whole ticker is a link to `https://wa.me/919591111111`. The ✦ glyph is `--orange`.

### 3.5 Journey (white)
- Keep the six venture cards and their content.
- Card: white, `1px solid var(--ink-12)`, `border-radius: var(--r-card-lg)`, no shadow.
- **Each venture gets its own brand colour**, used as the card's hover fill, and as the hero colour of its subpage (section 4). Get each colour by sampling the dominant non-white, non-black colour of each logo file in `logos/` (Python with PIL, or reading the image in a canvas). If sampling fails, use these defaults: Aural `#0E1A3A`, GrantSetu `#0A3180`, Aspora `#4B22C9`, Exly `#3A2F9E`, GAPS `#B3261E`, The Shakti Collective `#8A3B1C`. Store them as `--v-aural`, `--v-grantsetu` and so on in shared.css.
- Hover: the card background floods with that venture's colour from the bottom (a `::before` with `transform: scaleY(0 → 1)`, `transform-origin: bottom`, 0.5s `--ease`). All text turns white. The logo tile stays white so the logo keeps its colour. "Read story" becomes a white pill.
- Logo tiles 64px, white, `border-radius: 14px`, full colour logos. Never apply grayscale to any logo.

### 3.6 Services (black)
- Poster heading in huge uppercase Bricolage, white: "WHAT I BUILD". Keep the existing h2 copy as a smaller line underneath it.
- Rebuild the nine services as a **3 by 3 grid of equal cards**. Every card identical in size. No double width card, no orphan.
- Card: `background: #111`, `border-radius: var(--r-card)`, padding 36px, no border.
- Service title: Bricolage 700 in `--orange`. Description: Manrope, `--paper-60`. Chips: pills with a `1px solid var(--paper-12)` border.
- Remove the `01 02 03` numbers on services. They are not a sequence.
- Hover: the card background flips to `--orange`, the title turns black, the description turns `rgba(6,6,6,.75)`, the chips turn black. 0.35s `--ease`.

### 3.7 "What I don't do" (NEW section, bone background)
Add this section between Services and Work. It is the Opraah "Things we're not so great at" device, used as a client filter.
- Background `--bone`, text `--black`.
- Small label in Manrope 600: "Things I'm not great at".
- A list of lines in Bricolage 700 at clamp(1.8rem, 3.4vw, 3rem), tracking -0.03em, alternating full opacity and 35% opacity lines:
  - Retainers with no targets
  - Decks without execution
  - Vanity metrics
  - Saying yes to every brief
  - Disappearing after the kickoff call
  - Growth hacks that die in a month
  - Sitting still in meetings
- As the section scrolls through, each line slides in from 80px to the left, staggered (ScrollTrigger, scrub). Nothing else in this section animates.

### 3.8 Work (black)
- Poster heading "THE WORK" in huge uppercase white Bricolage. It sits sticky at the top of the section (`position: sticky; top: 90px`) while the case studies scroll over it.
- The three case studies become **stacked sticky cards**: each card is `position: sticky; top: 140px`, full container width, `border-radius: var(--r-card-lg)`, background `#111`, padding 56px. As you scroll, each next card slides up and stacks over the previous one. The previous card scales down to 0.94 and dims to 50% opacity (ScrollTrigger scrub).
- Inside each card: category label in orange, title in Bricolage 700 white, description in `--paper-60`, the two stat numbers huge on the right in Bricolage 800.
- Remove the watermark index numbers.

### 3.9 Process (white)
- Keep the four steps. They are a real sequence, so keep the numbers.
- Layout: a horizontal row of four columns, each with a thick 3px black top rule. The number in Bricolage 800 at 4rem in `--orange`, the title in Bricolage 700, the text in Manrope.
- As the section scrolls in, the top rule draws left to right across all four columns in sequence (scaleX 0 → 1, scrub).

### 3.10 CTA (ORANGE, full bleed)
- Background `--orange`, text black. The second orange moment on the page.
- Keep the existing h2 and sub copy. h2 in the hero size, black.
- Replace the single mailto button with a **qualifying enquiry block** (the Opraah form pattern) that works without a backend:
  - Two pill toggles at the top: "I'm a founder" / "I'm an SME owner".
  - Fields: Name, Company, "What do you need?" (select: GTM strategy and launch / Revenue operations / Automations (email and WhatsApp) / Website / Agentic AI training / Something else), "Budget range" (select: Under ₹1L / ₹1L to ₹3L / ₹3L to ₹10L / ₹10L+ / Let's discuss), and a short textarea.
  - Inputs: white background, black text, `border-radius: 14px`, no border, 18px padding.
  - Two submit buttons side by side: "Send on WhatsApp" (black pill) builds a prefilled message from the fields and opens `https://wa.me/919591111111?text=...` (URL encoded). "Send by email" (white pill) opens `mailto:shubh.ve@gmail.com` with the subject and body prefilled from the fields.
- Below the form, the email, LinkedIn 13k+ and WhatsApp links in black Manrope 600.

### 3.11 Footer (black)
- Keep the footer markup and links exactly. Restyle: black background, white text at 60%, logo on the left. "13k+" stays orange.

---

## 4. Subpages

Apply this to aural.html, grantsetu.html, gaps.html, exly.html, aspora.html and shakti.html. Keep all copy.

- **Hero:** a full bleed panel in that venture's brand colour (`--v-*` from 3.5), white text. The venture name in the hero h1 style. The role badge becomes a white pill with the venture colour as text. The big number sits on the right in Bricolage 800 white. The logo in a 88px white tile top left.
- **Stat bar:** four cells separated by `1px solid rgba(255,255,255,.2)` rules, still on the venture colour, numbers in Bricolage 800.
- **Story section (white):** the pull quote becomes a large Bricolage 600 statement at 2rem with a 4px left rule in the venture colour. Chips become `--orange-wash` pills.
- **Impact section (black):** cards styled like the Services cards on the homepage, with the same orange flip on hover.
- **Learnings section (bone):** style it like the "What I don't do" list. Each learning's h4 is a big Bricolage 700 line, the paragraph under it in Manrope. No card boxes. Remove the 01 02 03 numbers, except "How It Works" on grantsetu.html, which is a real sequence, so keep those as orange numbers.
- **Image galleries (aural.html, gaps.html):** remove the glowing animated borders completely. Masonry via CSS columns (2 on desktop, 1 on mobile), `border-radius: var(--r-card)`, no border, no shadow. On scroll, each image rises 40px and fades in once.
- **CTA:** the same orange full bleed treatment as the homepage CTA, including the qualifying form.
- **Nav and footer:** identical to the homepage.

---

## 5. Components

**Nav**
- Solid white bar, `1px solid var(--ink-12)` bottom border once scrolled past 60px. No blur, no transparency.
- Logo image on the left at 40px height desktop, 30px mobile, in full colour.
- Links in Manrope 600, black at 60%, black on hover.
- "Let's Talk" becomes a black pill that turns orange on hover.
- Keep the mobile burger and the close button. The mobile overlay becomes a full screen black panel, links in Bricolage 700 at 2.4rem white, staggered in on open.

**Buttons (the Opraah pill with icon swap)**
- `border-radius: var(--r-pill)`, padding 16px 28px, Bricolage 600.
- Structure: label text, then a 34px circular icon slot containing an arrow SVG. Remove every "→" and "←" character from button labels. The arrow lives in the icon slot only.
- On hover: the background fills from left to right (a `::before` with `scaleX 0 → 1`), and the arrow slides out to the right while a second arrow slides in from the left (overflow hidden, 0.35s `--ease`).
- Primary: orange fill, white text. Hover fill `--orange-deep` plus `box-shadow: 0 10px 40px rgba(255,90,31,.35)`. This is the only shadow on the site.
- On orange sections the primary is black. On black sections the secondary is a white outline.

**Section transitions**
- Where a white section meets a black one, and white meets orange, do NOT use gradient bands. Use a clip path reveal instead: the incoming section enters with `clip-path: inset(8% 4% 0 4% round 32px)` animating to `inset(0 0 0 0 round 0)` as it scrolls into view (ScrollTrigger scrub). This gives the Opraah "transition frame" feel without a gradient.

---

## 6. Motion system

- Initialise Lenis for smooth scroll (`lerp: 0.09`) and connect it to ScrollTrigger (`lenis.on('scroll', ScrollTrigger.update)` and `gsap.ticker.add`).
- One easing everywhere: `--ease` in CSS, `"expo.out"` or `"power3.out"` in GSAP.
- Durations: 0.35s for hovers, 0.7s for reveals, 1.1s for the hero load.
- Generic reveal for headings and paragraphs outside the pinned sections: opacity 0 → 1, y 40 → 0, once, triggered at 85% of the viewport. No blur, no scale, no rotation.
- **Delete** from portfolio.js and the CSS: the custom cursor (`#cur`, `#cur-r` and their markup on every page), the 3D card tilt, the magnetic button, the hero parallax, the left section dot rail, the scroll progress bar, every glow animation, and the old IntersectionObserver reveal system. Remove the matching `rv`, `d1`, `d2` classes from the HTML only where they conflict with the new GSAP reveals.
- Keep: the mobile menu logic, the nav scroll state and the count up.
- `prefers-reduced-motion: reduce`: skip Lenis, skip every pin and scrub, show all story lines and all cards statically, stop the tickers and the photo wall.

---

## 7. Mobile (below 768px)

- **No pinning on mobile.** The About story (3.2) becomes a normal stacked list: each line followed by its photo, revealing on scroll. The Numbers track (3.3) becomes a native horizontal swipe with `scroll-snap-type: x mandatory`, cards at 82vw. The Work cards (3.8) stack normally with no sticky behaviour.
- The hero photo wall drops to one column behind the headline at `opacity: .25`.
- Poster headings minimum 3rem. Hero h1 minimum 3rem.
- Services grid becomes one column. Journey grid becomes one column.
- Section vertical padding at least 72px.
- All hover effects are disabled. Journey cards show their "Read story" pill by default.
- Test at 375px wide. No horizontal page scroll anywhere except the intended tracks.

---

## 8. Do not

- Do not change any copy except where this brief gives new copy (3.2 story lines, 3.3 captions, 3.4 ticker, 3.6 and 3.8 poster headings, 3.7 list, 3.10 form).
- Do not add stock images, icons packs, emojis, gradients, glass effects or glows.
- Do not add a video hero.
- Do not touch sitemap.xml, robots.txt, llms.txt, CNAME, or any meta, OG or schema tag.
- Do not use em dashes or en dashes in any new copy.

---

## 9. When done

1. Open index.html via a local server (`python3 -m http.server 8000`), not `file://`, because GSAP and the fonts behave differently on `file://`.
2. Check 1440px and 375px widths. Scroll the whole homepage and one subpage top to bottom.
3. Report back:
   - every file changed
   - the venture colours you sampled from the logos
   - the photos you used in the hero wall, the About stack and the Number cards
   - anything in this brief you could not do, and why
