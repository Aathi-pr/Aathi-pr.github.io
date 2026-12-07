const stage = document.querySelector(".hero-stage");
const canvas = document.getElementById("sky-canvas");
const starCanvas = document.getElementById("star-canvas");
const horizonGlow = document.querySelector(".horizon-glow");

const LAYOUT = {
  horizon: 0.3,
  sunHeight: 0.4,
  sunX: 0.89,
  fov: 60,
};

const SKY = {
  turbidity: 2,
  rayleigh: 3,
  mieCoefficient: 0.003,
  mieDirectionalG: 0.85,
  exposure: 0.3,
  cloudCoverage: 0.45,
  cloudDensity: 0.8,
  cloudElevation: 0.5,
  cloudScale: 0.0004,
  showSunDisc: false,
};

const START_TIME = 0;
const MAX_PIXELS = 1.4e6;
const STEADY_FRAME_MS = 1000 / 30;
const TRANSITION_FRAME_MS = 1000 / 60;

function createStarfield(el, getThemeState) {
  if (!el) return { setVisible() {} };
  const ctx = el.getContext("2d");
  const stars = [];
  const STAR_COUNT = 85;
  let w = 0,
    h = 0,
    dpr = 1;
  let rafId = 0,
    lastDraw = 0;
  let inView = true;

  for (let i = 0; i < STAR_COUNT; i++) {
    const yNorm = Math.pow(Math.random(), 1.45) * 0.58;
    stars.push({
      x: Math.random(),
      y: yNorm,
      r: 0.55 + Math.random() * 1.15,
      baseAlpha: (0.28 + Math.random() * 0.62) * (1 - yNorm / 0.62),
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 1.8,
      warm: Math.random() > 0.72,
    });
  }

  function resizeStars() {
    w = Math.max(1, stage.clientWidth);
    h = Math.max(1, stage.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
    drawStars(performance.now());
  }

  function drawStars(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const t = now * 0.001;

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.62 + 0.38 * Math.sin(t * s.speed + s.phase);
      const alpha = Math.max(0, s.baseAlpha * twinkle);
      if (alpha < 0.02) continue;

      const sx = s.x * w;
      const sy = s.y * h;

      ctx.fillStyle = s.warm
        ? `rgba(245, 232, 206, ${alpha.toFixed(3)})`
        : `rgba(222, 234, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();

      if (s.r > 1.35) {
        ctx.fillStyle = `rgba(245, 238, 220, ${(alpha * 0.22).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    if (now - lastDraw < 1000 / 24) return;
    lastDraw = now;
    drawStars(now);
  }

  function syncLoop() {
    const { activeTheme, isTransitioning, reduceMotion } = getThemeState();
    const shouldRun =
      (activeTheme === "dark" || isTransitioning) &&
      inView &&
      !document.hidden &&
      !reduceMotion;
    if (shouldRun && !rafId) {
      drawStars(performance.now());
      lastDraw = performance.now();
      rafId = requestAnimationFrame(tick);
    } else if (!shouldRun && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  new ResizeObserver(resizeStars).observe(stage);
  new IntersectionObserver((entries) => {
    inView = entries[0].isIntersecting;
    syncLoop();
  }).observe(stage);
  document.addEventListener("visibilitychange", syncLoop);
  resizeStars();

  return { syncLoop, drawNow: () => drawStars(performance.now()) };
}

if (stage && canvas) {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  let activeTheme =
    document.documentElement.getAttribute("data-theme") || "light";

  (async () => {
    try {
      const THREE = await import("three");
      const { Sky } = await import("three/addons/objects/Sky.js");

      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
        powerPreference: "low-power",
      });
      renderer.toneMapping = THREE.ACESFilmicToneMapping;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(LAYOUT.fov, 1, 100, 2000000);

      const tanHalf = Math.tan(THREE.MathUtils.degToRad(LAYOUT.fov) / 2);
      const pitch = Math.atan((0.5 - LAYOUT.horizon) * 2 * tanHalf);
      camera.rotation.set(pitch, 0, 0);

      const sky = new Sky();
      sky.scale.setScalar(450000);
      scene.add(sky);

      const u = sky.material.uniforms;
      if (u.cloudElevation) u.cloudElevation.value = SKY.cloudElevation;
      if (u.cloudScale) u.cloudScale.value = SKY.cloudScale;
      if (u.showSunDisc) u.showSunDisc.value = SKY.showSunDisc ? 1 : 0;

      const isStartLight = activeTheme === "light";
      const atmo = {
        exposure: isStartLight ? SKY.exposure : 0.04,
        sunOffset: isStartLight ? 0.0 : -0.34,
        turbidity: isStartLight ? SKY.turbidity : 5.5,
        rayleigh: isStartLight ? SKY.rayleigh : 4.5,
        mieCoefficient: isStartLight ? SKY.mieCoefficient : 0.008,
        mieDirectionalG: isStartLight ? SKY.mieDirectionalG : 0.88,
        cloudCoverage: isStartLight ? SKY.cloudCoverage : 0.25,
        cloudDensity: isStartLight ? SKY.cloudDensity : 0.45,
        timeSpeed: 1.0,
        blurPx: 0,
      };

      let clock = START_TIME;
      let lastFrame = 0;
      let rafId = 0;
      let inView = true;
      let isTransitioning = false;
      let themeTL = null;

      const starfield = createStarfield(starCanvas, () => ({
        activeTheme,
        isTransitioning,
        reduceMotion,
      }));

      function syncUniforms() {
        u.turbidity.value = atmo.turbidity;
        u.rayleigh.value = atmo.rayleigh;
        u.mieCoefficient.value = atmo.mieCoefficient;
        u.mieDirectionalG.value = atmo.mieDirectionalG;
        if (u.cloudCoverage) u.cloudCoverage.value = atmo.cloudCoverage;
        if (u.cloudDensity) u.cloudDensity.value = atmo.cloudDensity;
        renderer.toneMappingExposure = atmo.exposure;
      }

      function updateSunDirection() {
        const w = Math.max(1, stage.clientWidth);
        const h = Math.max(1, stage.clientHeight);
        const aspect = w / h;
        const sx = Math.min(LAYOUT.sunX, 0.5 + aspect * 0.22);
        const baseHeight =
          aspect < 0.8 ? LAYOUT.sunHeight * 0.55 : LAYOUT.sunHeight;
        const sh = baseHeight + atmo.sunOffset;
        const ndcX = sx * 2 - 1;
        const ndcY = (LAYOUT.horizon + sh) * 2 - 1;
        const dir = new THREE.Vector3(
          ndcX * tanHalf * aspect,
          ndcY * tanHalf,
          -1,
        )
          .normalize()
          .applyEuler(camera.rotation);
        u.sunPosition.value.copy(dir);
      }

      function resize() {
        const w = Math.max(1, stage.clientWidth);
        const h = Math.max(1, stage.clientHeight);

        let scale = Math.min(window.devicePixelRatio || 1, 1.5);
        const pixels = w * h * scale * scale;
        if (pixels > MAX_PIXELS) scale *= Math.sqrt(MAX_PIXELS / pixels);

        renderer.setPixelRatio(scale);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();

        updateSunDirection();
      }

      function draw() {
        u.time.value = clock;
        syncUniforms();
        updateSunDirection();
        renderer.render(scene, camera);
      }

      function frame(now) {
        rafId = requestAnimationFrame(frame);
        const targetMs = isTransitioning
          ? TRANSITION_FRAME_MS
          : STEADY_FRAME_MS;
        if (now - lastFrame < targetMs - 1) return;
        const dt = Math.min((now - lastFrame) / 1000, 0.1);
        clock += dt * atmo.timeSpeed;
        lastFrame = now;
        draw();
      }

      function updateLoop() {
        const skyActive = activeTheme === "light" || isTransitioning;
        const shouldRun =
          skyActive && inView && !document.hidden && !reduceMotion;
        if (shouldRun && !rafId) {
          lastFrame = performance.now();
          rafId = requestAnimationFrame(frame);
        } else if (!shouldRun && rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        starfield.syncLoop();
      }

      window.__setSkyTheme = function (targetTheme, immediate = false) {
        activeTheme = targetTheme;
        if (themeTL) themeTL.kill();
        gsap.killTweensOf([atmo, canvas, starCanvas, horizonGlow]);

        const isLight = targetTheme === "light";

        if (immediate || reduceMotion) {
          isTransitioning = false;
          Object.assign(atmo, {
            exposure: isLight ? SKY.exposure : 0.04,
            sunOffset: isLight ? 0.0 : -0.34,
            turbidity: isLight ? SKY.turbidity : 5.5,
            rayleigh: isLight ? SKY.rayleigh : 4.5,
            mieCoefficient: isLight ? SKY.mieCoefficient : 0.008,
            cloudCoverage: isLight ? SKY.cloudCoverage : 0.25,
            cloudDensity: isLight ? SKY.cloudDensity : 0.45,
            timeSpeed: 1.0,
            blurPx: 0,
          });
          gsap.set(canvas, {
            opacity: isLight ? 1 : 0,
            scale: 1,
            filter: "blur(0px)",
          });
          if (starCanvas)
            gsap.set(starCanvas, { opacity: isLight ? 0 : 1, scale: 1 });
          if (horizonGlow) gsap.set(horizonGlow, { opacity: 0 });
          draw();
          starfield.drawNow();
          updateLoop();
          return;
        }

        isTransitioning = true;
        updateLoop();

        if (!isLight) {
          themeTL = gsap.timeline({
            onComplete: () => {
              isTransitioning = false;
              atmo.timeSpeed = 1.0;
              gsap.set(canvas, { filter: "blur(0px)" });
              updateLoop();
            },
          });

          if (horizonGlow) {
            themeTL.to(
              horizonGlow,
              {
                opacity: 0.9,
                scale: 1.04,
                duration: 0.72,
                ease: "sine.inOut",
              },
              0,
            );
            themeTL.to(
              horizonGlow,
              {
                opacity: 0,
                scale: 0.98,
                duration: 0.95,
                ease: "power2.out",
              },
              0.72,
            );
          }

          themeTL.to(
            atmo,
            {
              sunOffset: -0.34,
              turbidity: 5.6,
              rayleigh: 4.5,
              mieCoefficient: 0.008,
              cloudCoverage: 0.24,
              cloudDensity: 0.42,
              exposure: 0.05,
              timeSpeed: 2.5,
              duration: 1.55,
              ease: "sine.inOut",
            },
            0,
          );

          themeTL.to(
            canvas,
            {
              scale: 1.045,
              filter: "blur(6px)",
              duration: 1.55,
              ease: "sine.inOut",
            },
            0,
          );

          themeTL.to(
            canvas,
            {
              opacity: 0,
              duration: 1.25,
              ease: "sine.inOut",
            },
            0.35,
          );

          if (starCanvas) {
            starfield.drawNow();
            themeTL.fromTo(
              starCanvas,
              { scale: 1.03 },
              { opacity: 1, scale: 1, duration: 1.15, ease: "power2.out" },
              0.65,
            );
          }
        } else {
          if (parseFloat(gsap.getProperty(canvas, "opacity")) < 0.05) {
            Object.assign(atmo, {
              exposure: 0.05,
              sunOffset: -0.34,
              turbidity: 5.6,
              rayleigh: 4.5,
              mieCoefficient: 0.008,
              cloudCoverage: 0.24,
              cloudDensity: 0.42,
              timeSpeed: 2.4,
            });
            gsap.set(canvas, { opacity: 0, scale: 1.045, filter: "blur(6px)" });
            draw();
          }

          themeTL = gsap.timeline({
            onComplete: () => {
              isTransitioning = false;
              atmo.timeSpeed = 1.0;
              gsap.set(canvas, { filter: "blur(0px)" });
              updateLoop();
            },
          });

          if (starCanvas) {
            themeTL.to(
              starCanvas,
              {
                opacity: 0,
                scale: 1.03,
                duration: 0.85,
                ease: "sine.inOut",
              },
              0,
            );
          }

          if (horizonGlow) {
            themeTL.to(
              horizonGlow,
              {
                opacity: 0.85,
                scale: 1.05,
                duration: 0.68,
                ease: "sine.inOut",
              },
              0.05,
            );
            themeTL.to(
              horizonGlow,
              {
                opacity: 0,
                scale: 1,
                duration: 0.95,
                ease: "power2.out",
              },
              0.72,
            );
          }

          themeTL.to(
            canvas,
            {
              opacity: 1,
              duration: 1.2,
              ease: "sine.inOut",
            },
            0.15,
          );

          themeTL.to(
            canvas,
            {
              scale: 1,
              filter: "blur(0px)",
              duration: 1.65,
              ease: "power2.out",
            },
            0.15,
          );

          themeTL.to(
            atmo,
            {
              sunOffset: 0.0,
              turbidity: SKY.turbidity,
              rayleigh: SKY.rayleigh,
              mieCoefficient: SKY.mieCoefficient,
              cloudCoverage: SKY.cloudCoverage,
              cloudDensity: SKY.cloudDensity,
              exposure: SKY.exposure,
              timeSpeed: 1.0,
              duration: 1.65,
              ease: "sine.inOut",
            },
            0.15,
          );
        }
      };

      gsap.set(canvas, {
        opacity: activeTheme === "light" ? 1 : 0,
        scale: 1,
        filter: "blur(0px)",
      });
      if (starCanvas) {
        gsap.set(starCanvas, { opacity: activeTheme === "dark" ? 1 : 0 });
      }

      resize();
      draw();
      updateLoop();

      new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        updateLoop();
      }).observe(stage);

      document.addEventListener("visibilitychange", updateLoop);

      new ResizeObserver(() => {
        resize();
        draw();
      }).observe(stage);

      canvas.addEventListener("webglcontextlost", () =>
        stage.classList.add("sky-fallback"),
      );
      canvas.addEventListener("webglcontextrestored", () => {
        stage.classList.remove("sky-fallback");
        draw();
      });
    } catch (error) {
      console.warn("Sky could not start:", error);
      stage.classList.add("sky-fallback");
    }
  })();
}
