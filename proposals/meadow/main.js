(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---- Rotating word ---- */
  const rotator = document.getElementById("rotator");
  const words = ["impact.", "good.", "purpose."];
  let wordIndex = 0;
  if (rotator) {
    setInterval(() => {
      rotator.classList.add("is-out");
      setTimeout(() => {
        wordIndex = (wordIndex + 1) % words.length;
        rotator.textContent = words[wordIndex];
        rotator.classList.remove("is-out");
      }, 350);
    }, 2200);
  }

  /* ====================================================================
     Meadows: one canvas per host. Blades are springs that lean with the
     wind and part around the pointer. Stage 1 also has dandelions that
     release their seeds when you get close or click. Stage 3 has fireflies.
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
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    },
    { passive: true }
  );
  document.addEventListener("pointerleave", () => {
    pointer.x = pointer.y = -9999;
  });

  const small = () => window.innerWidth < 700;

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
      if (reduce) this.draw(0);
    }

    build() {
      const pal = PALETTES[this.stage];
      const { W, H } = this;
      const maxH = this.stage === 1 ? Math.min(H * 0.36, small() ? 190 : 300) : this.stage === 2 ? Math.min(H * 0.8, 120) : Math.min(H * 0.3, 190);
      const step = small() ? 7 : 5;
      const layers = pal.length;
      this.blades = [];
      for (let l = 0; l < layers; l++) {
        const lift = (layers - 1 - l) * (maxH * 0.075);
        for (let x = -10 + rand(0, step); x < W + 10; x += step * rand(0.6, 1.4)) {
          this.blades.push({
            x,
            base: H + 4 - lift * 0.0 - (this.stage === 3 ? 0 : 0),
            h: maxH * rand(0.45, 1) * (0.62 + (l / layers) * 0.38),
            w: rand(3, 6.5),
            color: pal[l],
            bend: 0,
            vel: 0,
            phase: rand(0, 6.28),
          });
        }
      }

      this.dandelions = [];
      if (this.stage === 1) {
        const fr = small() ? [0.62, 0.86] : [0.56, 0.72, 0.88];
        fr.forEach((f) => {
          const h = maxH * (small() ? rand(1.15, 1.35) : rand(1.15, 1.6)); /* taller than the grass, so the seed heads show above it */
          const seeds = [];
          for (let i = 0; i < 22; i++) seeds.push({ a: (i / 22) * Math.PI * 2 + rand(-0.1, 0.1), l: rand(11, 16) });
          this.dandelions.push({ x: W * f, h, seeds, released: false, regrow: 0, bend: 0, vel: 0 });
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
        ctx.strokeStyle = "#5a7a4a";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        const mx = d.x + d.bend * 0.05;
        ctx.moveTo(d.x, H + 4);
        ctx.lineTo(mx, H - d.h * 0.42);
        ctx.quadraticCurveTo(mx + d.bend * 0.95 * 0.3, H - d.h * 0.72, hx, hy);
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
        const hy = y0 - b.h * 0.42; /* hinge: below this the blade only leans a little */
        const hx = x0 + b.bend * 0.05;
        const cx = hx + b.bend * 0.95 * 0.3;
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

  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button")) return;
    meadows.forEach((m) => m.onPointerDown(e.clientX, e.clientY));
  });

  if (reduce) {
    window.addEventListener("resize", () => meadows.forEach((m) => m.draw(0)));
    return;
  }

  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!document.hidden) meadows.forEach((m) => m.visible && m.W && m.draw(now, dt));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
