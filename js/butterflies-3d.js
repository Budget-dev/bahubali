/**
 * BAAHUBALI — DHEEVARA | Naturalistic Skin-Perched & Localized Hover Butterflies
 * Modeled after the iconic Dheevara waterfall sequence:
 * - At rest: 54 blue Morpho butterflies sit quietly along Avanthika's left hand,
 *   arms, shoulders, bare back, waist, and right hand with open wings in natural
 *   varied resting postures (zero idle motion).
 * - On hover: ONLY the butterflies directly beneath/near the cursor (`radius ~ 0.36`)
 *   gently startle and lift off one-by-one with staggered timing, bouncy wingbeat
 *   lift physics, erratic breeze weaving, and soft glide pauses — never launching
 *   the whole swarm at once.
 */
import * as THREE from "three";
import { USDLoader } from "three/addons/loaders/USDLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const rand = (min, max) => min + Math.random() * (max - min);

// Base upright alignment for Animated_Butterfly.usdz:
// local +Z (head) -> world +Y (up), local +Y (blue dorsal wings) -> world +Z (viewer)
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);
const UPRIGHT_BASE_QUAT = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(Math.PI / 2, 0, Math.PI, "ZXY")
);

function buildPerchQuaternion(screenYaw, tiltFwd, sideBank) {
  const qScreen = new THREE.Quaternion().setFromAxisAngle(AXIS_Z, screenYaw);
  const qBank = new THREE.Quaternion().setFromAxisAngle(AXIS_Z, sideBank);
  const qPitch = new THREE.Quaternion().setFromAxisAngle(AXIS_X, tiltFwd);
  return qScreen.multiply(UPRIGHT_BASE_QUAT).multiply(qBank).multiply(qPitch);
}

function buildFlightQuaternion(vx, vy, wingCycle) {
  const screenYaw = clamp(-vx * 0.35, -0.88, 0.88);
  const tiltFwd = clamp(-0.65 - vy * 0.2, -1.12, -0.32);
  const sideBank = clamp(vx * 0.25 + Math.sin(wingCycle) * 0.14, -0.68, 0.68);
  return buildPerchQuaternion(screenYaw, tiltFwd, sideBank);
}

/**
 * 109 exact [u, v, screenYaw, sizeMul, pose] coordinates measured directly from
 * `media_1796976554728_87746114.jpg` and aligned to `assets/dheevara-hero-bg.jpg` (1344x756):
 * left hand/arm -> shoulders & back -> right arm & hand holding cloth -> waist chains -> waterfall mist.
 */
const SKIN_ANCHORS = [
  // 1. Left Hand, Wrist & Forearm (14 butterflies, u: 0.128 - 0.232)
  [0.128, 0.194, -0.35, 0.58, "half"],
  [0.136, 0.204, 0.65, 0.62, "closed"],
  [0.148, 0.220, -0.42, 0.68, "open"],
  [0.158, 0.236, 0.45, 0.72, "open"],
  [0.146, 0.236, -0.30, 0.68, "half"],
  [0.162, 0.254, -0.15, 0.74, "open"],
  [0.174, 0.258, 0.22, 0.76, "open"],
  [0.174, 0.272, -0.55, 0.68, "half"],
  [0.188, 0.270, 0.35, 0.74, "half"],
  [0.196, 0.282, -0.25, 0.72, "open"],
  [0.210, 0.284, -0.60, 0.70, "closed"],
  [0.202, 0.272, 0.48, 0.66, "closed"],
  [0.222, 0.282, -0.20, 0.78, "open"],
  [0.232, 0.292, 0.30, 0.72, "half"],

  // 2. Left Bicep & Shoulder (8 butterflies, u: 0.238 - 0.286)
  [0.240, 0.288, -0.45, 0.70, "half"],
  [0.246, 0.298, 0.18, 0.80, "open"],
  [0.256, 0.306, 0.40, 0.72, "half"],
  [0.256, 0.286, -0.30, 0.78, "open"],
  [0.268, 0.288, 0.15, 0.84, "open"],
  [0.270, 0.312, -0.45, 0.76, "closed"],
  [0.280, 0.286, 0.55, 0.68, "closed"],
  [0.284, 0.300, -0.28, 0.82, "open"],

  // 3. Nape, Upper Back, Shoulder Blades & Center Spine (36 butterflies, u: 0.278 - 0.386, v: 0.256 - 0.474)
  [0.322, 0.258, 0.12, 0.72, "open"],
  [0.336, 0.260, -0.22, 0.74, "open"],
  [0.350, 0.264, 0.40, 0.66, "closed"],
  [0.306, 0.278, -0.18, 0.86, "open"],
  [0.328, 0.274, 0.28, 0.78, "half"],
  [0.358, 0.276, -0.35, 0.84, "open"],
  [0.374, 0.286, 0.52, 0.76, "half"],
  [0.386, 0.296, -0.48, 0.74, "open"],
  [0.288, 0.328, 0.36, 0.78, "open"],
  [0.306, 0.316, -0.24, 0.88, "open"],
  [0.320, 0.304, 0.42, 0.78, "half"],
  [0.338, 0.300, -0.16, 0.88, "open"],
  [0.362, 0.310, 0.25, 0.82, "half"],
  [0.376, 0.296, -0.40, 0.82, "open"],
  [0.330, 0.336, 0.30, 0.86, "open"],
  [0.354, 0.338, -0.38, 0.76, "closed"],
  [0.370, 0.348, 0.18, 0.80, "open"],
  [0.296, 0.354, -0.50, 0.76, "half"],
  [0.316, 0.358, 0.22, 0.82, "open"],
  [0.280, 0.384, -0.32, 0.78, "open"],
  [0.300, 0.392, 0.34, 0.86, "open"],
  [0.320, 0.390, -0.20, 0.84, "half"],
  [0.344, 0.384, 0.16, 0.88, "open"],
  [0.362, 0.388, -0.44, 0.74, "closed"],
  [0.288, 0.422, 0.26, 0.82, "open"],
  [0.310, 0.416, -0.36, 0.86, "open"],
  [0.334, 0.412, 0.42, 0.78, "half"],
  [0.352, 0.418, -0.25, 0.84, "open"],
  [0.280, 0.448, 0.50, 0.74, "closed"],
  [0.300, 0.452, -0.22, 0.78, "open"],
  [0.322, 0.444, 0.30, 0.74, "half"],
  [0.342, 0.444, -0.40, 0.82, "open"],
  [0.358, 0.448, 0.58, 0.70, "closed"],
  [0.292, 0.472, -0.32, 0.72, "half"],
  [0.314, 0.470, 0.24, 0.76, "open"],
  [0.336, 0.472, -0.28, 0.74, "open"],

  // 4. Right Shoulder, Bicep, Elbow, Forearm, Bangles & Right Hand Holding Cloth (22 butterflies, u: 0.386 - 0.596)
  [0.392, 0.298, -0.30, 0.78, "open"],
  [0.404, 0.316, 0.38, 0.74, "closed"],
  [0.388, 0.334, -0.18, 0.76, "open"],
  [0.414, 0.338, 0.28, 0.80, "open"],
  [0.428, 0.358, -0.45, 0.72, "half"],
  [0.404, 0.362, 0.42, 0.76, "open"],
  [0.436, 0.376, -0.24, 0.80, "open"],
  [0.446, 0.394, 0.36, 0.74, "half"],
  [0.456, 0.418, -0.38, 0.78, "open"],
  [0.468, 0.428, 0.50, 0.70, "closed"],
  [0.482, 0.432, 0.22, 0.76, "open"],
  [0.494, 0.428, -0.32, 0.78, "half"],
  [0.506, 0.416, 0.14, 0.74, "open"],
  [0.508, 0.434, 0.34, 0.82, "open"],
  [0.522, 0.424, -0.44, 0.72, "half"],
  [0.534, 0.420, -0.26, 0.80, "open"],
  [0.548, 0.412, 0.40, 0.72, "half"],
  [0.566, 0.420, -0.22, 0.78, "open"],
  [0.578, 0.428, 0.44, 0.72, "closed"],
  [0.592, 0.434, -0.36, 0.64, "half"],
  [0.576, 0.440, 0.28, 0.66, "open"],
  [0.556, 0.424, -0.34, 0.72, "open"],

  // 5. Gold Waist Belt & Hanging Hip Chains on White Skirt (17 butterflies, u: 0.254 - 0.368, v: 0.490 - 0.588)
  [0.276, 0.496, 0.46, 0.72, "half"],
  [0.292, 0.506, -0.22, 0.78, "open"],
  [0.310, 0.504, 0.30, 0.70, "half"],
  [0.334, 0.514, -0.36, 0.76, "open"],
  [0.356, 0.502, 0.24, 0.84, "open"],
  [0.266, 0.518, -0.45, 0.68, "closed"],
  [0.284, 0.532, 0.28, 0.76, "open"],
  [0.308, 0.542, -0.26, 0.74, "open"],
  [0.326, 0.536, 0.38, 0.72, "half"],
  [0.348, 0.538, -0.40, 0.70, "closed"],
  [0.366, 0.542, 0.48, 0.68, "half"],
  [0.262, 0.552, -0.32, 0.72, "open"],
  [0.276, 0.562, 0.35, 0.70, "half"],
  [0.298, 0.564, -0.28, 0.68, "open"],
  [0.336, 0.564, 0.40, 0.66, "closed"],
  [0.254, 0.576, -0.44, 0.70, "half"],
  [0.354, 0.586, 0.28, 0.64, "closed"],

  // 6. Atmospheric Waterfall Spray & Framing Butterflies (12 butterflies matching reference positions)
  [0.260, 0.148, 0.42, 0.74, "half"],
  [0.538, 0.195, -0.45, 0.78, "half"],
  [0.818, 0.095, 0.32, 1.05, "open"],
  [0.860, 0.295, -0.42, 1.10, "half"],
  [0.962, 0.195, 0.28, 0.58, "open"],
  [0.744, 0.520, -0.25, 0.96, "open"],
  [0.868, 0.700, 0.24, 0.96, "open"],
  [0.938, 0.900, -0.20, 0.96, "open"],
  [0.484, 0.616, 0.18, 0.72, "open"],
  [0.184, 0.420, -0.28, 0.76, "open"],
  [0.130, 0.468, 0.36, 0.98, "open"],
  [0.082, 0.556, -0.30, 0.78, "open"],
];

export class ButterflySwarm3D {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.guideCanvas = options.guideCanvas || null;
    this.modelUrl = options.modelUrl || "assets/models/butterfly/Animated_Butterfly.usdz";
    this.mode = options.mode || "swirl";
    this.targetCount = options.count || 109;
    this.isPaused = false;

    this.mouseNDC = new THREE.Vector2(99, 99);
    this.cursor3D = new THREE.Vector3(0, 0, 0);
    this.prevCursor3D = new THREE.Vector3(0, 0, 0);
    this.cursorVel = new THREE.Vector3(0, 0, 0);
    this.pointerActive = false;
    this.lastPointerMoveTime = 0;

    this.scrollProgress = 0;
    this.targetScrollProgress = 0;
    this.guideButterfly = null;
    this.guideHeroIdx = 75;

    this.baseModel = null;
    this.baseClip = null;
    this.modelWidth = 1;
    this.modelCenterOffset = new THREE.Vector3();

    this.butterflies = [];
    this.clock = new THREE.Clock();
    this.rafId = null;

    this.initScene();
    this.initGuideScene();
    this.bindEvents();
    this.loadButterflyModel().then(() => {
      this.spawnSwarm(this.targetCount);
      this.initGuideButterfly();
    });
    this.animate();
  }

  buildLitStage(canvasEl) {
    const w = canvasEl.clientWidth || window.innerWidth;
    const h = canvasEl.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 60);
    camera.position.set(0, 0, 10.5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    // Natural daylight + waterfall ambient shading
    scene.add(new THREE.HemisphereLight(0xdaf0ff, 0x1b2d3f, 1.75));

    const sunKey = new THREE.DirectionalLight(0xfff1d6, 2.2);
    sunKey.position.set(4.5, 6.5, 7.5);
    scene.add(sunKey);

    const mistRim = new THREE.DirectionalLight(0x4fc3f7, 1.15);
    mistRim.position.set(-5.0, 2.5, -2.5);
    scene.add(mistRim);

    return { renderer, scene, camera };
  }

  initScene() {
    const stage = this.buildLitStage(this.canvas);
    this.renderer = stage.renderer;
    this.scene = stage.scene;
    this.camera = stage.camera;
  }

  initGuideScene() {
    if (!this.guideCanvas) return;
    const stage = this.buildLitStage(this.guideCanvas);
    this.guideRenderer = stage.renderer;
    this.guideScene = stage.scene;
    this.guideCamera = stage.camera;
  }

  projectImageUVtoWorld(u, v, zPlane = 0) {
    const W = this.canvas.clientWidth || window.innerWidth;
    const H = this.canvas.clientHeight || window.innerHeight;
    const imgAspect = 16 / 9;
    const boxAspect = W / H;

    let drawW, drawH, offX, offY;
    if (boxAspect > imgAspect) {
      drawW = W;
      drawH = W / imgAspect;
      offX = 0;
      offY = (H - drawH) * 0.5;
    } else {
      drawH = H;
      drawW = H * imgAspect;
      offX = (W - drawW) * 0.5;
      offY = 0;
    }

    const sx = offX + u * drawW;
    const sy = offY + v * drawH;
    const ndcX = (sx / W) * 2 - 1;
    const ndcY = -(sy / H) * 2 + 1;

    const vec = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(this.camera);
    const dir = vec.sub(this.camera.position).normalize();
    const dist = (zPlane - this.camera.position.z) / dir.z;
    return this.camera.position.clone().add(dir.multiplyScalar(dist));
  }

  async loadButterflyModel() {
    const loader = new USDLoader();
    const model = await loader.loadAsync(this.modelUrl);

    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    this.baseModel = model;
    this.baseClip = model.animations && model.animations.length > 0 ? model.animations[0] : null;
    this.modelWidth = Math.max(size.x, size.z, 0.001);
    this.modelCenterOffset.copy(center);
  }

  cloneStyledButterfly() {
    if (!this.baseModel) return null;
    const wrapper = new THREE.Group();
    const clone = SkeletonUtils.clone(this.baseModel);

    const wingMats = [];
    let clonedSkeleton = null;

    clone.traverse((child) => {
      if (child.isSkinnedMesh) {
        if (!clonedSkeleton && child.skeleton) {
          clonedSkeleton = child.skeleton;
        }
        if (child.material) {
          const mat = child.material.clone();
          mat.side = THREE.DoubleSide;
          mat.roughness = 0.34;
          mat.metalness = 0.22;
          if (!mat.emissive) mat.emissive = new THREE.Color(0x06438c);
          mat.emissive.setHex(0x06438c);
          mat.emissiveIntensity = 0.12;
          child.material = mat;
          wingMats.push(mat);
        }
      }
    });

    if (clonedSkeleton) {
      clone.skeleton = clonedSkeleton;
    }

    clone.position.sub(this.modelCenterOffset);
    wrapper.add(clone);
    return { wrapper, clone, wingMats };
  }

  initGuideButterfly() {
    if (!this.guideScene || !this.baseModel) return;
    const rigged = this.cloneStyledButterfly();
    if (!rigged) return;

    const { wrapper, clone, wingMats } = rigged;
    for (const m of wingMats) {
      m.emissiveIntensity = 0.22;
    }
    this.guideScene.add(wrapper);

    let mixer = null;
    let action = null;
    if (this.baseClip) {
      mixer = new THREE.AnimationMixer(clone);
      action = mixer.clipAction(this.baseClip);
      action.play();
      action.time = 0.42;
      mixer.update(0);
    }

    this.guideButterfly = { wrapper, wingMats, mixer, action };
  }

  createButterflyInstance(index) {
    const rigged = this.cloneStyledButterfly();
    if (!rigged) return null;
    const { wrapper, clone, wingMats } = rigged;

    const anchor = SKIN_ANCHORS[index % SKIN_ANCHORS.length];
    const jitterScale = index >= SKIN_ANCHORS.length ? 0.004 : 0.0008;
    const u = anchor[0] + rand(-jitterScale, jitterScale);
    const v = anchor[1] + rand(-jitterScale, jitterScale);
    const perchYaw = anchor[2];
    const sizeMul = anchor[3];
    const pose = anchor[4] || "open";

    const perchPos = this.projectImageUVtoWorld(u, v, 0);
    // Crisp reference-matched Morpho scale along left heroine's arms, back, belt & falls
    const targetWingspan = 0.23 * sizeMul;
    const normScale = targetWingspan / this.modelWidth;

    wrapper.scale.setScalar(normScale);
    wrapper.position.copy(perchPos);

    // Every butterfly holds its iridescent blue wings clearly open (full or natural wide V)
    const restAnimTime = pose === "half" ? rand(0.32, 0.37) : rand(0.38, 0.45);
    const tiltFwd = rand(-0.34, -0.18);
    const sideBank = rand(-0.22, 0.22);

    const perchQuat = buildPerchQuaternion(perchYaw, tiltFwd, sideBank);
    wrapper.quaternion.copy(perchQuat);

    this.scene.add(wrapper);

    let mixer = null;
    let action = null;
    if (this.baseClip) {
      mixer = new THREE.AnimationMixer(clone);
      action = mixer.clipAction(this.baseClip);
      action.play();
      action.time = restAnimTime;
      mixer.update(0);
    }

    return {
      wrapper,
      wingMats,
      mixer,
      action,
      restAnimTime,
      u,
      v,
      perchPos,
      perchQuat,
      normScale,
      state: "perched", // "perched" | "takeoff" | "flying" | "returning"
      isFreeWander: false,
      wanderRetargetTimer: 0,
      takeoffTimer: 0,
      takeoffDelay: 0,
      flightAge: 0,
      maxFlightAge: rand(4.5, 7.2),
      velocity: new THREE.Vector3(),
      flyTarget: new THREE.Vector3(),
      phase: rand(0, Math.PI * 2),
      baseAnimSpeed: rand(1.35, 1.8),
      orbitAngle: rand(0, Math.PI * 2),
      orbitDir: Math.random() > 0.5 ? 1 : -1,
      hoverHeat: 0,
    };
  }

  spawnSwarm(count) {
    this.butterflies.forEach((b) => {
      if (b.mixer) b.mixer.stopAllAction();
      this.scene.remove(b.wrapper);
      b.wingMats.forEach((m) => m.dispose());
    });
    this.butterflies = [];
    this.targetCount = count;

    if (!this.baseModel) return;

    for (let i = 0; i < count; i++) {
      const inst = this.createButterflyInstance(i);
      if (inst) this.butterflies.push(inst);
    }

    // On browser load/reload: launch lively ambient flight sweeping here and there across the falls
    this.triggerWanderFlight(Math.min(44, Math.floor(count * 0.42)));
  }

  setWanderTarget(b) {
    b.flyTarget.set(rand(-5.2, 5.4), rand(-1.9, 3.0), rand(0.35, 2.35));
    b.wanderRetargetTimer = rand(1.1, 2.2);
  }

  triggerWanderFlight(burstCount = 42) {
    if (!this.butterflies.length) return;
    const pool = this.butterflies
      .map((b, idx) => ({ b, idx }))
      .filter(({ b, idx }) => idx !== this.guideHeroIdx && b.state === "perched");

    // Deterministic spread + light shuffle so reloads scatter dynamically across body & waterfall
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    pool.slice(0, burstCount).forEach(({ b }, i) => {
      b.isFreeWander = true;
      b.maxFlightAge = rand(4.4, 7.6);
      if (i < 16) {
        // Immediate lively mid-air start as splash reveals the waterfall
        this.launchButterfly(b, true);
      } else {
        this.queueTakeoff(b, rand(0.25, 2.4));
      }
    });
  }

  recomputePerchPositions() {
    for (const b of this.butterflies) {
      b.perchPos.copy(this.projectImageUVtoWorld(b.u, b.v, 0));
      if (b.state === "perched") {
        b.wrapper.position.copy(b.perchPos);
      }
    }
  }

  bindEvents() {
    const updatePointer = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
      this.mouseNDC.set(nx, ny);
      this.pointerActive = true;
      this.lastPointerMoveTime = performance.now();

      this.prevCursor3D.copy(this.cursor3D);
      const vec = new THREE.Vector3(nx, ny, 0.5).unproject(this.camera);
      const dir = vec.sub(this.camera.position).normalize();
      const dist = (0 - this.camera.position.z) / dir.z;
      this.cursor3D.copy(this.camera.position).add(dir.multiplyScalar(dist));
      this.cursorVel.subVectors(this.cursor3D, this.prevCursor3D).clampLength(0, 1.5);
    };

    window.addEventListener("pointermove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
        updatePointer(e.clientX, e.clientY);
      }
    });

    // Localized click stir: disturbs only the small cluster right at the click point
    this.canvas.addEventListener("pointerdown", (e) => {
      updatePointer(e.clientX, e.clientY);
      this.triggerLocalStir();
    });

    window.addEventListener("resize", () => this.resize());
  }

  queueTakeoff(b, delaySec = 0) {
    b.state = "takeoff";
    b.takeoffTimer = 0;
    b.takeoffDelay = delaySec;
  }

  launchButterfly(b, freeWander = false) {
    b.state = "flying";
    b.flightAge = 0;

    if (freeWander || b.isFreeWander) {
      b.isFreeWander = true;
      this.setWanderTarget(b);
      b.velocity.set(rand(-2.0, 2.0), rand(0.45, 1.65), rand(0.3, 1.0));
      return;
    }

    b.isFreeWander = false;
    // Gentle breeze direction biased rightward across the misty waterfall gorge
    const sweepBiasX = clamp(this.cursorVel.x * 1.4, -0.65, 1.35) + rand(-0.45, 1.15);
    b.flyTarget.set(
      clamp(b.perchPos.x + sweepBiasX, -5.8, 5.8),
      clamp(b.perchPos.y + rand(0.55, 1.85), -1.8, 3.2),
      rand(0.45, 1.75)
    );

    b.velocity.set(
      sweepBiasX * 0.65 + rand(-0.25, 0.45),
      rand(0.65, 1.35),
      rand(0.35, 0.85)
    );
  }

  triggerLocalStir() {
    const candidates = this.butterflies
      .filter((b) => b.state === "perched")
      .map((b) => ({
        b,
        d: Math.hypot(
          b.wrapper.position.x - this.cursor3D.x,
          b.wrapper.position.y - this.cursor3D.y
        ),
      }))
      .filter((item) => item.d < 0.56)
      .sort((a, c) => a.d - c.d)
      .slice(0, 6);

    candidates.forEach((item, idx) => {
      this.queueTakeoff(item.b, idx * 0.045);
    });
  }

  setMode(mode) {
    this.mode = mode;
  }

  setCount(count) {
    this.spawnSwarm(clamp(Number(count) || 109, 24, 109));
  }

  setScrollProgress(progress) {
    this.targetScrollProgress = clamp(Number(progress) || 0, 0, 1);
  }

  pause() {
    this.isPaused = true;
    if (this.guideCanvas && this.targetScrollProgress >= 0.98) {
      this.guideCanvas.style.opacity = "0";
    }
  }

  resume() {
    if (!this.isPaused) return;
    this.isPaused = false;
    this.clock.getDelta();
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.guideRenderer && this.guideCamera) {
      this.guideCamera.aspect = w / h;
      this.guideCamera.updateProjectionMatrix();
      this.guideRenderer.setSize(w, h, false);
    }
    this.recomputePerchPositions();
  }

  updateScrollGuide(dt, t) {
    this.scrollProgress += (this.targetScrollProgress - this.scrollProgress) * 0.12;
    const p = this.scrollProgress;

    const handButterfly = this.butterflies[this.guideHeroIdx];
    const active = p > 0.012 && p < 0.988;

    if (handButterfly) {
      handButterfly.wrapper.visible = !active;
    }

    if (!this.guideCanvas || !this.guideRenderer || !this.guideCamera || !this.guideButterfly) {
      return;
    }

    if (!active) {
      this.guideCanvas.style.opacity = "0";
      return;
    }

    // Smoothly fade in as butterfly lifts from hand, fade out at very top exit over Chapter I
    const fadeIn = smoothstep(0.012, 0.07, p);
    const fadeOut = 1 - smoothstep(0.84, 0.988, p);
    this.guideCanvas.style.opacity = (fadeIn * fadeOut).toFixed(3);

    // Anchor origin: butterfly perched at her right hand holding the white silk cloth
    const startPos = handButterfly
      ? handButterfly.perchPos
      : this.projectImageUVtoWorld(0.566, 0.420, 0);

    // Phase 1 (0 -> 0.46): rushes smoothly from hand right up close to camera lens (z=8.45 vs camera z=10.5)
    // Phase 2 (0.42 -> 0.98): hovers/glides gently upward in front of lens, pulling Chapter I up into view
    const tZoom = smoothstep(0.0, 0.48, p);
    const tPull = smoothstep(0.42, 0.98, p);

    const sweepArcX = Math.sin(tZoom * Math.PI) * 0.38 - Math.sin(tPull * Math.PI * 0.65) * 0.32;
    const gx = lerp(startPos.x, 0.04, tZoom) + sweepArcX;
    const gy = lerp(startPos.y, -0.06, tZoom) + tPull * 3.85;
    const gz = lerp(startPos.z, 8.42, tZoom) - tPull * 1.15;

    const guide = this.guideButterfly;
    guide.wrapper.position.set(gx, gy, gz);

    // Wingspan expands into lush macro close-up at camera lens
    const wingspan = lerp(0.19, 0.46, tZoom) * lerp(1.0, 1.14, tPull);
    guide.wrapper.scale.setScalar(wingspan / this.modelWidth);

    // Cinema wingbeat slow-motion cadence near lens
    if (guide.mixer) {
      const beatSpeed = lerp(1.65, 0.95, tZoom) + 0.25 * Math.sin(t * 2.1);
      guide.mixer.update(dt * beatSpeed);
    }

    // Dynamic macro flight tilt catching light on dorsal sapphire scales
    const glideRoll = Math.sin(t * 2.4) * 0.16 + Math.cos(tPull * Math.PI) * 0.12;
    const pitchTilt = lerp(-0.34, -0.78, tZoom) - tPull * 0.24;
    const yawAngle = lerp(-0.22, 0.18, tZoom) - Math.sin(tPull * Math.PI) * 0.26;
    const qTarget = buildPerchQuaternion(yawAngle, pitchTilt, glideRoll);
    guide.wrapper.quaternion.copy(qTarget);

    for (const m of guide.wingMats) {
      m.emissiveIntensity = lerp(0.14, 0.28, tZoom);
    }

    this.guideRenderer.render(this.guideScene, this.guideCamera);
  }

  animate() {
    this.rafId = requestAnimationFrame(() => this.animate());
    if (this.isPaused) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    const pointerIdle = performance.now() - this.lastPointerMoveTime > 2600;

    this.updateScrollGuide(dt, t);

    let anyHovered = false;
    let takeoffBudget = 3; // Limit simultaneous per-frame takeoffs so butterflies lift sequentially, not all at once!

    for (const b of this.butterflies) {
      const dx = b.wrapper.position.x - this.cursor3D.x;
      const dy = b.wrapper.position.y - this.cursor3D.y;
      const distXY = Math.hypot(dx, dy);

      // Tight realistic touch radius (~0.28 world units = directly over the butterfly)
      const isDirectlyHovered = this.pointerActive && !pointerIdle && distXY < 0.28;
      if (isDirectlyHovered) {
        anyHovered = true;
      }

      // Only the specific butterflies directly touched lift off, staggered organically
      if (b.state === "perched" && isDirectlyHovered && takeoffBudget > 0) {
        takeoffBudget -= 1;
        this.queueTakeoff(b, rand(0.0, 0.14));
      }

      if (b.state === "perched") {
        // Still, mixed-wing resting posture on skin (zero action)
        b.wrapper.position.copy(b.perchPos);
        b.wrapper.quaternion.copy(b.perchQuat);
        b.wrapper.scale.setScalar(b.normScale);

        if (b.mixer && b.action && Math.abs(b.action.time - b.restAnimTime) > 0.005) {
          b.action.time = b.restAnimTime;
          b.mixer.update(0);
        }

        for (const m of b.wingMats) {
          m.emissiveIntensity = 0.12;
        }
        continue;
      }

      if (b.state === "takeoff") {
        b.takeoffTimer += dt;
        // Brief quick wing-shiver just before lifting off
        if (b.mixer && b.takeoffTimer >= b.takeoffDelay * 0.4) {
          b.mixer.update(dt * 1.6);
        }
        if (b.takeoffTimer >= b.takeoffDelay) {
          this.launchButterfly(b);
        }
        continue;
      }

      if (b.state === "flying") {
        b.flightAge += dt;
        if (b.isFreeWander) {
          b.wanderRetargetTimer -= dt;
          if (b.wanderRetargetTimer <= 0) {
            this.setWanderTarget(b);
          }
        }
        const nearBreeze = this.pointerActive && !pointerIdle ? clamp(1 - distXY / 1.4, 0, 1) : 0;
        b.hoverHeat += (nearBreeze - b.hoverHeat) * 0.12;

        // Erratic natural butterfly zigzag weave
        const flutterNoiseX = Math.sin(t * 4.2 + b.phase) * 0.35 + Math.cos(t * 6.5 + b.phase * 1.4) * 0.18;
        const flutterNoiseY = Math.cos(t * 3.7 + b.phase) * 0.25;

        const targetPos = new THREE.Vector3(
          b.flyTarget.x + flutterNoiseX,
          b.flyTarget.y + flutterNoiseY,
          b.flyTarget.z + Math.sin(t * 1.8 + b.phase) * 0.22
        );

        if (nearBreeze > 0.05) {
          b.flightAge = Math.min(b.flightAge, 1.5);
          if (this.mode === "scatter") {
            const away = new THREE.Vector3(dx, dy, 0.25).normalize();
            b.velocity.addScaledVector(away, nearBreeze * 5.2 * dt);
          } else if (this.mode === "orbit") {
            b.orbitAngle += dt * (2.2 + nearBreeze * 1.5) * b.orbitDir;
            targetPos.set(
              this.cursor3D.x + Math.cos(b.orbitAngle) * 0.85,
              this.cursor3D.y + Math.sin(b.orbitAngle) * 0.65,
              1.1
            );
          } else {
            // Soft natural breeze deflection around cursor
            b.orbitAngle += dt * 1.8 * b.orbitDir;
            targetPos.lerp(
              new THREE.Vector3(
                this.cursor3D.x + Math.cos(b.orbitAngle) * 0.72 + flutterNoiseX,
                this.cursor3D.y + Math.sin(b.orbitAngle) * 0.55 + 0.35,
                1.2
              ),
              0.42 * nearBreeze
            );
          }
        }

        // Wingbeat-coupled vertical bobbing + brief mid-air glide modulation
        const clipTime = b.action ? b.action.time : 0;
        const wingCycle = (clipTime / (this.baseClip?.duration || 0.79)) * Math.PI * 2;
        const wingLift = -Math.cos(wingCycle) * 0.65;
        const glidePulse = 0.78 + 0.42 * Math.sin(t * 2.1 + b.phase);

        const steer = targetPos.sub(b.wrapper.position).multiplyScalar(1.85 * dt);
        b.velocity.add(steer);
        b.velocity.y += wingLift * dt;
        b.velocity.multiplyScalar(0.91);
        b.wrapper.position.addScaledVector(b.velocity, dt);

        b.wrapper.position.x = clamp(b.wrapper.position.x, -5.8, 5.8);
        b.wrapper.position.y = clamp(b.wrapper.position.y, -3.2, 3.4);

        const zBoost = clamp(1 + b.wrapper.position.z * 0.22, 0.92, 1.5);
        b.wrapper.scale.setScalar(b.normScale * zBoost);

        if (b.mixer) {
          const speed = b.baseAnimSpeed * glidePulse * (1.0 + b.hoverHeat * 0.65);
          b.mixer.update(dt * speed);
        }

        for (const m of b.wingMats) {
          m.emissiveIntensity = 0.16 + b.hoverHeat * 0.24;
        }

        b.wrapper.quaternion.slerp(
          buildFlightQuaternion(b.velocity.x, b.velocity.y, wingCycle),
          0.22
        );

        // Return softly after soaring briefly when cursor moves away
        if (b.flightAge > b.maxFlightAge && nearBreeze < 0.05) {
          b.isFreeWander = false;
          b.state = "returning";
        }
      } else if (b.state === "returning") {
        if (isDirectlyHovered) {
          this.launchButterfly(b);
          continue;
        }

        const toPerch = b.perchPos.clone().sub(b.wrapper.position);
        const remDist = toPerch.length();
        b.velocity.lerp(toPerch.multiplyScalar(1.9), 0.07);
        b.wrapper.position.addScaledVector(b.velocity, dt);

        const zBoost = clamp(1 + b.wrapper.position.z * 0.22, 0.92, 1.5);
        b.wrapper.scale.setScalar(b.normScale * zBoost);

        if (b.mixer) {
          b.mixer.update(dt * b.baseAnimSpeed * 0.78);
        }

        b.wrapper.quaternion.slerp(b.perchQuat, 0.09);

        for (const m of b.wingMats) {
          m.emissiveIntensity += (0.12 - m.emissiveIntensity) * 0.08;
        }

        if (remDist < 0.04) {
          b.state = "perched";
          b.wrapper.position.copy(b.perchPos);
          b.wrapper.quaternion.copy(b.perchQuat);
          b.wrapper.scale.setScalar(b.normScale);
          b.velocity.set(0, 0, 0);
          if (b.mixer && b.action) {
            b.action.time = b.restAnimTime;
            b.mixer.update(0);
          }
        }
      }
    }

    this.canvas.style.cursor = anyHovered ? "pointer" : "default";
    this.renderer.render(this.scene, this.camera);
  }
}
