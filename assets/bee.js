/* ======================================================================
   The bee. A tiny bee visits the flowers (not the dandelions) of the hero meadow;
   when night falls the same little body becomes a refined firefly (double
   flash, light trail, soft halo). Drawn on its own canvas over the hero.
   Reads window.JFA (site.js). Does nothing with prefers-reduced-motion.
   ====================================================================== */
(() => {
  "use strict";
  const JFA = window.JFA;
  const hero = document.querySelector(".hero");
  if (!JFA || !hero) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const SPEED = 0.8; /* travel speed: 20% slower than the first proposal */
  const BIG = Math.max(1, +((/[?&]big=(\d+)/.exec(location.search) || [])[1] || 1)); /* review aid: magnify */
  const FF = Math.max(1, +((/[?&]ff=(\d+)/.exec(location.search) || [])[1] || 1)); /* review aid: fast-forward */

  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
  const small = () => window.innerWidth < 700;

  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0";
  hero.appendChild(cv);
  const ctx = cv.getContext("2d");
  let W = 0;
  let H = 0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = hero.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width;
    H = r.height;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(hero);
  let visible = true;
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(hero);

  /* day -> night, eased: n goes 0..1 so shapes and colours morph instead of switching */
  let n = JFA.theme() === "night" ? 1 : 0;
  let nTarget = n;
  let pulse = 0; /* a soft ring when the bee changes form */
  window.addEventListener("jfa:theme", (e) => {
    nTarget = e.detail === "night" ? 1 : 0;
    pulse = 1;
  });

  /* where the bee lands: only the flowers (the dandelions are left alone) */
  const heads = () => {
    const m = JFA.meadows.find((x) => x.stage === 1);
    if (!m) return [];
    const out = [];
    m.flowers.forEach((f) => out.push({ x: f.x + f.bend, y: m.H - f.h, lift: f.r + 5 }));
    return out;
  };

  class Insect {
    constructor() {
      this.x = W * 0.18;
      this.y = H * 0.7;
      this.vx = 0;
      this.vy = 0;
      this.face = 1;
      this.ph = rand(0, 6.28);
      this.mode = "travel";
      this.k = 0;
      this.hover = 0;
      this.a = 0;
      this.dim = 1;
      this.trail = [];
      this.trailT = 0;
      this.pick();
    }

    pick() {
      const hs = heads();
      this.k++;
      let g;
      if (hs.length) {
        /* always a flower, never the same one twice in a row */
        let i = Math.floor(Math.random() * hs.length);
        if (hs.length > 1 && i === this.last) i = (i + 1 + Math.floor(Math.random() * (hs.length - 1))) % hs.length;
        this.last = i;
        const d = hs[i];
        g = { x: d.x, y: d.y - d.lift * (small() ? 0.8 : 1) };
        this.flower = true;
      } else {
        g = { x: rand(W * 0.08, W * 0.92), y: rand(H * 0.5, H * 0.84) };
        this.flower = false;
      }
      /* at night keep the lantern out of the text: use the free bottom strip instead */
      if (n > 0.5 && JFA.textAt(g.x, g.y)) g = { x: rand(W * 0.1, W * 0.9), y: H * rand(0.84, 0.95) };
      this.goal = g;
      this.mode = "travel";
    }

    update(dt, t) {
      const sc = (small() ? 0.8 : 1) * BIG;
      const maxSp = lerp(150, 80, n) * sc * SPEED;
      let gx = this.goal.x;
      let gy = this.goal.y;
      if (this.mode === "hover") {
        this.a += dt * lerp(2.6, 1.1, n) * SPEED;
        const R = lerp(10, 18, n) * sc;
        gx += Math.cos(this.a) * R;
        gy += Math.sin(this.a) * R * 0.6;
        this.hover -= dt;
        if (this.hover <= 0) this.pick();
      }
      const dx = gx - this.x;
      const dy = gy - this.y;
      const d = Math.hypot(dx, dy) || 1;
      const want = maxSp * Math.min(1, d / 70);
      let tvx = (dx / d) * want;
      let tvy = (dy / d) * want;
      const wob = lerp(1, 0.45, n) * sc * SPEED;
      tvx += Math.cos(t * 0.0023 + this.ph) * 28 * wob;
      tvy += Math.sin(t * 0.0037 + this.ph) * 34 * wob;
      const k = Math.min(1, dt * 3);
      this.vx += (tvx - this.vx) * k;
      this.vy += (tvy - this.vy) * k;
      this.x = clamp(this.x + this.vx * dt, -20, W + 20);
      this.y = clamp(this.y + this.vy * dt, H * 0.12, H + 10);
      if (this.mode === "travel" && d < 22 * sc) {
        this.mode = "hover";
        this.hover = rand(2.0, 3.6) * lerp(1, 1.7, n) * (this.flower ? 1 : 0.35);
        this.a = Math.atan2(this.y - this.goal.y, this.x - this.goal.x);
      }
      if (Math.abs(this.vx) > 12) this.face += (Math.sign(this.vx) - this.face) * Math.min(1, dt * 9);

      const over = n > 0.3 && JFA.textAt(this.x, this.y);
      this.dim += ((over ? 0.35 : 1) - this.dim) * Math.min(1, dt * 6);

      /* light trail, only meaningful at night */
      this.trailT += dt;
      if (this.trailT > 0.045) {
        this.trailT = 0;
        this.trail.push({ x: this.x, y: this.y, g: this.glow(t) });
        if (this.trail.length > 26) this.trail.shift();
      }
    }

    /* a firefly's double flash, then a pause (a soft ember never goes fully dark) */
    glow(t) {
      const P = 3.8;
      const ph = (((t / 1000) % P) / P + this.ph * 0.1) % 1;
      const b = (c, w) => Math.exp(-(((ph - c) / w) ** 2));
      return 0.14 + 0.86 * Math.max(b(0.2, 0.05), b(0.37, 0.05));
    }

    draw(ctx, t) {
      const sc = (small() ? 0.8 : 1) * BIG;
      const s = 19 * sc;
      const glow = this.glow(t);
      const alpha = lerp(1, this.dim, n);
      ctx.save();
      ctx.globalAlpha = alpha;

      /* light painting behind it */
      if (n > 0.05 && this.trail.length > 2) {
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        for (let i = 1; i < this.trail.length; i++) {
          const a = this.trail[i - 1];
          const b = this.trail[i];
          const f = i / this.trail.length;
          ctx.strokeStyle = `rgba(214,255,130,${f * b.g * 0.32 * n})`;
          ctx.lineWidth = 0.6 + f * 1.8 * sc;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = "source-over";
      }

      ctx.translate(this.x, this.y);
      ctx.scale(this.face, 1);
      ctx.rotate(clamp(this.vy * 0.004, -0.35, 0.35));

      /* halo around the lantern */
      if (n > 0.05) {
        const R = s * (1.7 + 3.4 * glow);
        const g = ctx.createRadialGradient(-0.58 * s, 0.04 * s, 0, -0.58 * s, 0.04 * s, R);
        g.addColorStop(0, `rgba(226,255,140,${0.55 * glow * n})`);
        g.addColorStop(0.45, `rgba(190,255,100,${0.16 * glow * n})`);
        g.addColorStop(1, "rgba(170,255,90,0)");
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(-0.58 * s, 0.04 * s, R, 0, 6.28);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
      }

      /* wings (behind): fast buzz by day, slow lazy beats at night */
      const f = Math.sin(t * lerp(0.11, 0.017, n) + this.ph);
      const wingA = lerp(0.55, 0.8, n);
      const wing = (ang, len, al) => {
        ctx.save();
        ctx.translate(0.02 * s, -0.1 * s);
        ctx.rotate(ang + f * wingA);
        ctx.fillStyle = `rgba(255,255,255,${al * lerp(0.55, 0.26, n)})`;
        ctx.strokeStyle = `rgba(255,255,255,${al * lerp(0.7, 0.35, n)})`;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.ellipse(len * 0.5, 0, len * 0.5, 0.14 * s, 0, 0, 6.28);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };
      wing(-2.45, 0.5 * s, 0.7);
      wing(-2.15, 0.58 * s, 1);

      /* abdomen */
      const bodyDay = [233, 167, 53];
      const bodyNight = [58, 45, 35];
      ctx.fillStyle = mix(bodyDay, bodyNight, n);
      ctx.beginPath();
      ctx.ellipse(-0.28 * s, 0.02 * s, 0.38 * s, 0.2 * s, 0, 0, 6.28);
      ctx.fill();
      /* bee stripes, clipped to the abdomen, fade away */
      if (n < 0.98) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(-0.28 * s, 0.02 * s, 0.38 * s, 0.2 * s, 0, 0, 6.28);
        ctx.clip();
        ctx.fillStyle = `rgba(52,38,27,${1 - n})`;
        ctx.fillRect(-0.4 * s, -0.3 * s, 0.1 * s, 0.6 * s);
        ctx.fillRect(-0.2 * s, -0.3 * s, 0.1 * s, 0.6 * s);
        ctx.restore();
      }
      /* the lantern: last segment of the firefly */
      if (n > 0.05) {
        ctx.fillStyle = `rgba(${Math.round(lerp(120, 235, glow))},${Math.round(lerp(150, 255, glow))},${Math.round(lerp(60, 150, glow))},${n})`;
        ctx.beginPath();
        ctx.ellipse(-0.56 * s, 0.04 * s, 0.17 * s, 0.14 * s, 0, 0, 6.28);
        ctx.fill();
        ctx.fillStyle = `rgba(252,255,215,${glow * n})`;
        ctx.beginPath();
        ctx.arc(-0.58 * s, 0.04 * s, 0.07 * s, 0, 6.28);
        ctx.fill();
      }
      /* thorax and the firefly's amber pronotum */
      ctx.fillStyle = mix([205, 142, 38], [38, 30, 25], n);
      ctx.beginPath();
      ctx.arc(0.08 * s, 0, 0.17 * s, 0, 6.28);
      ctx.fill();
      if (n > 0.05) {
        ctx.fillStyle = `rgba(232,125,72,${0.85 * n})`;
        ctx.beginPath();
        ctx.ellipse(0.17 * s, -0.01 * s, 0.13 * s, 0.12 * s, 0, 0, 6.28);
        ctx.fill();
      }
      /* head */
      ctx.fillStyle = mix([52, 38, 27], [28, 22, 22], n);
      ctx.beginPath();
      ctx.arc(0.31 * s, 0.02 * s, 0.1 * s, 0, 6.28);
      ctx.fill();
      /* firefly legs and antennae, hanging while it floats */
      if (n > 0.3) {
        ctx.strokeStyle = `rgba(40,32,28,${n * 0.8})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(0.06 * s, 0.14 * s);
        ctx.lineTo(0.0 * s, 0.4 * s);
        ctx.moveTo(0.12 * s, 0.14 * s);
        ctx.lineTo(0.14 * s, 0.38 * s);
        ctx.moveTo(0.36 * s, -0.04 * s);
        ctx.lineTo(0.52 * s, -0.2 * s);
        ctx.stroke();
      }
      /* front wing again, over the body */
      wing(-1.95, 0.5 * s, 0.9);
      ctx.restore();

      /* a soft ring when it changes form */
      if (pulse > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(255,240,170,${pulse * 0.5})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, s * (1 + (1 - pulse) * 4.5), 0, 6.28);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  const bee = new Insect();

  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05 * FF, ((now - last) / 1000) * FF);
    last = now;
    if (!document.hidden && visible && W) {
      n += (nTarget - n) * Math.min(1, dt * 1.7);
      pulse = Math.max(0, pulse - dt * 1.1);
      ctx.clearRect(0, 0, W, H);
      bee.update(dt, now);
      bee.draw(ctx, now);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
