(() => {
  const intro = document.querySelector(".card-intro");
  const card = document.querySelector(".christmas-card");
  const openButton = document.querySelector("[data-open-card]");
  const skipLink = document.querySelector(".skip-link");
  const snow = document.querySelector("#snow");

  if (!intro || !card || !openButton || !snow) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const flakeCount = reducedMotion ? 0 : (window.innerWidth < 640 ? 10 : 16);

  for (let i = 0; i < flakeCount; i += 1) {
    const flake = document.createElement("span");
    const size = 1.5 + Math.random() * 3.5;

    flake.className = "snowflake";
    flake.style.setProperty("--left", `${Math.random() * 100}%`);
    flake.style.setProperty("--size", `${size}px`);
    flake.style.setProperty("--opacity", `${0.2 + Math.random() * 0.45}`);
    flake.style.setProperty("--blur", `${Math.random() > 0.76 ? 1.2 : 0}px`);
    flake.style.setProperty("--drift", `${-28 + Math.random() * 56}px`);
    flake.style.setProperty("--duration", `${10 + Math.random() * 10}s`);
    flake.style.setProperty("--delay", `${-Math.random() * 18}s`);
    snow.appendChild(flake);
  }

  const openCard = () => {
    intro.classList.add("is-open");
    card.classList.add("is-visible");
    document.documentElement.style.overflow = "";

    window.setTimeout(() => {
      intro.setAttribute("hidden", "");
      card.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    }, reducedMotion ? 10 : 1300);
  };

  openButton.addEventListener("click", openCard);
  skipLink?.addEventListener("click", openCard);

  document.documentElement.style.overflow = "hidden";
})();
