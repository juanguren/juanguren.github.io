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
     Living mycelium: tips that wander, branch, lean toward the cursor
     and fade after ~20s. Click plants a new colony.
     ==================================================================== */
  const canvas = document.getElementById("mycelium");
  const ctx = canvas.getContext("2d");
  const MAX_TIPS = 240;
  const COLORS = ["241,230,208", "241,230,208", "241,230,208", "159,194,122", "233,162,59"];
  const tips = [];
  const pointer = { x: -9999, y: -9999 };
  let W = 0;
  let H = 0;
  let tick = 0;
  let frame = 0;

  const addTip = (x, y, a, gen = 0) => {
    if (tips.length >= MAX_TIPS) return;
    tips.push({
      x,
      y,
      a,
      gen,
      life: rand(160, 380) / (1 + gen * 0.3),
      speed: rand(0.6, 1.1),
      c: COLORS[(Math.random() * COLORS.length) | 0],
    });
  };

  const colony = (x, y, n = 5) => {
    const a0 = Math.random() * Math.PI * 2;
    for (let i = 0; i < n; i++) addTip(x, y, a0 + (i * Math.PI * 2) / n + rand(-0.3, 0.3));
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(233,162,59,.85)";
    ctx.fill();
  };

  const stepTip = (tp) => {
    tp.a +=
      (Math.sin(tick * 0.011 + tp.x * 0.012) + Math.cos(tick * 0.009 + tp.y * 0.013)) * 0.018 +
      rand(-0.05, 0.05);

    const dx = pointer.x - tp.x;
    const dy = pointer.y - tp.y;
    const d = Math.hypot(dx, dy);
    if (d < 280) {
      let diff = Math.atan2(dy, dx) - tp.a;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      tp.a += diff * 0.03 * (1 - d / 280);
    }

    const nx = tp.x + Math.cos(tp.a) * tp.speed * 1.4;
    const ny = tp.y + Math.sin(tp.a) * tp.speed * 1.4;

    ctx.beginPath();
    ctx.moveTo(tp.x, tp.y);
    ctx.lineTo(nx, ny);
    ctx.strokeStyle = `rgba(${tp.c},${Math.max(0.1, 0.24 - tp.gen * 0.035)})`;
    ctx.lineWidth = Math.max(0.5, 1.6 - tp.gen * 0.28);
    ctx.stroke();

    tp.x = nx;
    tp.y = ny;
    tp.life--;

    if (Math.random() < 0.011 && tips.length < MAX_TIPS) {
      addTip(nx, ny, tp.a + (Math.random() < 0.5 ? -1 : 1) * rand(0.5, 1.1), tp.gen + 1);
    }

    const out = nx < -40 || nx > W + 40 || ny < -40 || ny > H + 40;
    if (tp.life <= 0 || out) {
      if (tp.life <= 0) {
        ctx.beginPath();
        ctx.arc(nx, ny, rand(1, 2.2), 0, Math.PI * 2);
        ctx.fillStyle = "rgba(233,162,59,.55)";
        ctx.fill();
      }
      return false;
    }
    return true;
  };

  const stepAll = () => {
    tick++;
    for (let i = tips.length - 1; i >= 0; i--) {
      if (!stepTip(tips[i])) tips.splice(i, 1);
    }
  };

  /* old growth dissolves slowly (transparent canvas, so the soil shows through) */
  const fade = () => {
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,.05)";
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
  };

  const seed = () => {
    tips.length = 0;
    ctx.clearRect(0, 0, W, H);
    const colonies = reduce ? 6 : 4;
    for (let i = 0; i < colonies; i++) colony(rand(W * 0.08, W * 0.92), rand(H * 0.12, H * 0.88), 5);
    const head = reduce ? 520 : 140;
    for (let i = 0; i < head; i++) stepAll();
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  };

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 200);
  });
  resize();

  const loop = () => {
    if (!document.hidden) {
      stepAll();
      frame++;
      if (frame % 30 === 0) fade();
      if (tips.length < 12 && Math.random() < 0.03) colony(rand(0, W), rand(0, H), 4);
    }
    requestAnimationFrame(loop);
  };
  if (!reduce) requestAnimationFrame(loop);

  let lastTrail = { x: -9999, y: -9999, t: 0 };
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      const now = performance.now();
      if (!reduce && now - lastTrail.t > 400 && Math.hypot(e.clientX - lastTrail.x, e.clientY - lastTrail.y) > 140) {
        addTip(e.clientX, e.clientY, Math.random() * Math.PI * 2);
        lastTrail = { x: e.clientX, y: e.clientY, t: now };
      }
    },
    { passive: true }
  );
  document.addEventListener("pointerleave", () => {
    pointer.x = pointer.y = -9999;
  });

  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button, input, textarea, .node")) return;
    colony(e.clientX, e.clientY, 6);
    if (reduce) for (let i = 0; i < 240; i++) stepAll();
  });

  let lastScroll = window.scrollY;
  window.addEventListener(
    "scroll",
    () => {
      if (Math.abs(window.scrollY - lastScroll) > 520) {
        lastScroll = window.scrollY;
        colony(rand(W * 0.05, W * 0.95), rand(H * 0.15, H * 0.85), 3);
      }
    },
    { passive: true }
  );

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
