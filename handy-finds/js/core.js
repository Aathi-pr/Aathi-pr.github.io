const grassScene = document.querySelector(".grass-scene");
const island = document.querySelector(".grass-island");
const islandImg = island.querySelector("img");
const container = document.querySelector(".firefly-container");
const header = document.querySelector(".site-header");
const heroTitle = document.querySelector(".hero h1");
const heroSubtitle = document.querySelector(".hero p");
const heroCta = document.querySelector(".hero-cta");
const themeToggle = document.getElementById("theme-toggle");
const themeHalo = document.querySelector(".theme-halo");
const themeMeta = document.querySelector('meta[name="theme-color"]');

document.getElementById("copyright-year").textContent =
  new Date().getFullYear();

const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

let currentTheme =
  document.documentElement.getAttribute("data-theme") || "light";

function updateInk() {
  if (!header) return;
  const stageEl = document.querySelector(".hero-stage");
  const overHero = stageEl ? stageEl.getBoundingClientRect().bottom > 90 : true;
  header.classList.toggle("ink-dark", currentTheme === "light" && overHero);
}

function syncThemeButtonUI(theme, animate = false) {
  if (!themeToggle) return;
  const isDark = theme === "dark";
  const sunIcon = themeToggle.querySelector(".icon-sun");
  const moonIcon = themeToggle.querySelector(".icon-moon");

  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode",
  );

  if (themeMeta) {
    themeMeta.setAttribute("content", isDark ? "#000000" : "#123f7f");
  }

  if (!animate || reduceMotion) {
    gsap.set(sunIcon, {
      autoAlpha: isDark ? 0 : 1,
      y: isDark ? 14 : 0,
      rotation: isDark ? 65 : 0,
      scale: isDark ? 0.5 : 1,
    });
    gsap.set(moonIcon, {
      autoAlpha: isDark ? 1 : 0,
      y: isDark ? 0 : 14,
      rotation: isDark ? 0 : -65,
      scale: isDark ? 1 : 0.5,
    });
    return;
  }

  gsap.killTweensOf([sunIcon, moonIcon, themeHalo]);

  if (themeHalo) {
    gsap.fromTo(
      themeHalo,
      { scale: 0.9, opacity: 0.75 },
      { scale: 1.75, opacity: 0, duration: 0.85, ease: "power2.out" },
    );
  }

  if (isDark) {
    gsap.to(sunIcon, {
      autoAlpha: 0,
      y: 14,
      rotation: 65,
      scale: 0.45,
      duration: 0.48,
      ease: "power2.in",
    });
    gsap.fromTo(
      moonIcon,
      { autoAlpha: 0, y: -14, rotation: -65, scale: 0.45 },
      {
        autoAlpha: 1,
        y: 0,
        rotation: 0,
        scale: 1,
        duration: 0.75,
        delay: 0.16,
        ease: "back.out(1.5)",
      },
    );
  } else {
    gsap.to(moonIcon, {
      autoAlpha: 0,
      y: 14,
      rotation: -65,
      scale: 0.45,
      duration: 0.48,
      ease: "power2.in",
    });
    gsap.fromTo(
      sunIcon,
      { autoAlpha: 0, y: -14, rotation: 65, scale: 0.45 },
      {
        autoAlpha: 1,
        y: 0,
        rotation: 0,
        scale: 1,
        duration: 0.75,
        delay: 0.16,
        ease: "back.out(1.5)",
      },
    );
  }
}

function animateFireflyLayer(isDark, immediate = false) {
  if (!container) return;
  gsap.killTweensOf(container);

  if (immediate || reduceMotion) {
    gsap.set(container, { opacity: isDark ? 1 : 0, y: 0 });
    return;
  }

  if (isDark) {
    gsap.fromTo(
      container,
      { opacity: 0, y: 22 },
      { opacity: 1, y: 0, duration: 1.35, delay: 0.35, ease: "power2.out" },
    );
  } else {
    gsap.to(container, {
      opacity: 0,
      y: 18,
      duration: 0.85,
      ease: "power2.inOut",
    });
  }
}

function animateSceneChoreography(nextTheme) {
  if (reduceMotion) return;
  const isDark = nextTheme === "dark";

  if (typeof window.__triggerMeadowGust === "function") {
    window.__triggerMeadowGust(isDark ? -1 : 1);
  }

  gsap.killTweensOf([heroTitle, heroSubtitle]);
  gsap
    .timeline()
    .to(heroTitle, { y: -5, duration: 0.55, ease: "sine.inOut" }, 0)
    .to(heroTitle, { y: 0, duration: 0.95, ease: "power2.out" }, 0.55)
    .to(heroSubtitle, { y: -3, duration: 0.55, ease: "sine.inOut" }, 0.06)
    .to(heroSubtitle, { y: 0, duration: 0.95, ease: "power2.out" }, 0.61);

  if (heroCta) {
    heroCta.classList.remove("is-sweeping");
    void heroCta.offsetWidth;
    heroCta.classList.add("is-sweeping");
    window.setTimeout(() => heroCta.classList.remove("is-sweeping"), 950);
  }
}

function applyTheme(nextTheme, { animate = true, persist = true } = {}) {
  if (nextTheme === currentTheme && animate) return;
  currentTheme = nextTheme;
  updateInk();

  document.documentElement.setAttribute("data-theme", nextTheme);

  if (persist) {
    try {
      localStorage.setItem("hf-theme", nextTheme);
    } catch (e) {}
  }

  syncThemeButtonUI(nextTheme, animate);
  if (animate) {
    gsap.delayedCall(0.6, () =>
      playIcon(
        themeToggle.querySelector(
          nextTheme === "dark" ? ".icon-moon" : ".icon-sun",
        ),
      ),
    );
  }
  animateFireflyLayer(nextTheme === "dark", !animate);

  if (typeof window.__setSkyTheme === "function") {
    window.__setSkyTheme(nextTheme, !animate);
  }

  if (animate) {
    animateSceneChoreography(nextTheme);
  }
}

syncThemeButtonUI(currentTheme, false);
updateInk();
animateFireflyLayer(currentTheme === "dark", true);

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const next = currentTheme === "light" ? "dark" : "light";
    applyTheme(next, { animate: true, persist: true });
  });
}

window.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (event.key === "t" || event.key === "T") {
    const next = currentTheme === "light" ? "dark" : "light";
    applyTheme(next, { animate: true, persist: true });
  }
});

function initFireflies() {
  if (reduceMotion || !container) return;

  const fireflyCount = 28;

  for (let i = 0; i < fireflyCount; i++) {
    const firefly = document.createElement("span");
    firefly.classList.add("firefly");
    container.appendChild(firefly);

    const size = Math.random() * 2.5 + 2;
    const startX = Math.random() * 100;
    const startY = 38 + Math.random() * 55;

    gsap.set(firefly, {
      left: `${startX}%`,
      top: `${startY}%`,
      "--size": `${size}px`,
    });

    const timeline = gsap.timeline({
      repeat: -1,
      delay: Math.random() * 4,
      yoyo: true,
    });

    timeline.to(firefly, {
      y: -30 - Math.random() * 65,
      x: -20 + Math.random() * 40,
      opacity: 0.3 + Math.random() * 0.7,
      duration: 2 + Math.random() * 4,
      ease: "sine.inOut",
    });

    timeline.to(firefly, {
      opacity: 0.05,
      duration: 1 + Math.random() * 2,
      ease: "sine.inOut",
    });
  }
}

function waitForFonts() {
  if (!document.fonts || !document.fonts.ready) return Promise.resolve();
  return Promise.race([
    document.fonts.ready,
    new Promise((resolve) => setTimeout(resolve, 1000)),
  ]);
}
