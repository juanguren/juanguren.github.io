(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const store = {
    get: (k) => {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },
    set: (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch (e) {}
    },
  };

  let theme = root.dataset.theme === "night" ? "night" : "day";
  let lang = root.lang === "es" ? "es" : "en";

  /* ====================================================================
     Spanish. English lives in the HTML itself (data-i18n keys); this is
     the faithful translation of every line of copy on the page.
     ==================================================================== */
  const ES = {
    skip: "Saltar al contenido",
    brand_aria: "JFA, volver arriba",
    nav_aria: "Principal",
    nav_about: "Sobre mí",
    nav_work: "Trabajo",
    nav_contact: "Contacto",
    hello: "Hola, soy",
    tagline: "Historias, comunidades y sistemas regenerativos por",
    intro:
      "Soy un <b>Narrador de Historias, Estratega Narrativo e Ingeniero de Software</b> inspirado por la belleza del mundo. Me atraen los sistemas de impacto positivo a través del amor, la cultura, la empatía, la sabiduría ancestral, la tecnología y la economía y, en general, la esperanza infinita.",
    get_in_touch: "Ponte en contacto",
    resume: "Currículum",
    hint_day: "Pasa entre el pasto. Haz clic para soplar las semillas.",
    hint_night: "Haz clic donde quieras para plantar una espora",
    about_h: "Sobre <em>Mí</em>",
    about_lead:
      "Juan es narrador de historias y estratega narrativo; trabaja en la intersección entre la sabiduría ancestral y los desafíos sociales y ecológicos contemporáneos. Formado en ingeniería, tecnología climática, contabilidad de carbono y negocios, e igualmente en el relato, la ceremonia y la sabiduría viva. Se mueve entre mundos guiado por un profundo llamado a nutrir futuros arraigados en la unidad, la esperanza, la naturaleza y el juego.",
    about_fellow:
      'Fellow del <a href="https://www.bio-leadership.org/" target="_blank" rel="noopener">Bio Leadership Project</a> y miembro fundador del <a href="https://climatebase.org/fellowship" target="_blank" rel="noopener">Climatebase Fellowship</a>.',
    about_rest:
      "Practicante activo de Vipassana. Me encanta compartir historias, respirar, cantar, bailar y andar en bicicleta por las montañas. Actualmente aprendo sobre construcción de comunidad, narrativas, economías del bienestar y escritura creativa. ⚡",
    work_h: "Algunas Cosas <em>Que He Construido</em>",
    kindo_alt: "Encuentro de la comunidad Kindo, “Somos fruto y raíz”",
    kindo_desc:
      "Comunidad hispanohablante y catalizador de regeneración. Mostramos historias de personas que construyen hoy un futuro regenerativo. <br />Luego nos asociamos con ellas para generar cambio.",
    kindo_t1: "Esperanza",
    kindo_t2: "Escritura creativa",
    kindo_t3: "Alianzas estratégicas",
    kindo_t4: "Construcción de comunidad",
    kindo_t5: "Narración de historias",
    bookportal_alt: "Captura de pantalla de BookPortal",
    bookportal_desc: "Una dApp para compartir tus libros favoritos en la Blockchain. (Rinkeby)",
    gifos_alt: "Captura de pantalla de gifOS",
    gifos_desc: "Una aplicación retro para crear GIFs y buscarlos",
    l_code: "Código",
    l_live: "En vivo",
    contact_h: "¡Estamos en <em>Contacto</em>!",
    contact_p:
      "Mi bandeja de entrada siempre está abierta. <br />¿Quieres charlar? <br />¿Tener un buen debate o hablar de una oportunidad?",
    say_hello: "¡Hola! 👋",
    quote: "Otro mundo no solo es posible, ya está en camino. En un día tranquilo, puedo escucharla respirando.",
    built: "Hecho con ❤️‍🔥 por Juan Felipe Aranguren",
  };
  const TEXT = {
    en: {
      title: "Juan Felipe Aranguren | Storyteller, Narrative Strategist & Engineer",
      desc: "Juan Felipe Aranguren: purpose-driven storyteller, narrative strategist and engineer creating and scaling positive systems.",
      words: ["impact.", "good.", "purpose."],
      toNight: "Switch to night mode",
      toDay: "Switch to day mode",
      toLang: "Cambiar a español",
    },
    es: {
      title: "Juan Felipe Aranguren | Narrador de Historias, Estratega Narrativo e Ingeniero",
      desc: "Juan Felipe Aranguren: narrador de historias, estratega narrativo e ingeniero guiado por un propósito, que crea y escala sistemas positivos.",
      words: ["impacto.", "justicia.", "propósito."],
      toNight: "Cambiar al modo nocturno",
      toDay: "Cambiar al modo diurno",
      toLang: "Switch to English",
    },
  };

  const i18nEls = [...document.querySelectorAll("[data-i18n]")];
  const altEls = [...document.querySelectorAll("[data-i18n-alt]")];
  const ariaEls = [...document.querySelectorAll("[data-i18n-aria]")];
  i18nEls.forEach((el) => (el.dataset.en = el.innerHTML));
  altEls.forEach((el) => (el.dataset.en = el.getAttribute("alt")));
  ariaEls.forEach((el) => (el.dataset.en = el.getAttribute("aria-label")));
  const metaDesc = document.querySelector('meta[name="description"]');
  const themeBtn = document.getElementById("themeToggle");
  const langBtn = document.getElementById("langToggle");
  const rotator = document.getElementById("rotator");
  let wordIndex = 0;

  const refreshLabels = () => {
    themeBtn.setAttribute("aria-checked", theme === "night" ? "true" : "false");
    themeBtn.setAttribute("aria-label", theme === "night" ? TEXT[lang].toDay : TEXT[lang].toNight);
    langBtn.setAttribute("aria-label", TEXT[lang].toLang);
    langBtn.setAttribute("lang", lang === "en" ? "es" : "en");
  };

  /* every word sits in the same grid cell, only one is visible: the box is always as wide as the
     longest word, so the line breaks the same way for all of them and nothing below ever moves */
  const renderWords = () => {
    rotator.innerHTML = TEXT[lang].words.map((w, i) => `<span${i === wordIndex ? ' class="on"' : ""}>${w}</span>`).join("");
  };
  const showWord = (i) => {
    wordIndex = i;
    [...rotator.children].forEach((el, j) => el.classList.toggle("on", j === i));
  };

  const applyLang = () => {
    root.lang = lang;
    const es = lang === "es";
    i18nEls.forEach((el) => {
      el.innerHTML = es && ES[el.dataset.i18n] !== undefined ? ES[el.dataset.i18n] : el.dataset.en;
    });
    altEls.forEach((el) => el.setAttribute("alt", es && ES[el.dataset.i18nAlt] ? ES[el.dataset.i18nAlt] : el.dataset.en));
    ariaEls.forEach((el) => el.setAttribute("aria-label", es && ES[el.dataset.i18nAria] ? ES[el.dataset.i18nAria] : el.dataset.en));
    document.title = TEXT[lang].title;
    if (metaDesc) metaDesc.setAttribute("content", TEXT[lang].desc);
    if (rotator) renderWords();
    refreshLabels();
  };

  /* rotating word */
  if (rotator) {
    setInterval(() => {
      rotator.classList.add("is-out");
      setTimeout(() => {
        showWord((wordIndex + 1) % TEXT[lang].words.length);
        rotator.classList.remove("is-out");
      }, 350);
    }, 2200);
  }

  /* ====================================================================
     DAY · the meadow. Blades are springs that lean with the wind and part
     around the pointer. The lower part of each blade barely moves, like
     real grass; the upper part carries the motion. Dandelions release
     their seeds when you get close or click. The finale has fireflies.
     ==================================================================== */
  const PALETTES = {
    1: ["#c9cf9d", "#a6b58a", "#8aa46a", "#6f8b58", "#4f7048", "#2f4a35"],
    2: ["#d6dfc0", "#b9c79a", "#a6b58a", "#8aa46a"],
    3: ["#3c5a40", "#4a6b47", "#5d7f52", "#6f8b58"],
  };
  const pointer = { x: -9999, y: -9999 };
  window.addEventListener(
    "pointermove",
    (e) => {
      /* a finger dragging to scroll must not push the grass: only mouse and pen do */
      if (e.pointerType === "touch") return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    },
    { passive: true }
  );
  document.addEventListener("pointerleave", () => {
    pointer.x = pointer.y = -9999;
  });
  const small = () => window.innerWidth < 700;
  const HINGE = 0.42; /* height of the blade where the upper, freer part begins */
  const BASE_SWAY = 0.05; /* how much of the tip's movement the lower part follows (5%) */

  class Meadow {
    constructor(host) {
      this.host = host;
      this.canvas = host.querySelector("canvas.field");
      this.ctx = this.canvas.getContext("2d");
      this.stage = +host.dataset.stage;
      this.visible = true;
      this.blades = [];
      this.seeds = [];
      this.dandelions = [];
      this.flowers = [];
      this.flies = [];
      this.W = 0;
      this.H = 0;
      this.resize();
      if ("ResizeObserver" in window) new ResizeObserver(() => this.resize()).observe(host);
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(([en]) => (this.visible = en.isIntersecting), { rootMargin: "80px" }).observe(host);
      }
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = this.host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      this.W = r.width;
      this.H = r.height;
      this.canvas.width = Math.round(this.W * dpr);
      this.canvas.height = Math.round(this.H * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.build();
      if (reduce && theme === "day") this.draw(0);
    }

    build() {
      const pal = PALETTES[this.stage];
      const { W, H } = this;
      const maxH =
        this.stage === 1 ? Math.min(H * 0.36, small() ? 190 : 300) : this.stage === 2 ? Math.min(H * 0.8, 120) : Math.min(H * 0.3, 190);
      const step = small() ? 7 : 5;
      const layers = pal.length;
      this.blades = [];
      for (let l = 0; l < layers; l++) {
        for (let x = -10 + rand(0, step); x < W + 10; x += step * rand(0.6, 1.4)) {
          this.blades.push({
            x,
            base: H + 4,
            h: maxH * 0.9 * rand(0.45, 1) * (0.62 + (l / layers) * 0.38), /* grass 10% lower; dandelions keep their height (still based on maxH) */
            w: rand(3, 6.5),
            color: pal[l],
            bend: 0,
            vel: 0,
            phase: rand(0, 6.28),
          });
        }
      }

      /* two dandelions, taller than the grass so the seed heads show above it, and three
         flowers about 28% lower than the dandelions so they never compete with them */
      this.dandelions = [];
      this.flowers = [];
      if (this.stage === 1) {
        const sm = small();
        const fr = sm ? [0.6, 0.88] : [0.71, 0.9];
        fr.forEach((f) => {
          const h = maxH * (sm ? rand(1.15, 1.35) : rand(1.15, 1.6));
          const seeds = [];
          for (let i = 0; i < 22; i++) seeds.push({ a: (i / 22) * Math.PI * 2 + rand(-0.1, 0.1), l: rand(11, 16) });
          this.dandelions.push({ x: W * f, h, seeds, released: false, regrow: 0, bend: 0, vel: 0 });
        });
        const dh = this.dandelions.reduce((a, d) => a + d.h, 0) / this.dandelions.length;
        const spots = sm ? [0.3, 0.45, 0.74] : [0.5, 0.6, 0.81]; /* one in the old left spot, one on each side of the middle dandelion */
        const tints = ["#e4795c", "#ec8fa0", "#a690d4"];
        spots.forEach((f, i) => {
          this.flowers.push({
            x: W * (f + rand(-0.008, 0.008)),
            h: dh * 0.72 * rand(0.95, 1.05),
            r: sm ? 7.5 : 9.5,
            color: tints[i],
            rot: rand(0, 6.28),
            leaf: Math.random() < 0.5 ? -1 : 1,
            bend: 0,
            vel: 0,
          });
        });
      }

      this.flies = [];
      if (this.stage === 3) {
        const n = small() ? 14 : 26;
        for (let i = 0; i < n; i++) {
          this.flies.push({ x: rand(0, W), y: rand(H * 0.2, H), a: rand(0, 6.28), s: rand(0.15, 0.45), p: rand(0, 6.28) });
        }
      }
    }

    wind(x, t) {
      return Math.sin(t * 0.00026 + x * 0.0032) * 0.32 + Math.sin(t * 0.00042 + x * 0.007) * 0.1;
    }

    release(d, px, py) {
      if (d.released) return;
      d.released = true;
      d.regrow = 14;
      d.seeds.forEach((s) => this.spawnSeed(px + Math.cos(s.a) * 8, py + Math.sin(s.a) * 8, rand(-0.4, 1.2), rand(-1.1, -0.2)));
    }

    spawnSeed(x, y, vx, vy) {
      if (this.seeds.length > 140) this.seeds.shift();
      this.seeds.push({ x, y, vx, vy, life: rand(5, 9), age: 0, s: rand(5, 9), ph: rand(0, 6.28) });
    }

    onPointerDown(clientX, clientY) {
      const r = this.canvas.getBoundingClientRect();
      const x = clientX - r.left;
      const y = clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return;
      let near = false;
      this.dandelions.forEach((d) => {
        const hx = d.x + d.bend;
        const hy = this.H - d.h;
        if (Math.hypot(hx - x, hy - y) < 90) {
          this.release(d, hx, hy);
          near = true;
        }
      });
      if (!near && this.stage !== 2) {
        for (let i = 0; i < 10; i++) this.spawnSeed(x + rand(-10, 10), y + rand(-10, 10), rand(-0.5, 1.4), rand(-1.2, -0.3));
      }
    }

    draw(t, dt = 0.016) {
      const { ctx, W, H } = this;
      ctx.clearRect(0, 0, W, H);

      const r = this.canvas.getBoundingClientRect();
      const rawX = pointer.x - r.left;
      const rawY = pointer.y - r.top;
      const inside = rawX > -60 && rawX < r.width + 60 && rawY > -160 && rawY < r.height + 60;
      /* the "breath" follows the pointer with a lag, and fades in and out instead of switching on */
      if (inside) {
        if (this.sx === undefined) {
          this.sx = rawX;
          this.sy = rawY;
        }
        this.sx += (rawX - this.sx) * 0.07;
        this.sy += (rawY - this.sy) * 0.07;
      }
      this.influence = (this.influence || 0) + ((inside ? 1 : 0) - (this.influence || 0)) * 0.06;
      const px = this.sx === undefined ? -9999 : this.sx;
      const py = this.sy === undefined ? -9999 : this.sy;
      const R = 190;

      /* dandelions (behind the front grass) */
      this.dandelions.forEach((d) => {
        const target = this.wind(d.x, t) * d.h * 0.22;
        d.vel += (target - d.bend) * 0.01;
        d.vel *= 0.85;
        d.bend += d.vel;
        const hx = d.x + d.bend;
        const hy = H - d.h;
        if (!d.released && Math.hypot(px - hx, py - hy) < 46) this.release(d, hx, hy);
        if (d.released) {
          d.regrow -= dt;
          if (d.regrow <= 0) d.released = false;
        }
        const mx = d.x + d.bend * BASE_SWAY;
        ctx.strokeStyle = "#5a7a4a";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(d.x, H + 4);
        ctx.lineTo(mx, H - d.h * HINGE);
        ctx.quadraticCurveTo(mx + (d.bend - d.bend * BASE_SWAY) * 0.3, H - d.h * 0.72, hx, hy);
        ctx.stroke();
        if (!d.released) {
          ctx.strokeStyle = "rgba(255,250,235,.95)";
          ctx.fillStyle = "rgba(255,250,235,.95)";
          ctx.lineWidth = 1;
          d.seeds.forEach((s) => {
            const ex = hx + Math.cos(s.a) * s.l;
            const ey = hy + Math.sin(s.a) * s.l;
            ctx.beginPath();
            ctx.moveTo(hx, hy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(ex, ey, 1.8, 0, 6.28);
            ctx.fill();
          });
        }
        ctx.fillStyle = "#7a6a3a";
        ctx.beginPath();
        ctx.arc(hx, hy, 3, 0, 6.28);
        ctx.fill();
      });

      /* flowers (also behind the front grass): stem, one leaf, six rounded petals */
      this.flowers.forEach((f) => {
        const target = this.wind(f.x, t) * f.h * 0.22;
        f.vel += (target - f.bend) * 0.01;
        f.vel *= 0.85;
        f.bend += f.vel;
        const hx = f.x + f.bend;
        const hy = H - f.h;
        const mx = f.x + f.bend * BASE_SWAY;
        ctx.strokeStyle = "#5a7a4a";
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(f.x, H + 4);
        ctx.lineTo(mx, H - f.h * HINGE);
        ctx.quadraticCurveTo(mx + (f.bend - f.bend * BASE_SWAY) * 0.3, H - f.h * 0.72, hx, hy);
        ctx.stroke();
        ctx.fillStyle = "#5f8450";
        ctx.beginPath();
        ctx.ellipse(f.x + f.bend * 0.12 + f.leaf * 6, H - f.h * 0.5, 7.5, 2.7, f.leaf * -0.55, 0, 6.28);
        ctx.fill();
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(f.rot + f.bend * 0.012);
        ctx.fillStyle = f.color;
        for (let i = 0; i < 6; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.ellipse(f.r * 0.72, 0, f.r * 0.62, f.r * 0.42, 0, 0, 6.28);
          ctx.fill();
        }
        ctx.fillStyle = "#f4c95d";
        ctx.beginPath();
        ctx.arc(0, 0, f.r * 0.36, 0, 6.28);
        ctx.fill();
        ctx.fillStyle = "rgba(122,82,30,.55)";
        ctx.beginPath();
        ctx.arc(0, 0, f.r * 0.14, 0, 6.28);
        ctx.fill();
        ctx.restore();
      });

      /* grass */
      let lastColor = "";
      this.blades.forEach((b) => {
        let target = (this.wind(b.x, t) + Math.sin(t * 0.0008 + b.phase) * 0.04) * b.h * 0.32;
        const dx = b.x - px;
        const dy = b.base - b.h * 0.5 - py;
        const dist = Math.hypot(dx, dy);
        if (dist < R) {
          const k = 1 - dist / R;
          target += Math.sign(dx || 1) * k * k * (3 - 2 * k) * b.h * 0.62 * this.influence;
        }
        /* heavily damped spring: eases toward the target without bouncing */
        b.vel += (target - b.bend) * 0.013;
        b.vel *= 0.84;
        b.bend += b.vel;

        if (b.color !== lastColor) {
          ctx.fillStyle = b.color;
          lastColor = b.color;
        }
        const x0 = b.x;
        const y0 = b.base;
        const tx = x0 + b.bend;
        const ty = y0 - b.h;
        const hy = y0 - b.h * HINGE;
        const hx = x0 + b.bend * BASE_SWAY; /* the lower half only leans a little */
        const cx = hx + (b.bend - b.bend * BASE_SWAY) * 0.3;
        const cy = hy - b.h * 0.3;
        ctx.beginPath();
        ctx.moveTo(x0 - b.w / 2, y0);
        ctx.lineTo(hx - b.w * 0.36, hy);
        ctx.quadraticCurveTo(cx - b.w * 0.36, cy, tx, ty);
        ctx.quadraticCurveTo(cx + b.w * 0.36, cy, hx + b.w * 0.36, hy);
        ctx.lineTo(x0 + b.w / 2, y0);
        ctx.fill();
      });

      /* floating seeds */
      for (let i = this.seeds.length - 1; i >= 0; i--) {
        const s = this.seeds[i];
        s.age += dt;
        if (s.age > s.life) {
          this.seeds.splice(i, 1);
          continue;
        }
        s.vx += this.wind(s.x, t) * 0.012 + Math.sin(t * 0.002 + s.ph) * 0.01;
        s.vy += -0.004 + Math.sin(t * 0.003 + s.ph) * 0.006;
        s.vx *= 0.985;
        s.vy *= 0.985;
        s.x += s.vx;
        s.y += s.vy;
        const a = Math.min(1, (s.life - s.age) / 1.5) * 0.95;
        ctx.strokeStyle = this.stage === 3 ? `rgba(255,236,170,${a})` : `rgba(255,250,235,${a})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const ang = -1.57 + (k - 2) * 0.55;
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x + Math.cos(ang) * s.s, s.y + Math.sin(ang) * s.s);
        }
        ctx.stroke();
        ctx.fillStyle = `rgba(122,106,58,${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.4, 0, 6.28);
        ctx.fill();
      }

      /* fireflies */
      this.flies.forEach((f) => {
        const dx = px - f.x;
        const dy = py - f.y;
        const d = Math.hypot(dx, dy);
        if (d < 220 && d > 1) f.a += Math.sin(Math.atan2(dy, dx) - f.a) * 0.03;
        f.a += Math.sin(t * 0.0011 + f.p) * 0.04;
        f.x += Math.cos(f.a) * f.s;
        f.y += Math.sin(f.a) * f.s;
        if (f.x < -20) f.x = W + 20;
        if (f.x > W + 20) f.x = -20;
        if (f.y < H * 0.1) f.a = Math.abs(f.a);
        if (f.y > H) f.a = -Math.abs(f.a);
        const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.003 + f.p));
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 16);
        g.addColorStop(0, `rgba(255,233,166,${0.85 * glow})`);
        g.addColorStop(1, "rgba(255,233,166,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 16, 0, 6.28);
        ctx.fill();
      });
    }
  }

  const meadows = [...document.querySelectorAll(".meadow-host")].map((h) => new Meadow(h));

  /* ====================================================================
     NIGHT · the mycelium. Scrolling slowly turns the warm soil into night:
     sky colours, stars, moon, hills and fireflies. The interactive network
     is alive only while the first section is on screen. Never more than 3
     colonies: two on arrival, each click plants one, the 4th fades the 1st.
     ==================================================================== */
  const stars = document.getElementById("stars");
  for (let i = 0; i < 90; i++) {
    const s = document.createElement("span");
    const size = Math.random() < 0.15 ? 3 : Math.random() < 0.5 ? 2 : 1.2;
    s.style.cssText = `left:${rand(0, 100)}%;top:${rand(0, 100)}%;width:${size}px;height:${size}px;animation-delay:${-rand(0, 4)}s;animation-duration:${rand(3, 6)}s`;
    stars.appendChild(s);
  }
  const flies = document.getElementById("fireflies");
  for (let i = 0; i < 26; i++) {
    const f = document.createElement("span");
    f.className = "firefly";
    f.style.cssText = `--x:${rand(2, 98)}%;--y:${rand(10, 90)}%;--dx:${rand(-70, 70)}px;--dy:${rand(-55, 55)}px;--d:${rand(7, 14)}s;--delay:${-rand(0, 10)}s`;
    flies.appendChild(f);
  }

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const KEYS = [
    { s: 0, top: hex("#1d1510"), bot: hex("#1d1510") },
    { s: 0.3, top: hex("#21171a"), bot: hex("#2e1d1f") },
    { s: 0.62, top: hex("#251c2c"), bot: hex("#3b2a3e") },
    { s: 1, top: hex("#1c1b30"), bot: hex("#3a2c45") },
  ];
  const sample = (s) => {
    let i = 0;
    while (i < KEYS.length - 2 && s > KEYS[i + 1].s) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const e = smooth(a.s, b.s, s);
    const mix = (p) => `rgb(${a[p].map((v, k) => Math.round(v + (b[p][k] - v) * e)).join(",")})`;
    return { top: mix("top"), bot: mix("bot") };
  };
  const applyScene = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const s = clamp01(window.scrollY / max);
    const c = sample(s);
    root.style.setProperty("--sky-top", c.top);
    root.style.setProperty("--sky-bottom", c.bot);
    root.style.setProperty("--night", smooth(0.22, 0.8, s).toFixed(3));
    root.style.setProperty("--moon", smooth(0.45, 0.88, s).toFixed(3));
    root.style.setProperty("--hills", smooth(0.32, 0.85, s).toFixed(3));
    root.style.setProperty("--fly", smooth(0.58, 0.95, s).toFixed(3));
  };

  const host = document.getElementById("mycelium");
  const hero = document.getElementById("top");
  const MAX_COLONIES = 3;
  const POOL = MAX_COLONIES + 1; /* one spare so a fading colony never blocks a new one */
  const TIPS_PER_COLONY = 26;
  const CROWD_RADIUS = 260; /* a click this close to another colony grows a much smaller one */
  const FADE_MS = 1800;
  const COLORS = ["241,230,208", "241,230,208", "241,230,208", "159,194,122", "233,162,59"];
  let W = window.innerWidth;
  let H = window.innerHeight;
  let tick = 0;
  let heroOn = true;

  const layers = [];
  for (let i = 0; i < POOL; i++) {
    const canvas = document.createElement("canvas");
    host.appendChild(canvas);
    layers.push({ canvas, ctx: canvas.getContext("2d"), busy: false, timer: 0 });
  }
  let colonies = []; /* oldest first */

  const clearLayer = (layer) => layer.ctx.clearRect(0, 0, W, H);
  const takeLayer = () => {
    let layer = layers.find((l) => !l.busy);
    if (!layer) {
      layer = layers.find((l) => l.timer) || layers[0];
      clearTimeout(layer.timer);
    }
    layer.timer = 0;
    layer.busy = true;
    clearLayer(layer);
    layer.canvas.style.transition = "none";
    layer.canvas.style.opacity = "1";
    layer.canvas.offsetHeight; /* flush, so the next fade-out animates */
    layer.canvas.style.transition = "";
    return layer;
  };
  const retire = (colony) => {
    const layer = colony.layer;
    layer.canvas.style.opacity = "0";
    layer.timer = setTimeout(() => {
      clearLayer(layer);
      layer.busy = false;
      layer.timer = 0;
    }, FADE_MS + 100);
  };
  const addTip = (colony, x, y, a, gen = 0) => {
    if (colony.tips.length >= colony.cap) return;
    colony.tips.push({
      x,
      y,
      a,
      gen,
      life: rand(260, 480) / (1 + gen * 0.3),
      speed: rand(0.45, 0.85),
      c: COLORS[(Math.random() * COLORS.length) | 0],
    });
  };
  const plant = (x, y) => {
    if (colonies.length >= MAX_COLONIES) retire(colonies.shift());
    /* the closer to another colony, the fewer threads it gets */
    let near = Infinity;
    for (const c of colonies) near = Math.min(near, Math.hypot(c.x - x, c.y - y));
    const crowd = clamp01(1 - near / CROWD_RADIUS);
    const layer = takeLayer();
    const colony = { layer, x, y, tips: [], crowd, cap: Math.max(6, Math.round(TIPS_PER_COLONY * (1 - 0.75 * crowd))) };
    const n = crowd > 0.55 ? 2 : crowd > 0.2 ? 3 : 4;
    const a0 = Math.random() * Math.PI * 2;
    for (let i = 0; i < n; i++) addTip(colony, x, y, a0 + (i * Math.PI * 2) / n + rand(-0.3, 0.3));
    layer.ctx.beginPath();
    layer.ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    layer.ctx.fillStyle = "rgba(233,162,59,.7)";
    layer.ctx.fill();
    colonies.push(colony);
    return colony;
  };
  const nearestOther = (colony, x, y) => {
    let best = null;
    let bd = Infinity;
    for (const c of colonies) {
      if (c === colony) continue;
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    return best;
  };
  /* Where the text is, so the network stays faint (and sparse) behind it.
     Measured line by line, refreshed every few ticks as the page scrolls or re-wraps. */
  const textSel = ".hero-text .hello, .hero-text .name, .hero-text .tagline, .hero-text .intro, .hero-text .hint-night";
  const textRange = document.createRange();
  let textRects = [];
  const refreshTextRects = () => {
    const pad = 16;
    const out = [];
    const add = (r) => {
      if (r.width > 2 && r.bottom > 0 && r.top < window.innerHeight) {
        out.push({ l: r.left - pad, t: r.top - pad * 0.7, r: r.right + pad, b: r.bottom + pad * 0.7 });
      }
    };
    document.querySelectorAll(textSel).forEach((el) => {
      textRange.selectNodeContents(el);
      for (const r of textRange.getClientRects()) add(r);
    });
    document.querySelectorAll(".hero-text .btn").forEach((el) => add(el.getBoundingClientRect()));
    textRects = out;
  };
  const textAt = (x, y) => {
    for (const r of textRects) if (x > r.l && x < r.r && y > r.t && y < r.b) return r;
    return null;
  };

  const stepTip = (colony, tp) => {
    const ctx = colony.layer.ctx;
    tp.a += (Math.sin(tick * 0.009 + tp.x * 0.012) + Math.cos(tick * 0.007 + tp.y * 0.013)) * 0.014 + rand(-0.04, 0.04);

    const other = nearestOther(colony, tp.x, tp.y);
    if (other) {
      let diff = Math.atan2(other.y - tp.y, other.x - tp.x) - tp.a;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      tp.a += diff * 0.012;
    }
    const dx = pointer.x - tp.x;
    const dy = pointer.y - tp.y;
    const d = Math.hypot(dx, dy);
    if (d < 260) {
      let diff = Math.atan2(dy, dx) - tp.a;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      tp.a += diff * 0.022 * (1 - d / 260);
    }

    /* over the text: drift away from it, and draw almost nothing */
    const over = textAt(tp.x, tp.y);
    if (over) {
      let diff = Math.atan2(tp.y - (over.t + over.b) / 2, tp.x - (over.l + over.r) / 2) - tp.a;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      tp.a += diff * 0.05;
    }

    const nx = tp.x + Math.cos(tp.a) * tp.speed * 1.4;
    const ny = tp.y + Math.sin(tp.a) * tp.speed * 1.4;
    ctx.beginPath();
    ctx.moveTo(tp.x, tp.y);
    ctx.lineTo(nx, ny);
    const alpha = Math.max(0.09, 0.22 - tp.gen * 0.04) * (over ? 0.3 : 1);
    ctx.strokeStyle = `rgba(${tp.c},${alpha})`;
    ctx.lineWidth = Math.max(0.45, 1.15 - tp.gen * 0.24);
    ctx.stroke();
    tp.x = nx;
    tp.y = ny;
    tp.life--;

    /* small, quiet specks along the way: the "background" dots */
    if (!over && Math.random() < 0.012) {
      ctx.beginPath();
      ctx.arc(nx + rand(-4, 4), ny + rand(-4, 4), rand(0.5, 1.1), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${tp.c},0.34)`;
      ctx.fill();
    }

    /* touching another colony fuses the two with a small glowing node (never over text) */
    if (!over && tick % 2 === 0) {
      for (const c of colonies) {
        if (c === colony) continue;
        for (const o of c.tips) {
          if (Math.hypot(o.x - nx, o.y - ny) < 9) {
            ctx.beginPath();
            ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(233,162,59,.65)";
            ctx.fill();
            return false;
          }
        }
      }
    }
    if (!over && Math.random() < 0.0045 * (1 - colony.crowd * 0.85)) {
      addTip(colony, nx, ny, tp.a + (Math.random() < 0.5 ? -1 : 1) * rand(0.5, 1.1), tp.gen + 1);
    }

    const out = nx < -40 || nx > W + 40 || ny < -40 || ny > H + 40;
    if (tp.life <= 0 || out) {
      if (tp.life <= 0 && !over) {
        ctx.beginPath();
        ctx.arc(nx, ny, rand(0.6, 1.4), 0, Math.PI * 2);
        ctx.fillStyle = "rgba(233,162,59,.4)";
        ctx.fill();
      }
      return false;
    }
    return true;
  };
  const stepAll = () => {
    tick++;
    if (tick % 4 === 1) refreshTextRects();
    for (const colony of colonies) {
      for (let i = colony.tips.length - 1; i >= 0; i--) {
        if (!stepTip(colony, colony.tips[i])) colony.tips.splice(i, 1);
      }
    }
  };

  /* two colonies on opposite sides of the screen, so they have somewhere to reach */
  const seed = () => {
    layers.forEach((l) => {
      clearTimeout(l.timer);
      l.timer = 0;
      l.busy = false;
      clearLayer(l);
      l.canvas.style.opacity = "1";
    });
    colonies = [];
    /* born in free space, away from the text, then they grow toward each other */
    refreshTextRects();
    const narrow = W < 700;
    const free = (x0, x1, y0, y1) => {
      for (let i = 0; i < 60; i++) {
        const x = W * rand(x0, x1);
        const y = H * rand(y0, y1);
        if (!textAt(x, y)) return [x, y];
      }
      return [W * rand(x0, x1), H * rand(y0, y1)];
    };
    const [ax, ay] = narrow ? free(0.1, 0.9, 0.05, 0.16) : free(0.62, 0.94, 0.14, 0.45);
    const [bx, by] = narrow ? free(0.1, 0.9, 0.86, 0.95) : free(0.46, 0.8, 0.66, 0.92);
    plant(ax, ay);
    plant(bx, by);
    const head = reduce ? 500 : 14;
    for (let i = 0; i < head; i++) stepAll();
  };
  const sizeLayers = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    layers.forEach((l) => {
      l.canvas.width = W * dpr;
      l.canvas.height = H * dpr;
      l.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
  };

  const updateHeroOn = () => {
    const on = hero.getBoundingClientRect().bottom > window.innerHeight * 0.35;
    if (on === heroOn) return;
    heroOn = on;
    root.style.setProperty("--roots", on ? "1" : "0");
  };

  const activate = (x, y) => {
    if (theme === "day") {
      meadows.forEach((m) => m.onPointerDown(x, y));
    } else if (heroOn) {
      plant(x, y);
      if (reduce) for (let i = 0; i < 300; i++) stepAll();
    }
  };
  /* mouse: acts on press. Touch: only a quick tap acts, never a scroll or drag. */
  let tap = null;
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest && e.target.closest("a, button, input, textarea, .work-item, .site-header")) return;
    if (e.pointerType === "touch") {
      tap = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
      return;
    }
    activate(e.clientX, e.clientY);
  });
  window.addEventListener("pointerup", (e) => {
    if (!tap || e.pointerId !== tap.id) return;
    const quick = performance.now() - tap.t < 500;
    const still = Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12;
    const start = tap;
    tap = null;
    if (quick && still) activate(start.x, start.y);
  });
  window.addEventListener("pointercancel", () => {
    tap = null; /* the browser took the gesture to scroll the page */
  });

  /* ---- threads between the projects (night) ---- */
  const wrap = document.getElementById("nodes");
  const svg = document.getElementById("threads");
  const items = [...wrap.querySelectorAll(".work-item")];
  const curve = (x1, y1, x2, y2) => {
    const dy = Math.abs(y2 - y1) * 0.5 + 50;
    return `M${x1},${y1} C${x1},${y1 + dy} ${x2},${y2 - dy} ${x2},${y2}`;
  };
  const drawThreads = () => {
    if (theme !== "night") return;
    const base = wrap.getBoundingClientRect();
    if (!base.width) return;
    svg.setAttribute("viewBox", `0 0 ${base.width} ${base.height}`);
    const c = items.map((n) => {
      const r = n.getBoundingClientRect();
      return { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 };
    });
    let out = "";
    for (let i = 0; i < c.length - 1; i++) {
      out += `<path class="thread" data-a="${i}" data-b="${i + 1}" d="${curve(c[i].x, c[i].y, c[i + 1].x, c[i + 1].y)}"/>`;
    }
    svg.innerHTML = out;
  };
  const clearLit = () => svg.querySelectorAll(".lit").forEach((el) => el.classList.remove("lit"));
  items.forEach((n, idx) => {
    n.addEventListener("pointerenter", () => {
      clearLit();
      svg.querySelectorAll(".thread").forEach((p) => {
        if (+p.dataset.a === idx || +p.dataset.b === idx) p.classList.add("lit");
      });
    });
    n.addEventListener("pointerleave", clearLit);
  });
  if ("ResizeObserver" in window) new ResizeObserver(drawThreads).observe(wrap);

  /* ====================================================================
     Theme + language toggles
     ==================================================================== */
  const onThemeChange = () => {
    root.dataset.theme = theme;
    store.set("jfa-theme", theme);
    refreshLabels();
    if (theme === "night") {
      sizeLayers();
      seed();
      applyScene();
      updateHeroOn();
      requestAnimationFrame(drawThreads);
    } else {
      meadows.forEach((m) => {
        m.resize();
        if (reduce) m.draw(0);
      });
    }
    window.dispatchEvent(new CustomEvent("jfa:theme", { detail: theme }));
  };

  const setTheme = (t) => {
    if (t === theme) return;
    const commit = () => {
      theme = t;
      onThemeChange();
    };
    if (!reduce && document.startViewTransition) {
      const r = themeBtn.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      root.style.setProperty("--vx", `${x}px`);
      root.style.setProperty("--vy", `${y}px`);
      root.style.setProperty("--vr", `${Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))}px`);
      document.startViewTransition(commit);
    } else {
      commit();
    }
  };
  themeBtn.addEventListener("click", () => setTheme(theme === "day" ? "night" : "day"));

  langBtn.addEventListener("click", () => {
    lang = lang === "en" ? "es" : "en";
    store.set("jfa-lang", lang);
    applyLang();
    requestAnimationFrame(drawThreads);
  });

  /* ====================================================================
     Boot + one animation loop for whichever mood is showing
     ==================================================================== */
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      sizeLayers();
      if (theme === "night") seed();
      updateHeroOn();
      applyScene();
    }, 200);
  });
  let ticking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        applyScene();
        updateHeroOn();
        ticking = false;
      });
    },
    { passive: true }
  );

  /* read-only hook for the optional animal proposals (assets/critter.js, loaded only with ?critter=) */
  window.JFA = { meadows, theme: () => theme, textAt: (x, y) => !!textAt(x, y) };

  applyLang();
  sizeLayers();
  if (theme === "night") seed();
  applyScene();
  updateHeroOn();
  window.addEventListener("load", () => {
    applyScene();
    drawThreads();
  });

  if (reduce) {
    meadows.forEach((m) => m.draw(0));
    return;
  }
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!document.hidden) {
      if (theme === "day") meadows.forEach((m) => m.visible && m.W && m.draw(now, dt));
      else if (heroOn) stepAll();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
