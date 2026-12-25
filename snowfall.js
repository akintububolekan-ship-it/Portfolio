const canvas = document.querySelector(".snowfall");
const context = canvas?.getContext("2d");

if (context) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scatterRadius = 58;
  let width, height, flakes, frame, lastTime;
  let previousPointer, nextPointer;

  function scatterFlake(flake, start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    const projection = (dx * (flake.x - start.x) + dy * (flake.y - start.y)) / Math.max(1, lengthSquared);
    const along = Math.max(0, Math.min(1, projection));
    const awayX = flake.x - (start.x + dx * along);
    const awayY = flake.y - (start.y + dy * along);
    const distance = Math.hypot(awayX, awayY);
    if (distance >= scatterRadius) return;

    const impulse = 40 * (1 - distance / scatterRadius);
    const directionX = distance < 1 ? flake.scatterSide : awayX / distance;
    const directionY = distance < 1 ? 0 : awayY / distance;
    flake.pushX = Math.max(-88, Math.min(88, flake.pushX + directionX * impulse));
    flake.pushY = Math.max(-44, Math.min(44, flake.pushY + directionY * impulse * 0.55));
  }

  function draw(now) {
    const elapsed = lastTime === undefined ? 0 : Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    context.clearRect(0, 0, width, height);
    const drag = Math.exp(-6 * elapsed);

    for (const flake of flakes) {
      if (nextPointer) scatterFlake(flake, previousPointer ?? nextPointer, nextPointer);
      flake.phase += elapsed * 1.15;
      flake.x += (8 + Math.sin(flake.phase) * 13 + flake.pushX) * elapsed;
      flake.y += (flake.speed + flake.pushY) * elapsed;
      flake.pushX *= drag;
      flake.pushY *= drag;
      if (flake.y > height + 4) {
        flake.y = -4;
        flake.x = Math.random() * width;
        flake.pushX = flake.pushY = 0;
      }
      if (flake.x > width + 4) flake.x = -4;
      if (flake.x < -4) flake.x = width + 4;

      context.globalAlpha = flake.opacity;
      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fill();
      context.stroke();
    }

    if (nextPointer) previousPointer = nextPointer;
    nextPointer = undefined;
    frame = requestAnimationFrame(draw);
  }

  function resetPointer() {
    previousPointer = nextPointer = undefined;
  }

  function updateSnowfall() {
    cancelAnimationFrame(frame);
    lastTime = undefined;
    resetPointer();
    if (!canvas.isConnected || reducedMotion.matches || document.hidden) return;

    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.fillStyle = "#f7fbff";
    context.strokeStyle = "#afc8db";
    context.lineWidth = 0.45;

    const count = Math.min(64, Math.max(22, Math.round(width * height / 18000)));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 0.9 + Math.random() * 1.65,
      speed: 19 + Math.random() * 27,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.32 + Math.random() * 0.42,
      pushX: 0,
      pushY: 0,
      scatterSide: Math.random() < 0.5 ? -1 : 1,
    }));
    frame = requestAnimationFrame(draw);
  }

  window.addEventListener("resize", updateSnowfall);
  window.addEventListener("pointermove", (event) => {
    if (!canvas.isConnected || event.pointerType === "touch" || reducedMotion.matches || document.hidden) return;
    nextPointer = { x: event.clientX, y: event.clientY };
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetPointer);
  window.addEventListener("blur", resetPointer);
  document.addEventListener("visibilitychange", updateSnowfall);
  reducedMotion.addEventListener("change", updateSnowfall);
  window.addEventListener("christmasend", updateSnowfall, { once: true });
  updateSnowfall();
}
