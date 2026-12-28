// Global motion for thelemondrop.agency. Runs once on the client, before the first page initializes.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ease, onPage, onScroll, playIntro, prefersReducedMotion, setLoaderExit, setLoaderFormat, setTransition } from '@/engine';
import { startIdle } from './idle';
import { startKit } from './kit';
import { createRing } from './ring';

gsap.registerPlugin(ScrollTrigger, SplitText);

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function setupMotion() {
  startIdle();
  startKit();
  loader();
  transition();
  hero();
  caseIntro();
  reel();
  tone();
  headerAway();
  titles();
  statementDrop();
  thread();
  interludes();
  bigTitle();
  services();
  footerField();
}

// Loader: the mark is cut out of the ink (the page shows through), the drop rolls in, then both fill
// with paper as fonts and assets load. The counter
// hook receives the real progress, so it also drives the assembly. Exit: the assembled mark flies to
// the header logo and becomes it, while the ink ground clears to show the page underneath.
// The assembly, p from 0 to 100. Both letters are solid paper from the start. They begin off screen
// on opposite sides and travel in to meet: the L slides in from the left edge on one axis, the D rolls
// in from the right edge (turning as a wheel of its own radius would), and they lock in the middle.
function assemble(p: number) {
  const root = document.getElementById('loader');
  const box = root?.querySelector<HTMLElement>('.loader__mark');
  if (!root || !box) return;
  const r = box.getBoundingClientRect();
  const s = r.width / 522; // screen px per mark unit
  const k = 1 - smooth(0, 70, p); // 1 = off screen, 0 = locked
  const lx = -((r.left + 229 * s) / s + 40) * k;
  const dx = ((innerWidth - r.left) / s - 247 + 40) * k;
  root.querySelector('[data-part="block"]')?.setAttribute('transform', `translate(${lx.toFixed(1)} 0)`);
  root.querySelector('[data-part="drop"]')?.setAttribute('transform', `translate(${dx.toFixed(1)} 0) rotate(${(dx * 0.304).toFixed(1)} 360 188.5)`);
  root.classList.add('is-placed');
}

function loader() {
  setLoaderFormat((p) => {
    assemble(p);
    return String(Math.round(p)).padStart(3, '0');
  });
  setLoaderExit((root, late) => {
    const mark = root.querySelector<HTMLElement>('.loader__mark')!;
    const target = document.querySelector<SVGElement>('[data-header] .header__mark');
    const tl = gsap.timeline();
    if (late) return tl.to(root, { autoAlpha: 0, duration: 0.35, ease: ease.soft }).call(playIntro, [], 0.1);
    tl.to(root.querySelectorAll('[data-loader-out]'), { yPercent: 110, duration: 0.45, ease: ease.inOut, stagger: 0.04 });
    tl.to(root.querySelector('[data-loader-bar]'), { scaleX: 0, transformOrigin: 'right center', duration: 0.45, ease: ease.inOut }, 0);
    if (target && target.getBoundingClientRect().width > 0) {
      const from = mark.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      const colour = getComputedStyle(target).color; // the logo follows the page tone
      gsap.set(target, { autoAlpha: 0 }); // the real logo waits for the flying one
      tl.to(mark, {
        x: to.left - from.left,
        y: to.top - from.top,
        scale: to.width / from.width,
        transformOrigin: '0 0',
        duration: 1.05,
        ease: 'power3.inOut', // a gentler curve than expo: the flight into the logo is seen, not snapped
      }, 0.05);
      tl.to(root.querySelector('.loader__sheet'), { opacity: 0, duration: 0.55, ease: ease.soft }, 0.05); // the ink lifts off the page as the mark leaves
      tl.call(playIntro, [], 0.4); // the page is uncovered from here: let the headline rise as it appears
      tl.to(root.querySelector('.loader__svg'), { color: colour, duration: 0.5, ease: ease.soft }, 0.3);
      tl.set(target, { clearProps: 'opacity,visibility' });
      tl.set(root, { autoAlpha: 0 });
    } else {
      tl.to(mark, { yPercent: -30, autoAlpha: 0, duration: 0.5, ease: ease.inOut }, 0.05);
      tl.to(root, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.6, ease: ease.inOut }, 0.15);
    }
    return tl;
  });
}

// Home hero: footage under the headline. It fades up with the page intro (so the loader hands over
// to flat ink first), plays only while the hero is on screen, and can be paused. Scrolling away
// drifts the footage and closes an ink veil over it, so the hero runs into the section below.
// Case study cover recordings: play once as the page is uncovered, hold on the last frame (the
// site's hero), replay after the cover has fully left the screen and comes back.
function caseIntro() {
  onPage(({ intro, instant }) => {
    const video = document.querySelector<HTMLVideoElement>('[data-case-intro]');
    if (!video) return;
    const toEnd = () => { if (video.duration) video.currentTime = video.duration; };
    if (prefersReducedMotion()) {
      if (video.readyState >= 1) toEnd(); else video.addEventListener('loadedmetadata', toEnd, { once: true });
      return;
    }
    const play = () => { video.currentTime = 0; video.play().catch(() => {}); };
    if (instant) play(); else intro.call(play, [], 0.3);
    let gone = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { gone = true; video.pause(); }
      else if (gone) { gone = false; play(); }
    });
    io.observe(video);
    return () => { io.disconnect(); video.pause(); };
  });
}

// Selected work reel (home): the stage sticks while the reel scrolls past it (CSS). Each next slide
// wipes up over the one before, its image settling from a zoom while the previous image dims and
// drifts up; the wipes follow the scroll. Titles are not scrubbed: each plays through on its own
// clock when its project takes over, and leaves the way the scroll is going.
function reel() {
  onPage(() => {
    const root = document.querySelector<HTMLElement>('[data-reel]');
    if (!root || !document.documentElement.classList.contains('motion')) return;
    const slides = [...root.querySelectorAll<HTMLElement>('[data-reel-slide]')];
    const n = slides.length;
    if (!n) return;
    const media = slides.map((s) => s.querySelector<HTMLElement>('[data-reel-media] > *'));
    const titles = slides.map((s) => s.querySelector<HTMLElement>('[data-reel-title]'));
    const fill = root.querySelector<HTMLElement>('[data-reel-fill]');

    // The ring takes over when it can (WebGL2, motion allowed); the slides below are the fallback.
    const ringOff = workRing(root, slides, titles);
    if (ringOff) return ringOff;

    slides.forEach((s, i) => gsap.set(s, { zIndex: i + 1, clipPath: i ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 0% 0%)' }));
    gsap.set(titles, { yPercent: 140 }); // far enough below the mask that accents stay hidden too

    let shown = -1;
    const show = (b: number) => {
      if (b === shown) return;
      const down = b > shown;
      if (shown >= 0 && titles[shown]) gsap.to(titles[shown], { yPercent: down ? -140 : 140, duration: 0.5, ease: 'power2.in', overwrite: true });
      if (b >= 0 && titles[b]) gsap.fromTo(titles[b], { yPercent: down ? 140 : -140 }, { yPercent: 0, duration: 1.05, delay: shown >= 0 ? 0.12 : 0, ease: ease.out, overwrite: true });
      shown = b;
    };

    // The first project arrives with the reel: its image settles as the stage comes up to the top.
    gsap.fromTo(media[0], { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top bottom', end: 'top top', scrub: true } });

    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    for (let i = 1; i < n; i++) {
      const t = i - 1 + 0.12;
      tl.fromTo(slides[i], { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'power2.inOut' }, t)
        .fromTo(media[i], { scale: 1.28, yPercent: 10 }, { scale: 1, yPercent: 0, duration: 0.85, ease: 'power2.out' }, t)
        .to(media[i - 1], { yPercent: -14, opacity: 0.4, duration: 0.8, ease: 'power1.in' }, t);
    }
    if (fill) tl.fromTo(fill, { scaleX: 1 / n }, { scaleX: 1, duration: Math.max(n - 1, 0.001) }, 0);
    tl.set({}, {}, Math.max(n - 1, 0.001));

    ScrollTrigger.create({
      trigger: root,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.3,
      animation: tl,
      invalidateOnRefresh: true,
      onUpdate: (self) => { if (shown >= 0) show(Math.min(n - 1, Math.max(0, Math.floor(self.progress * (n - 1) + 0.4)))); },
    });
    // The first title rises once the reel is well on screen, and resets once it has left below.
    ScrollTrigger.create({
      trigger: root,
      start: 'top 45%',
      onEnter: () => show(0),
      onLeaveBack: () => { show(-1); },
    });
  });
}

// The work ring (ring.ts) on the reel's stage: the page scroll turns it, a drag spins it, hovering
// lights a card in its project's colour. The overlay names the project at the front (or under the
// pointer); its title changes on its own clock, never scrubbed. Returns a cleanup, or null when the
// ring cannot run so the reel's slides play instead.
function workRing(root: HTMLElement, slides: HTMLElement[], titles: (HTMLElement | null)[]) {
  if (prefersReducedMotion()) return null;
  const layer = root.querySelector<HTMLElement>('[data-ring]');
  const canvas = root.querySelector<HTMLCanvasElement>('[data-ring-canvas]');
  if (!layer || !canvas) return null;
  const hex = (h: string): [number, number, number] => {
    const n = parseInt((h || '#ffd829').replace('#', ''), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };
  const projects = slides.map((s, i) => ({
    title: titles[i]?.textContent ?? '',
    color: hex(s.dataset.color ?? ''),
    focus: (parseFloat(s.dataset.focus ?? '50') || 50) / 100,
    source: s.querySelector<HTMLImageElement | SVGSVGElement>('[data-reel-media] img, [data-reel-media] svg'),
  }));
  layer.hidden = false;
  const ring = createRing(canvas, projects);
  if (!ring) { layer.hidden = true; return null; }
  root.classList.add('reel--ring');

  const n = slides.length;
  const total = String(n).padStart(2, '0');
  const index = layer.querySelector<HTMLElement>('[data-ring-index]');
  const link = layer.querySelector<HTMLAnchorElement>('[data-ring-link]');
  const title = layer.querySelector<HTMLElement>('[data-ring-title]');
  const meta = layer.querySelector<HTMLElement>('[data-ring-meta]');
  const now = layer.querySelector<HTMLElement>('[data-ring-now]');
  const ticks = [...layer.querySelectorAll<HTMLElement>('[data-ring-tick]')];
  const open = (i: number) => slides[i]?.querySelector<HTMLAnchorElement>('a')?.click(); // the Link: page transition

  let shown = -1;
  let swap: gsap.core.Timeline | null = null;
  const show = (i: number) => {
    if (i === shown) return;
    const first = shown < 0;
    shown = i;
    const slide = slides[i];
    const set = () => {
      if (title) title.textContent = projects[i].title;
      if (meta) meta.textContent = slide.querySelector('[data-reel-meta]')?.textContent ?? '';
      if (link) link.href = slide.querySelector('a')?.getAttribute('href') ?? '#';
    };
    if (index) index.textContent = `(${String(i + 1).padStart(2, '0')}/${total})`;
    if (now) now.textContent = String(i + 1).padStart(2, '0');
    ticks.forEach((t, k) => t.classList.toggle('is-on', k === i));
    if (first || !title) { set(); return; }
    swap?.kill(); // a quick spin past several projects: only the last one lands
    swap = gsap.timeline()
      .to(title, { yPercent: -140, duration: 0.26, ease: 'power2.in' }) // 140: accents (Ê) clear the mask too
      .call(set)
      .fromTo(title, { yPercent: 140 }, { yPercent: 0, duration: 0.85, ease: ease.out });
  };
  show(0);

  const onLink = (e: MouseEvent) => { if (shown >= 0) { e.preventDefault(); open(shown); } };
  link?.addEventListener('click', onLink);
  ring.onClick(open);

  const tick = (time: number) => {
    const r = root.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return; // off screen: draw nothing
    // From one screen before the stage locks (turning in) to the end of the reel.
    ring.setScroll(Math.max(-1, Math.min(n - 1, -r.top / innerHeight)));
    ring.frame(time);
    show(ring.active());
    canvas.style.cursor = ring.hovered() >= 0 ? 'pointer' : '';
  };
  gsap.ticker.add(tick);
  const ro = new ResizeObserver(() => ring.resize());
  ro.observe(canvas);

  return () => {
    gsap.ticker.remove(tick);
    ro.disconnect();
    link?.removeEventListener('click', onLink);
    swap?.kill();
    ring.destroy();
    root.classList.remove('reel--ring');
    layer.hidden = true;
  };
}

function hero() {
  onPage(({ intro, instant }) => {
    const root = document.querySelector<HTMLElement>('[data-hero]');
    const video = root?.querySelector<HTMLVideoElement>('[data-hero-video]');
    if (!root || !video) return;
    const media = root.querySelector<HTMLElement>('[data-hero-media]')!;
    const toggle = root.querySelector<HTMLButtonElement>('[data-hero-toggle]');
    const label = root.querySelector<HTMLElement>('[data-hero-toggle-label]');
    const reduced = prefersReducedMotion();
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    let wanted = !reduced && !saveData; // the visitor's choice; off by default when they asked for less
    let inView = true;
    let alive = true;
    let ready = false; // set once fonts are in, so the footage never competes with them
    const sync = () => {
      if (!alive) return;
      if (wanted && inView && ready) { video.muted = true; video.play().catch(() => {}); } else video.pause();
      toggle?.setAttribute('aria-pressed', String(!wanted));
      if (label) label.textContent = wanted ? 'Pause video' : 'Play video';
    };
    const onClick = () => { wanted = !wanted; sync(); };
    toggle?.addEventListener('click', onClick);
    sync();
    document.fonts.ready.then(() => { ready = true; sync(); });
    ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onToggle: (self) => { inView = self.isActive; sync(); } });

    if (!reduced) {
      const win = root.querySelector<SVGSVGElement>('[data-hero-window]');
      const loading = !document.getElementById('loader')?.hidden && !document.documentElement.classList.contains('seen');
      if (!instant && loading) {
        // First load: the footage plays behind the loader and shows through its cut-out mark.
        gsap.set(media, { scale: 1.08 });
        intro.add(gsap.to(media, { scale: 1, duration: 2.4, ease: ease.out }), 0);
      } else if (win && !instant) { root.dataset.introAt = 'window'; intro.add(windowOpen(win, media), 0); }
      else if (win) windowOpen(win, media); // phones skip the loader: the window opens on first paint
      else if (!instant) {
        gsap.set(media, { autoAlpha: 0, scale: 1.06 });
        intro.add(gsap.to(media, { autoAlpha: 1, scale: 1, duration: 2.2, ease: ease.out }), 0);
      }
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: true } })
        .to(video, { yPercent: 14 }, 0)
        .to(root.querySelector('[data-hero-veil]'), { opacity: 1 }, 0)
        .to(root.querySelector('[data-hero-body]'), { yPercent: 18, opacity: 0, duration: 0.7 }, 0);
    }
    return () => { alive = false; toggle?.removeEventListener('click', onClick); video.pause(); };
  });
}

// The window (hero signature). The mark is cut out of an ink sheet, as large as the screen allows, so
// the footage shows only through its two shapes; then they slide apart (the L left, the drop rolling
// right) while the mark grows, until the cut-outs leave the
// screen and the footage is open edge to edge. Returns the timeline for the page intro; the sheet
// is removed when it ends, so nothing is masked while you scroll.
function windowOpen(win: SVGSVGElement, media: HTMLElement, hold = 0.55) {
  const mark = win.querySelector<SVGGElement>('[data-window-mark]')!;
  const part = (n: string) => win.querySelector<SVGGElement>(`[data-window-part="${n}"]`)!;
  const s = Math.min((innerHeight * 0.64) / 377, (innerWidth * 0.84) / 522); // the whole mark fits, on any screen
  const x = (innerWidth - 522 * s) / 2;
  const y = (innerHeight - 377 * s) / 2;
  const far = innerWidth / s; // a screen's width, in mark units
  win.classList.add('is-on');
  gsap.set(mark, { attr: { transform: `translate(${x} ${y}) scale(${s})` } });
  gsap.set(media, { scale: 1.12 });
  const grow = { k: 1 };
  return gsap.timeline({ onComplete: () => { win.classList.remove('is-on'); } })
    .to({}, { duration: hold }) // hold: the footage, seen through the mark
    .to(grow, {
      k: 2.6, duration: 1.5, ease: ease.inOut,
      onUpdate: () => {
        const k = s * grow.k;
        gsap.set(mark, { attr: { transform: `translate(${(innerWidth - 522 * k) / 2} ${(innerHeight - 377 * k) / 2}) scale(${k})` } });
      },
    }, hold)
    .to(part('block'), { x: -far, duration: 1.5, ease: ease.inOut }, hold)
    .to(part('drop'), { x: far, rotation: (far / 188.5) * 57.3 * 0.25, svgOrigin: '360 188.5', duration: 1.5, ease: ease.inOut }, hold)
    // The ink lifts while the parts are still opening, so the screen never closes to black.
    .to(win, { opacity: 0, duration: 0.75, ease: ease.soft }, hold + 0.45)
    .to(media, { scale: 1, duration: 2.4, ease: ease.out }, hold);
}

// Page transition: a D rolls across the screen. Ink body, lemon bowl leading, the destination's
// name riding in the middle. It covers left to right, then keeps rolling off to the right.
function transition() {
  let label = '';
  document.addEventListener('ld:navigate', (e) => { label = (e as CustomEvent).detail?.label ?? ''; });
  setTransition({
    leave: (c) => {
      const panel = c.querySelector<HTMLElement>('.curtain__panel')!;
      const text = c.querySelector<HTMLElement>('[data-curtain-label]');
      if (text) text.textContent = label;
      return gsap.timeline()
        .set(c, { autoAlpha: 1 })
        .fromTo(panel, { x: -(innerWidth + innerHeight / 2) }, { x: 0, duration: 0.85, ease: ease.inOut })
        .fromTo(text, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: ease.out }, 0.45);
    },
    enter: (c) => {
      const panel = c.querySelector<HTMLElement>('.curtain__panel')!;
      const text = c.querySelector<HTMLElement>('[data-curtain-label]');
      return gsap.timeline()
        .to(text, { yPercent: -110, duration: 0.45, ease: ease.inOut })
        .to(panel, { x: innerWidth, duration: 0.85, ease: ease.inOut }, 0.15)
        .set(c, { autoAlpha: 0 });
    },
  });
}

// Header tone: follows the section under it. Sections paint their own colours, so content is
// always right; only the fixed header needs to know where it is.
function tone() {
  const html = document.documentElement;
  onPage(() => {
    const sections = [...document.querySelectorAll<HTMLElement>('[data-tone]')];
    html.dataset.tone = sections[0]?.dataset.tone ?? 'light';
    const sts = sections.map((s) => ScrollTrigger.create({
      trigger: s,
      start: 'top 36px',
      end: 'bottom 36px',
      onToggle: (self) => { if (self.isActive) html.dataset.tone = s.dataset.tone; },
    }));
    return () => sts.forEach((st) => st.kill());
  });
}

// The header steps aside while reading down and returns only after a deliberate scroll up. Away
// from the top it comes back on a solid band in the section's tone, so it never sits on type.
function headerAway() {
  let last = 0;
  let up = 0;
  const html = document.documentElement;
  onScroll(({ y }) => {
    const d = y - last;
    last = y;
    html.classList.toggle('header-solid', y > 80);
    if (html.classList.contains('menu-open')) return;
    if (y < 200) { up = 0; html.classList.remove('header-away'); return; }
    if (d > 0) { up = 0; html.classList.add('header-away'); }
    else if (d < 0 && (up -= d) > 80) html.classList.remove('header-away');
  });
  onPage(() => { up = 0; html.classList.remove('header-away', 'header-solid'); });
}

// Page titles: real text at first paint (it is the LCP and sits under the loader), then split into
// lines that slide up and lock as the page intro plays.
function titles() {
  onPage(({ intro, instant }) => {
    if (prefersReducedMotion() || instant) return;
    document.querySelectorAll<HTMLElement>('[data-title]').forEach((el) => {
      // data-title="wordmark" (the hero name): glyphs are already separate, including the mark shapes.
      if (el.dataset.title === 'wordmark') {
        const glyphs = el.querySelectorAll('.wm__g');
        gsap.set(glyphs, { yPercent: 115 });
        // After the loader it rises at once, with the mark landing in the logo; behind the hero window
        // (arriving from another page, phones) it waits for the window to open.
        const late = el.closest<HTMLElement>('[data-hero]')?.dataset.introAt === 'window';
        intro.add(gsap.to(glyphs, { yPercent: 0, duration: 1.3, stagger: 0.05, ease: ease.out }), late ? 1.25 : 0);
        return;
      }
      // data-title="chars" (the hero): letter by letter, slower, so it reads as the first moment.
      if (el.dataset.title === 'chars') {
        const split = SplitText.create(el, { type: 'lines,chars', mask: 'lines', linesClass: 'split-line' });
        gsap.set(split.chars, { yPercent: 115 });
        // In the hero it waits for the window to open, then rises as the cut-outs leave.
        intro.add(gsap.to(split.chars, { yPercent: 0, duration: 1.5, stagger: 0.055, ease: ease.out }), el.closest('[data-hero]') ? 1.25 : 0);
        return;
      }
      const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
      gsap.set(split.lines, { yPercent: 110 });
      intro.add(gsap.to(split.lines, { yPercent: 0, duration: 1.2, stagger: 0.08, ease: ease.out }), 0);
    });
  });
}

// Who we are: the D at the end of the paragraph. Once the paragraph has risen into view, the D
// grows out from its flat side, then fills with lemon from the bottom up.
function statementDrop() {
  onPage(() => {
    const end = document.querySelector<HTMLElement>('[data-statement-end]');
    const fill = end?.querySelector<HTMLElement>('[data-statement-fill]');
    if (!end || !fill || prefersReducedMotion() || document.querySelector('[data-thread]')) return; // on home the thread is this D
    const text = end.closest('p') ?? end;
    // Then it keeps a small life: every few seconds it tips forward on its flat edge, as if about to
    // roll off the line, and settles back; its lemon drains a little and fills again as it goes.
    const life = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 2.6, defaults: { ease: 'sine.inOut' } })
      .to(end, { rotation: 14, transformOrigin: '0% 100%', duration: 0.9 })
      .to(fill, { scaleY: 0.55, duration: 0.9 }, 0)
      .to(end, { rotation: 0, duration: 1.1, ease: 'back.out(2)' })
      .to(fill, { scaleY: 1, duration: 1.1 }, '<');
    gsap.timeline({ delay: 0.9, scrollTrigger: { trigger: text, start: 'top 85%', once: true }, onComplete: () => { life.play(); } })
      .fromTo(end, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.7, ease: ease.out })
      .fromTo(fill, { scaleY: 0 }, { scaleY: 1, duration: 0.9, ease: ease.inOut }, 0.35);
    // Only while the section is on screen.
    const vis = ScrollTrigger.create({ trigger: text, start: 'top bottom', end: 'bottom top', onToggle: (self) => { if (life.progress() || life.isActive() || self.isActive) life.paused(!self.isActive); } });
    return () => { life.kill(); vis.kill(); };
  });
}

// Interlude: the moment between the services and the work. It follows the scroll while it is on
// screen; under reduced motion it is static.
function interludes() {
  onPage(() => {
    if (prefersReducedMotion()) return;
    // The rule: the line draws from left to right and the drop rolls along it to the far end,
    // a whole number of turns so it arrives upright.
    const rule = document.querySelector<HTMLElement>('[data-rule]');
    const line = rule?.querySelector<HTMLElement>('[data-rule-line]');
    const drop = rule?.querySelector<HTMLElement>('[data-rule-drop]');
    const lane = rule?.querySelector<HTMLElement>('[data-rule-track]');
    if (rule && line && drop && lane) {
      const travel = () => lane.clientWidth - drop.offsetWidth - drop.offsetLeft * 2;
      const turns = () => Math.max(1, Math.round(travel() / (Math.PI * drop.offsetHeight)));
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: rule, start: 'top 92%', end: 'top 30%', scrub: 0.5, invalidateOnRefresh: true } })
        .fromTo(line, { scaleX: 0 }, { scaleX: 1 }, 0)
        .fromTo(drop, { x: 0, rotation: 0 }, { x: travel, rotation: () => turns() * 360 }, 0);
    }
  });
}

// "What we make": the three words of the title drift sideways at different speeds for as long as
// the title is on screen, so the composition keeps re-forming as you scroll. The outlined word
// travels furthest, crossing the other two.
function bigTitle() {
  onPage(() => {
    const el = document.querySelector<HTMLElement>('[data-wwm]');
    if (!el || prefersReducedMotion()) return;
    const word = (n: string) => el.querySelector<HTMLElement>(`[data-wwm-word="${n}"]`);
    const vw = (f: number) => () => innerWidth * f;
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } })
      .fromTo(word('what'), { x: vw(0.16) }, { x: vw(-0.36) }, 0)
      .fromTo(word('we'), { x: vw(0.035) }, { x: vw(-0.07) }, 0)
      .fromTo(word('make'), { x: vw(0.04) }, { x: vw(-0.1) }, 0);
  });
}

// Service rows: the drop marks your place. It rolls down the list to the row at the middle of the
// screen as you scroll, and that row comes forward. Scroll is the only input: a pointer passing
// over the list while you scroll changes nothing. One driver: a target position, an eased
// position, and the roll derived from the distance travelled.
function services() {
  onPage(() => {
    const wrap = document.querySelector<HTMLElement>('[data-caps]');
    const drop = wrap?.querySelector<HTMLElement>('[data-caps-drop]');
    if (!wrap || !drop || prefersReducedMotion()) return;
    const rows = [...wrap.querySelectorAll<HTMLElement>('.cap')];
    if (!rows.length) return;
    wrap.classList.add('is-driven');
    let top = 0;
    let centres: number[] = [];
    const measure = () => {
      top = wrap.getBoundingClientRect().top + scrollY;
      centres = rows.map((r) => { const b = r.getBoundingClientRect(); return b.top + scrollY - top + b.height / 2; });
    };
    measure();
    let active = -1;
    let y = centres[0];
    let visible = false;
    const setY = gsap.quickSetter(drop, 'y', 'px');
    const setR = gsap.quickSetter(drop, 'rotation', 'deg');
    gsap.set(drop, { yPercent: -50 });
    // Position as a row count (2.5 = halfway between the third and fourth rows).
    const turns = (at: number) => {
      for (let i = 0; i < centres.length - 1; i++) {
        if (at <= centres[i + 1]) return i + (at - centres[i]) / (centres[i + 1] - centres[i]);
      }
      return centres.length - 1;
    };
    const nearest = (line: number) => centres.reduce((best, c, i) => (Math.abs(c - line) < Math.abs(centres[best] - line) ? i : best), 0);
    const draw = (instant = false) => {
      const target = nearest(scrollY + innerHeight * 0.5 - top);
      const to = centres[target];
      y = instant ? to : y + (to - y) * (1 - Math.pow(0.88, gsap.ticker.deltaRatio()));
      setY(y);
      setR(turns(y) * 360); // one full turn per row, so it always comes to rest upright
      if (target !== active) { active = target; rows.forEach((r, i) => r.classList.toggle('is-on', i === active)); }
    };
    draw(true);
    const tick = () => { if (visible) draw(); };
    gsap.ticker.add(tick);
    const st = ScrollTrigger.create({ trigger: wrap, start: 'top bottom', end: 'bottom top', onRefresh: () => { measure(); draw(true); }, onToggle: (self) => { visible = self.isActive; } });
    return () => { gsap.ticker.remove(tick); st.kill(); wrap.classList.remove('is-driven'); rows.forEach((r) => r.classList.remove('is-on')); };
  });
}

// The footer field: the L and the D drawn in dots, one on each side, reaching for each other as the
// footer is revealed (the gap closes with the page lifting off). The dots shimmer at rest, scatter
// away from the pointer and glow lemon near it. One canvas on the shared clock, drawn only while the
// footer is on screen; a single still frame under reduced motion.
function footerField() {
  const L = new Path2D('M0 0H148V250H229V377H0Z');
  const D = new Path2D('M0 0H86A188.5 188.5 0 0 1 86 377H0Z');
  onPage(() => {
    const field = document.querySelector<HTMLElement>('[data-field]');
    const canvas = field?.querySelector<HTMLCanvasElement>('[data-field-canvas]');
    const main = document.getElementById('main');
    const ctx = canvas?.getContext('2d');
    if (!field || !canvas || !ctx || !main) return;
    const reduced = prefersReducedMotion();
    const probe = document.createElement('canvas').getContext('2d')!;
    type Dot = { part: 0 | 1; hx: number; hy: number; ph: number; dx: number; dy: number; g: number };
    let dots: Dot[] = [];
    let W = 0, H = 0, s = 1, step = 7, dpr = 1;
    const ptr = { x: -1e4, y: -1e4 };
    let time = 0;
    const layout = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      s = Math.min((H * 0.84) / 377, (W * 0.3) / 274.5);
      step = W < 640 ? 5 : 7;
      dots = [];
      ([[L, 229], [D, 274.5]] as [Path2D, number][]).forEach(([path, w], part) => {
        for (let y = step / 2; y < 377 * s; y += step) {
          for (let x = step / 2; x < w * s; x += step) {
            if (probe.isPointInPath(path, x / s, y / s)) dots.push({ part: part as 0 | 1, hx: x, hy: y, ph: Math.random() * 6.28, dx: 0, dy: 0, g: 0 });
          }
        }
      });
    };
    // 0 = the footer is just starting to show, 1 = fully revealed.
    const reveal = () => {
      const fh = (field.closest('footer') as HTMLElement).offsetHeight;
      return Math.min(1, Math.max(0, (innerHeight - main.getBoundingClientRect().bottom) / fh));
    };
    const draw = (still = false) => {
      const r = reduced ? 1 : reveal();
      const ease = 1 - Math.pow(1 - r, 3);
      const margin = W * 0.05;
      const off = (1 - ease) * W * 0.16; // further apart until revealed
      const top = (H - 377 * s) / 2;
      const ox = [margin - off, W - margin - 274.5 * s + off];
      const k = still ? 1 : 1 - Math.pow(0.86, gsap.ticker.deltaRatio());
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const base = 'rgba(239,239,236,0.58)';
      ctx.fillStyle = base;
      const hot: Dot[] = [];
      for (const d of dots) {
        const x0 = ox[d.part] + d.hx, y0 = top + d.hy;
        let tx = 0, ty = 0, tg = 0;
        if (!reduced) {
          const vx = x0 - ptr.x, vy = y0 - ptr.y, dist = Math.hypot(vx, vy), R = 110;
          if (dist < R) { const f = (1 - dist / R); tx = (vx / (dist || 1)) * f * 26; ty = (vy / (dist || 1)) * f * 26; tg = f; }
        }
        d.dx += (tx - d.dx) * k; d.dy += (ty - d.dy) * k; d.g += (tg - d.g) * k;
        const rad = reduced ? 1.7 : 1.5 + 0.55 * Math.sin(time * 1.6 + d.ph);
        if (d.g > 0.04) { hot.push(d); continue; }
        ctx.fillRect(x0 + d.dx - rad / 2, y0 + d.dy - rad / 2, rad, rad);
      }
      for (const d of hot) {
        const x0 = ox[d.part] + d.hx + d.dx, y0 = top + d.hy + d.dy;
        const rad = 1.4 + d.g * 1.6;
        ctx.fillStyle = `rgba(255,216,41,${(0.45 + d.g * 0.55).toFixed(3)})`;
        ctx.fillRect(x0 - rad / 2, y0 - rad / 2, rad, rad);
      }
    };
    layout();
    const onResize = () => { layout(); draw(true); };
    addEventListener('resize', onResize);
    if (reduced) { draw(true); return () => removeEventListener('resize', onResize); }
    const move = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; };
    const out = () => { ptr.x = -1e4; ptr.y = -1e4; };
    field.addEventListener('pointermove', move, { passive: true });
    field.addEventListener('pointerleave', out);
    const tick = (t: number) => {
      if (main.getBoundingClientRect().bottom > innerHeight + 2) return; // footer not showing yet
      time = t; draw();
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      removeEventListener('resize', onResize);
      field.removeEventListener('pointermove', move);
      field.removeEventListener('pointerleave', out);
    };
  });
}

// The drop (home): the D of LEMONDROP falls into the who-we-are paragraph and becomes its full stop.
// It goes once the who-we-are section is about a third of the way into the screen, and comes back to
// the name when you scroll back above that. Until the full stop is on screen it waits at the bottom edge. Each move is a timed fall pinned to the page (gravity down, a soft lift up),
// so it always travels between the two slots as they scroll, never drifting the wrong way. At either
// end it sits exactly on its slot; at the full stop it tips forward now and then.
function thread() {
  onPage(() => {
    const el = document.querySelector<HTMLElement>('[data-thread]');
    const heroD = document.querySelector<SVGElement>('.hero__title .wm__g--d .wm__shape');
    // The full stop lives inside a paragraph that SplitText re-splits (after fonts load, on resize),
    // which replaces its nodes. So it is looked up fresh every frame, never held.
    const stopEl = () => document.querySelector<HTMLElement>('[data-statement-end]');
    const section = stopEl()?.closest('section');
    if (!el || !heroD || !section || prefersReducedMotion()) return;
    const html = document.documentElement;
    const parent = (el.offsetParent as HTMLElement) ?? document.body;
    type Spot = { cx: number; cy: number; h: number; rot: number; lemon: number };
    const at = (r: DOMRect, lemon: number): Spot => ({ cx: r.left + r.width / 2, cy: r.top + r.height / 2, h: r.height, rot: 0, lemon });
    const spot = (down: boolean, t: number): Spot | null => {
      if (!down) return at(heroD.getBoundingClientRect(), 0);
      const r = stopEl()?.getBoundingClientRect();
      if (!r || r.width < 1) return null; // mid re-split: hold where it is for this frame
      const s = at(r, 1);
      // Until the full stop has scrolled onto the screen, the drop waits just inside the bottom edge,
      // right above where it will come up, then rides it into place. So the fall is always seen.
      s.cy = Math.min(s.cy, innerHeight - s.h * 0.7 - 18);
      const ph = (t % 4.5) / 4.5;
      s.rot = ph < 0.25 ? Math.sin((ph / 0.25) * Math.PI) * 14 : 0;
      return s;
    };
    const paper = [239, 239, 236], lemon = [255, 216, 41];
    const mix = (a: number, b: number, k: number) => a + (b - a) * k;
    const fall = gsap.parseEase('power2.in');
    const lift = gsap.parseEase('power2.inOut');
    const side = gsap.parseEase('power1.inOut');
    let down: boolean | null = null;
    let from = { cx: 0, cyPage: 0, h: 0, rot: 0, lemon: 0 };
    let now: Spot = { cx: 0, cy: 0, h: 0, rot: 0, lemon: 0 };
    const travel = { b: 1 };
    const render = (t: number) => {
      // Go when the end of the paragraph (the landing spot) is on screen, so the whole fall is seen.
      const sr = stopEl()?.getBoundingClientRect();
      if (!sr || sr.width < 1) return; // mid re-split: skip this frame
      // Go once the who-we-are section is about a third of the way into the screen (the hero still
      // clearly visible above it); come back when you scroll above that.
      const want = section.getBoundingClientRect().top < innerHeight * 0.68;
      if (want !== down) {
        if (down !== null) {
          from = { cx: now.cx, cyPage: now.cy + scrollY, h: now.h, rot: now.rot, lemon: now.lemon };
          gsap.fromTo(travel, { b: 0 }, { b: 1, duration: want ? 0.95 : 0.85, ease: 'none', overwrite: true });
        }
        down = want;
      }
      const to = spot(down, t);
      if (!to) return;
      const b = travel.b;
      if (b >= 1) now = to;
      else {
        const ey = down ? fall(b) : lift(b), ex = side(b);
        now = { cx: mix(from.cx, to.cx, ex), cy: mix(from.cyPage - scrollY, to.cy, ey), h: mix(from.h, to.h, ex), rot: mix(from.rot, to.rot, ex), lemon: mix(from.lemon, to.lemon, ex) };
      }
      // While it rests in the name, the name's own D shows (it rises with the other letters); the
      // travelling D only shows while it is away from the name or on its way.
      html.classList.toggle('thread-away', !!down || travel.b < 1);
      const sc = now.h / 100;
      // Placed in page coordinates (relative to its container), so between frames it scrolls with the
      // content like any other element and can never trail behind a fast scroll.
      const pr = parent.getBoundingClientRect();
      gsap.set(el, { x: now.cx - pr.left - 36.4, y: now.cy - pr.top - 50, scale: sc, rotation: now.rot, transformOrigin: '50% 50%' });
      const c = paper.map((v, i) => Math.round(mix(v, lemon[i], now.lemon)));
      el.style.backgroundColor = `rgb(${c.join(' ')})`;
      el.style.boxShadow = `inset 0 0 0 ${(1.5 / Math.max(sc, 0.2)).toFixed(2)}px rgb(17 17 16 / ${(0.85 * now.lemon).toFixed(2)})`;
    };
    // In charge from the first frame: scrolling right after the loader must still play the fall (it used
    // to take over 1.7 s late, so an early scroll skipped it and briefly showed two Ds).
    const near = () => section.getBoundingClientRect().bottom > -innerHeight * 0.2;
    const tick = (t: number) => { if (near()) render(t); };
    html.classList.add('thread-on');
    render(gsap.ticker.time);
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); html.classList.remove('thread-on', 'thread-away'); };
  });
}
