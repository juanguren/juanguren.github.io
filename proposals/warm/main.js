(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  /* Header border + hill parallax (--p goes 0 → 1 over the first 700px) */
  const header = document.querySelector(".site-header");
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 8);
    if (!reduceMotion) root.style.setProperty("--p", Math.min(y / 700, 1).toFixed(3));
    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  onScroll();

  /* Rotating word in the hero line */
  const rotator = document.getElementById("rotator");
  const words = ["impact.", "good.", "purpose."];
  const INTERVAL = 2200;
  const FADE = 350;
  let index = 0;

  if (rotator) {
    setInterval(() => {
      rotator.classList.add("is-out");
      setTimeout(() => {
        index = (index + 1) % words.length;
        rotator.textContent = words[index];
        rotator.classList.remove("is-out");
      }, FADE);
    }, INTERVAL);
  }

  /* Reveal blocks as they scroll into view.
     Nothing is hidden unless it starts below the fold, and a timer shows
     everything regardless, so content can never stay invisible. */
  const pending = new Set();

  const revealVisible = () => {
    pending.forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
        el.classList.remove("pending");
        pending.delete(el);
      }
    });
  };

  const revealAll = () => {
    pending.forEach((el) => el.classList.remove("pending"));
    pending.clear();
  };

  if (!reduceMotion) {
    document.querySelectorAll(".reveal").forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight) {
        el.classList.add("pending");
        pending.add(el);
      }
    });
    window.addEventListener("scroll", revealVisible, { passive: true });
    window.addEventListener("resize", revealVisible);
    window.addEventListener("pageshow", revealVisible);
    window.addEventListener("beforeprint", revealAll);
    setTimeout(revealAll, 6000);
    revealVisible();
  }
})();
