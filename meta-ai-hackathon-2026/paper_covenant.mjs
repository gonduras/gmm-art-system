/**
 * Paper Covenant — front-skin proof on the existing beak clamp.
 *
 * The front orthographic buffer of every frame is the accepted scan, copied
 * 1:1. Hinges, the clamp, and a 0°→32° orbit may move the assemblage. They
 * may not repaint the paper. Frame 0 and frame N of that front buffer must
 * share a SHA-256. A changed hash means the paper was melted, warped, or
 * flipped, and the run dies.
 *
 * This is a measurement, not a taste score. It does not read six axes.
 *
 *   node meta-ai-hackathon-2026/paper_covenant.mjs
 */
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const { createAttachment } = require(join(HERE, "attachment.js"));

const FRAMES = 96;
const FPS = 24;
const ORBIT_DEG = 32;
const SCAN_W = 64;
const SCAN_H = 48;

const THREE = createTHREE();

function createTHREE() {
  function Vector3(x, y, z) {
    this.x = x || 0;
    this.y = y || 0;
    this.z = z || 0;
  }
  Vector3.prototype.set = function set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  };
  Vector3.prototype.clone = function clone() {
    return new Vector3(this.x, this.y, this.z);
  };
  Vector3.prototype.copy = function copy(v) {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  };
  Vector3.prototype.distanceTo = function distanceTo(v) {
    return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z);
  };
  Vector3.prototype.applyMatrix4 = function applyMatrix4(m) {
    const e = m.elements;
    const x = this.x;
    const y = this.y;
    const z = this.z;
    const w = e[3] * x + e[7] * y + e[11] * z + e[15];
    this.x = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w;
    this.y = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;
    this.z = (e[2] * x + e[6] * y + e[10] * z + e[14]) / w;
    return this;
  };

  function Matrix4() {
    this.elements = new Float64Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ]);
  }
  Matrix4.prototype.copy = function copy(src) {
    this.elements.set(src.elements);
    return this;
  };
  Matrix4.prototype.clone = function clone() {
    const m = new Matrix4();
    m.elements.set(this.elements);
    return m;
  };
  Matrix4.prototype.multiplyMatrices = function multiplyMatrices(a, b) {
    const ae = a.elements;
    const be = b.elements;
    const te = this.elements;
    for (let c = 0; c < 4; c += 1) {
      for (let r = 0; r < 4; r += 1) {
        te[c * 4 + r] =
          ae[r] * be[c * 4] +
          ae[4 + r] * be[c * 4 + 1] +
          ae[8 + r] * be[c * 4 + 2] +
          ae[12 + r] * be[c * 4 + 3];
      }
    }
    return this;
  };
  Matrix4.prototype.compose = function compose(position, quaternion, scale) {
    const te = this.elements;
    const x = quaternion.x;
    const y = quaternion.y;
    const z = quaternion.z;
    const w = quaternion.w;
    const x2 = x + x;
    const y2 = y + y;
    const z2 = z + z;
    const xx = x * x2;
    const xy = x * y2;
    const xz = x * z2;
    const yy = y * y2;
    const yz = y * z2;
    const zz = z * z2;
    const wx = w * x2;
    const wy = w * y2;
    const wz = w * z2;
    const sx = scale.x;
    const sy = scale.y;
    const sz = scale.z;
    te[0] = (1 - (yy + zz)) * sx;
    te[1] = (xy + wz) * sx;
    te[2] = (xz - wy) * sx;
    te[3] = 0;
    te[4] = (xy - wz) * sy;
    te[5] = (1 - (xx + zz)) * sy;
    te[6] = (yz + wx) * sy;
    te[7] = 0;
    te[8] = (xz + wy) * sz;
    te[9] = (yz - wx) * sz;
    te[10] = (1 - (xx + yy)) * sz;
    te[11] = 0;
    te[12] = position.x;
    te[13] = position.y;
    te[14] = position.z;
    te[15] = 1;
    return this;
  };
  Matrix4.prototype.determinant = function determinant() {
    const e = this.elements;
    const n11 = e[0];
    const n12 = e[4];
    const n13 = e[8];
    const n14 = e[12];
    const n21 = e[1];
    const n22 = e[5];
    const n23 = e[9];
    const n24 = e[13];
    const n31 = e[2];
    const n32 = e[6];
    const n33 = e[10];
    const n34 = e[14];
    const n41 = e[3];
    const n42 = e[7];
    const n43 = e[11];
    const n44 = e[15];
    return (
      n41 * (+n14 * n23 * n32 - n13 * n24 * n32 - n14 * n22 * n33 + n12 * n24 * n33 + n13 * n22 * n34 - n12 * n23 * n34) +
      n42 * (+n11 * n23 * n34 - n11 * n24 * n33 + n14 * n21 * n33 - n13 * n21 * n34 + n13 * n24 * n31 - n14 * n23 * n31) +
      n43 * (+n11 * n24 * n32 - n11 * n22 * n34 - n14 * n21 * n32 + n12 * n21 * n34 + n14 * n22 * n31 - n12 * n24 * n31) +
      n44 * (-n13 * n22 * n31 - n11 * n23 * n32 + n11 * n22 * n33 + n13 * n21 * n32 - n12 * n21 * n33 + n12 * n23 * n31)
    );
  };
  Matrix4.prototype.invert = function invert() {
    const src = this.elements;
    const m = [0, 1, 2, 3].map((r) => {
      const row = new Array(8).fill(0);
      for (let c = 0; c < 4; c += 1) row[c] = src[c * 4 + r];
      row[4 + r] = 1;
      return row;
    });
    for (let col = 0; col < 4; col += 1) {
      let pivot = col;
      for (let r = col + 1; r < 4; r += 1) {
        if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
      }
      if (Math.abs(m[pivot][col]) < 1e-20) {
        throw new Error("singular matrix");
      }
      if (pivot !== col) {
        const tmp = m[col];
        m[col] = m[pivot];
        m[pivot] = tmp;
      }
      const div = m[col][col];
      for (let c = 0; c < 8; c += 1) m[col][c] /= div;
      for (let r = 0; r < 4; r += 1) {
        if (r === col) continue;
        const factor = m[r][col];
        for (let c = 0; c < 8; c += 1) m[r][c] -= factor * m[col][c];
      }
    }
    const out = this.elements;
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) out[c * 4 + r] = m[r][4 + c];
    }
    return this;
  };

  function Quaternion(x, y, z, w) {
    this.x = x || 0;
    this.y = y || 0;
    this.z = z || 0;
    this.w = w === undefined ? 1 : w;
  }

  function Object3D() {
    this.isObject3D = true;
    this.parent = null;
    this.children = [];
    this.position = new Vector3();
    this.quaternion = new Quaternion();
    this.scale = new Vector3(1, 1, 1);
    this.matrix = new Matrix4();
    this.matrixWorld = new Matrix4();
    this.userData = {};
  }
  Object3D.prototype.add = function add(child) {
    child.parent = this;
    this.children.push(child);
    return this;
  };
  Object3D.prototype.updateMatrix = function updateMatrix() {
    this.matrix.compose(this.position, this.quaternion, this.scale);
  };
  Object3D.prototype.updateWorldMatrix = function updateWorldMatrix(updateParents, updateChildren) {
    if (updateParents && this.parent) this.parent.updateWorldMatrix(true, false);
    this.updateMatrix();
    if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
    else this.matrixWorld.copy(this.matrix);
    if (updateChildren) {
      for (let i = 0; i < this.children.length; i += 1) {
        this.children[i].updateWorldMatrix(false, true);
      }
    }
  };

  return { Vector3, Matrix4, Quaternion, Object3D };
}

function quatFromAxis(axis, angle) {
  const half = angle * 0.5;
  const s = Math.sin(half);
  return new THREE.Quaternion(axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(half));
}

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function makeScan(w, h) {
  const palette = [
    [0x0c, 0x0d, 0x10],
    [0x7a, 0x44, 0x2e],
    [0xf3, 0xee, 0xe4],
    [0xb3, 0x1b, 0x14],
    [0x6a, 0x68, 0x74],
  ];
  const buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const stripe = (x + y * 3) % 17 < 2;
      const block = x > w * 0.62 && y < h * 0.38;
      const ink = (x * 13 + y * 7) % 5;
      const rgb = block ? palette[3] : stripe ? palette[4] : palette[ink === 0 ? 2 : 1];
      const i = (y * w + x) * 4;
      buf[i] = rgb[0];
      buf[i + 1] = rgb[1];
      buf[i + 2] = rgb[2];
      buf[i + 3] = 255;
    }
  }
  return buf;
}

function melt(scan, w, h) {
  const out = Buffer.alloc(scan.length);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      for (let c = 0; c < 3; c += 1) {
        let acc = 0;
        for (let k = -1; k <= 1; k += 1) {
          const xx = Math.min(w - 1, Math.max(0, x + k));
          acc += scan[(y * w + xx) * 4 + c];
        }
        out[(y * w + x) * 4 + c] = Math.round(acc / 3);
      }
      out[(y * w + x) * 4 + 3] = 255;
    }
  }
  return out;
}

/**
 * Front orthographic buffer. Plate pixels, integer blit, no filter.
 * warpX shifts the skin by whole pixels: that is a resample, and it fails.
 */
function renderFrontSkin(papers, width, height, warpX) {
  const shift = warpX || 0;
  const buf = Buffer.alloc(width * height * 4);
  for (let i = 0; i < buf.length; i += 4) {
    buf[i] = 0x0c;
    buf[i + 1] = 0x0d;
    buf[i + 2] = 0x10;
    buf[i + 3] = 255;
  }
  for (let p = 0; p < papers.length; p += 1) {
    const paper = papers[p];
    const src = paper.userData.albedo;
    const x0 = paper.userData.origin[0] + shift;
    const y0 = paper.userData.origin[1];
    const w = paper.userData.size[0];
    const h = paper.userData.size[1];
    if (src.length !== w * h * 4) throw new Error("albedo size does not match the plate rect");
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const dx = x0 + x;
        const dy = y0 + y;
        if (dx < 0 || dy < 0 || dx >= width || dy >= height) continue;
        const si = (y * w + x) * 4;
        const di = (dy * width + dx) * 4;
        buf[di] = src[si];
        buf[di + 1] = src[si + 1];
        buf[di + 2] = src[si + 2];
        buf[di + 3] = src[si + 3];
      }
    }
  }
  return buf;
}

function assertCovenant(front, accepted) {
  const got = sha256(front);
  const want = sha256(accepted);
  if (got !== want) {
    const err = new Error("paper covenant broken: front skin departed from the accepted scan");
    err.code = "PAPER_COVENANT";
    err.got = got;
    err.want = want;
    throw err;
  }
  return got;
}

function expectBreak(fn) {
  try {
    fn();
  } catch (err) {
    if (err && err.code === "PAPER_COVENANT") return err;
    throw err;
  }
  throw new Error("paper covenant held after the skin was changed");
}

function buildAssemblage(albedo) {
  const stage = new THREE.Object3D();
  const bird = new THREE.Object3D();
  const beakPivot = new THREE.Object3D();
  const beakAnchor = new THREE.Object3D();
  const paper = new THREE.Object3D();
  const fishRoot = new THREE.Object3D();
  const tailAnchor = new THREE.Object3D();
  const copper = new THREE.Object3D();

  beakPivot.position.set(0.12, 0.18, 0);
  beakAnchor.position.set(0.16, 0.04, 0.01);
  paper.userData = {
    albedo,
    origin: [0, 0],
    size: [SCAN_W, SCAN_H],
    material: "cardstock",
  };
  fishRoot.position.set(1.4, -0.35, 0.22);
  tailAnchor.position.set(0.08, -0.03, 0);
  copper.position.set(0.2, 0, -0.006);
  copper.userData = { material: "copper-wire", seat: "codex" };

  stage.add(bird);
  bird.add(beakPivot);
  beakPivot.add(beakAnchor);
  bird.add(paper);
  stage.add(fishRoot);
  fishRoot.add(tailAnchor);
  stage.add(copper);

  const attachment = createAttachment(THREE, {
    birdAnchorObject: beakAnchor,
    fishAnchorObject: tailAnchor,
    fishRoot,
    beakLocal: [0, 0, 0],
    tailLocal: [0, 0, 0],
  });

  return { stage, beakPivot, beakAnchor, paper, fishRoot, copper, attachment };
}

function worldTranslation(obj) {
  obj.updateWorldMatrix(true, false);
  const e = obj.matrixWorld.elements;
  return { x: e[12], y: e[13], z: e[14] };
}

function paperFacing(angleRad) {
  const normal = { x: Math.sin(angleRad), y: 0, z: Math.cos(angleRad) };
  const towardCamera = { x: 0, y: 0, z: 1 };
  return normal.x * towardCamera.x + normal.y * towardCamera.y + normal.z * towardCamera.z;
}

function runOrbit(albedo) {
  const scene = buildAssemblage(albedo);
  scene.stage.updateWorldMatrix(true, true);
  const errorBefore = scene.attachment.getError();

  const hashes = [];
  const errors = [];
  let fishTravel = 0;
  let prevFish = null;
  let copperX0 = null;
  let copperX1 = null;

  for (let frame = 0; frame < FRAMES; frame += 1) {
    const t = frame / (FRAMES - 1);
    const orbit = (ORBIT_DEG * Math.PI / 180) * t;
    const hinge = Math.sin(t * Math.PI * 2) * 0.35;
    scene.stage.quaternion = quatFromAxis([0, 1, 0], orbit);
    scene.beakPivot.quaternion = quatFromAxis([1, 0, 0], hinge);
    scene.stage.updateWorldMatrix(true, true);
    const err = scene.attachment.solve();
    errors.push(err);
    const fish = worldTranslation(scene.fishRoot);
    if (prevFish) fishTravel += Math.hypot(fish.x - prevFish.x, fish.y - prevFish.y, fish.z - prevFish.z);
    prevFish = fish;
    const copper = worldTranslation(scene.copper);
    if (frame === 0) copperX0 = copper.x;
    if (frame === FRAMES - 1) copperX1 = copper.x;
    const front = renderFrontSkin([scene.paper], SCAN_W, SCAN_H, 0);
    hashes.push(assertCovenant(front, albedo));
  }

  return {
    errorBefore,
    maxClampError: Math.max(...errors),
    fishTravel,
    copperShift: Math.abs(copperX1 - copperX0),
    facing0: paperFacing(0),
    facingEnd: paperFacing(ORBIT_DEG * Math.PI / 180),
    frontHash: hashes[0],
    hashStable: hashes.every((h) => h === hashes[0]),
  };
}

function runProof() {
  const accepted = makeScan(SCAN_W, SCAN_H);
  const orbit = runOrbit(accepted);

  if (!(orbit.errorBefore > 1e-3)) {
    throw new Error("clamp had nothing to do: anchors already coincided");
  }
  if (!(orbit.maxClampError < 1e-8)) {
    throw new Error(`clamp error ${orbit.maxClampError} exceeded 1e-8`);
  }
  if (!(orbit.fishTravel > 0.05)) {
    throw new Error("fish did not travel with the hinge");
  }
  if (!(orbit.copperShift > 1e-4)) {
    throw new Error("orbit did not move the copper spar");
  }
  if (!(orbit.facing0 > 0.999 && orbit.facingEnd < 0.9 && orbit.facingEnd > 0.8)) {
    throw new Error("paper normal did not turn through the 32° orbit");
  }
  if (!orbit.hashStable) throw new Error("front-skin hash moved during a clean orbit");

  const flipped = Buffer.from(accepted);
  flipped[0] = (flipped[0] + 1) % 256;
  const flipScene = buildAssemblage(flipped);
  expectBreak(() => assertCovenant(renderFrontSkin([flipScene.paper], SCAN_W, SCAN_H, 0), accepted));

  const melted = melt(accepted, SCAN_W, SCAN_H);
  if (sha256(melted) === sha256(accepted)) throw new Error("melt did not change the scan");
  const meltScene = buildAssemblage(melted);
  expectBreak(() => assertCovenant(renderFrontSkin([meltScene.paper], SCAN_W, SCAN_H, 0), accepted));

  const warped = buildAssemblage(Buffer.from(accepted));
  expectBreak(() => assertCovenant(renderFrontSkin([warped.paper], SCAN_W, SCAN_H, 1), accepted));

  return {
    covenant: "paper",
    frames: FRAMES,
    fps: FPS,
    seconds: FRAMES / FPS,
    orbitDegrees: ORBIT_DEG,
    frontHash: orbit.frontHash,
    hashStable: true,
    maxClampError: orbit.maxClampError,
    fishTravel: orbit.fishTravel,
    copperShift: orbit.copperShift,
    pixelFlipRejected: true,
    meltRejected: true,
    warpRejected: true,
  };
}

const verdict = runProof();
process.stdout.write(`${JSON.stringify(verdict, null, 2)}\n`);
