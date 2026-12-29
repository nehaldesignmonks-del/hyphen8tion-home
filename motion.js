/* Loading bar, smooth scrolling (Lenis) and scroll animations (GSAP).
   One movement per section, and nothing here is needed to read or use the page. */
(() => {
const load = $('#load'), done = () => { root.classList.remove('loading'); load.remove(); };
if (calm || !window.gsap || !window.ScrollTrigger) { done(); page.dots.show(); return; }
gsap.registerPlugin(ScrollTrigger, ...(window.SplitText ? [SplitText] : []));
gsap.defaults({ease: 'power3.out', duration: 1.1});

/* ---------- loading: the bar follows real files, then becomes the hero while its label row becomes the header */
const lb = $('.lb', load), fill = $('i', lb), lh = $('.lh', load), pct = $('#pct');
const files = [document.fonts.load('60px Ridley'), document.fonts.load('20px Neue'), document.fonts.load('14px Mono'), ...['img/poster.webp', 'img/work-1.webp'].map(src => new Promise(r => { const i = new Image; i.onload = i.onerror = r; i.src = src; }))];
let got = 0; files.forEach(f => Promise.resolve(f).catch(() => {}).then(() => got++));
const state = {p: 0}, t0 = performance.now(), show = () => { load.style.setProperty('--p', state.p); pct.textContent = Math.round(state.p * 100) + '%'; };
let skip = false; const acts = ['keydown', 'pointerdown', 'wheel', 'touchstart'], skipNow = () => skip = true; acts.forEach(a => addEventListener(a, skipNow, {passive: true}));
if (location.hash.length > 1) skip = true;
const lead = $('.hero h1'), extras = $$('.hero .btn, .hero .low');
gsap.set([lead, ...extras], {opacity: 0});
gsap.ticker.add(function step(_, ms) {
  const t = (performance.now() - t0) / 1000, real = t > 5 ? 1 : got / files.length, aim = skip ? 1 : Math.min(real, 1 - (1 - Math.min(1, t / 1.9)) ** 2);
  state.p += (aim - state.p) * (1 - Math.exp(-ms / 1000 * (skip ? 20 : 8))); if (aim === 1 && state.p > .995) state.p = 1; show();
  if (state.p < 1) return;
  gsap.ticker.remove(step); acts.forEach(a => removeEventListener(a, skipNow));
  const c = {t: lb.clientHeight / 2 - 63, b: lb.clientHeight / 2 - 9}, cut = () => { lb.style.clipPath = `inset(${c.t}px 0 ${c.b}px 0)`; };
  gsap.timeline({defaults: {duration: .95, ease: 'power4.inOut'}, onComplete: done})
    .to(fill, {opacity: 0, duration: .6, ease: 'power1.inOut'}, .1)
    .to(lh, {y: 0}, .1).to(c, {t: 0, b: 0, onUpdate: cut}, .1)
    .to($$('span,b', lh), {opacity: 0, duration: .3, ease: 'none'}, .1)
    .add(() => { root.classList.remove('loading'); load.style.cssText = 'display:block;position:fixed;inset:0;z-index:50;pointer-events:none'; gsap.to(load, {opacity: 0, duration: .25, ease: 'none'}); page.dots.show(); hero(); }, 1.06);
});
const hero = () => {
  gsap.set(lead, {opacity: 1});
  if (window.SplitText) SplitText.create(lead, {type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: false, onSplit: s => gsap.from(s.lines, {yPercent: 112, stagger: .12, duration: 1.2, ease: 'power4.out', onComplete: () => s.revert()})});
  gsap.fromTo(extras, {y: 20, opacity: 0}, {y: 0, opacity: 1, delay: .45, stagger: .14, clearProps: 'transform,opacity'});
};

/* ---------- smooth scrolling and moving between sections */
root.classList.add('mo');
let lenis = null;
if (window.Lenis) { lenis = new Lenis({lerp: .075, wheelMultiplier: .95}); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); page.hold = v => v ? lenis.stop() : lenis.start(); }
/* a link lands with the title just under the header, so the whole project card and its timer fit on the screen */
const top = el => el.id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY + (el.id === 'studio' ? 0 : el.id === 'contact' ? -54 : Math.max(0, parseFloat(getComputedStyle(el).paddingTop) - 44) - 54);
const jump = y => lenis ? lenis.scrollTo(y, {immediate: true, force: true}) : scrollTo({top: y, behavior: 'instant'});
/* every link inside the page glides there. Longer ways take a little longer, never more than 2.6 seconds */
page.go = (el, arrive) => {
  if (!lenis) { scrollTo({top: top(el), behavior: 'smooth'}); setTimeout(arrive, 900); return; }
  const y = top(el), far = Math.abs(y - scrollY) / innerHeight;
  lenis.start(); lenis.scrollTo(y, {duration: Math.min(2.6, 1.2 + far * .16), easing: t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2, onComplete: arrive});
};
page.menuIn = () => gsap.from('#menu li', {y: 28, opacity: 0, stagger: .05, duration: .7, clearProps: 'transform,opacity'});

/* ---------- sections */
document.fonts.ready.then(() => {
  /* titles rise line by line */
  if (window.SplitText) $$('main section:not(.hero,.studio) h2.t2').forEach(h => SplitText.create(h, {type: 'lines', mask: 'lines', linesClass: 'ln', onSplit: s => gsap.from(s.lines, {yPercent: 112, stagger: .1, ease: 'power4.out', scrollTrigger: {trigger: h, start: 'top 88%', once: true}, onComplete: () => s.revert()})}));
  const rise = (q, y = 28, each = .09) => { const l = $$(q); gsap.set(l, {y, opacity: 0}); ScrollTrigger.batch(l, {start: 'top 90%', once: true, onEnter: b => gsap.to(b, {y: 0, opacity: 1, stagger: each, clearProps: 'transform,opacity'})}); };
  rise('.head .btn, .head .count, .head p, .process .mid p', 16); rise('.facts>div', 40); rise('.contact .mid>p:first-of-type, #say, .links', 36); rise('.service', 60, .12);
  /* rails slide in from the right */
  $$('.work .rail, .case .rail, .clients .rail').forEach(r => gsap.from(r.children, {x: () => innerWidth * .16, opacity: 0, stagger: .06, duration: 1.3, clearProps: 'transform,opacity', scrollTrigger: {trigger: r, start: 'top 82%', once: true}}));

  /* the showreel opens up as it arrives */
  gsap.fromTo('.frame', {scale: .86}, {scale: 1, ease: 'none', scrollTrigger: {trigger: '.reel', start: 'top bottom', end: 'top 12%', scrub: true}});

  /* how we work: every card slides over the one before it and stops one edge lower.
     Each new card pushes all the covered ones back by the same small step, and the finished stack leaves as one */
  const steps = $('.steps'), items = $$('li', steps), cards = $$('.step'), n = items.length;
  const even = () => { steps.style.setProperty('--h', '0px'); const h = Math.max(...cards.map(c => c.scrollHeight), innerWidth > 700 ? 272 : 360); steps.style.setProperty('--h', h + 'px'); };
  even(); ScrollTrigger.addEventListener('refreshInit', even);
  const stack = gsap.timeline({defaults: {ease: 'none', duration: .5}, scrollTrigger: {trigger: steps, start: () => 'top ' + getComputedStyle(items[0]).top, end: () => '+=' + items[0].offsetHeight * (n - 1), scrub: true, invalidateOnRefresh: true}});
  for (let k = 1; k < n; k++) for (let c = 0; c < k; c++) stack.to(cards[c], {scale: 1 - (k - c) * .022}, k - .5);

  /* one small studio: the work passes by, the line stays */
  const WIDE = [[-.36, -.3], [.36, -.26], [-.3, .32], [.38, .28], [-.46, .02], [.16, .38], [.46, -.04], [-.12, -.4]], SLIM = [[-.34, -.34], [.34, -.28], [-.3, .3], [.34, .28], [-.3, -.26], [.12, .4], [.36, .24], [-.1, -.42]], pics = $$('#fly img'), lim = t => Math.min(1, Math.max(0, t));
  /* on phones the pictures keep above and below the line, so it stays easy to read */
  const fly = (p, SPOT = innerWidth > 700 ? WIDE : SLIM) => pics.forEach((m, i) => {
    const z = -2600 - i * 520 + p * 7000, o = z > 740 ? 0 : lim((z + 2000) / 1100) * lim((740 - z) / 240);
    m.style.opacity = o; m.style.visibility = o ? 'visible' : 'hidden'; m.style.transform = `translate(-50%,-50%) translate3d(${SPOT[i][0] * innerWidth}px,${SPOT[i][1] * innerHeight}px,${z}px)`;
  });
  ScrollTrigger.create({trigger: '#studio', start: 'top bottom', end: 'bottom bottom', scrub: true, onUpdate: s => fly(s.progress), onRefresh: s => fly(s.progress)});

  /* contact: the two 8s settle in from the sides. Footer: the name rises */
  gsap.from('.d8.l', {xPercent: -18, ease: 'none', scrollTrigger: {trigger: '#contact', start: 'top bottom', end: 'top top', scrub: true}});
  gsap.from('.d8.r', {xPercent: 18, ease: 'none', scrollTrigger: {trigger: '#contact', start: 'top bottom', end: 'top top', scrub: true}});
  gsap.from('.word span', {yPercent: 70, ease: 'none', scrollTrigger: {trigger: 'footer', start: 'top 80%', end: 'bottom bottom', scrub: true}});
  ScrollTrigger.refresh();
  try { history.scrollRestoration = 'manual'; } catch {}
  const first = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (first) jump(top(first));
});
})();
