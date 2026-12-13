(() => {
  "use strict";

  const storageKey = "vaimea-analytics-consent";
  const websiteId = "07b7516f-adb5-41b2-96af-778e187bc5cb";
  let choice = null;

  const readChoice = () => {
    try {
      const value = window.localStorage.getItem(storageKey);
      return value === "accepted" || value === "declined" ? value : null;
    } catch (_) {
      return null;
    }
  };

  const saveChoice = (value) => {
    choice = value;
    try {
      window.localStorage.setItem(storageKey, value);
    } catch (_) {
      // Jos tallennustila ei ole käytettävissä, valinta koskee vain tätä sivua.
    }
  };

  const startAnalytics = () => {
    if (document.querySelector("script[data-vaimea-umami]")) return;

    const script = document.createElement("script");
    script.defer = true;
    script.src = "https://cloud.umami.is/script.js";
    script.dataset.websiteId = websiteId;
    script.dataset.domains = "vaimeatapa.fi,www.vaimeatapa.fi";
    script.dataset.doNotTrack = "true";
    script.dataset.excludeSearch = "true";
    script.dataset.excludeHash = "true";
    script.dataset.vaimeaUmami = "true";
    document.head.appendChild(script);
  };

  const init = () => {
    const panel = document.getElementById("analytics-consent");
    const settings = document.querySelectorAll("[data-analytics-settings]");
    if (!panel) return;

    const openPanel = () => {
      panel.hidden = false;
      panel.querySelector("h2")?.focus();
    };

    const closePanel = () => {
      panel.hidden = true;
    };

    choice = readChoice();
    if (choice === "accepted") startAnalytics();
    if (!choice) openPanel();

    settings.forEach((button) => {
      button.addEventListener("click", openPanel);
    });

    panel.addEventListener("click", (event) => {
      const button = event.target.closest("[data-analytics-choice]");
      if (!button) return;

      const next = button.dataset.analyticsChoice === "accept" ? "accepted" : "declined";
      const analyticsWasRunning = choice === "accepted";
      saveChoice(next);
      closePanel();

      if (next === "accepted") {
        startAnalytics();
      } else if (analyticsWasRunning) {
        window.location.reload();
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
