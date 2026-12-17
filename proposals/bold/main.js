(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---- Rotating word with a "scramble" settle ---- */
  const swap = document.getElementById("swap");
  const words = ["impact.", "good.", "purpose."];
  const GLYPHS = "!<>-_\\/[]{}—=+*^?#";
  const INTERVAL = 2400;
  let wordIndex = 0;
  let scrambleTimer = null;

  const scrambleTo = (el, text) => {
    clearInterval(scrambleTimer);
    if (reduceMotion) {
      el.textContent = text;
      return;
    }
    const frames = 14;
    let frame = 0;
    scrambleTimer = setInterval(() => {
      frame++;
      const settled = Math.floor((frame / frames) * text.length);
      let out = "";
      for (let i = 0; i < text.length; i++) {
        out += i < settled ? text[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      el.textContent = out;
      if (frame >= frames) {
        clearInterval(scrambleTimer);
        el.textContent = text;
      }
    }, 38);
  };

  if (swap) {
    setInterval(() => {
      wordIndex = (wordIndex + 1) % words.length;
      scrambleTo(swap, words[wordIndex]);
    }, INTERVAL);
  }

  /* ---- Hero name breathes with the pointer (font width axis) ---- */
  const heroName = document.getElementById("heroName");
  if (heroName && finePointer && !reduceMotion) {
    let target = 100;
    let current = 100;
    let running = false;

    const step = () => {
      current += (target - current) * 0.09;
      if (Math.abs(target - current) < 0.05) current = target;
      heroName.style.setProperty("--w", current.toFixed(2));
      if (current !== target) requestAnimationFrame(step);
      else running = false;
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        target = 76 + (e.clientX / window.innerWidth) * 24;
        if (!running) {
          running = true;
          requestAnimationFrame(step);
        }
      },
      { passive: true }
    );
  }

  /* ---- Work rows: screenshot follows the cursor inside the row ---- */
  if (finePointer) {
    document.querySelectorAll(".row").forEach((row) => {
      const move = (e) => {
        const r = row.getBoundingClientRect();
        row.style.setProperty("--x", `${e.clientX - r.left}px`);
        row.style.setProperty("--y", `${e.clientY - r.top}px`);
      };
      row.addEventListener("pointerenter", move);
      row.addEventListener("pointermove", move, { passive: true });
    });
  }

  /* ---- Cursor ring ---- */
  if (finePointer && !reduceMotion) {
    const ring = document.createElement("div");
    ring.className = "cursor";
    ring.setAttribute("aria-hidden", "true");
    document.body.appendChild(ring);

    let tx = -100;
    let ty = -100;
    let x = -100;
    let y = -100;

    const loop = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      ring.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    window.addEventListener(
      "pointermove",
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        ring.classList.add("on");
        ring.classList.toggle("big", Boolean(e.target.closest("a, button, .row")));
      },
      { passive: true }
    );
    document.addEventListener("pointerleave", () => ring.classList.remove("on"));
  }
})();
