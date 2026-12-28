const canvas = document.querySelector(".snowfall");
const context = canvas?.getContext("2d");

if (context) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scatterRadius = 58;
  const snowflake = new Path2D();
  for (let arm = 0; arm < 6; arm++) {
    const angle = arm * Math.PI / 3;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    snowflake.moveTo(0, 0);
    snowflake.lineTo(x, y);
    snowflake.moveTo(x * 0.48 - y * 0.25, y * 0.48 + x * 0.25);
    snowflake.lineTo(x * 0.69, y * 0.69);
    snowflake.lineTo(x * 0.48 + y * 0.25, y * 0.48 - x * 0.25);
  }
  let width, height, crystals, frame, lastTime;
  let previousPointer, nextPointer;

  function scatterCrystal(crystal, start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    const projection = (dx * (crystal.x - start.x) + dy * (crystal.y - start.y)) / Math.max(1, lengthSquared);
    const along = Math.max(0, Math.min(1, projection));
    const awayX = crystal.x - (start.x + dx * along);
    const awayY = crystal.y - (start.y + dy * along);
    const distance = Math.hypot(awayX, awayY);
    if (distance >= scatterRadius) return;

    const impulse = 40 * (1 - distance / scatterRadius);
    const directionX = distance < 1 ? crystal.scatterSide : awayX / distance;
    const directionY = distance < 1 ? 0 : awayY / distance;
    crystal.pushX = Math.max(-88, Math.min(88, crystal.pushX + directionX * impulse));
    crystal.pushY = Math.max(-44, Math.min(44, crystal.pushY + directionY * impulse * 0.55));
  }

  function draw(now) {
    const elapsed = lastTime === undefined ? 0 : Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    context.clearRect(0, 0, width, height);
    const drag = Math.exp(-6 * elapsed);

    for (const crystal of crystals) {
      if (nextPointer) scatterCrystal(crystal, previousPointer ?? nextPointer, nextPointer);
      crystal.phase += elapsed * 0.85;
      crystal.x += (4 + Math.sin(crystal.phase) * 9 + crystal.pushX) * elapsed;
      crystal.y += (crystal.speed + crystal.pushY) * elapsed;
      crystal.pushX *= drag;
      crystal.pushY *= drag;
      if (crystal.y > height + 10) {
        crystal.y = -10;
        crystal.x = Math.random() * width;
        crystal.pushX = crystal.pushY = 0;
      }
      if (crystal.x > width + 10) crystal.x = -10;
      if (crystal.x < -10) crystal.x = width + 10;

      const { x, y, size } = crystal;
      context.save();
      context.translate(x, y);
      context.rotate(crystal.phase * 0.36);
      context.scale(size, size);
      context.globalAlpha = crystal.opacity * (0.88 + 0.12 * Math.cos(crystal.phase));
      context.lineWidth = 1.05 / size;
      context.stroke(snowflake);
      context.restore();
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
    context.strokeStyle = "#6895b8";
    context.lineCap = "round";
    context.lineJoin = "round";

    const count = Math.min(44, Math.max(16, Math.round(width * height / 26000)));
    crystals = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 3.4 + Math.random() * 4.8,
      speed: 10 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.42 + Math.random() * 0.44,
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
