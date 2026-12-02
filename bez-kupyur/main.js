(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const el = id === '#top' ? document.body : document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    document.body.classList.remove('menu-open');
    lenis ? lenis.scrollTo(el, { offset: 0, duration: 1.6 }) : el.scrollIntoView({ behavior: 'smooth' });
  }));

  /* ---------- Menu data (из барной карты заведения) ---------- */
  const MENU = {
    tea: [
      ['Зелёный сенча', '', 250], ['Зелёный травяной', '', 350], ['Зелёный дыня-карамель', '', 350],
      ['Чёрный классический', 'крупнолистовой', 250], ['Чёрный чабрец-мята', '', 350], ['Чёрный с лесными ягодами', '', 350],
      ['Красный фруктовый пунш', '', 350], ['Молочный улун', '', 350], ['Шу пуэр', '', 350],
      ['Авторский с сибирскими ягодами', 'фирменный', 400], ['Авторский маракуйя-апельсин', 'фирменный', 400]
    ],
    cocktail: [
      ['Whiskey-Cola', 'Классика на все времена', 300], ['Gin-Tonic', 'Традиционная британская версия', 300],
      ['Negroni', 'Крепкий мужской коктейль: джин, кампари и красный вермут', 550],
      ['Aperol Spritz', 'Итальянский хит: горчинка апероля и игристое', 450],
      ['Martini-Tonic', 'Сладкий вермут и лёгкая горчинка тоника', 350]
    ],
    shot: [
      ['Jägermeister · 50 мл', 'Горько-сладкий, с травяными нотами', 300],
      ['«Вкусная настойка» · 50 мл', 'Собственного производства, в ассортименте', 150],
      ['«Вкусная настойка» · бутылка', 'Возьмите на компанию', 750]
    ],
    beer: [
      ['El Capulco · 0,4 л', 'Лагер с ярким освежающим вкусом', 250], ['Spaten · 0,45 л', 'Мягкий, с приятной горчинкой', 300],
      ['Abbe Blonde · 0,33 л', 'Светлый эль с солодовым вкусом', 300], ['Abbe Brune · 0,33 л', 'Тёмный, кофейно-шоколадный', 300],
      ['Guinness · 0,44 л', 'Ирландский стаут', 500], ['Abrau Cider · 0,75 л', 'Яблочный, с пузырьками от «Абрау-Дюрсо»', 500],
      ['Крафт Jaws Brewery · 0,5 л', 'В ассортименте', 400]
    ],
    lemon: [
      ['Лимонад маракуйя-лаванда', '', 200], ['Лимонад зелёное яблоко-киви', '', 200],
      ['Классический лимонный', '', 200], ['Adrenaline Rush', 'Энергетический напиток', 230], ['Добрый Кола', '', 150]
    ],
    snack: [
      ['Мексиканские начос', 'С кисло-сладким соусом', 300], ['Карпаччо из курицы', '', 200], ['Сыр косичка', '', 200],
      ['Фисташки', '', 200], ['Арахис', '', 100],
      ['Ассорти закусок к пиву', 'Арахис, фисташки, карпаччо, сыр косичка, начос, соус', 750],
      ['Чизкейк классический', 'Десерт', 300]
    ]
  };
  const list = document.getElementById('menuList');
  const tabs = [...document.querySelectorAll('.tab')];
  const ink = document.querySelector('.tabs__ink');
  function moveInk(btn) { ink.style.left = btn.offsetLeft + 'px'; ink.style.width = btn.offsetWidth + 'px'; }
  function render(key, animate) {
    const html = MENU[key].map(([n, d, p]) => `
      <div class="mrow"><div class="mrow__name">${n}${d ? `<small>${d}</small>` : ''}</div><i class="mrow__dots"></i><div class="mrow__price">${p} ₽</div></div>`).join('');
    const swap = () => {
      list.innerHTML = html;
      if (animate && !reduce) gsap.from(list.children, { y: 26, opacity: 0, duration: .7, stagger: .045, ease: 'expo.out' });
      ScrollTrigger.refresh();
    };
    if (animate && !reduce && list.children.length) gsap.to(list.children, { y: -14, opacity: 0, duration: .25, stagger: .015, onComplete: swap });
    else swap();
  }
  tabs.forEach(t => t.addEventListener('click', () => {
    if (t.classList.contains('is-active')) return;
    tabs.forEach(x => x.classList.remove('is-active'));
    t.classList.add('is-active'); moveInk(t); render(t.dataset.tab, true);
  }));
  render('tea', false);
  requestAnimationFrame(() => moveInk(tabs[0]));
  addEventListener('resize', () => moveInk(document.querySelector('.tab.is-active')));

  /* ---------- Split words ---------- */
  document.querySelectorAll('[data-split]').forEach(el => {
    const walk = node => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(' '));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1 && ch.tagName !== 'BR') walk(ch);
      });
    };
    walk(el);
  });

  /* ---------- Preloader → intro ---------- */
  const count = document.querySelector('.loader__count');
  const intro = gsap.timeline({ paused: true });
  intro
    .to('.hero__img', { scale: 1.08, duration: 2.4, ease: 'expo.out' }, 0)
    .to('.hero__title .word', { y: 0, duration: 1.4, stagger: .12, ease: 'expo.out' }, .1)
    .to('.reveal-up', { opacity: 1, y: 0, duration: 1.1, stagger: .1, ease: 'expo.out' }, .5)
    .fromTo('.nav > *', { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: .06, ease: 'expo.out', clearProps: 'transform' }, .6);

  const loaderTl = gsap.timeline({
    onComplete: () => {
      document.body.classList.remove('is-loading');
      lenis && lenis.start();
      ScrollTrigger.refresh();
    }
  });
  const prog = { v: 0 };
  loaderTl
    .to('.loader__word span', { y: 0, duration: 1, stagger: .05, ease: 'expo.out' }, 0)
    .to('.loader__bar i', { scaleX: 1, duration: reduce ? .2 : 1.8, ease: 'power2.inOut' }, 0)
    .to(prog, { v: 100, duration: reduce ? .2 : 1.8, ease: 'power2.inOut', onUpdate: () => count.textContent = String(Math.round(prog.v)).padStart(2, '0') }, 0)
    .to('.loader__word span', { y: '-110%', duration: .7, stagger: .03, ease: 'expo.in' }, '+=.15')
    .to('.loader', { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' }, '-=.2')
    .add(() => intro.play(), '-=.55')
    .set('.loader', { display: 'none' });

  /* ---------- Scroll animations ---------- */
  // hero parallax
  gsap.to('.hero__img', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__content', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // marquee speed skew
  if (!reduce) {
    const track = document.querySelector('.marquee__track');
    let skew = 0;
    ScrollTrigger.create({
      onUpdate: self => {
        const v = gsap.utils.clamp(-8, 8, self.getVelocity() / -300);
        if (Math.abs(v) > Math.abs(skew)) { skew = v; gsap.to(track, { skewX: skew, duration: .3, overwrite: true, onComplete: () => { skew = 0; gsap.to(track, { skewX: 0, duration: .8, ease: 'expo.out' }); } }); }
      }
    });
  }

  // word-by-word reveal
  document.querySelectorAll('[data-split]').forEach(el => {
    gsap.to(el.querySelectorAll('.w'), {
      opacity: 1, stagger: .08, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true }
    });
  });

  // counters
  document.querySelectorAll('[data-count]').forEach(el => {
    const end = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0, suf = el.dataset.suffix || '';
    const o = { v: 0 };
    gsap.to(o, {
      v: end, duration: 2, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      onUpdate: () => el.textContent = o.v.toFixed(dec).replace('.', ',') + suf
    });
  });

  // eyebrows + headings
  gsap.utils.toArray('.h2, .eyebrow').forEach(el => {
    if (el.closest('.hero')) return;
    gsap.from(el, { y: 50, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  // horizontal gallery
  const mm = gsap.matchMedia();
  mm.add('(min-width: 0px)', () => {
    const track = document.querySelector('.hgal__track');
    const dist = () => track.scrollWidth - innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.hgal', pin: '.hgal__pin', start: 'top top', end: () => '+=' + dist(),
        scrub: 1, invalidateOnRefresh: true,
        onUpdate: s => gsap.set('.hgal__progress i', { scaleX: s.progress })
      }
    });
    gsap.utils.toArray('.hcard__img img').forEach(img => {
      gsap.fromTo(img, { xPercent: -8 }, {
        xPercent: 0, ease: 'none',
        scrollTrigger: { trigger: img.closest('.hcard'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true }
      });
    });
    gsap.utils.toArray('.hcard__img').forEach(box => {
      gsap.from(box, {
        clipPath: 'inset(100% 0 0 0 round 4px)', duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: box.closest('.hcard'), containerAnimation: tween, start: 'left 92%' }
      });
    });
  });

  // features stagger
  gsap.from('.fcard', { y: 80, opacity: 0, duration: 1.2, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.fgrid', start: 'top 80%' } });

  // parallax break: clip opens
  gsap.to('.pbreak__img', { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.pbreak', start: 'top 85%', end: 'center center', scrub: true } });
  gsap.fromTo('.pbreak__img img', { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.pbreak', start: 'top bottom', end: 'bottom top', scrub: true } });

  // generic image parallax
  ['.menu__photo img', '.contacts__photo img'].forEach(sel => {
    const img = document.querySelector(sel); if (!img) return;
    gsap.fromTo(img, { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // guests rows
  gsap.from('.gitem', { x: -60, opacity: 0, duration: 1.1, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.glist', start: 'top 80%' } });
  gsap.from('.rating__stars i', { scale: 0, rotate: -90, duration: .8, stagger: .08, ease: 'back.out(2)', scrollTrigger: { trigger: '.rating', start: 'top 90%' } });

  // footer
  gsap.fromTo('.footer__big', { yPercent: 35, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  // nav hide on scroll
  const nav = document.querySelector('.nav');
  let lastY = 0;
  ScrollTrigger.create({
    onUpdate: s => {
      const y = s.scroll();
      nav.classList.toggle('is-scrolled', y > 60);
      nav.classList.toggle('is-hidden', y > lastY && y > 400 && !document.body.classList.contains('menu-open'));
      lastY = y;
    }
  });
  document.querySelector('.nav__burger').addEventListener('click', () => document.body.classList.toggle('menu-open'));

  /* ---------- Cursor / magnetic / tilt ---------- */
  if (fine && !reduce) {
    const cur = document.querySelector('.cursor');
    const dot = cur.querySelector('.cursor__dot'), ring = cur.querySelector('.cursor__ring');
    const dx = gsap.quickTo(dot, 'x', { duration: .1 }), dy = gsap.quickTo(dot, 'y', { duration: .1 });
    const rx = gsap.quickTo(ring, 'x', { duration: .5, ease: 'expo.out' }), ry = gsap.quickTo(ring, 'y', { duration: .5, ease: 'expo.out' });
    addEventListener('mousemove', e => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
    document.querySelectorAll('[data-cursor]').forEach(el => {
      el.addEventListener('mouseenter', () => cur.classList.add('is-view'));
      el.addEventListener('mouseleave', () => cur.classList.remove('is-view'));
    });
    document.querySelectorAll('a, button, .tab').forEach(el => {
      el.addEventListener('mouseenter', () => cur.classList.add('is-link'));
      el.addEventListener('mouseleave', () => cur.classList.remove('is-link'));
    });

    document.querySelectorAll('.magnetic').forEach(el => {
      const inner = el.querySelector('span');
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        gsap.to(el, { x: x * .3, y: y * .4, duration: .6, ease: 'expo.out' });
        inner && gsap.to(inner, { x: x * .15, y: y * .2, duration: .6, ease: 'expo.out' });
      });
      el.addEventListener('mouseleave', () => {
        gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1,.4)' });
        inner && gsap.to(inner, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1,.4)' });
      });
    });

    document.querySelectorAll('.tilt').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
        gsap.to(el, { rotateY: (px - .5) * 8, rotateX: (.5 - py) * 8, transformPerspective: 900, duration: .6, ease: 'expo.out' });
      });
      el.addEventListener('mouseleave', () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: 1, ease: 'expo.out' }));
    });
  }

  /* ---------- Smoke ---------- */
  const cv = document.querySelector('.smoke');
  if (cv && !reduce) {
    const ctx = cv.getContext('2d');
    let W, H, DPR = Math.min(devicePixelRatio || 1, 1.5);
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 256;
    const sc = sprite.getContext('2d');
    const g = sc.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(230,215,195,.22)');
    g.addColorStop(.4, 'rgba(210,195,175,.08)');
    g.addColorStop(1, 'rgba(200,190,170,0)');
    sc.fillStyle = g; sc.fillRect(0, 0, 256, 256);

    const mouse = { x: -9999, y: -9999, vx: 0, vy: 0 };
    const resize = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); };
    resize(); addEventListener('resize', resize);
    cv.parentElement.addEventListener('mousemove', e => {
      const r = cv.getBoundingClientRect();
      const nx = e.clientX - r.left, ny = e.clientY - r.top;
      mouse.vx = nx - mouse.x; mouse.vy = ny - mouse.y; mouse.x = nx; mouse.y = ny;
    });

    const N = innerWidth < 700 ? 28 : 55;
    const spawn = (p, init) => {
      p.x = Math.random() * W;
      p.y = init ? Math.random() * H : H + 100 + Math.random() * 200;
      p.r = 120 + Math.random() * 260;
      p.vx = (Math.random() - .5) * .25;
      p.vy = -(.25 + Math.random() * .6);
      p.a = 0; p.life = 0; p.max = 600 + Math.random() * 700;
      p.rot = Math.random() * Math.PI * 2; p.vr = (Math.random() - .5) * .003;
      p.seed = Math.random() * 1000;
      return p;
    };
    const P = Array.from({ length: N }, () => spawn({}, true));
    let visible = true;
    new IntersectionObserver(([en]) => visible = en.isIntersecting).observe(cv);
    let t = 0;
    (function loop() {
      requestAnimationFrame(loop);
      if (!visible) return;
      t += 1;
      ctx.clearRect(0, 0, W, H);
      for (const p of P) {
        p.life++;
        const k = p.life / p.max;
        p.a = k < .2 ? k / .2 : k > .75 ? Math.max(0, (1 - k) / .25) : 1;
        p.x += p.vx + Math.sin((t + p.seed) * .004) * .35;
        p.y += p.vy;
        p.rot += p.vr; p.r += .12;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 60000) { const f = (1 - d2 / 60000) * .06; p.vx += mouse.vx * f * .05 + dx * f * .002; p.vy += mouse.vy * f * .05; }
        p.vx *= .99; p.vy = p.vy * .99 - .004;
        if (p.life > p.max || p.y < -p.r) spawn(p, false);
        ctx.save();
        ctx.globalAlpha = p.a * .9;
        ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1.4, 1);
        ctx.drawImage(sprite, -p.r, -p.r, p.r * 2, p.r * 2);
        ctx.restore();
      }
      mouse.vx *= .9; mouse.vy *= .9;
    })();
  }
})();
