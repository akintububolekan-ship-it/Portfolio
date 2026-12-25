import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const container = document.querySelector(".christmas-tree");
const giftIdleDelay = 4000;
const giftReturnDuration = 520;

async function showChristmasTree() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;

  let model;
  try {
    ({ scene: model } = await new GLTFLoader().loadAsync(
      new URL("./images/christmas-tree.glb", import.meta.url).href,
    ));
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  if (!container.isConnected) {
    renderer.dispose();
    return;
  }

  const tree = model.getObjectByName("TreePivot");
  const gifts = [1, 2, 3].map((number) => {
    const root = model.getObjectByName(`Gift${number}`);
    return {
      root,
      lid: model.getObjectByName(`GiftLid${number}`),
      home: root.position.clone(),
      open: false,
    };
  });
  const scene = new THREE.Scene();
  scene.add(model, new THREE.HemisphereLight(0xf1f5ff, 0xc1a9aa, 2.1));
  const key = new THREE.DirectionalLight(0xfff0de, 2.7);
  key.position.set(-3, 6, 4);
  const fill = new THREE.DirectionalLight(0xddeaff, 1.2);
  fill.position.set(3, 3, 1);
  scene.add(key, fill);

  const camera = new THREE.OrthographicCamera(-2, 2, 2.51, -2.51, 0.1, 30);
  camera.position.set(0.31, 4.5, 10);
  camera.lookAt(0, 2.16, 0);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "Christmas tree. Arrow keys turn it, Enter shakes it, and keys 1 to 3 open the gifts.");

  const hitTargets = new Map();
  for (const part of [{ root: tree }, ...gifts]) {
    part.root.traverse((object) => {
      if (object.isMesh) hitTargets.set(object, part);
    });
  }
  const meshes = [...hitTargets.keys()];
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let drag;
  let unitsPerPixel;
  let frame = 0;
  let treeAngle = 0;
  let cursorTurn = 0;
  let shakeStart;
  let giftTimer;
  let giftReturn;

  function pauseGiftReturn() {
    clearTimeout(giftTimer);
    giftReturn = undefined;
  }

  function scheduleGiftReturn() {
    clearTimeout(giftTimer);
    giftTimer = setTimeout(() => {
      if (drag?.part.lid) return;
      giftReturn = {
        start: performance.now(),
        poses: gifts.map(({ root, lid }) => ({
          position: root.position.clone(),
          lidAngle: lid.rotation.x,
        })),
      };
      requestDraw();
    }, giftIdleDelay);
  }

  function drawGiftReturn(now, instant) {
    const progress = instant ? 1 : THREE.MathUtils.clamp((now - giftReturn.start) / giftReturnDuration, 0, 1);
    const spring = 1 - (1 - progress) * Math.exp(-6 * progress) * Math.cos(10 * progress);
    gifts.forEach((gift, index) => {
      const { position, lidAngle } = giftReturn.poses[index];
      gift.root.position.lerpVectors(position, gift.home, spring);
      gift.lid.rotation.x = THREE.MathUtils.lerp(lidAngle, 0, Math.min(1, spring));
      if (progress === 1) gift.open = false;
    });
    if (progress === 1) giftReturn = undefined;
  }

  function draw(now = performance.now()) {
    frame = 0;
    const instant = reducedMotion.matches;
    const settle = instant ? 1 : 0.22;
    const target = treeAngle + (instant ? 0 : cursorTurn);
    tree.rotation.y = THREE.MathUtils.lerp(tree.rotation.y, target, settle);
    let moving = Math.abs(tree.rotation.y - target) > 0.001;
    if (!moving) tree.rotation.y = target;

    const elapsed = shakeStart === undefined ? 560 : Math.max(0, now - shakeStart);
    const shake = !instant && elapsed < 560;
    tree.rotation.z = shake ? Math.sin(elapsed / 39) * 0.105 * (1 - elapsed / 560) ** 2 : 0;
    if (!shake) shakeStart = undefined;
    if (giftReturn) {
      drawGiftReturn(now, instant);
    } else {
      for (const gift of gifts) {
        const targetAngle = gift.open ? -1.42 : 0;
        gift.lid.rotation.x = THREE.MathUtils.lerp(gift.lid.rotation.x, targetAngle, settle);
        if (Math.abs(gift.lid.rotation.x - targetAngle) > 0.001) moving = true;
        else gift.lid.rotation.x = targetAngle;
      }
    }
    renderer.render(scene, camera);
    if (moving || shake || giftReturn) requestDraw();
  }

  function requestDraw() {
    if (container.isConnected && !frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    if (!container.isConnected) return;
    const { width, height } = container.getBoundingClientRect();
    const stageWidth = canvas.getBoundingClientRect().width;
    unitsPerPixel = (camera.top - camera.bottom) / Math.max(height, 1);
    camera.right = width * unitsPerPixel / 2;
    camera.left = camera.right - stageWidth * unitsPerPixel;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(stageWidth, height, false);
    for (const gift of gifts) {
      gift.root.position.x = THREE.MathUtils.clamp(gift.root.position.x, camera.left + 0.67, camera.right - 0.67);
    }
    requestDraw();
  }

  function shakeTree() {
    if (!reducedMotion.matches) shakeStart = performance.now();
    else treeAngle += Math.PI / 8;
    requestDraw();
  }

  function hitPart(event) {
    if (!container.classList.contains("christmas-tree--rendered")) return;
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    pointer.set(x * 2 - 1, 1 - y * 2);
    raycaster.setFromCamera(pointer, camera);
    const [hit] = raycaster.intersectObjects(meshes, false);
    return hit && hitTargets.get(hit.object);
  }

  window.addEventListener("pointerdown", (event) => {
    if (event.defaultPrevented || drag || !event.isPrimary || event.button !== 0) return;
    if (event.target.closest?.("a, button, input, select, textarea, summary, [role=button]")) return;
    const part = hitPart(event);
    if (!part) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    if (part.lid) pauseGiftReturn();
    drag = {
      part, id: event.pointerId, x: event.clientX, y: event.clientY,
      origin: part.root.position.clone(), angle: treeAngle, moved: false,
    };
  }, { capture: true });

  window.addEventListener("pointermove", (event) => {
    if (drag?.id === event.pointerId) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      if (!drag.moved) return;
      if (drag.part.lid) {
        drag.part.root.position.x = THREE.MathUtils.clamp(drag.origin.x + dx * unitsPerPixel, camera.left + 0.67, camera.right - 0.67);
        drag.part.root.position.z = THREE.MathUtils.clamp(drag.origin.z + dy * unitsPerPixel * 1.8, -1.2, 1.05);
      } else {
        treeAngle = drag.angle + dx * 0.028;
      }
      requestDraw();
    } else if (!reducedMotion.matches && event.pointerType !== "touch") {
      const bounds = container.getBoundingClientRect();
      const distance = event.clientX - bounds.left - bounds.width / 2;
      cursorTurn = THREE.MathUtils.clamp(distance / (bounds.width * 2), -0.19, 0.19);
      requestDraw();
    }
  }, { passive: true });

  function release(event) {
    if (drag?.id !== event.pointerId) return;
    const { part, moved } = drag;
    drag = undefined;
    if (part.lid) scheduleGiftReturn();
    if (event.type !== "pointerup" || moved) return;
    if (part.lid) {
      part.open = !part.open;
      requestDraw();
    } else {
      shakeTree();
    }
  }

  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  canvas.addEventListener("lostpointercapture", release);
  window.addEventListener("touchmove", (event) => {
    if (drag && event.cancelable) event.preventDefault();
  }, { passive: false });

  canvas.addEventListener("keydown", (event) => {
    const gift = gifts[Number(event.key) - 1];
    if (gift) {
      pauseGiftReturn();
      gift.open = !gift.open;
      scheduleGiftReturn();
    }
    else if (event.key === "ArrowLeft") treeAngle -= Math.PI / 8;
    else if (event.key === "ArrowRight") treeAngle += Math.PI / 8;
    else if (event.key === "Enter" || event.key === " ") shakeTree();
    else return;
    event.preventDefault();
    requestDraw();
  });
  document.documentElement.addEventListener("pointerleave", () => {
    cursorTurn = 0;
    requestDraw();
  });
  reducedMotion.addEventListener("change", requestDraw);
  window.addEventListener("resize", resize);
  window.addEventListener("christmasend", () => {
    cancelAnimationFrame(frame);
    clearTimeout(giftTimer);
    renderer.dispose();
  }, { once: true });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    container.classList.remove("christmas-tree--rendered");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    resize();
    renderer.render(scene, camera);
    container.classList.add("christmas-tree--rendered");
  });
  container.append(canvas);
  resize();
  renderer.render(scene, camera);
  container.classList.add("christmas-tree--rendered");
}

if (container) showChristmasTree().catch((error) => {
  console.warn("The 3D Christmas tree could not load. Showing the Blender render.", error);
});
