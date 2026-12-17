(() => {
  const root = document.documentElement;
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

  /* ---- Stars and fireflies (decorative, generated once) ---- */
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

  /* ====================================================================
     The day: colours are sampled from keyframes along scroll progress s
     (0 = top of page, 1 = contact section).
     ==================================================================== */
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const PROPS = ["top", "bot", "sun", "h1", "h2", "h3", "fg"];
  const KEYS = [
    { s: 0, top: "#e8c9c0", bot: "#f9d9aa", sun: "#ffe0a8", h1: "#c4b49a", h2: "#8f9a78", h3: "#4b5f46", fg: "#2b2118" },
    { s: 0.25, top: "#f3e4c9", bot: "#fbe9c4", sun: "#ffe7a3", h1: "#b5bf94", h2: "#7f9a62", h3: "#3f5d3b", fg: "#2b2118" },
    { s: 0.5, top: "#f3ecd6", bot: "#f7e6bd", sun: "#fff0b5", h1: "#a8bb85", h2: "#6f9156", h3: "#2f4a35", fg: "#2b2118" },
    { s: 0.72, top: "#f2c58a", bot: "#ee9b62", sun: "#ffb94d", h1: "#a98a63", h2: "#6f6a3f", h3: "#36432a", fg: "#2b2118" },
    { s: 0.88, top: "#5a3d5c", bot: "#d9795a", sun: "#ff8a4a", h1: "#6b4a54", h2: "#3f3347", h3: "#231f33", fg: "#f4ecdc" },
    { s: 1, top: "#1c1b30", bot: "#3a2c45", sun: "#ff7a45", h1: "#2d2a45", h2: "#211f38", h3: "#15142a", fg: "#f4ecdc" },
  ];
  KEYS.forEach((k) => PROPS.forEach((p) => (k[p] = hex(k[p]))));

  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  const sample = (s) => {
    let i = 0;
    while (i < KEYS.length - 2 && s > KEYS[i + 1].s) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const e = smooth(a.s, b.s, s);
    const out = {};
    PROPS.forEach((p) => {
      out[p] = a[p].map((v, j) => Math.round(v + (b[p][j] - v) * e));
    });
    return out;
  };
  const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

  const contact = document.getElementById("contact");
  const clock = document.getElementById("clock");

  const progress = () => {
    const top = contact.getBoundingClientRect().top + window.scrollY;
    const max = Math.max(1, top - window.innerHeight * 0.55);
    return clamp01(window.scrollY / max);
  };

  const apply = () => {
    const s = progress();
    const c = sample(s);
    const set = (k, v) => root.style.setProperty(k, v);

    set("--sky-top", rgb(c.top));
    set("--sky-bottom", rgb(c.bot));
    set("--sun", rgb(c.sun));
    set("--sun-glow", `rgba(${c.sun.join(",")},.5)`);
    set("--h1", rgb(c.h1));
    set("--h2", rgb(c.h2));
    set("--h3", rgb(c.h3));
    set("--fg", rgb(c.fg));
    set("--night", smooth(0.84, 1, s).toFixed(3));
    set("--fly", smooth(0.7, 0.95, s).toFixed(3));

    /* the sun rises on the left, peaks mid-page, and sets below the hills */
    const d = clamp01(s / 0.92);
    const x = 15 + 70 * d;
    const y = 78 - 56 * Math.sin(Math.PI * d) + (s > 0.9 ? ((s - 0.9) / 0.1) * 40 : 0);
    set("--sun-x", x.toFixed(2));
    set("--sun-y", y.toFixed(2));

    const hours = 5.6 + s * (21.8 - 5.6);
    const hh = Math.floor(hours);
    const mm = Math.floor((hours - hh) * 60);
    if (clock) clock.textContent = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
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
  window.addEventListener("resize", onScroll);
  window.addEventListener("load", apply);
  apply();

  /* hills drift a little against the pointer */
  window.addEventListener(
    "pointermove",
    (e) => root.style.setProperty("--mx", ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3)),
    { passive: true }
  );
})();
