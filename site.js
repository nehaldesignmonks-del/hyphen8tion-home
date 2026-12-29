/* Everything the page does without the animation libraries: menu, sliders, sheets, showreel, hero dots, message box.
   motion.js adds the loading bar, smooth scrolling and scroll animations on top. */
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const page = window.page = {hold() {}, go: null};
const PAUSE = '<svg aria-hidden="true" width="10" height="12" viewBox="0 0 10 12"><path d="M0 0h3v12H0zM7 0h3v12H7z"/></svg>', PLAY = '<svg aria-hidden="true" width="13" height="16" viewBox="0 0 13 16"><path d="m0 0 13 8-13 8z"/></svg>';

/* header: services list and full menu */
const drop = $('.drop'), dropb = $('button', drop), dropl = $('#dropl');
const setDrop = v => { dropl.hidden = !v; dropb.setAttribute('aria-expanded', v); };
dropb.onclick = () => setDrop(dropl.hidden);
document.addEventListener('pointerdown', e => { if (!drop.contains(e.target)) setDrop(false); });
drop.addEventListener('focusout', e => { if (e.relatedTarget && !drop.contains(e.relatedTarget)) setDrop(false); });

const menu = $('#menu'), menub = $('#menub');
const setMenu = v => {
  if (menu.hidden === !v) return;
  menu.hidden = !v; menub.setAttribute('aria-expanded', v); menub.setAttribute('aria-label', v ? 'Close menu' : 'Menu');
  root.classList.toggle('menu', v); $('main').inert = $('footer').inert = v; page.hold(v);
  if (v) page.menuIn?.();
};
menub.onclick = () => setMenu(menu.hidden);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!dropl.hidden) { setDrop(false); dropb.focus(); }
  if (!menu.hidden) { setMenu(false); menub.focus(); }
});

/* links inside the page */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'), el = a && document.getElementById(a.hash.slice(1));
  if (!el || e.metaKey || e.ctrlKey) return;
  e.preventDefault(); setDrop(false);
  if (sheet.open) sheet.close();
  const arrive = () => { if (a.dataset.service) showSheet($(`#service-${a.dataset.service}`), null); };
  setMenu(false); el.tabIndex = -1; el.focus({preventScroll: true}); try { history.replaceState(null, '', a.hash); } catch {}
  if (page.go) page.go(el, arrive); else { el.scrollIntoView(); arrive(); }
});

/* sheets: project details, service details and full quotes, all in one dialog */
const sheet = $('#sheet'), body = $('.in', sheet); let from = null;
const showSheet = (box, by) => {
  const t = $('template', box); if (!t) return;
  body.replaceChildren(t.content.cloneNode(true));
  const h = $('h2', body); h.id = 'sheeth'; sheet.setAttribute('aria-labelledby', 'sheeth');
  from = by; sheet.showModal(); sheet.scrollTop = 0; page.hold(true); dispatchEvent(new Event('sheet'));
};
document.addEventListener('click', e => { const b = e.target.closest('[data-sheet]'); if (b) showSheet(b.closest('li,.ben'), b); });
sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('.x')) sheet.close(); });
sheet.addEventListener('close', () => { page.hold(false); from?.focus({preventScroll: true}); dispatchEvent(new Event('sheet')); });

/* sliders: native sideways scrolling, one card at a time */
$$('.slider').forEach(box => {
  const rail = $('.rail', box), items = $$('.slide', rail), prev = $('[data-prev]', box), next = $('[data-next]', box), marks = $$('.marks button', box);
  let now = 0, tween = null, goal = -1;
  const x = i => Math.min(items[i].offsetLeft - parseFloat(getComputedStyle(rail).paddingLeft), rail.scrollWidth - rail.clientWidth);
  const read = () => {
    const s = rail.scrollLeft, end = s > rail.scrollWidth - rail.clientWidth - 4;
    const was = now; now = 0; items.forEach((m, i) => { if (Math.abs(x(i) - s) < Math.abs(x(now) - s) - 1) now = i; });
    if (goal >= 0) now = goal; /* while a slide is on its way, its mark is already the open one */
    if (now !== was) auto?.reset();
    prev?.setAttribute('aria-disabled', s < 4); next?.setAttribute('aria-disabled', end);
    marks.forEach((m, i) => i === now ? m.setAttribute('aria-current', 'true') : m.removeAttribute('aria-current'));
  };
  let auto = null;
  const go = i => {
    i = Math.max(0, Math.min(items.length - 1, i));
    if (calm || !window.gsap) { rail.scrollTo({left: x(i), behavior: calm ? 'auto' : 'smooth'}); return; }
    tween?.kill(); goal = i; rail.style.scrollSnapType = 'none'; read();
    tween = gsap.to(rail, {scrollLeft: x(i), duration: 1.1, ease: 'power3.inOut', onComplete() { rail.style.scrollSnapType = ''; tween = null; goal = -1; read(); }});
  };
  const stopTween = () => { if (tween) { tween.kill(); tween = null; goal = -1; rail.style.scrollSnapType = ''; } };
  rail.addEventListener('scroll', read, {passive: true}); new ResizeObserver(read).observe(rail);
  rail.addEventListener('keydown', e => { if (e.target !== rail) return; const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (d) { e.preventDefault(); go(now + d); } });
  prev?.addEventListener('click', () => { if (rail.scrollLeft >= 4) go(now - 1); });
  next?.addEventListener('click', () => { if (rail.scrollLeft < rail.scrollWidth - rail.clientWidth - 4) go(now + 1); });
  marks.forEach((m, i) => m.addEventListener('click', () => { auto?.reset(); go(i); }));

  /* the project slider moves by itself, slowly, and only while it is on screen.
     The open mark fills up as the time runs. Pausing keeps the time, moving to another project starts it again */
  const pause = $('[data-pause]', box), secs = +box.dataset.auto;
  if (pause) {
    let on = !calm, seen = false, held = false, t = 0, last = 0, busy = false;
    const face = () => { pause.innerHTML = on ? PAUSE : PLAY; pause.setAttribute('aria-label', on ? 'Pause slides' : 'Play slides'); };
    const fill = () => marks[now].firstElementChild.style.setProperty('--f', Math.min(1, t / secs).toFixed(4));
    const tick = n => {
      busy = on && seen && !document.hidden; if (!busy) { last = 0; return; }
      const wait = held || sheet.open || tween || rail.matches(':focus-visible,:has(:focus-visible)');
      if (last && !wait) t += Math.min(.1, (n - last) / 1000); last = n; fill();
      if (t >= secs) go((now + 1) % items.length);
      requestAnimationFrame(tick);
    };
    const wake = () => { if (!busy && on && seen) { busy = true; last = 0; requestAnimationFrame(tick); } };
    auto = {reset() { t = 0; fill(); }};
    pause.onclick = () => { on = !on; face(); wake(); };
    const free = () => held = false;
    rail.addEventListener('pointerdown', () => { stopTween(); held = true; }); addEventListener('pointerup', free); addEventListener('pointercancel', free);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }, {threshold: .5}).observe(rail);
    document.addEventListener('visibilitychange', wake); face(); fill();
  } else rail.addEventListener('pointerdown', stopTween);
  rail.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stopTween(); }, {passive: true});
  read();
});

/* showreel: plays on screen, stops off screen, and the button always wins */
const reel = $('#reel'), play = $('#play'); let want = !calm;
const face = () => { play.innerHTML = reel.paused ? PLAY : PAUSE; play.setAttribute('aria-label', reel.paused ? 'Play showreel' : 'Pause showreel'); };
play.onclick = () => { want = reel.paused; want ? reel.play().catch(face) : reel.pause(); };
reel.onplay = reel.onpause = face; face();
new IntersectionObserver(([e]) => { e.isIntersecting && want ? reel.play().catch(face) : reel.pause(); }, {threshold: .25}).observe(reel);

/* hero dots: the hyphen and the 8. They come in from left to right, then swell a little near the cursor */
page.dots = (() => {
  const cv = $('#dots'), g = cv.getContext('2d'), P = DOTS.map(([x, y, r]) => ({x, y, r, k: calm ? 1 : 0, h: 0})), hero = $('.hero');
  let S = 1, D = 1, mx = -999, my = -999, run = false, t0 = 0;
  const draw = () => { g.setTransform(D * S, 0, 0, D * S, 0, 0); g.clearRect(0, 0, 624, 623); g.fillStyle = '#fff'; g.beginPath(); for (const p of P) { const r = p.r * p.k * (1 + p.h * .7); if (r > .05) { g.moveTo(p.x + r, p.y); g.arc(p.x, p.y, r, 0, 7); } } g.fill(); };
  const tick = n => {
    let busy = false; const t = t0 ? (n - t0) / 1000 : 99;
    for (const p of P) {
      const a = Math.min(1, Math.max(0, (t - p.x / 624 * 1.3 - p.y / 623 * .25) / .8)), k = calm ? 1 : t0 ? 1 - (1 - a) ** 3 : p.k; if (t0 && a < 1) busy = true; if (t0) p.k = k;
      const d = Math.max(0, 1 - Math.hypot(p.x - mx, p.y - my) / 95) - p.h; p.h += d * (d > 0 ? .16 : .06); if (Math.abs(d) > .01) busy = true;
    }
    draw(); if (busy) requestAnimationFrame(tick); else run = false;
  };
  const wake = () => { if (!run) { run = true; requestAnimationFrame(tick); } };
  new ResizeObserver(() => { D = Math.min(devicePixelRatio || 1, 2); S = cv.clientWidth / 624; cv.width = cv.clientWidth * D; cv.height = cv.clientHeight * D; draw(); }).observe(cv);
  if (!calm) { hero.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = cv.getBoundingClientRect(); mx = (e.clientX - b.x) / S; my = (e.clientY - b.y) / S; wake(); }); hero.addEventListener('pointerleave', () => { mx = my = -999; wake(); }); }
  return {show() { if (!t0) { t0 = performance.now(); wake(); } }};
})();

/* message box: nothing is sent from here, it opens in the visitor's own email */
const msg = $('#msg'), note = $('#note');
try { msg.value = localStorage.getItem('h8-msg') || ''; } catch {}
msg.addEventListener('input', () => { try { localStorage.setItem('h8-msg', msg.value); } catch {} });
$('#say').addEventListener('submit', e => {
  e.preventDefault();
  const a = document.createElement('a'); a.href = 'mailto:hello@h8s.co?subject=' + encodeURIComponent('A new project') + '&body=' + encodeURIComponent(msg.value); a.click();
  note.textContent = 'Your message opens in your email, ready to send. If nothing opens, write to hello@h8s.co.';
});
