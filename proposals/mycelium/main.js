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
     The scene. Scrolling slowly turns the warm soil into the night of the
     "A whole day" proposal: sky colours, stars, moon, hills and fireflies.
     ==================================================================== */
  const root = document.documentElement;
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  /* stars and fireflies, generated once */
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

  /* sky colours along the page (0 = top, 1 = bottom): soil, dusk, night */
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

  const apply = () => {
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
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      apply();
      ticking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("load", apply);

  /* ====================================================================
     Interactive mycelium, only for the first section (the hero).
     Never more than 3 colonies: two are growing (and reaching toward each
     other) on arrival, each click plants one, and the 4th fades the 1st.
     Once the hero scrolls away it switches off; it resumes if you come back.
     ==================================================================== */
  const host = document.getElementById("mycelium");
  const hero = document.getElementById("top");
  const MAX_COLONIES = 3;
  const POOL = MAX_COLONIES + 1; /* one spare so a fading colony never blocks a new one */
  const TIPS_PER_COLONY = 60;
  const FADE_MS = 1800;
  const COLORS = ["241,230,208", "241,230,208", "241,230,208", "159,194,122", "233,162,59"];
  const pointer = { x: -9999, y: -9999 };
  let W = 0;
  let H = 0;
  let tick = 0;
  let active = true;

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
      layer = layers.find((l) => l.timer) || layers[0]; /* extremely fast clicking */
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
    if (colony.tips.length >= TIPS_PER_COLONY) return;
    colony.tips.push({
      x,
      y,
      a,
      gen,
      life: rand(320, 620) / (1 + gen * 0.3),
      speed: rand(0.45, 0.85),
      c: COLORS[(Math.random() * COLORS.length) | 0],
    });
  };

  const plant = (x, y) => {
    if (colonies.length >= MAX_COLONIES) retire(colonies.shift());
    const layer = takeLayer();
    const colony = { layer, x, y, tips: [] };
    const a0 = Math.random() * Math.PI * 2;
    for (let i = 0; i < 5; i++) addTip(colony, x, y, a0 + (i * Math.PI * 2) / 5 + rand(-0.3, 0.3));
    layer.ctx.beginPath();
    layer.ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    layer.ctx.fillStyle = "rgba(233,162,59,.9)";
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

  const stepTip = (colony, tp) => {
    const ctx = colony.layer.ctx;
    tp.a +=
      (Math.sin(tick * 0.009 + tp.x * 0.012) + Math.cos(tick * 0.007 + tp.y * 0.013)) * 0.014 +
      rand(-0.04, 0.04);

    /* gently lean toward the nearest other colony, so the two meet */
    const other = nearestOther(colony, tp.x, tp.y);
    if (other) {
      let diff = Math.atan2(other.y - tp.y, other.x - tp.x) - tp.a;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      tp.a += diff * 0.012;
    }

    /* and toward the cursor */
    const dx = pointer.x - tp.x;
    const dy = pointer.y - tp.y;
    const d = Math.hypot(dx, dy);
    if (d < 260) {
      let diff = Math.atan2(dy, dx) - tp.a;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      tp.a += diff * 0.022 * (1 - d / 260);
    }

    const nx = tp.x + Math.cos(tp.a) * tp.speed * 1.4;
    const ny = tp.y + Math.sin(tp.a) * tp.speed * 1.4;

    ctx.beginPath();
    ctx.moveTo(tp.x, tp.y);
    ctx.lineTo(nx, ny);
    ctx.strokeStyle = `rgba(${tp.c},${Math.max(0.14, 0.3 - tp.gen * 0.04)})`;
    ctx.lineWidth = Math.max(0.5, 1.5 - tp.gen * 0.26);
    ctx.stroke();

    tp.x = nx;
    tp.y = ny;
    tp.life--;

    /* touching a tip of another colony fuses the two with a glowing node */
    if (tick % 2 === 0) {
      for (const c of colonies) {
        if (c === colony) continue;
        for (const o of c.tips) {
          if (Math.hypot(o.x - nx, o.y - ny) < 9) {
            ctx.beginPath();
            ctx.arc(nx, ny, 3.4, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(233,162,59,.9)";
            ctx.fill();
            return false;
          }
        }
      }
    }

    if (Math.random() < 0.008) {
      addTip(colony, nx, ny, tp.a + (Math.random() < 0.5 ? -1 : 1) * rand(0.5, 1.1), tp.gen + 1);
    }

    const out = nx < -40 || nx > W + 40 || ny < -40 || ny > H + 40;
    if (tp.life <= 0 || out) {
      if (tp.life <= 0) {
        ctx.beginPath();
        ctx.arc(nx, ny, rand(1, 2), 0, Math.PI * 2);
        ctx.fillStyle = "rgba(233,162,59,.55)";
        ctx.fill();
      }
      return false;
    }
    return true;
  };

  const stepAll = () => {
    tick++;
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
    const narrow = W < 700;
    plant(W * (narrow ? 0.25 : 0.2), H * rand(0.3, 0.45));
    plant(W * (narrow ? 0.78 : 0.8), H * rand(0.55, 0.75));
    const head = reduce ? 700 : 30;
    for (let i = 0; i < head; i++) stepAll();
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    layers.forEach((l) => {
      l.canvas.width = W * dpr;
      l.canvas.height = H * dpr;
      l.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    seed();
  };

  /* on while the hero is still mostly on screen, off once it has scrolled away */
  const updateActive = () => {
    const on = hero.getBoundingClientRect().bottom > window.innerHeight * 0.35;
    if (on === active) return;
    active = on;
    root.style.setProperty("--roots", on ? "1" : "0");
  };

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      updateActive();
      apply();
    }, 200);
  });
  resize();
  updateActive();
  apply();

  const loop = () => {
    if (active && !document.hidden) stepAll();
    requestAnimationFrame(loop);
  };
  if (!reduce) requestAnimationFrame(loop);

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
  window.addEventListener(
    "scroll",
    () => {
      updateActive();
    },
    { passive: true }
  );

  window.addEventListener("pointerdown", (e) => {
    if (!active) return;
    if (e.target.closest && e.target.closest("a, button, input, textarea, .node")) return;
    plant(e.clientX, e.clientY);
    if (reduce) for (let i = 0; i < 300; i++) stepAll();
  });

  /* ====================================================================
     Threads between projects: a faint chain, plus a link between any two
     projects that share a technology (lit when you hover the tag).
     ==================================================================== */
  const wrap = document.getElementById("nodes");
  const svg = document.getElementById("threads");
  if (!wrap || !svg) return;

  const nodes = [...wrap.querySelectorAll(".node")];
  const tagKey = (li) => li.textContent.trim().toLowerCase();

  const byTag = new Map();
  nodes.forEach((node, idx) => {
    node.querySelectorAll(".stack li").forEach((li) => {
      const k = tagKey(li);
      if (!byTag.has(k)) byTag.set(k, new Set());
      byTag.get(k).add(idx);
    });
  });
  const shared = new Map([...byTag].filter(([, set]) => set.size > 1));
  nodes.forEach((node) => {
    node.querySelectorAll(".stack li").forEach((li) => {
      if (shared.has(tagKey(li))) li.classList.add("linkable");
    });
  });

  const curve = (x1, y1, x2, y2) => {
    const dy = Math.abs(y2 - y1) * 0.5 + 50;
    return `M${x1},${y1} C${x1},${y1 + dy} ${x2},${y2 - dy} ${x2},${y2}`;
  };

  const draw = () => {
    const base = wrap.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${base.width} ${base.height}`);
    const centers = nodes.map((n) => {
      const r = n.getBoundingClientRect();
      return { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 };
    });
    let out = "";
    for (let i = 0; i < nodes.length - 1; i++) {
      out += `<path class="thread chain" data-a="${i}" data-b="${i + 1}" d="${curve(centers[i].x, centers[i].y, centers[i + 1].x, centers[i + 1].y)}"/>`;
    }
    shared.forEach((set, key) => {
      const list = [...set];
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const A = centers[list[i]];
          const B = centers[list[j]];
          const [p, q] = A.y <= B.y ? [A, B] : [B, A];
          out += `<path class="thread tagged" data-tag="${key.replace(/"/g, "")}" data-a="${list[i]}" data-b="${list[j]}" d="${curve(p.x, p.y, q.x, q.y)}"/>`;
        }
      }
    });
    svg.innerHTML = out;
  };

  const clear = () => {
    svg.querySelectorAll(".lit").forEach((el) => el.classList.remove("lit"));
    wrap.querySelectorAll(".lit").forEach((el) => el.classList.remove("lit"));
  };

  const lightTag = (key) => {
    clear();
    svg.querySelectorAll(".tagged").forEach((p) => {
      if (p.dataset.tag === key) p.classList.add("lit");
    });
    shared.get(key).forEach((idx) => nodes[idx].classList.add("lit"));
    wrap.querySelectorAll(".stack li").forEach((li) => {
      if (tagKey(li) === key) li.classList.add("lit");
    });
  };

  const lightNode = (idx) => {
    clear();
    svg.querySelectorAll(".thread").forEach((p) => {
      if (+p.dataset.a === idx || +p.dataset.b === idx) p.classList.add("lit");
    });
  };

  nodes.forEach((node, idx) => {
    node.addEventListener("pointerenter", () => lightNode(idx));
    node.addEventListener("pointerleave", clear);
  });

  wrap.addEventListener("pointerover", (e) => {
    const li = e.target.closest(".stack li.linkable");
    if (li) lightTag(tagKey(li));
  });
  wrap.addEventListener("click", (e) => {
    const li = e.target.closest(".stack li.linkable");
    if (li) lightTag(tagKey(li));
  });

  draw();
  if ("ResizeObserver" in window) new ResizeObserver(draw).observe(wrap);
  window.addEventListener("load", draw);
})();
