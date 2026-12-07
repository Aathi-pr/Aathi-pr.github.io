function runCinematicReveal() {
  const skyEl = document.getElementById("sky-canvas");

  if (reduceMotion || window.scrollY > 40) {
    document.body.classList.remove("is-intro");
    initFireflies();
    return;
  }

  waitForFonts().then(() => {
    const rect = heroTitle.getBoundingClientRect();
    const centerOffsetY = window.innerHeight / 2 - (rect.top + rect.height / 2);

    gsap.set(heroTitle, {
      autoAlpha: 0,
      y: centerOffsetY + 14,
      scale: 1.07,
      filter: "blur(12px)",
    });
    gsap.set(heroSubtitle, { autoAlpha: 0, y: 18 });
    gsap.set(heroCta, { autoAlpha: 0, y: 18 });
    gsap.set(header, { autoAlpha: 0, y: -14 });
    gsap.set(grassScene, { autoAlpha: 1 });
    gsap.set(island, { opacity: 0, y: 42, scale: 1.03 });
    if (skyEl) gsap.set(skyEl, { opacity: 0 });

    const titleIn = gsap.to(heroTitle, {
      autoAlpha: 1,
      y: centerOffsetY,
      scale: 1.04,
      filter: "blur(0px)",
      duration: 1.05,
      ease: "power3.out",
    });

    Promise.all([
      titleIn.then(),
      waitForParticles(),
      new Promise((resolve) => setTimeout(resolve, 1280)),
    ]).then(() => {
      const revealTL = gsap.timeline({
        onComplete: () => {
          document.body.classList.remove("is-intro");
          gsap.set(heroTitle, { clearProps: "transform,filter,willChange" });
          gsap.set(heroCta, { clearProps: "transform" });
        },
      });

      revealTL.to(heroTitle, {
        y: 0,
        scale: 1,
        duration: 1.15,
        ease: "power4.inOut",
      });

      if (skyEl && currentTheme === "light") {
        revealTL.to(
          skyEl,
          {
            opacity: 1,
            duration: 1.55,
            ease: "power2.out",
          },
          "-=0.95",
        );
      }

      revealTL.to(
        island,
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 1.35,
          ease: "power3.out",
          onStart: initFireflies,
        },
        "-=1.25",
      );

      revealTL.to(
        heroSubtitle,
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: "power3.out",
        },
        "-=0.62",
      );

      revealTL.to(
        heroCta,
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.85,
          ease: "power3.out",
        },
        "-=0.72",
      );

      revealTL.to(
        header,
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: "power3.out",
        },
        "-=0.75",
      );
    });
  });
}

runCinematicReveal();
