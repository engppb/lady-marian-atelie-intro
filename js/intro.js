/* =========================================================
   LADY MARIANA ATELIÊ — Abertura cinematográfica
   GSAP (timeline) + CSS 3D (bancada) + Three.js (partículas)
   ========================================================= */
(function () {
  'use strict';

  /* ---------- CONFIGURAÇÃO (edite aqui) ---------- */
  const CONFIG = {
    showOncePerSession: true,   // true = só mostra 1x por sessão. Para rever: adicione ?intro=1 na URL
    speed: 1.2,                 // 1 = ritmo lento (~24s) · 1.2 = ~20s · 1.5 = ~16s
    redirectAfterIntro: '',     // ex.: 'https://sualoja.com.br/home'  (vazio = revela a home deste arquivo)
    particles: true,            // partículas douradas (Three.js)

    // VÍDEO REAL (opcional): substitui as cenas 1 e 2 por um vídeo cinematográfico seu.
    // Coloque o arquivo em assets/video/ e informe o caminho. Use MP4 (H.264), sem áudio, ~1080p, < 8 MB.
    videoSrc: '',               // ex.: 'assets/video/abertura.mp4'
    videoPoster: '',            // ex.: 'assets/img/abertura-poster.jpg'
    videoDuration: 9,           // duração (segundos) do vídeo

    // FOTOS REAIS (opcional): PNG/WebP com fundo transparente, na pasta assets/img/.
    // Substituem os objetos ilustrados na bancada e na composição final.
    photos: { box: '', mug: '', bottle: '', tumbler: '', agenda: '', cards: '', tag: '', gift: '' }
  };

  /* ---------- Utilitários ---------- */
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const body = document.body;
  const intro = $('#intro');
  const site = $('#site');
  if (!intro || !site) { return; }

  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search);
  let seen = false;
  try { seen = sessionStorage.getItem('lm_intro_seen') === '1'; } catch (e) {}
  const lite = innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4 ||
    !!(navigator.connection && navigator.connection.saveData);

  let done = false, skipping = false, tl = null, dust = null, dofFn = null;

  const yearEl = $('#year'); if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Encerrar ---------- */
  function finish() {
    if (done) return; done = true;
    try { sessionStorage.setItem('lm_intro_seen', '1'); } catch (e) {}
    if (tl) tl.kill();
    if (dust) dust.stop();
    if (window.gsap) {
      if (dofFn) gsap.ticker.remove(dofFn);
      gsap.set(site, { clearProps: 'all' });
      gsap.set($$('[data-reveal]', site), { clearProps: 'all' });
    }
    if (CONFIG.redirectAfterIntro) { location.replace(CONFIG.redirectAfterIntro); return; }
    site.inert = false;
    site.removeAttribute('aria-hidden');
    body.classList.remove('is-intro');
    intro.remove();
    site.setAttribute('tabindex', '-1');
    try { site.focus({ preventScroll: true }); } catch (e) {}
    document.dispatchEvent(new CustomEvent('lm:intro-end'));
  }

  function skip() {
    if (done || skipping) return; skipping = true;
    if (tl) tl.pause();
    if (reduce || !window.gsap) {
      intro.classList.add('is-leaving');
      setTimeout(finish, 450);
      return;
    }
    gsap.set(site, { autoAlpha: 1 });
    gsap.set($$('[data-reveal]', site), { autoAlpha: 1, y: 0 });
    gsap.to(intro, { autoAlpha: 0, duration: 0.6, ease: 'power1.out', onComplete: finish });
  }

  $('#skip').addEventListener('click', skip);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') skip(); });

  /* ---------- Atalhos de execução ---------- */
  if (params.get('intro') === '0' || (seen && CONFIG.showOncePerSession && params.get('intro') !== '1')) {
    window.__lmIntroStarted = true;
    finish();
    return;
  }

  /* ---------- Fotos reais opcionais ---------- */
  function applyPhotos() {
    Object.keys(CONFIG.photos).forEach(function (k) {
      const src = CONFIG.photos[k]; if (!src) return;
      $$('[data-k="' + k + '"]', intro).forEach(function (el) {
        const img = new Image();
        img.className = el.getAttribute('class') || 'obj';
        img.dataset.k = k; img.src = src; img.alt = ''; img.decoding = 'async';
        el.replaceWith(img);
      });
    });
  }

  /* ---------- Composição final (clona os objetos da bancada) ---------- */
  function buildComposition() {
    const layout = [ // [chave, x%, y%, largura]
      ['tumbler', 21, 64, 120], ['bottle', 80, 63, 92],
      ['box', 19, 86, 150], ['mug', 34, 82, 130],
      ['agenda', 69, 84, 140], ['cards', 50, 92, 150], ['tag', 85, 90, 70]
    ];
    const host = $('.comp__cam');
    layout.forEach(function (it, i) {
      const src = $('.o3d [data-k="' + it[0] + '"]', intro); if (!src) return;
      const wrap = document.createElement('div');
      wrap.className = 'cobj';
      wrap.style.cssText = '--x:' + it[1] + '%;--y:' + it[2] + '%;--w:' + it[3] + ';z-index:' + (i < 2 ? 1 : 3);
      wrap.appendChild(src.cloneNode(true));
      host.appendChild(wrap);
    });
  }

  /* ---------- Letras da marca ---------- */
  function split(el) {
    const t = el.textContent; el.textContent = '';
    el.setAttribute('aria-label', t);
    return Array.from(t).map(function (c, i) {
      const s = document.createElement('span');
      s.className = 'ch'; s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', i);
      s.textContent = c === ' ' ? '\u00A0' : c;
      el.appendChild(s); return s;
    });
  }

  /* ---------- Partículas douradas (Three.js) ---------- */
  function loadScript(src) {
    return new Promise(function (res, rej) {
      const s = document.createElement('script');
      s.src = src; s.async = true; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  function startDust() {
    if (!CONFIG.particles) return;
    loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js').then(function () {
      if (done || !window.THREE) return;
      const T = THREE, canvas = $('#dust');
      let renderer;
      try { renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: 'low-power' }); }
      catch (e) { return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      const scene = new T.Scene();
      const cam = new T.PerspectiveCamera(55, 1, 0.1, 100); cam.position.z = 6;
      const count = lite ? 70 : 170;
      const pos = new Float32Array(count * 3), spd = new Float32Array(count), ph = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 14; pos[i * 3 + 1] = (Math.random() - 0.5) * 8; pos[i * 3 + 2] = (Math.random() - 0.5) * 6;
        spd[i] = 0.12 + Math.random() * 0.3; ph[i] = Math.random() * 6.28;
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,248,224,1)'); gr.addColorStop(0.3, 'rgba(240,215,160,.7)'); gr.addColorStop(1, 'rgba(201,166,107,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      const mat = new T.PointsMaterial({ size: 0.1, map: new T.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
      const pts = new T.Points(geo, mat); scene.add(pts);

      function resize() {
        renderer.setSize(innerWidth, innerHeight, false);
        cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
      }
      resize(); addEventListener('resize', resize);

      let last = performance.now();
      renderer.setAnimationLoop(function (now) {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;
        for (let i = 0; i < count; i++) {
          pos[i * 3 + 1] += spd[i] * dt;
          pos[i * 3] += Math.sin(now * 0.0006 + ph[i]) * 0.0025;
          if (pos[i * 3 + 1] > 4.2) pos[i * 3 + 1] = -4.2;
        }
        geo.attributes.position.needsUpdate = true;
        pts.rotation.y = Math.sin(now * 0.0002) * 0.12;
        renderer.render(scene, cam);
      });

      dust = {
        mat: mat,
        stop: function () {
          renderer.setAnimationLoop(null); removeEventListener('resize', resize);
          geo.dispose(); mat.dispose(); renderer.dispose();
        }
      };
      if (window.gsap) gsap.to(mat, { opacity: 0.9, duration: 2.5, ease: 'power1.inOut' });
    }).catch(function () { /* sem partículas: a intro segue normalmente */ });
  }

  /* ---------- Modo movimento reduzido ---------- */
  function runReduced() {
    window.__lmIntroStarted = true;
    split($('#brandName'));
    intro.classList.add('is-reduced');
    setTimeout(function () { if (!done && !skipping) skip(); }, 2800);
  }

  /* ---------- Intro completa ---------- */
  function run() {
    window.__lmIntroStarted = true;
    if (!window.gsap) { finish(); return; }
    if ('inert' in site) site.inert = true;

    applyPhotos();
    buildComposition();
    const letters = split($('#brandName'));

    const q = function (s) { return $(s, intro); };
    const glow = q('.light--glow'), beams = q('.light--beams'), sheen = q('.sheen'), flash = q('.flash');
    const bench = q('#shotBench'), world = q('#world'), objs = $$('.o3d', intro);
    const proc = q('#shotProcess'), comp = q('#shotComp'), compCam = q('.comp__cam');
    const shade = q('.shade'), brand = q('.brand'), sweep = q('.sweep'), doors = q('.doors');
    const doorL = q('.door--l'), doorR = q('.door--r'), video = q('#introVideo');
    const reveals = $$('[data-reveal]', site);

    gsap.set(reveals, { autoAlpha: 0, y: 30 });
    startDust();

    tl = gsap.timeline({ onComplete: finish });
    tl.timeScale(CONFIG.speed);

    /* Luz champagne surgindo do escuro */
    tl.to(glow, { opacity: 1, duration: 2.6, ease: 'power1.inOut' }, 0)
      .to(beams, { opacity: 1, duration: 3, ease: 'power1.inOut' }, 0.6);

    let P; // instante em que termina a parte A (bancada + macros)

    if (CONFIG.videoSrc) {
      /* ===== MODO VÍDEO REAL ===== */
      video.src = CONFIG.videoSrc;
      if (CONFIG.videoPoster) video.poster = CONFIG.videoPoster;
      tl.to(video, { autoAlpha: 1, duration: 0.8 }, 0.3)
        .call(function () { const p = video.play(); if (p && p.catch) p.catch(function () {}); }, null, 0.3)
        .to({}, { duration: CONFIG.videoDuration }, 0.3)
        .to(video, { autoAlpha: 0, duration: 0.5 }, 0.3 + CONFIG.videoDuration - 0.3);
      P = 0.3 + CONFIG.videoDuration;
    } else {
      /* ===== CENA 1 — bancada de criação com câmera 3D ===== */
      const cam = { focus: -1100 };
      dofFn = function () {
        if (lite) return;
        const wz = gsap.getProperty(world, 'z');
        objs.forEach(function (o) {
          const b = Math.min(Math.abs((+o.dataset.z + wz) - cam.focus) / 110, 7);
          o.style.filter = b > 0.4 ? 'blur(' + b.toFixed(1) + 'px)' : '';
        });
      };
      gsap.ticker.add(dofFn);
      if (lite) objs.forEach(function (o) { if (+o.dataset.z < -700) o.style.filter = 'blur(2px)'; });

      const tP = 5.0;
      tl.to(bench, { autoAlpha: 1, duration: 2.2, ease: 'power1.inOut' }, 0.2)
        .fromTo(world, { z: -650, rotationY: -7, x: -50 }, { z: 280, rotationY: 6, x: 40, duration: tP + 0.3, ease: 'power1.inOut' }, 0.2)
        .fromTo(cam, { focus: -1100 }, { focus: -220, duration: tP + 0.3, ease: 'power1.inOut' }, 0.2)
        .fromTo(sheen, { xPercent: -70 }, { xPercent: 70, duration: 4.5, ease: 'power1.inOut' }, 1)
        /* respiro de luz entre as cenas */
        .to(flash, { opacity: 0.85, duration: 0.3, ease: 'power2.in' }, tP - 0.25)
        .set(bench, { autoAlpha: 0 }, tP + 0.05)
        .set(proc, { autoAlpha: 1 }, tP + 0.05)
        .call(function () { gsap.ticker.remove(dofFn); }, null, tP + 0.1)
        .to(flash, { opacity: 0, duration: 0.6, ease: 'power2.out' }, tP + 0.1);

      /* ===== CENA 2 — close-ups de personalização ===== */
      const mac = function (sel, inner, dur) {
        const el = q(sel), mc = $('.mac__cam', el), cap = $('.cap', el);
        return gsap.timeline()
          .fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power1.out' }, 0)
          .fromTo(mc, { scale: 1 }, { scale: 1.09, duration: dur + 0.6, ease: 'none' }, 0)
          .fromTo(cap, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 0.3)
          .add(inner(el), 0.15)
          .to(el, { autoAlpha: 0, duration: 0.4, ease: 'power1.in' }, dur);
      };

      const v1 = function (el) { // impressão da arte
        const sheet = $('.sheet', el), art = $('.sheet__art', el), head = $('.sheet__head', el);
        return gsap.timeline()
          .fromTo(sheet, { y: 60, rotation: -2, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 0.7, ease: 'power3.out' }, 0)
          .fromTo(art, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.0, ease: 'none' }, 0.45)
          .fromTo(head, { top: '0%', opacity: 1 }, { top: '100%', duration: 1.0, ease: 'none' }, 0.45)
          .to(head, { opacity: 0, duration: 0.2 }, 1.45);
      };
      const v2 = function (el) { // aplicação de detalhe (carimbo dourado)
        const card = $('.card', el), stamp = $('.stamp', el), foil = $('.foil', el), fl = $('.mflash', el);
        return gsap.timeline()
          .fromTo(card, { y: 40, opacity: 0, rotation: 3 }, { y: 0, opacity: 1, rotation: 0, duration: 0.6, ease: 'power3.out' }, 0)
          .fromTo(stamp, { yPercent: -260, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.in' }, 0.45)
          .to(stamp, { scale: 0.96, duration: 0.1, ease: 'power1.out' }, 0.9)
          .fromTo(fl, { opacity: 0 }, { opacity: 0.9, duration: 0.1 }, 0.9)
          .to(fl, { opacity: 0, duration: 0.5 }, 1.0)
          .fromTo(foil, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.35 }, 0.9)
          .to(stamp, { yPercent: -260, opacity: 0, scale: 1, duration: 0.5, ease: 'power2.inOut' }, 1.1);
      };
      const v3 = function (el) { // gravação de nome
        const plate = $('.plate', el), txt = $('.engrave__txt', el), sp = $('.spark', el), sub = $('.engrave__sub', el);
        return gsap.timeline()
          .fromTo(plate, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6 }, 0)
          .fromTo(txt, { clipPath: 'inset(-30% 100% -30% 0)' }, { clipPath: 'inset(-30% 0% -30% 0)', duration: 1.0, ease: 'power1.inOut' }, 0.4)
          .fromTo(sp, { left: '0%', opacity: 1 }, { left: '100%', duration: 1.0, ease: 'power1.inOut' }, 0.4)
          .to(sp, { opacity: 0, duration: 0.2 }, 1.35)
          .fromTo(sub, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5 }, 1.3);
      };
      const v4 = function (el) { // embalagem do presente
        const svg = $('.wrap', el), paper = $('.wrap__paper', el), rv = $('.wrap__rv', el), rh = $('.wrap__rh', el);
        return gsap.timeline()
          .fromTo(svg, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 }, 0)
          .fromTo(paper, { scaleX: 0, svgOrigin: '40 145' }, { scaleX: 1, duration: 0.8, ease: 'power2.inOut' }, 0.4)
          .fromTo(rv, { scaleY: 0, svgOrigin: '150 70' }, { scaleY: 1, duration: 0.6, ease: 'power2.out' }, 1.1)
          .fromTo(rh, { scaleX: 0, svgOrigin: '40 145' }, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, 1.3);
      };
      const v5 = function (el) { // laço finalizado
        const band = $('.b-band', el), tails = $$('.b-tail', el), loops = $$('.b-loop', el), knot = $('.b-knot', el);
        return gsap.timeline()
          .fromTo(band, { scaleX: 0, svgOrigin: '150 110' }, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, 0)
          .fromTo(tails, { scaleY: 0, svgOrigin: '150 116' }, { scaleY: 1, duration: 0.6, stagger: 0.06, ease: 'power2.out' }, 0.3)
          .fromTo(loops, { scale: 0, svgOrigin: '150 110' }, { scale: 1, duration: 0.9, stagger: 0.08, ease: 'elastic.out(1,.55)' }, 0.45)
          .fromTo(knot, { scale: 0, svgOrigin: '150 112' }, { scale: 1, duration: 0.5, ease: 'back.out(2)' }, 0.4);
      };

      let cur = tP + 0.1;
      [['#m1', v1, 1.8], ['#m2', v2, 1.75], ['#m3', v3, 1.9], ['#m4', v4, 2.1], ['#m5', v5, 1.9]].forEach(function (m) {
        tl.add(mac(m[0], m[1], m[2]), cur);
        cur += m[2] - 0.3;
      });
      P = cur + 0.3;
    }

    /* ===== TRANSIÇÃO PRINCIPAL — papel especial + fita de cetim ===== */
    const S = P - 0.2;
    const ribbon = q('.sweep__ribbon'), gold = q('.sweep__gold'), paper = q('.sweep__paper');
    tl.set(sweep, { autoAlpha: 1 }, S)
      .fromTo(ribbon, { x: '105vw' }, { x: '-285vw', duration: 1.5, ease: 'power2.inOut' }, S)
      .fromTo(gold, { x: '105vw' }, { x: '-285vw', duration: 1.45, ease: 'power2.inOut' }, S + 0.08)
      .fromTo(paper, { x: '105vw', rotationY: -12 }, { x: '-175vw', rotationY: 6, duration: 1.75, ease: 'power2.inOut' }, S + 0.22)
      .set(proc, { autoAlpha: 0 }, S + 1.08)
      .set(video, { autoAlpha: 0 }, S + 1.08)
      .set(comp, { autoAlpha: 1 }, S + 1.08)
      .set(sweep, { autoAlpha: 0 }, S + 2.1);

    /* Composição premium se organizando atrás do papel */
    const cobjs = $$('.cobj > *', intro);
    tl.fromTo(compCam, { scale: 1.16 }, { scale: 1, duration: 4, ease: 'power2.out' }, S + 1.08)
      .fromTo(cobjs, { y: 90, opacity: 0, rotation: function () { return gsap.utils.random(-7, 7); } },
        { y: 0, opacity: 1, rotation: 0, duration: 1.1, stagger: 0.09, ease: 'back.out(1.3)' }, S + 1.5);

    /* ===== REVELAÇÃO DA MARCA ===== */
    const B = S + 2.3;
    tl.to(shade, { opacity: 1, duration: 1.2, ease: 'power1.inOut' }, B)
      .set(brand, { autoAlpha: 1 }, B + 0.1)
      .to(q('.brand__mono circle'), { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, B + 0.1)
      .from(q('.brand__mono text'), { opacity: 0, duration: 0.9 }, B + 0.6)
      .fromTo(letters, { opacity: 0, y: 34, filter: 'blur(12px)', scale: 1.08 },
        { opacity: 1, y: 0, filter: 'blur(0px)', scale: 1, duration: 1.1, stagger: 0.055, ease: 'power3.out' }, B + 0.5)
      .fromTo(q('.brand__sub'), { opacity: 0, letterSpacing: '1.2em' }, { opacity: 1, letterSpacing: '0.62em', duration: 1.4, ease: 'power2.out' }, B + 1.3)
      .to(q('.brand__line'), { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, B + 1.9)
      .fromTo(q('.brand__tag'), { opacity: 0, y: 14, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.2, ease: 'power2.out' }, B + 2.2)
      .to(brand, { opacity: 0, y: -10, duration: 0.7, ease: 'power1.in' }, B + 4.6)
      .to(shade, { opacity: 0, duration: 0.8 }, B + 4.7);

    /* ===== TRANSIÇÃO PARA O SITE — câmera entra no presente ===== */
    const G = B + 5.3;
    const hero = q('.cobj--hero'), knot = q('#giftKnot');
    tl.call(function () {
        if (!knot) return;
        const r = knot.getBoundingClientRect();
        gsap.set(compCam, { transformOrigin: (r.left + r.width / 2) + 'px ' + (r.top + r.height / 2) + 'px' });
      }, null, G - 0.05)
      .to($$('.cobj', intro).filter(function (n) { return n !== hero; }), { opacity: 0, duration: 0.8, ease: 'power1.in' }, G)
      .to(compCam, { scale: 11, duration: 2.4, ease: 'power3.in' }, G)
      .to(flash, { opacity: 1, duration: 0.45, ease: 'power2.in' }, G + 2.0)
      .call(function () { intro.classList.add('is-doors'); }, null, G + 2.45)
      .set(doors, { autoAlpha: 1 }, G + 2.45)
      .set(intro, { backgroundColor: 'transparent' }, G + 2.45)
      .set(site, { autoAlpha: 1 }, G + 2.45)
      .to(flash, { opacity: 0, duration: 0.7, ease: 'power2.out' }, G + 2.5);

    const O = G + 2.9; // o presente se abre e a home aparece
    tl.to(doorL, { xPercent: -101, duration: 1.5, ease: 'power3.inOut' }, O)
      .to(doorR, { xPercent: 101, duration: 1.5, ease: 'power3.inOut' }, O)
      .fromTo($('.hero__bg', site) || site, { scale: 1.12 }, { scale: 1, duration: 2.2, ease: 'power2.out' }, O)
      .to(reveals, { autoAlpha: 1, y: 0, duration: 1.0, stagger: 0.09, ease: 'power2.out' }, O + 0.55)
      .call(finish, null, O + 2.2);
  }

  /* ---------- Início ---------- */
  if (reduce) { runReduced(); return; }

  const fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 1800); })]).then(run);
})();
