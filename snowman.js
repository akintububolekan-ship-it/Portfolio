import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const container = document.querySelector(".snowman");
const reattachDelay = 4000;
const impactPoint = 0.76;
const snowballFallDuration = 200;
const snowballImpactDuration = 230;

function makeSnowPile(model, part, index) {
  const count = 180;
  const material = new THREE.MeshStandardMaterial({ roughness: 0.96, flatShading: true });
  const grains = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1), material, count);
  const hitArea = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8));
  grains.visible = hitArea.visible = false;
  grains.frustumCulled = false;
  model.add(grains, hitArea);
  const radius = [0.65, 0.78, 0.92][index];
  hitArea.scale.set(radius, 0.19, radius * 0.8);
  const samples = [];

  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996 + index;
    const fraction = Math.sqrt((i + 0.5) / count);
    const grain = {
      x: Math.cos(angle) * radius * fraction,
      z: Math.sin(angle) * radius * fraction * 0.76,
      y: (1 - fraction) * 0.19 + (i % 7) * 0.009,
      size: 0.026 + (i % 13) * 0.0028,
      lift: 0.12 + (i % 9) * 0.041,
    };
    samples.push(grain);
    grains.setColorAt(i, new THREE.Color().setHSL(0.58, 0.30, 0.72 + (i % 9) * 0.025));
  }

  part.snow = { grains, hitArea, samples, transform: new THREE.Object3D() };
}

function showSnowForm(part, solid) {
  if (!part.snow) return;
  part.solid = solid;
  part.group.children.forEach((object) => { object.visible = solid; });
  if (solid) part.group.scale.setScalar(1);
}

function keepAccessory(part, object, offset, pitch = 0) {
  part.accessories.push({
    object,
    parent: object.parent,
    restPosition: object.position.clone(),
    restRotation: object.quaternion.clone(),
    offset: new THREE.Vector3(...offset),
    pitch,
    reformPosition: new THREE.Vector3(),
    reformRotation: new THREE.Quaternion(),
  });
}

function restoreAccessories(part) {
  for (const item of part.accessories) {
    if (item.object.parent === item.parent) continue;
    item.parent.add(item.object);
    item.object.position.copy(item.restPosition);
    item.object.quaternion.copy(item.restRotation);
    item.object.visible = true;
  }
}

function placeAccessoriesOnPile(part, reform) {
  if (reform >= 1) return restoreAccessories(part);
  const { group } = part;
  const model = group.parent;
  for (const item of part.accessories) {
    const { object } = item;
    if (object.parent !== model) model.add(object);
    object.visible = true;
    object.position.copy(group.position).add(item.offset);
    object.position.y -= part.floorY;
    object.quaternion.copy(item.restRotation);
    if (item.pitch) object.rotateX(item.pitch);

    if (reform > 0) {
      item.reformPosition.copy(item.restPosition);
      item.parent.localToWorld(item.reformPosition);
      model.worldToLocal(item.reformPosition);
      object.position.lerp(item.reformPosition, reform);
      item.parent.getWorldQuaternion(item.reformRotation).multiply(item.restRotation);
      object.quaternion.slerp(item.reformRotation, reform);
    }
  }
}

function drawSnowPile(part, spread, spray = 0, reform = 0) {
  const { group, snow } = part;
  const { grains, hitArea, samples, transform } = snow;
  placeAccessoriesOnPile(part, reform);
  grains.visible = reform < 1;
  if (!grains.visible) return;

  const center = group.position;
  const ground = center.y - part.floorY * (1 - reform);
  const width = spread * (1 - reform);
  hitArea.position.set(center.x, ground + 0.07, center.z);
  samples.forEach((grain, index) => {
    transform.position.set(
      center.x + grain.x * width,
      ground + grain.y * width + spray * grain.lift,
      center.z + grain.z * width,
    );
    transform.rotation.set(index * 0.53, index * 1.27, index * 0.36);
    transform.scale.setScalar(grain.size * (1 - reform * 0.8));
    transform.updateMatrix();
    grains.setMatrixAt(index, transform.matrix);
  });
  grains.instanceMatrix.needsUpdate = true;
}

function applyPartMotion(part, progress) {
  const { group, motion } = part;
  const landing = part.phase === "falling";
  const impact = motion.crush ? snowballFallDuration / (snowballFallDuration + snowballImpactDuration) : impactPoint;
  const fallProgress = Math.min(1, progress / impact);
  const fallEase = motion.crush ? fallProgress ** 2 * (3 - 2 * fallProgress) : fallProgress ** 2;
  const eased = landing ? fallEase
    : 1 - (1 - progress) * Math.exp(-6 * progress) * Math.cos(10 * progress);

  group.position.lerpVectors(motion.from, motion.to, eased);
  group.rotation.z = THREE.MathUtils.lerp(motion.angleFrom, motion.angleTo, eased);

  if (motion.crush) {
    const contact = THREE.MathUtils.clamp((progress - impact) / (1 - impact), 0, 1);
    const collided = progress >= impact;
    showSnowForm(part, !collided);
    part.snow.grains.visible = collided;
    if (collided) {
      drawSnowPile(part, 0.24 + 0.76 * (1 - (1 - contact) ** 2), Math.sin(Math.PI * contact));
    } else {
      restoreAccessories(part);
    }
  } else if (!landing && part.snow && motion.fromPile) {
    const reform = THREE.MathUtils.smoothstep(progress, 0, 0.98);
    drawSnowPile(part, 1, 0, reform);
    showSnowForm(part, progress >= 0.72);
    if (part.solid) group.scale.setScalar(THREE.MathUtils.lerp(0.72, 1, THREE.MathUtils.smoothstep(progress, 0.72, 1)));
  } else if (landing && part.side && progress > impactPoint && progress < 1) {
    const rebound = (progress - impactPoint) / (1 - impactPoint);
    const drop = Math.max(0, motion.from.y - motion.to.y);
    const height = Math.min(0.18, drop * 0.2);
    group.position.y += Math.sin(Math.PI * rebound) * height;
  }
}

function makePart(model, position, objects, floorAngle, side = 0) {
  const home = position.clone();
  const group = new THREE.Group();
  model.add(group);
  group.position.copy(home);
  objects.forEach((object) => group.attach(object));

  // Find the floor contact point from the geometry in its resting pose.
  group.rotation.z = floorAngle;
  const bottom = new THREE.Box3().setFromObject(group).min.y;
  group.rotation.z = 0;

  return {
    group,
    home,
    floorY: home.y - bottom,
    floorAngle,
    side,
    accessories: [],
    solid: true,
    phase: "attached",
  };
}

async function showSnowman() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  const scene = new THREE.Scene();
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  let model;
  try {
    ({ scene: model } = await new GLTFLoader().loadAsync(new URL("./images/snowman.glb", import.meta.url).href));
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  if (!container.isConnected) {
    renderer.dispose();
    return;
  }
  scene.add(model);

  const camera = new THREE.OrthographicCamera(-2, 2, 2.11, -2.11, 0.1, 30);
  camera.position.set(0.28, 3, 9);
  camera.lookAt(0, 1.88, 0);
  scene.add(new THREE.HemisphereLight(0xf4f8ff, 0xb5a4a2, 2));
  const key = new THREE.DirectionalLight(0xfff2e4, 2.5);
  key.position.set(-3, 6, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd9eaff, 1.25);
  rim.position.set(2, 4, -3);
  scene.add(rim);

  const head = model.getObjectByName("HeadPivot");
  const base = model.getObjectByName("Snow_base");
  const torso = model.getObjectByName("Snow_torso");
  const meshes = [...model.children];
  const parts = [
    makePart(model, head.position, [head], -0.66),
    makePart(model, torso.position, meshes.filter(({ name }) => /^(Snow_torso|Coal_coat_button|Rolled_scarf|Scarf_|Hanging_scarf)/.test(name)), 0.4),
    makePart(model, base.position, [base], 0.24),
    ...[-1, 1].map((side) => makePart(
      model,
      new THREE.Vector3(side * 0.57, 1.57, 0),
      meshes.filter((object) => object.name.startsWith("Twig_") && Math.sign(object.position.x) === side),
      -side * Math.PI / 4,
      side,
    )),
  ];

  const [headPart, torsoPart, , ...arms] = parts;
  const topHat = model.getObjectByName("Tilted_top_hat");
  if (topHat) keepAccessory(headPart, topHat, [0, 0.18, 0]);
  [...head.children].filter(({ name }) => name.startsWith("Smile_coal")).forEach((dot, index) => {
    keepAccessory(headPart, dot, [(index - 3) * 0.115, 0.1, 0.44 - Math.abs(index - 3) * 0.035]);
  });
  [...torsoPart.group.children].filter(({ name }) => name.startsWith("Coal_coat_button")).forEach((dot, index) => {
    keepAccessory(torsoPart, dot, [(index - 1) * 0.25, 0.115, 0.54 - index * 0.085]);
  });

  function keepScarfSection(pattern, position, offset, pitch) {
    const meshes = torsoPart.group.children.filter(({ name }) => pattern.test(name));
    if (!meshes.length) return;
    const section = new THREE.Group();
    torsoPart.group.add(section);
    section.position.set(...position);
    meshes.forEach((mesh) => section.attach(mesh));
    keepAccessory(torsoPart, section, offset, pitch);
  }
  keepScarfSection(/^(Rolled_scarf|Scarf_edge_stitching)/, [0, 0.6, 0], [0, 0.13, 0], 0);
  keepScarfSection(/^(Hanging_scarf|Scarf_fringe|Scarf_knit_rib)/, [0.4, 0.1, 0.59], [0.35, 0.12, 0.26], Math.PI / 2);

  const hitParts = new Map();
  const armTargets = new Map();
  const pileTargets = new Map();
  const accessoryMeshes = new Set();
  for (const [index, part] of parts.entries()) {
    part.group.traverse((object) => {
      if (object.isMesh) hitParts.set(object, part);
    });
    for (const { object } of part.accessories) {
      object.traverse((mesh) => {
        if (mesh.isMesh) accessoryMeshes.add(mesh);
      });
    }
    if (part.side) {
      const reach = new THREE.Vector3(part.side * 0.91, 0.87, 0.08);
      const target = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, reach.length(), 4, 8));
      target.position.copy(reach).multiplyScalar(0.5);
      target.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), reach.normalize());
      target.visible = false;
      part.group.add(target);
      armTargets.set(target, part);
    } else {
      makeSnowPile(model, part, index);
      pileTargets.set(part.snow.hitArea, part);
    }
  }
  const pickMeshes = [...hitParts.keys()];
  const armMeshes = [...armTargets.keys()];
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const floorPosition = new THREE.Vector3();
  const armOffset = new THREE.Vector3();
  const maxDepth = 0.65;
  let held;
  let unitsPerPixel;
  let reattachTimer;

  const eyes = ["GazeLeft", "GazeRight"].map((name) => {
    const pivot = model.getObjectByName(name);
    return { pivot, rest: pivot.position.clone() };
  });
  const target = new THREE.Vector2();
  const gaze = new THREE.Vector2();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;

  function draw(now = performance.now()) {
    frame = 0;
    gaze.lerp(target, 0.19);
    if (gaze.distanceToSquared(target) < 0.00001) gaze.copy(target);
    head.rotation.set(-gaze.y * 0.17, gaze.x * 0.29, -gaze.x * 0.05);
    for (const { pivot, rest } of eyes) {
      pivot.position.copy(rest);
      pivot.position.x += gaze.x * 0.027;
      pivot.position.y += gaze.y * 0.023;
    }

    for (const part of parts) {
      const { group, motion } = part;
      if (motion) {
        const progress = THREE.MathUtils.clamp((now - motion.start) / motion.duration, 0, 1);
        const landing = part.phase === "falling";
        applyPartMotion(part, progress);
        if (progress === 1) {
          part.phase = landing ? "floor" : "attached";
          part.motion = undefined;
        }
      } else if (part.phase === "carried") {
        armOffset.copy(part.home).sub(torsoPart.home).applyEuler(torsoPart.group.rotation);
        group.position.copy(torsoPart.group.position).add(armOffset);
        group.rotation.copy(torsoPart.group.rotation);
        if (!torsoPart.solid) {
          floorPosition.set(
            THREE.MathUtils.clamp(group.position.x + part.side * 0.32, camera.left + 1, camera.right - 1),
            part.floorY,
            torsoPart.group.position.z + 0.18,
          );
          movePart(part, floorPosition, part.floorAngle, "falling", 240, now);
        }
      } else if (part.phase === "attached" && part.side) {
        group.rotation.z = gaze.y * part.side * 0.24;
        group.rotation.y = gaze.x * 0.12;
      }
      if (part.snow && !part.solid && (part.phase === "floor" || part.phase === "dragging")) {
        drawSnowPile(part, 1);
      }
    }
    renderer.render(scene, camera);
    if (!gaze.equals(target) || parts.some((part) => part.motion)) requestDraw();
  }

  function requestDraw() {
    if (container.isConnected && !frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    if (!container.isConnected) return;
    const { width, height } = container.getBoundingClientRect();
    const halfWidth = (height ? width / height : 1) * camera.top;
    const stageWidth = renderer.domElement.getBoundingClientRect().width;
    unitsPerPixel = (camera.top - camera.bottom) / Math.max(1, height);
    camera.left = -halfWidth;
    camera.right = camera.left + stageWidth * unitsPerPixel;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(stageWidth, height, false);
    parts.forEach((part) => {
      part.group.position.x = Math.min(part.group.position.x, camera.right - 1);
      if (part.phase === "falling") part.motion.to.x = Math.min(part.motion.to.x, camera.right - 1);
    });
    if (frame) cancelAnimationFrame(frame);
    draw();
  }

  function resetGaze() {
    target.set(0, 0);
    if (reducedMotion.matches) gaze.copy(target);
    requestDraw();
  }

  function movePart(part, position, angle, phase, duration, start = performance.now()) {
    const crush = phase === "falling" && part.snow &&
      (part.phase === "attached" || part.phase === "returning");
    part.phase = phase;
    part.group.rotation.y = 0;
    part.motion = {
      from: part.group.position.clone(),
      to: position.clone(),
      angleFrom: part.group.rotation.z,
      angleTo: angle,
      crush,
      fromPile: Boolean(part.snow?.grains.visible),
      start,
      duration: reducedMotion.matches ? 1 : duration,
    };
    requestDraw();
  }

  function scheduleReattach() {
    clearTimeout(reattachTimer);
    reattachTimer = setTimeout(() => {
      const start = performance.now();
      for (const part of parts) {
        if (part.phase === "floor" || part.phase === "falling") {
          movePart(part, part.home, 0, "returning", 520, start);
        }
      }
    }, reattachDelay);
  }

  function pickPart(event) {
    if (!container.classList.contains("snowman--rendered")) return;
    const bounds = renderer.domElement.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    pointer.set(x * 2 - 1, 1 - y * 2);
    raycaster.setFromCamera(pointer, camera);
    const visiblePiles = [...pileTargets.keys()].filter((target) => !pileTargets.get(target).solid);
    const hit = raycaster.intersectObjects([...pickMeshes, ...visiblePiles], false)
      .find(({ object }) => pileTargets.has(object) || accessoryMeshes.has(object) || hitParts.get(object).solid);
    if (hit && pileTargets.has(hit.object)) return pileTargets.get(hit.object);
    if (hit) return hitParts.get(hit.object);
    const [armHit] = raycaster.intersectObjects(armMeshes, false);
    return armHit && armTargets.get(armHit.object);
  }

  window.addEventListener("pointerdown", (event) => {
    if (held || !event.isPrimary || event.button !== 0) return;
    if (event.target.closest?.("a, button, input, select, textarea, summary, [role=button]")) return;
    const part = pickPart(event);
    if (!part) return;
    event.preventDefault();
    renderer.domElement.setPointerCapture(event.pointerId);
    clearTimeout(reattachTimer);

    if (part.phase === "attached" || part.phase === "returning" || part.phase === "carried") {
      if (part === torsoPart) {
        for (const arm of arms) {
          if (arm.phase === "attached") arm.phase = "carried";
        }
      }
      floorPosition.set(Math.min(1.45 + parts.indexOf(part) * 1.03, camera.right - 1), part.floorY, 0.22);
      const duration = part.side ? 650 : snowballFallDuration + snowballImpactDuration;
      movePart(part, floorPosition, part.floorAngle, "falling", duration);
    }
    held = { part, id: event.pointerId, x: event.clientX, y: event.clientY, origin: null };
  }, { capture: true });

  window.addEventListener("pointermove", (event) => {
    if (held?.id !== event.pointerId) return;
    const { part } = held;
    const dx = event.clientX - held.x;
    const dy = event.clientY - held.y;
    if (!held.origin && Math.hypot(dx, dy) < 4) return;
    held.origin ??= part.group.position.clone();
    part.phase = "dragging";
    part.motion = undefined;
    if (part.snow) showSnowForm(part, false);
    part.group.position.set(
      THREE.MathUtils.clamp(held.origin.x + dx * unitsPerPixel, camera.left + 1, camera.right - 1),
      part.floorY,
      THREE.MathUtils.clamp(held.origin.z + dy * unitsPerPixel * 1.8, -0.8, maxDepth),
    );
    part.group.rotation.set(0, 0, part.floorAngle + THREE.MathUtils.clamp(dx * 0.012, -0.25, 0.25));
    requestDraw();
  });

  function releasePart(event) {
    if (held?.id !== event.pointerId) return;
    const { part } = held;
    held = undefined;
    if (part.phase !== "falling" && part.solid) {
      movePart(part, part.group.position, part.floorAngle, "falling", 180);
    } else if (part.phase === "dragging") {
      part.phase = "floor";
    }
    scheduleReattach();
  }

  window.addEventListener("pointerup", releasePart);
  window.addEventListener("pointercancel", releasePart);
  renderer.domElement.addEventListener("lostpointercapture", releasePart);
  window.addEventListener("touchmove", (event) => {
    if (held && event.cancelable) event.preventDefault();
  }, { passive: false });

  window.addEventListener("pointermove", (event) => {
    if (reducedMotion.matches || event.pointerType === "touch") return;
    const bounds = container.getBoundingClientRect();
    const x = event.clientX - (bounds.left + bounds.width * 0.5);
    const y = bounds.top + bounds.height * 0.33 - event.clientY;
    const distance = Math.max(85, Math.hypot(x, y));
    target.set(x / distance, y / distance);
    requestDraw();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetGaze);
  window.addEventListener("blur", resetGaze);
  reducedMotion.addEventListener("change", resetGaze);
  window.addEventListener("resize", resize);
  window.addEventListener("christmasend", () => {
    cancelAnimationFrame(frame);
    clearTimeout(reattachTimer);
    renderer.dispose();
  }, { once: true });

  renderer.domElement.addEventListener("webglcontextlost", () => {
    container.classList.remove("snowman--rendered");
  });
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    resize();
    container.classList.add("snowman--rendered");
  });
  container.append(renderer.domElement);
  resize();
  container.classList.add("snowman--rendered");
}

if (container) showSnowman().catch((error) => {
  console.warn("The 3D snowman could not load. Showing the Blender render.", error);
});
