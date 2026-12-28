(function () {
  document.querySelectorAll(".bio__company-link").forEach((link) => {
    const bio = link.closest(".bio__details");
    const slot = link.querySelector(".bio__company-reveal");
    const revealed = "bio__company-link--revealed";

    function revealCompanyLogo() {
      const style = getComputedStyle(link);
      const logoSpace = parseFloat(style.getPropertyValue("--company-logo-space")) *
        parseFloat(style.fontSize);
      const textEnd = link.getBoundingClientRect().right - slot.getBoundingClientRect().width;
      const overflow = textEnd + logoSpace > bio.getBoundingClientRect().right;
      link.classList.toggle("bio__company-link--overflow", overflow);
      link.classList.add(revealed);
    }

    link.addEventListener("pointerenter", revealCompanyLogo);
    link.addEventListener("focus", () => {
      if (link.matches(":focus-visible")) revealCompanyLogo();
    });
    link.addEventListener("pointerleave", () => {
      if (!link.matches(":focus-visible")) link.classList.remove(revealed);
    });
    link.addEventListener("blur", () => {
      if (!link.matches(":hover")) link.classList.remove(revealed);
    });
    window.addEventListener("resize", () => {
      if (link.classList.contains(revealed)) revealCompanyLogo();
    });
  });

  const reduceButtonMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );

  document
    .querySelectorAll(".social-chip, .send-mail-btn")
    .forEach((link) => {
      const label = link.querySelector(":scope > span");
      if (!label || typeof label.animate !== "function") return;

      const text = label.textContent.trim();
      if (!link.hasAttribute("aria-label"))
        link.setAttribute("aria-label", text);
      const letters = Array.from(text, (character) => {
        const letter = document.createElement("span");
        letter.className = "button-letter";
        letter.textContent = character;
        return letter;
      });
      label.replaceChildren(...letters);

      let animations = [];
      link.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch") return;
        animations.forEach((animation) => animation.cancel());
        if (reduceButtonMotion.matches) return;

        const orderedLetters = letters
          .map((letter) => ({ letter, order: Math.random() }))
          .sort((a, b) => a.order - b.order);
        const stagger = letters.length > 1 ? 180 / (letters.length - 1) : 0;
        animations = orderedLetters.map(({ letter }, index) =>
          letter.animate(
            [
              { opacity: 0, transform: "scale(0.5)" },
              { opacity: 1, transform: "scale(1)" },
            ],
            {
              duration: letters.length > 1 ? 320 : 500,
              delay: index * stagger,
              easing: "ease-out",
              fill: "backwards",
            },
          ),
        );
      });
    });

  // Dither hover effect for avatar
  const avatarCanvas = document.getElementById("avatar");
  if (avatarCanvas) {
    const ctx = avatarCanvas.getContext("2d");
    const defaultSrc = avatarCanvas.getAttribute("data-src-default");
    const hoverSrc = avatarCanvas.getAttribute("data-src-hover");

    let imgDefault = new Image();
    let imgHover = new Image();

    // 4x4 Bayer matrix
    const bayerMatrix = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ];

    let ditherProgress = 0;
    let ditherAnimationId = null;
    let imagesLoaded = 0;

    const renderDither = () => {
      if (imagesLoaded < 2) return;

      const w = avatarCanvas.width;
      const h = avatarCanvas.height;

      ctx.clearRect(0, 0, w, h);

      // Draw default image
      ctx.drawImage(imgDefault, 0, 0, w, h);

      if (ditherProgress > 0) {
        // Draw hover image onto offscreen canvas
        const offCanvas = document.createElement("canvas");
        offCanvas.width = w;
        offCanvas.height = h;
        const offCtx = offCanvas.getContext("2d");
        offCtx.drawImage(imgHover, 0, 0, w, h);

        const hoverData = offCtx.getImageData(0, 0, w, h);
        const targetData = ctx.getImageData(0, 0, w, h);

        // Threshold based on progress (0 to 1)
        const threshold = ditherProgress * 17; // 17 because bayer matrix is 0-15

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            // Chunk size of 2 for a slightly chunkier retro dither look (retina screens)
            const bayerY = Math.floor(y / 2) % 4;
            const bayerX = Math.floor(x / 2) % 4;
            const bayerValue = bayerMatrix[bayerY][bayerX];

            if (bayerValue < threshold) {
              const idx = (y * w + x) * 4;
              const alphaHover = hoverData.data[idx + 3] / 255;

              if (alphaHover > 0) {
                const alphaBase = targetData.data[idx + 3] / 255;
                const outAlpha = alphaHover + alphaBase * (1 - alphaHover);

                targetData.data[idx] =
                  (hoverData.data[idx] * alphaHover +
                    targetData.data[idx] * alphaBase * (1 - alphaHover)) /
                  outAlpha;
                targetData.data[idx + 1] =
                  (hoverData.data[idx + 1] * alphaHover +
                    targetData.data[idx + 1] *
                      alphaBase *
                      (1 - alphaHover)) /
                  outAlpha;
                targetData.data[idx + 2] =
                  (hoverData.data[idx + 2] * alphaHover +
                    targetData.data[idx + 2] *
                      alphaBase *
                      (1 - alphaHover)) /
                  outAlpha;
                targetData.data[idx + 3] = outAlpha * 255;
              }
            }
          }
        }
        ctx.putImageData(targetData, 0, 0);
      }
    };

    const checkLoad = () => {
      imagesLoaded++;
      if (imagesLoaded === 2) renderDither();
    };

    imgDefault.onload = checkLoad;
    imgHover.onload = checkLoad;

    imgDefault.src = defaultSrc;
    imgHover.src = hoverSrc;

    const animateDither = (target) => {
      if (ditherAnimationId) cancelAnimationFrame(ditherAnimationId);

      const step = () => {
        const diff = target - ditherProgress;
        if (Math.abs(diff) < 0.01) {
          ditherProgress = target;
          renderDither();
          return;
        }
        ditherProgress += diff * 0.15; // Animation speed
        renderDither();
        ditherAnimationId = requestAnimationFrame(step);
      };
      step();
    };

    let returnTimer = null;
    let isTouch = false;

    const triggerReveal = () => {
      if (returnTimer) {
        clearTimeout(returnTimer);
        returnTimer = null;
      }
      animateDither(1);
      returnTimer = setTimeout(() => {
        animateDither(0);
        returnTimer = null;
      }, 700);
    };

    avatarCanvas.addEventListener(
      "touchstart",
      () => {
        isTouch = true;
      },
      { passive: true },
    );

    avatarCanvas.addEventListener("mouseenter", () => {
      if (isTouch || window.matchMedia("(hover: none)").matches) return;
      animateDither(1);
    });

    avatarCanvas.addEventListener("mouseleave", () => {
      if (isTouch || window.matchMedia("(hover: none)").matches) return;
      animateDither(0);
    });

    avatarCanvas.addEventListener("click", () => {
      triggerReveal();
    });

    avatarCanvas.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerReveal();
      }
    });
  }
})();
