const nav = document.querySelector(".site-nav");
const navLinksWrap = nav.querySelector(".nav-links");
const navLinks = gsap.utils.toArray(".nav-link");
const mobileLinks = gsap.utils.toArray(".mobile-link");
const anchorLinks = gsap.utils.toArray('a[href^="#"]');
const indicator = document.querySelector(".nav-indicator");
const toggle = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector(".mobile-menu");
const toggleLines = toggle.querySelectorAll("span");
const sections = ["home", "explore", "contact"].map((id) =>
  document.getElementById(id),
);

let menuOpen = false;
let activeName = "home";
let pinnedName = null;

const quickX = gsap.quickTo(indicator, "x", {
  duration: reduceMotion ? 0 : 0.3,
  ease: "power3.out",
});
const quickW = gsap.quickTo(indicator, "width", {
  duration: reduceMotion ? 0 : 0.3,
  ease: "power3.out",
});
let indicatorReady = false;
let hoverLink = null;

function syncIndicator(immediate = false) {
  const link = hoverLink || navLinksWrap.querySelector(".nav-link.active");

  if (!link || link.offsetWidth === 0) {
    indicatorReady = false;
    return;
  }

  if (immediate || !indicatorReady) {
    gsap.set(indicator, { x: link.offsetLeft, width: link.offsetWidth });
    indicatorReady = true;
    return;
  }

  quickX(link.offsetLeft);
  quickW(link.offsetWidth);
}

const indicatorObserver = new ResizeObserver(() => syncIndicator());
indicatorObserver.observe(navLinksWrap);
navLinks.forEach((link) => indicatorObserver.observe(link));

syncIndicator(true);

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => syncIndicator(true));
}

function openMenu() {
  if (menuOpen) return;
  menuOpen = true;
  mobileMenu.inert = false;
  mobileMenu.classList.add("is-open");
  toggle.setAttribute("aria-expanded", "true");
  toggle.setAttribute("aria-label", "Close navigation");

  if (!reduceMotion) {
    gsap.fromTo(
      mobileLinks,
      { opacity: 0, x: -12 },
      {
        opacity: 1,
        x: 0,
        duration: 0.28,
        stagger: 0.055,
        ease: "power3.out",
      },
    );
  }

  mobileLinks.forEach((link, i) => {
    gsap.delayedCall(0.12 + i * 0.055, () => {
      if (menuOpen) playIcon(link);
    });
  });

  gsap.to(toggleLines[0], {
    y: 3.25,
    rotation: 45,
    duration: reduceMotion ? 0 : 0.25,
    ease: "power2.out",
  });
  gsap.to(toggleLines[1], {
    y: -3.25,
    rotation: -45,
    duration: reduceMotion ? 0 : 0.25,
    ease: "power2.out",
  });
}

function closeMenu() {
  if (!menuOpen) return;
  menuOpen = false;
  mobileMenu.classList.remove("is-open");
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-label", "Open navigation");

  gsap.to(toggleLines, {
    y: 0,
    rotation: 0,
    duration: reduceMotion ? 0 : 0.25,
    ease: "power2.out",
  });

  window.setTimeout(
    () => {
      if (!menuOpen) mobileMenu.inert = true;
    },
    reduceMotion ? 0 : 460,
  );
}

toggle.addEventListener("click", () => {
  menuOpen ? closeMenu() : openMenu();
});

const part = (svg, name) => svg.querySelector('[data-p="' + name + '"]');

const ICON_FX = {
  house(svg) {
    const body = part(svg, "body"),
      door = part(svg, "door");
    gsap.set(door, { svgOrigin: "12 21" });
    return gsap
      .timeline()
      .to(body, { y: -2, duration: 0.18, ease: "power2.out" }, 0)
      .to(body, { y: 0, duration: 0.55, ease: "elastic.out(1, 0.45)" }, 0.18)
      .fromTo(
        door,
        { scaleY: 0.7 },
        { scaleY: 1, duration: 0.55, ease: "back.out(2.4)" },
        0.12,
      );
  },
  compass(svg) {
    const needle = part(svg, "needle");
    gsap.set(needle, { svgOrigin: "12 12" });
    return gsap
      .timeline()
      .to(needle, { rotation: 50, duration: 0.24, ease: "power2.out" })
      .to(needle, { rotation: -28, duration: 0.3, ease: "power2.inOut" })
      .to(needle, { rotation: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" });
  },
  code(svg) {
    const l = part(svg, "left"),
      r = part(svg, "right"),
      s = part(svg, "slash");
    gsap.set(s, { svgOrigin: "12 12" });
    return gsap
      .timeline()
      .to(l, { x: -2.5, duration: 0.2, ease: "power2.out" }, 0)
      .to(r, { x: 2.5, duration: 0.2, ease: "power2.out" }, 0)
      .to(s, { rotation: 14, duration: 0.2, ease: "power2.out" }, 0)
      .to([l, r], { x: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" }, 0.2)
      .to(s, { rotation: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" }, 0.2);
  },
  award(svg) {
    const medal = part(svg, "medal"),
      ribbon = part(svg, "ribbon");
    gsap.set(medal, { svgOrigin: "12 8" });
    return gsap
      .timeline()
      .fromTo(
        medal,
        { scale: 0.82 },
        { scale: 1, duration: 0.6, ease: "back.out(3)" },
        0,
      )
      .fromTo(
        ribbon,
        { y: -2 },
        { y: 0, duration: 0.6, ease: "bounce.out" },
        0,
      );
  },
  mail(svg) {
    const flap = part(svg, "flap"),
      body = part(svg, "body");
    return gsap
      .timeline()
      .to(flap, { y: -2.4, duration: 0.18, ease: "power2.out" }, 0)
      .to(body, { y: -0.8, duration: 0.18, ease: "power2.out" }, 0)
      .to(
        [flap, body],
        { y: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" },
        0.18,
      );
  },
  sun(svg) {
    const rays = part(svg, "rays"),
      core = part(svg, "core");
    gsap.set([rays, core], { svgOrigin: "12 12" });
    return gsap
      .timeline({ onComplete: () => gsap.set(rays, { rotation: 0 }) })
      .to(rays, { rotation: 90, duration: 0.8, ease: "power3.inOut" }, 0)
      .to(core, { scale: 0.82, duration: 0.25, ease: "power2.out" }, 0)
      .to(
        core,
        { scale: 1, duration: 0.55, ease: "elastic.out(1, 0.45)" },
        0.25,
      );
  },
  moon(svg) {
    const moon = part(svg, "moon");
    gsap.set(moon, { svgOrigin: "12 12" });
    return gsap
      .timeline()
      .to(moon, { rotation: -18, duration: 0.22, ease: "power2.out" })
      .to(moon, { rotation: 0, duration: 0.8, ease: "elastic.out(1, 0.35)" });
  },
};

function playIcon(host) {
  if (reduceMotion || !host) return;
  const svg =
    host.matches && host.matches("svg") ? host : host.querySelector("svg");
  if (!svg) return;
  const fx = ICON_FX[svg.dataset.icon];
  if (!fx) return;
  if (svg._fx && svg._fx.isActive()) return;
  svg._fx = fx(svg);
}
const animateIcon = playIcon;

[...navLinks, ...mobileLinks].forEach((link) => {
  link.addEventListener("mouseenter", () => playIcon(link));
  link.addEventListener("focus", () => playIcon(link));
});
mobileLinks.forEach((link) =>
  link.addEventListener("click", () => playIcon(link)),
);

navLinks.forEach((link) => {
  link.addEventListener("mouseenter", () => {
    hoverLink = link;
    syncIndicator();
  });
  link.addEventListener("focus", () => {
    hoverLink = link;
    syncIndicator();
  });
  link.addEventListener("blur", () => {
    hoverLink = null;
    syncIndicator();
  });
});
navLinksWrap.addEventListener("mouseleave", () => {
  hoverLink = null;
  syncIndicator();
});

if (themeToggle) {
  themeToggle.addEventListener("mouseenter", () => {
    playIcon(
      themeToggle.querySelector(
        currentTheme === "dark" ? ".icon-moon" : ".icon-sun",
      ),
    );
  });
}

function setActiveNav(name) {
  if (name === activeName) return;
  activeName = name;

  [...navLinks, ...mobileLinks].forEach((link) => {
    const active = link.dataset.nav === name;
    link.classList.toggle("active", active);

    if (active) {
      link.setAttribute("aria-current", "location");
      animateIcon(link);
    } else {
      link.removeAttribute("aria-current");
    }
  });

  syncIndicator();
}

anchorLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    const hash = link.getAttribute("href");
    const target = document.querySelector(hash);
    if (!target) return;

    event.preventDefault();
    pinnedName = target.id;
    setActiveNav(target.id);

    target.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
    history.replaceState(null, "", hash);

    if (menuOpen) closeMenu();
  });
});

const releasePin = () => {
  pinnedName = null;
};

["wheel", "touchmove", "pointerdown"].forEach((type) => {
  window.addEventListener(type, releasePin, { passive: true });
});

window.addEventListener("keydown", (event) => {
  if (
    ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(
      event.key,
    )
  ) {
    releasePin();
  }
});

document.addEventListener("click", (event) => {
  if (menuOpen && !nav.contains(event.target)) closeMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuOpen) {
    closeMenu();
    toggle.focus();
  }
});

function updateActiveFromScroll() {
  if (pinnedName) return;

  const probe = window.innerHeight * 0.45;
  const atBottom =
    window.scrollY > 0 &&
    window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 2;

  let current = "home";

  if (atBottom) {
    current = "contact";
  } else {
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= probe) current = section.id;
    }
  }

  setActiveNav(current);
}

let scrollTicking = false;

window.addEventListener(
  "scroll",
  () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      updateActiveFromScroll();
      updateInk();
    });
  },
  { passive: true },
);

updateActiveFromScroll();

window.addEventListener("resize", () => {
  if (window.innerWidth > 768 && menuOpen) closeMenu();
  updateActiveFromScroll();
});
