(function (root) {
  const DURATION = 4900;

  const easeInCubic = (t) => t * t * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOutExpoish = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -8.5 * t));
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  function sampleBlink(ms) {
    const closeMs = 95;
    const holdMs = 80;
    const openMs = 125;
    const total = closeMs + holdMs + openMs;
    if (ms < 0 || ms > total) return 0;
    if (ms < closeMs) return easeInCubic(ms / closeMs);
    if (ms < closeMs + holdMs) return 1;
    return 1 - easeOutCubic((ms - closeMs - holdMs) / openMs);
  }

  function playNawakAiSplash(onComplete) {
    const splashRoot = document.getElementById("splashRoot");
    const mascotActor = document.getElementById("mascotActor");
    const eyeOpenLayer = document.getElementById("eyeOpenLayer");
    const eyeClosedLayer = document.getElementById("eyeClosedLayer");
    const wordmarkActor = document.getElementById("wordmarkActor");
    const ambientGlow = document.getElementById("ambientGlow");
    const bottomLoaderWrap = document.getElementById("bottomLoaderWrap");
    const loaderFill = document.getElementById("loaderFill");
    const bodyLayer = document.getElementById("bodyLayer");

    let cancelRequested = false;
    let rafId = null;

    const decodeSafe = (img) => (img && img.decode ? img.decode().catch(() => {}) : Promise.resolve());

    Promise.all([
      decodeSafe(bodyLayer),
      decodeSafe(eyeOpenLayer),
      decodeSafe(eyeClosedLayer),
      document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve()
    ]).then(() => {
      if (cancelRequested) return;

      const w = mascotActor.offsetWidth || 74;
      const h = mascotActor.offsetHeight || 70.8;
      const rootW = splashRoot.clientWidth || window.innerWidth;
      const rootH = splashRoot.clientHeight || window.innerHeight;
      const marginL = parseFloat(getComputedStyle(wordmarkActor).marginLeft) || 12;
      const wmW = wordmarkActor.offsetWidth || 138;
      const introScale = Math.max(11.5, rootW / (w * 0.56), rootH / (h * 0.58));
      const cx = (wmW + marginL) / 2;

      let splashStart = null;
      let completed = false;

      function tick(now) {
        if (cancelRequested) return;
        if (splashStart === null) splashStart = now;
        const elapsed = now - splashStart;
        const p = Math.min(1, elapsed / DURATION);

        let tx = cx, ty = 0, sc = introScale, rot = 0;
        if (elapsed < 650) {
          const k = easeInOutSine(elapsed / 650);
          rot = lerp(0, 1.8, k); ty = lerp(0, -3, k);
        } else if (elapsed < 1450) {
          const k = easeInOutSine((elapsed - 650) / 800);
          rot = lerp(1.8, -1.8, k); ty = lerp(-3, 2, k);
        } else if (elapsed < 1850) {
          const k = easeInOutSine((elapsed - 1450) / 400);
          rot = lerp(-1.8, 0, k); ty = lerp(2, 0, k);
        } else if (elapsed < 2600) {
          rot = 0; ty = 0;
        } else if (elapsed < 3200) {
          const k = easeOutExpoish((elapsed - 2600) / 600);
          sc = lerp(introScale, 1.0, k);
          rot = lerp(0, 3.8, Math.sin(k * Math.PI));
        } else if (elapsed < 3680) {
          const k = easeOutExpoish((elapsed - 3200) / 480);
          tx = lerp(cx, 0, k);
          sc = 1.0; rot = 0;
        } else {
          tx = 0; sc = 1.0; rot = 0;
        }

        let gxPct = 0, gyPct = 0;
        if (elapsed < 350) {
          const k = easeInOutSine(elapsed / 350);
          gxPct = lerp(0, 6.2, k); gyPct = lerp(0, -0.6, k);
        } else if (elapsed < 680) {
          gxPct = 6.2; gyPct = -0.6;
        } else if (elapsed < 1100) {
          const k = easeInOutSine((elapsed - 680) / 420);
          gxPct = lerp(6.2, -6.2, k); gyPct = lerp(-0.6, 0.5, k);
        } else if (elapsed < 1460) {
          gxPct = -6.2; gyPct = 0.5;
        } else if (elapsed < 1780) {
          const k = easeInOutSine((elapsed - 1460) / 320);
          gxPct = lerp(-6.2, 0, k); gyPct = lerp(0.5, 0, k);
        }

        const blinkT = Math.max(
          sampleBlink(elapsed - 1860),
          sampleBlink(elapsed - 2300)
        );

        let wmOpacity = 0, wmX = 12, wmScale = 0.96;
        if (elapsed >= 3420) {
          const k = easeOutExpoish(clamp01((elapsed - 3420) / 420));
          wmOpacity = k; wmX = lerp(12, 0, k); wmScale = lerp(0.96, 1, k);
        }

        let glowOp = 0, glowScale = 0.86;
        if (elapsed >= 2550 && elapsed < 3300) {
          const k = easeInOutSine((elapsed - 2550) / 750);
          glowOp = lerp(0, 0.92, k); glowScale = lerp(0.86, 1.05, k);
        } else if (elapsed >= 3300) {
          const k = easeInOutSine(clamp01((elapsed - 3300) / 1000));
          glowOp = lerp(0.92, 0.72, k); glowScale = lerp(1.05, 1.0, k);
        }

        let loaderOpacity = 0, loaderY = 6, loaderScaleX = 0;
        if (elapsed >= 3760) {
          const fadeK = easeOutCubic(clamp01((elapsed - 3760) / 240));
          loaderOpacity = fadeK;
          loaderY = lerp(6, 0, fadeK);
          loaderScaleX = easeInOutCubic(clamp01((elapsed - 3820) / 1020));
        }

        mascotActor.style.transform =
          `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;

        const eyeTransform = `translate3d(${gxPct.toFixed(2)}%, ${gyPct.toFixed(2)}%, 0)`;
        eyeOpenLayer.style.transform = `${eyeTransform} scaleY(${(1 - blinkT * 0.55).toFixed(3)})`;
        eyeOpenLayer.style.opacity = clamp01(1 - blinkT * 1.45).toFixed(3);
        eyeClosedLayer.style.transform = eyeTransform;
        eyeClosedLayer.style.opacity = clamp01((blinkT - 0.35) / 0.55).toFixed(3);

        wordmarkActor.style.opacity = wmOpacity.toFixed(3);
        wordmarkActor.style.transform =
          `translate3d(${wmX.toFixed(2)}px, 0, 0) scale(${wmScale.toFixed(4)})`;

        ambientGlow.style.opacity = glowOp.toFixed(3);
        ambientGlow.style.transform = `translate3d(0, 0, 0) scale(${glowScale.toFixed(4)})`;

        if (bottomLoaderWrap && loaderFill) {
          bottomLoaderWrap.style.opacity = loaderOpacity.toFixed(3);
          bottomLoaderWrap.style.transform = `translate3d(-50%, ${loaderY.toFixed(2)}px, 0)`;
          loaderFill.style.transform = `scaleX(${loaderScaleX.toFixed(4)}) translateZ(0)`;
        }

        if (p < 1) {
          rafId = requestAnimationFrame(tick);
        } else if (!completed) {
          completed = true;
          rafId = null;
          if (typeof onComplete === "function") {
            setTimeout(() => onComplete(splashRoot), 120);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    });

    return () => {
      cancelRequested = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }

  root.playNawakAiSplash = playNawakAiSplash;

  if (!root.NAWAKAI_SPLASH_MANUAL) {
    window.addEventListener("load", () => playNawakAiSplash());
  }
})(window);
