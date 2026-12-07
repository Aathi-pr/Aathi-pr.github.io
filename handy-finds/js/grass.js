const grassCanvas = document.getElementById("grass-canvas");

const GRASS_FX = {
  cols: 460,
  cellSize: 3,
  dotSize: 3,
  pad: 70,
  hoverRadius: 115,
  hoverForce: 3.0,
  shockRadius: 220,
  shockForce: 4.5,
  shockLife: 66,
  spring: 0.09,
  friction: 0.82,
  breezeAmp: 4.5,
  breezeSpeed: 1.3,
};

async function initGrassParticles() {
  if (!grassCanvas || !islandImg) return false;

  const {
    cols: COLS,
    cellSize: CELL,
    dotSize: DOT,
    pad: PAD,
    hoverRadius: HOVER_R,
    hoverForce: HOVER_F,
    shockRadius: SHOCK_R,
    shockForce: SHOCK_F,
    shockLife: SHOCK_LIFE,
    spring: SPRING,
    friction: FRICTION,
    breezeAmp: BREEZE_AMP,
    breezeSpeed: BREEZE_SPEED,
  } = GRASS_FX;

  try {
    if (!islandImg.complete) {
      await new Promise((resolve) => {
        islandImg.addEventListener("load", resolve, { once: true });
        islandImg.addEventListener("error", resolve, { once: true });
      });
    }
    if (!islandImg.naturalWidth) throw new Error("grass image did not load");

    const rows = Math.max(
      1,
      Math.round((COLS * islandImg.naturalHeight) / islandImg.naturalWidth),
    );
    const off = document.createElement("canvas");
    off.width = COLS;
    off.height = rows;
    const octx = off.getContext("2d", { willReadFrequently: true });
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = "high";
    octx.drawImage(islandImg, 0, 0, COLS, rows);
    const src = octx.getImageData(0, 0, COLS, rows).data;

    let count = 0,
      minRow = rows,
      maxRow = 0;
    for (let i = 0, n = COLS * rows; i < n; i++) {
      const o = i * 4;
      if (src[o + 3] < 25 || src[o] + src[o + 1] + src[o + 2] < 12) continue;
      count++;
      const row = (i / COLS) | 0;
      if (row < minRow) minRow = row;
      if (row > maxRow) maxRow = row;
    }
    if (!count) throw new Error("no visible pixels in the grass image");

    const homeX = new Float32Array(count);
    const homeY = new Float32Array(count);
    const posX = new Float32Array(count);
    const posY = new Float32Array(count);
    const velX = new Float32Array(count);
    const velY = new Float32Array(count);
    const sway = new Float32Array(count);
    const jitter = new Float32Array(count);
    const colIdx = new Uint16Array(count);
    const colors = new Uint32Array(count);

    const little =
      new Uint8Array(new Uint32Array([0x0a0b0c0d]).buffer)[0] === 0x0d;
    const span = Math.max(1, maxRow - minRow);

    let p = 0;
    for (let i = 0, n = COLS * rows; i < n; i++) {
      const o = i * 4;
      const r = src[o],
        g = src[o + 1],
        b = src[o + 2],
        a = src[o + 3];
      if (a < 25 || r + g + b < 12) continue;

      const col = i % COLS;
      const row = (i / COLS) | 0;
      const heightFactor = (maxRow - row) / span;

      homeX[p] = posX[p] = PAD + col * CELL;
      homeY[p] = posY[p] = PAD + row * CELL;
      sway[p] = Math.pow(heightFactor, 1.6);
      jitter[p] = 0.65 + Math.random() * 0.7;
      colIdx[p] = col;
      colors[p] =
        (little
          ? (a << 24) | (b << 16) | (g << 8) | r
          : (r << 24) | (g << 16) | (b << 8) | a) >>> 0;
      p++;
    }

    const baseW = COLS * CELL;
    const baseH = rows * CELL;
    const W = baseW + PAD * 2;
    const H = baseH + PAD;

    grassCanvas.width = W;
    grassCanvas.height = H;
    grassCanvas.style.left = `${(-PAD / baseW) * 100}%`;
    grassCanvas.style.top = `${(-PAD / baseH) * 100}%`;
    grassCanvas.style.width = `${(W / baseW) * 100}%`;
    grassCanvas.style.height = `${(H / baseH) * 100}%`;

    const ctx = grassCanvas.getContext("2d");
    const frameData = ctx.createImageData(W, H);
    const buf32 = new Uint32Array(frameData.data.buffer);

    function draw() {
      buf32.fill(0);

      for (let i = 0; i < count; i++) {
        const x = (posX[i] + 0.5) | 0;
        const y = (posY[i] + 0.5) | 0;
        const c = colors[i];

        if (x >= 0 && y >= 0 && x <= W - DOT && y <= H - DOT) {
          for (let yy = 0; yy < DOT; yy++) {
            let o = (y + yy) * W + x;
            for (let xx = 0; xx < DOT; xx++) buf32[o++] = c;
          }
        } else {
          const x0 = Math.max(x, 0),
            x1 = Math.min(x + DOT, W);
          const y0 = Math.max(y, 0),
            y1 = Math.min(y + DOT, H);
          for (let yy = y0; yy < y1; yy++) {
            for (let xx = x0; xx < x1; xx++) buf32[yy * W + xx] = c;
          }
        }
      }

      ctx.putImageData(frameData, 0, 0);
    }

    draw();
    grassCanvas.parentElement.classList.add("has-particles");

    if (reduceMotion) return true;

    const pointer = { x: 0, y: 0, active: false };
    const waves = [];
    const MAX_WAVES = 6;
    const waveX = new Float32Array(MAX_WAVES);
    const waveY = new Float32Array(MAX_WAVES);
    const waveFront = new Float32Array(MAX_WAVES);
    const waveBand = new Float32Array(MAX_WAVES);
    const waveHi2 = new Float32Array(MAX_WAVES);
    const waveDecay = new Float32Array(MAX_WAVES);
    const waveR = new Float32Array(MAX_WAVES);
    const wind = new Float32Array(COLS);

    const gust = { active: false, progress: 0, dir: 1, strength: 0 };

    window.__triggerMeadowGust = function (dir = 1) {
      gust.active = true;
      gust.progress = -0.25;
      gust.dir = dir;
      gust.strength = 24;
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
      },
      { passive: true },
    );

    const releasePointer = (e) => {
      if (!e || e.pointerType !== "mouse") pointer.active = false;
    };
    window.addEventListener("pointerup", releasePointer, { passive: true });
    window.addEventListener("pointercancel", releasePointer, { passive: true });
    window.addEventListener("blur", () => {
      pointer.active = false;
    });
    document.documentElement.addEventListener("pointerleave", () => {
      pointer.active = false;
    });

    window.addEventListener(
      "pointerdown",
      (e) => {
        if (!inView) return;
        const rect = grassCanvas.getBoundingClientRect();
        if (rect.width <= 0) return;
        if (
          e.clientX < rect.left - SHOCK_R ||
          e.clientX > rect.right + SHOCK_R ||
          e.clientY < rect.top - SHOCK_R ||
          e.clientY > rect.bottom + SHOCK_R
        )
          return;

        const s = W / rect.width;
        waves.push({
          x: (e.clientX - rect.left) * s,
          y: (e.clientY - rect.top) * s,
          age: 0,
          s,
        });
        if (waves.length > MAX_WAVES) waves.shift();

        pointer.x = e.clientX;
        pointer.y = e.clientY;
      },
      { passive: true },
    );

    const STEP_MS = 1000 / 60;
    let simTime = 0;

    let lastHx = 0,
      brush = 0,
      wasHover = false;

    function step(rect, s) {
      simTime += STEP_MS / 1000;

      const hr = HOVER_R * s;
      const hr2 = hr * hr;
      let hx = 0,
        hy = 0,
        hover = false;
      if (pointer.active) {
        hx = (pointer.x - rect.left) * s;
        hy = (pointer.y - rect.top) * s;
        hover = hx > -hr && hx < W + hr && hy > -hr && hy < H + hr;
      }

      brush =
        hover && wasHover ? brush * 0.85 + (hx - lastHx) * 0.15 : brush * 0.85;
      lastHx = hx;
      wasHover = hover;
      const brushDir = Math.max(-1, Math.min(1, brush / 6));
      const parting = hr * 0.35;

      if (gust.active) {
        gust.progress += 0.022;
        if (gust.progress > 1.35) gust.active = false;
      }

      const bt = simTime * BREEZE_SPEED;
      for (let c = 0; c < COLS; c++) {
        let wVal =
          (Math.sin(bt + c * 0.045) +
            0.5 * Math.sin(bt * 0.47 + c * 0.013 + 1.7)) *
          BREEZE_AMP;
        if (gust.active) {
          const normCol = gust.dir > 0 ? c / COLS : 1 - c / COLS;
          const dist = Math.abs(normCol - gust.progress);
          if (dist < 0.28) {
            const bell = Math.cos((dist / 0.28) * (Math.PI * 0.5));
            wVal += bell * bell * gust.strength * gust.dir;
          }
        }
        wind[c] = wVal;
      }

      let wc = 0;
      for (let w = waves.length - 1; w >= 0; w--) {
        const wave = waves[w];
        wave.age++;
        if (wave.age > SHOCK_LIFE) waves.splice(w, 1);
      }
      for (let w = 0; w < waves.length; w++) {
        const wave = waves[w];
        const R = SHOCK_R * wave.s;
        const t = Math.min(1, wave.age / 24);
        const front = R * (1 - (1 - t) * (1 - t));
        const band = R * 0.3;
        const life = 1 - wave.age / SHOCK_LIFE;
        waveX[wc] = wave.x;
        waveY[wc] = wave.y;
        waveFront[wc] = front;
        waveBand[wc] = band;
        waveHi2[wc] = (front + band) * (front + band);
        waveDecay[wc] = life * life;
        waveR[wc] = R * 1.25;
        wc++;
      }

      for (let i = 0; i < count; i++) {
        const px = posX[i],
          py = posY[i];
        let vx = velX[i],
          vy = velY[i];

        if (hover) {
          const dx = px - hx,
            dy = py - hy;
          const d2 = dx * dx + dy * dy;
          if (d2 < hr2) {
            const f = 1 - Math.sqrt(d2) / hr;
            const part = Math.max(-1, Math.min(1, dx / parting));
            const dir = part * 0.7 + brushDir * 0.9;
            const bend = f * HOVER_F * (0.08 + 0.92 * sway[i]);
            vx += dir * bend;
            vy += f * bend * 0.35 * (dir < 0 ? -dir : dir);
          }
        }

        for (let w = 0; w < wc; w++) {
          const dx = px - waveX[w],
            dy = py - waveY[w];
          const d2 = dx * dx + dy * dy;
          if (d2 > waveHi2[w] || d2 < 0.0001) continue;
          const d = Math.sqrt(d2);
          const diff = Math.abs(d - waveFront[w]);
          if (diff >= waveBand[w]) continue;
          const ring = 1 - diff / waveBand[w];
          const fall = 1 - d / waveR[w];
          if (fall <= 0) continue;
          const k =
            (ring * ring * fall * waveDecay[w] * SHOCK_F * jitter[i]) / d;
          vx += dx * k;
          vy += dy * k;
        }

        const tx = homeX[i] + wind[colIdx[i]] * sway[i];
        vx = (vx + (tx - px) * SPRING) * FRICTION;
        vy = (vy + (homeY[i] - py) * SPRING) * FRICTION;

        velX[i] = vx;
        velY[i] = vy;
        posX[i] = px + vx;
        posY[i] = py + vy;
      }
    }

    let inView = true;
    let rafId = 0;
    let last = 0;
    let acc = 0;

    function frame(now) {
      rafId = requestAnimationFrame(frame);
      acc += Math.min(now - last, 100);
      last = now;
      if (acc < STEP_MS) return;

      const rect = grassCanvas.getBoundingClientRect();
      const s = rect.width > 0 ? W / rect.width : 1;

      let steps = 0;
      while (acc >= STEP_MS && steps < 3) {
        step(rect, s);
        acc -= STEP_MS;
        steps++;
      }
      if (acc >= STEP_MS) acc = 0;

      draw();
    }

    function updateLoop() {
      const shouldRun = inView && !document.hidden;
      if (shouldRun && !rafId) {
        last = performance.now();
        acc = 0;
        rafId = requestAnimationFrame(frame);
      } else if (!shouldRun && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      updateLoop();
    }).observe(grassCanvas.closest(".grass-scene") || grassCanvas);

    document.addEventListener("visibilitychange", updateLoop);
    updateLoop();

    return true;
  } catch (error) {
    console.warn("Grass particles could not start:", error);
    grassCanvas.parentElement.classList.remove("has-particles");
    grassCanvas.parentElement.classList.add("is-static");
    return false;
  }
}

const particlesReady = initGrassParticles();

function waitForParticles() {
  return Promise.race([
    particlesReady.catch(() => false),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);
}
