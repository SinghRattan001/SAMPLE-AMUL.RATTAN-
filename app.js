(() => {
  const TOTAL_FRAMES = 172;
  const FRAME_PATH = (index) => `frames/ezgif-frame-${String(index + 1).padStart(3, "0")}.jpg`;
  const PRELOAD_RELEASE_COUNT = 28;
  const LOAD_CONCURRENCY = 8;

  // 4K backing store ceiling (3840 x 2160) for razor-sharp rendering on 4K & Retina displays
  const MAX_CANVAS_W = 3840;
  const MAX_CANVAS_H = 2160;

  const canvas = document.getElementById("swirlCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const stage = document.getElementById("swirl-stage");
  const stageBlend = document.querySelector(".stage-bottom-blend");
  const header = document.getElementById("siteHeader");
  const progressBar = document.getElementById("scrollProgressBar");

  const loader = document.getElementById("loader");
  const loaderFill = document.getElementById("loaderFill");
  const loaderText = document.getElementById("loaderText");
  const loaderTrack = loader.querySelector(".loader-track");

  const beats = Array.from(document.querySelectorAll(".beat")).map((el) => ({
    el,
    start: parseFloat(el.dataset.start),
    peak: parseFloat(el.dataset.peak),
    end: parseFloat(el.dataset.end),
    centered: el.classList.contains("beat-center"),
    initialVisible: el.dataset.initial === "true",
  }));

  // Active nav highlighting for Stitch sections
  const navLinks = document.querySelectorAll(".nav-link");
  const navSections = ["story", "packaging", "nutrition", "serving"].map((id) =>
    document.getElementById(id)
  );
  const activeNavClasses = [
    "text-primary",
    "font-semibold",
    "border-b-2",
    "border-primary",
    "pb-1",
  ];
  const inactiveNavClasses = ["text-on-surface-variant"];

  const frames = new Array(TOTAL_FRAMES);
  const loaded = new Array(TOTAL_FRAMES).fill(false);
  let loadedCount = 0;
  let lastDrawnIndex = -1;

  let targetProgress = 0;
  let currentProgress = 0;
  let isMobile = window.innerWidth <= 960;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  // Size canvas cleanly up to 4K resolution with high-quality bicubic smoothing
  function resizeCanvas() {
    isMobile = window.innerWidth <= 960;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const width = Math.min(MAX_CANVAS_W, Math.round(window.innerWidth * dpr));
    const height = Math.min(MAX_CANVAS_H, Math.round(window.innerHeight * dpr));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      lastDrawnIndex = -1;
      drawFrame(Math.round(currentProgress * (TOTAL_FRAMES - 1)));
    }
  }

  // Nearest already-loaded frame fallback so scrolling never flashes blank
  function getBestFrame(index) {
    if (loaded[index]) return frames[index];
    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      const prev = index - offset;
      if (prev >= 0 && loaded[prev]) return frames[prev];
      const next = index + offset;
      if (next < TOTAL_FRAMES && loaded[next]) return frames[next];
    }
    return null;
  }

  function drawFrame(index) {
    const img = getBestFrame(index);
    if (!img) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    // Cover-fit while centering the Amul Kool Rose bottle cleanly across 16:9, ultrawide, 4K, and mobile
    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#f0ccd2";
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
    lastDrawnIndex = index;
  }

  // Priority loading order: first frame, last frame, spaced keyframes, then fill gaps
  function buildLoadOrder() {
    const order = [];
    const seen = new Set();
    const push = (i) => {
      if (i >= 0 && i < TOTAL_FRAMES && !seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    };

    push(0);
    push(TOTAL_FRAMES - 1);
    for (let step = 32; step >= 1; step = Math.floor(step / 2)) {
      for (let i = 0; i < TOTAL_FRAMES; i += step) push(i);
    }
    return order;
  }

  function updateLoaderUI() {
    const pct = Math.round((loadedCount / TOTAL_FRAMES) * 100);
    loaderFill.style.width = `${pct}%`;
    loaderTrack.setAttribute("aria-valuenow", String(pct));
    loaderText.textContent = `${pct}% · ${loadedCount} / ${TOTAL_FRAMES}`;

    if (loadedCount >= PRELOAD_RELEASE_COUNT || loadedCount === TOTAL_FRAMES) {
      loader.classList.add("hidden");
    }
  }

  function preloadFrames() {
    const order = buildLoadOrder();
    let cursor = 0;

    function next() {
      if (cursor >= order.length) return;
      const idx = order[cursor++];
      const img = new Image();
      img.decoding = "async";
      img.src = FRAME_PATH(idx);

      const finish = (ok) => {
        if (ok) {
          frames[idx] = img;
          loaded[idx] = true;
          loadedCount++;
          if (idx === 0 && lastDrawnIndex === -1) {
            drawFrame(0);
          } else if (idx === Math.round(currentProgress * (TOTAL_FRAMES - 1))) {
            drawFrame(idx);
          }
          updateLoaderUI();
        }
        next();
      };

      img.addEventListener("load", () => finish(true), { once: true });
      img.addEventListener("error", () => finish(false), { once: true });
    }

    for (let i = 0; i < LOAD_CONCURRENCY; i++) next();
  }

  function getScrollProgress() {
    const rect = stage.getBoundingClientRect();
    const scrollable = stage.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    return clamp(-rect.top / scrollable, 0, 1);
  }

  function updateBeats(progress) {
    for (const beat of beats) {
      let opacity = 0;
      if (beat.initialVisible) {
        if (progress <= beat.peak) {
          opacity = 1;
        } else if (progress < beat.end) {
          const span = Math.max(beat.end - beat.peak, 0.001);
          opacity = clamp(1 - (progress - beat.peak) / span, 0, 1);
        }
      } else if (progress >= beat.start && progress <= beat.end) {
        if (progress <= beat.peak) {
          const span = Math.max(beat.peak - beat.start, 0.001);
          opacity = (progress - beat.start) / span;
        } else {
          const span = Math.max(beat.end - beat.peak, 0.001);
          opacity = 1 - (progress - beat.peak) / span;
        }
        opacity = clamp(opacity * 1.18, 0, 1);
      }

      beat.el.style.opacity = opacity.toFixed(3);
      beat.el.classList.toggle("is-active", opacity > 0.2);

      const offsetY = beat.initialVisible ? (1 - opacity) * -28 : (1 - opacity) * 20;
      if (beat.centered) {
        beat.el.style.transform = `translateY(${offsetY.toFixed(1)}px)`;
      } else if (isMobile) {
        beat.el.style.transform = `translate(-50%, ${offsetY.toFixed(1)}px)`;
      } else {
        beat.el.style.transform = `translateY(calc(-50% + ${offsetY.toFixed(1)}px))`;
      }
    }

    // Fade the bottom cream melt smoothly in during the final 22% of the scroll stage
    if (stageBlend) {
      const blendOpacity = clamp((progress - 0.78) / 0.22, 0, 1);
      stageBlend.style.opacity = blendOpacity.toFixed(3);
    }
  }

  function updateActiveNav() {
    const scrollPos = window.scrollY + 180;
    let currentId = "";
    for (const sec of navSections) {
      if (sec && sec.offsetTop <= scrollPos) {
        currentId = sec.id;
      }
    }

    for (const link of navLinks) {
      const href = link.getAttribute("href").replace("#", "");
      if (href === currentId) {
        link.classList.remove(...inactiveNavClasses);
        link.classList.add(...activeNavClasses);
      } else {
        link.classList.remove(...activeNavClasses);
        link.classList.add(...inactiveNavClasses);
      }
    }
  }

  function updateProgressBar() {
    const maxDocScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxDocScroll > 0 ? clamp((window.scrollY / maxDocScroll) * 100, 0, 100) : 0;
    progressBar.style.width = `${pct.toFixed(2)}%`;
  }

  function tick() {
    targetProgress = getScrollProgress();
    const damping = prefersReducedMotion ? 1 : 0.14;
    currentProgress += (targetProgress - currentProgress) * damping;
    if (Math.abs(targetProgress - currentProgress) < 0.0004) {
      currentProgress = targetProgress;
    }

    const frameIndex = clamp(Math.round(currentProgress * (TOTAL_FRAMES - 1)), 0, TOTAL_FRAMES - 1);
    if (frameIndex !== lastDrawnIndex) {
      drawFrame(frameIndex);
    }

    updateBeats(currentProgress);
    updateProgressBar();

    const pastStage = window.scrollY > stage.offsetHeight - window.innerHeight * 0.4;
    header.classList.toggle("scrolled", window.scrollY > 40 || pastStage);

    requestAnimationFrame(tick);
  }

  // Events
  window.addEventListener("scroll", updateActiveNav, { passive: true });
  window.addEventListener("resize", resizeCanvas);

  // Scroll-reveal observer for Stitch editorial cards & sections
  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  const revealVisibleNow = () => {
    const vh = window.innerHeight || 900;
    for (const el of revealEls) {
      if (el.classList.contains("is-visible")) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 1.05) {
        el.classList.add("is-visible");
      }
    }
  };

  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.05 }
  );
  revealEls.forEach((el) => revealObserver.observe(el));
  window.addEventListener("scroll", revealVisibleNow, { passive: true });
  window.addEventListener("hashchange", () => setTimeout(revealVisibleNow, 150));

  // Boot
  resizeCanvas();
  preloadFrames();
  updateBeats(0);
  updateActiveNav();
  revealVisibleNow();
  requestAnimationFrame(tick);
})();
