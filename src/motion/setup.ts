// Global motion for lemondrop.studio. Runs once on the client, before the first page initializes.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ease, onPage, onScroll, playIntro, prefersReducedMotion, setLoaderExit, setLoaderFormat, setTransition } from '@/engine';
import { startIdle } from './idle';
import { startKit } from './kit';

gsap.registerPlugin(ScrollTrigger, SplitText);

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function setupMotion() {
  startIdle();
  startKit();
  loader();
  transition();
  hero();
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
    if (rule && line && drop && lane && !document.querySelector('[data-caps]')) {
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

// Service rows and the separator: one drop, one journey. While the reading line (the middle of the
// screen) is among the services, the drop rolls to the row it is on, one full turn per row, and that
// row comes forward. Past the last service it keeps going: it drops down the left edge with the
// reading line until it lands on the separator, then rolls along it to the far end, drawing the line
// behind it. Scroll is the only input. One driver: a target from the scroll, an eased position, and
// the line and the turn derived from the eased position, so every part stays in step.
function services() {
  onPage(() => {
    const wrap = document.querySelector<HTMLElement>('[data-caps]');
    const drop = wrap?.querySelector<HTMLElement>('[data-caps-drop]');
    if (!wrap || !drop || prefersReducedMotion()) return;
    const rows = [...wrap.querySelectorAll<HTMLElement>('.cap')];
    if (!rows.length) return;
    const rule = document.querySelector<HTMLElement>('[data-rule]');
    const lane = rule?.querySelector<HTMLElement>('[data-rule-track]');
    const line = rule?.querySelector<HTMLElement>('[data-rule-line]');
    wrap.classList.add('is-driven');
    rule?.classList.add('is-driven');
    // Geometry, in px relative to the rows box (the drop's own coordinate space).
    let top = 0;
    let centres: number[] = [];
    let land = { y: 0, x: 0, travel: 0, laneW: 0, roll: 1 };
    const measure = () => {
      const w = wrap.getBoundingClientRect();
      top = w.top + scrollY;
      centres = rows.map((r) => { const b = r.getBoundingClientRect(); return b.top - w.top + b.height / 2; });
      if (lane) {
        const l = lane.getBoundingClientRect();
        const dh = drop.offsetHeight, dw = drop.offsetWidth;
        land = {
          y: l.bottom - w.top - 8 - dh / 2, // resting on the line, as the separator's own drop did
          x: l.left - w.left + 8 - drop.offsetLeft,
          travel: l.width - dw - 16,
          laneW: l.width,
          roll: innerHeight * 0.55, // scroll spent rolling along the line
        };
      }
    };
    measure();
    const last = () => centres[centres.length - 1];
    const turnsAt = (at: number) => {
      for (let i = 0; i < centres.length - 1; i++) {
        if (at <= centres[i + 1]) return i + (at - centres[i]) / (centres[i + 1] - centres[i]);
      }
      return centres.length - 1;
    };
    const nearest = (at: number) => centres.reduce((best, c, i) => (Math.abs(c - at) < Math.abs(centres[best] - at) ? i : best), 0);
    // Below the services the drop does not drift with the scroll: once the reading line passes the
    // last row it falls, accelerating, and bounces to rest on the separator (a timed drop, reversed if
    // you scroll back up). From there the scroll rolls it along the line to the far end, drawing the
    // line behind it. The end of the roll is published on the marker for the thread.
    const bounce = gsap.parseEase('bounce.out');
    const slide = gsap.parseEase('power2.out');
    const fall = { f: 0 };
    let landed = false;
    const gap = () => (centres.length > 1 ? centres[1] - centres[0] : 80);
    const edge = () => last() + gap() * 0.5;
    const pos = { x: 0, y: centres[0] };
    let active = -1;
    let visible = false;
    const setX = gsap.quickSetter(drop, 'x', 'px');
    const setY = gsap.quickSetter(drop, 'y', 'px');
    const setR = gsap.quickSetter(drop, 'rotation', 'deg');
    gsap.set(drop, { yPercent: -50 });
    if (line) gsap.set(line, { scaleX: 0 });
    const base = () => (centres.length - 1) * 360;
    const draw = (instant = false) => {
      const s = scrollY + innerHeight * 0.5 - top;
      if (lane && !landed && s > edge()) { landed = true; gsap.to(fall, { f: 1, duration: 0.85, ease: 'none', overwrite: true }); }
      if (lane && landed && s <= edge()) { landed = false; gsap.to(fall, { f: 0, duration: 0.5, ease: 'none', overwrite: true }); }
      let tx: number, ty: number, rot: number, row = -1;
      const r = lane ? Math.min(1, Math.max(0, (s - edge()) / land.roll)) : 0;
      if (!lane || fall.f === 0) {
        row = nearest(Math.min(s, last()));
        tx = 0; ty = centres[row];
        const k = instant ? 1 : 1 - Math.pow(0.88, gsap.ticker.deltaRatio());
        pos.x += (tx - pos.x) * k; pos.y += (ty - pos.y) * k;
        rot = turnsAt(Math.min(pos.y, last())) * 360;
      } else if (fall.f < 1) {
        // the fall: straight from the last row onto the line's start, with a bounce, turning once
        pos.x = land.x * slide(fall.f);
        pos.y = last() + (land.y - last()) * bounce(fall.f);
        rot = base() + fall.f * 360;
      } else {
        tx = land.x + land.travel * r; ty = land.y;
        const k = instant ? 1 : 1 - Math.pow(0.86, gsap.ticker.deltaRatio());
        pos.x += (tx - pos.x) * k; pos.y = ty;
        const rr = (pos.x - land.x) / land.travel;
        rot = base() + 360 + rr * Math.max(1, Math.round(land.travel / (Math.PI * drop.offsetHeight))) * 360;
      }
      setX(pos.x); setY(pos.y); setR(rot);
      if (line) line.style.transform = `scaleX(${lane && fall.f >= 1 ? Math.min(1, (pos.x - land.x + drop.offsetWidth + 8) / land.laneW).toFixed(4) : 0})`;
      // Published for the thread: rolled to the end, and the scroll position where that happens.
      const done = lane && fall.f >= 1 && pos.x >= land.x + land.travel - 2;
      drop.dataset.done = done ? '1' : '0';
      drop.dataset.doneAt = String(Math.round(top + edge() + land.roll - innerHeight * 0.5));
      if (row !== active) { active = row; rows.forEach((el, i) => el.classList.toggle('is-on', i === active)); }
    };
    draw(true);
    const tick = () => { if (visible) draw(); };
    gsap.ticker.add(tick);
    const st = ScrollTrigger.create({
      trigger: wrap, start: 'top bottom', endTrigger: rule ?? wrap, end: 'bottom top',
      onRefresh: () => { measure(); draw(true); }, onToggle: (self) => { visible = self.isActive; },
    });
    return () => {
      gsap.ticker.remove(tick); st.kill();
      wrap.classList.remove('is-driven'); rule?.classList.remove('is-driven');
      rows.forEach((r) => r.classList.remove('is-on'));
      if (line) line.style.transform = '';
    };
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

// The thread (home): one lemon drop from the hero to the footer, and at every stop it has a job.
//   hero      it is the D of the name (in paper, like the letters)
//   statement it is the full stop of the paragraph, tipping now and then as if about to roll off
//   fall      it waits at the left edge, in the middle of the screen, while the services title passes
//   services  it marks the row being read, then falls to the separator and rolls along it drawing
//             the line (the services driver moves an invisible marker; the thread rides on it)
//   work      it points at each project in turn, beside its name
//   footer    it fills the D of the name that closes the page
// The stop is chosen from the scroll. Changing stop starts a short travel from wherever the drop is to
// the new stop's live position (which keeps moving with the page), turning once and changing colour
// on the way; once there it sits exactly on its slot. One element, one clock.
function thread() {
  onPage(({ intro, instant }) => {
    const el = document.querySelector<HTMLElement>('[data-thread]');
    const heroD = document.querySelector<SVGElement>('.hero__title .wm__g--d .wm__shape');
    if (!el || !heroD || prefersReducedMotion()) return;
    const html = document.documentElement;
    const main = document.getElementById('main')!;
    const stopD = document.querySelector<HTMLElement>('[data-statement-end]');
    const rows = document.querySelector<HTMLElement>('[data-caps]');
    const marker = document.querySelector<HTMLElement>('[data-caps-drop]');
    const platesBox = document.querySelector<HTMLElement>('.plates');
    const plates = [...document.querySelectorAll<HTMLElement>('.plate')];
    const footD = document.querySelector<SVGElement>('.footer__word .wm__g--d .wm__shape');
    type Spot = { cx: number; cy: number; h: number; rot: number; lemon: number };
    type Stop = { key: string; spot: (t: number) => Spot };
    const centre = (r: DOMRect, h = r.height, rot = 0, lemon = 1): Spot => ({ cx: r.left + r.width / 2, cy: r.top + r.height / 2, h, rot, lemon });
    const title = document.getElementById('statement-title');
    const pick = (): Stop => {
      const vh = innerHeight;
      if (footD && main.getBoundingClientRect().bottom < vh * 0.6) return { key: 'foot', spot: () => centre(footD.getBoundingClientRect()) };
      // Work: only once the drop has rolled to the end of the separator. It falls off the end of the
      // line onto the nearest project (the right-hand one) and then points at each in turn, right to left.
      if (platesBox && plates.length && marker?.dataset.done === '1') {
        const n = plates.length;
        // a screen's height of scroll to visit all of them, starting from where the roll ended
        const p = Math.min(0.999, Math.max(0, (scrollY - Number(marker.dataset.doneAt || 0) - vh * 0.05) / (vh * 0.62)));
        const i = n - 1 - Math.floor(p * n);
        const m = plates[i].querySelector<HTMLElement>('[data-plate-mark]')!;
        return { key: `plate${i}`, spot: () => centre(m.getBoundingClientRect()) };
      }
      if (rows && marker && rows.getBoundingClientRect().top < vh * 0.55) {
        return { key: 'caps', spot: () => centre(marker.getBoundingClientRect(), marker.offsetHeight, Number(gsap.getProperty(marker, 'rotation'))) };
      }
      // Who we are: as soon as its headline is on screen, the D leaves the name for the full stop.
      if (stopD && title && title.getBoundingClientRect().top < vh * 0.9) {
        return { key: 'stop', spot: (t) => { const s = centre(stopD.getBoundingClientRect()); const ph = (t % 4.5) / 4.5; s.rot = ph < 0.25 ? Math.sin((ph / 0.25) * Math.PI) * 14 : 0; return s; } };
      }
      return { key: 'hero', spot: () => centre(heroD.getBoundingClientRect(), heroD.getBoundingClientRect().height, 0, 0) };
    };
    const paper = [239, 239, 236], lemon = [255, 216, 41];
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    let stop: Stop | null = null;
    let from: Spot = { cx: 0, cy: 0, h: 0, rot: 0, lemon: 0 };
    let now: Spot = from;
    const travel = { b: 1 };
    let falling = false;
    const glide = gsap.parseEase('power2.inOut');
    const dropEase = gsap.parseEase('bounce.out');
    const slideEase = gsap.parseEase('power2.out');
    let pointed = -1;
    const render = (t: number) => {
      const next = pick();
      if (!stop || next.key !== stop.key) {
        from = { ...now };
        // Down into the services or the work, it drops: accelerating, then a bounce. Elsewhere it glides.
        falling = !!stop && (next.key === 'caps' || next.key.startsWith('plate')) && stop.key !== next.key && !(stop.key.startsWith('plate') && next.key.startsWith('plate'));
        if (stop) gsap.fromTo(travel, { b: 0 }, { b: 1, duration: falling ? 0.8 : 0.95, ease: 'none', overwrite: true });
        stop = next;
      }
      const to = stop.spot(t);
      const b = travel.b;
      const ey = falling ? dropEase(b) : glide(b);
      const ex = falling ? slideEase(b) : glide(b);
      now = b >= 1 ? to : {
        cx: mix(from.cx, to.cx, ex), cy: mix(from.cy, to.cy, ey), h: mix(from.h, to.h, ex),
        rot: mix(from.rot, to.rot + 360, ex), lemon: mix(from.lemon, to.lemon, ex),
      };
      const sc = now.h / 100;
      gsap.set(el, { x: now.cx - 36.4, y: now.cy - 50, scale: sc, rotation: now.rot, transformOrigin: '50% 50%' });
      const c = paper.map((v, i) => Math.round(mix(v, lemon[i], now.lemon)));
      el.style.backgroundColor = `rgb(${c.join(' ')})`;
      el.style.boxShadow = `inset 0 0 0 ${(1.5 / Math.max(sc, 0.2)).toFixed(2)}px rgb(17 17 16 / ${(0.85 * now.lemon).toFixed(2)})`;
      const p = stop.key.startsWith('plate') ? Number(stop.key.slice(5)) : -1;
      if (p !== pointed) { pointed = p; plates.forEach((pl, i) => pl.classList.toggle('is-pointed', i === p)); }
    };
    let on = false;
    const tick = (t: number) => { if (on) render(t); };
    const enable = () => { if (on) return; on = true; render(gsap.ticker.time); html.classList.add('thread-on'); };
    gsap.ticker.add(tick);
    // It takes over the name's D once the name has risen into place.
    if (instant) gsap.delayedCall(2.6, enable); else intro.add(enable, 3.0);
    return () => {
      gsap.ticker.remove(tick);
      html.classList.remove('thread-on');
      plates.forEach((pl) => pl.classList.remove('is-pointed'));
    };
  });
}
