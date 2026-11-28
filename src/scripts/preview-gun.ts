/**
 * Interactive 3D model of the Talisman 55 for the preview page, built from the
 * real product photo rather than from hand-placed primitives.
 *
 * The cut-out side-view photo (transparent background) is scanned in the browser:
 * - the right edge of the silhouette gives the barrel radius for every pixel row,
 *   which becomes a body of revolution (the gun is round everywhere on that side);
 * - everything that sticks out of the barrel (trigger housing, guard, grip, line
 *   bridle) becomes a rounded moulding: its thickness follows the distance to the
 *   outline, so edges are round, thin parts (trigger, guard, bridle) come out thin
 *   and the finger cut-out is a real hole. The surface is meshed with marching
 *   squares on that distance field, which keeps the outline smooth;
 * - the photo itself is projected onto that geometry as the texture, so the front
 *   view is the photo pixel for pixel and the model stays recognisable when turned.
 *
 * Geometry is built in photo pixels (origin on the barrel axis at the butt, Y up)
 * and scaled so the gun is GUN_LENGTH scene units long. Loaded on demand via
 * dynamic import.
 */
import * as THREE from 'three';

type Point = [number, number];

interface SpearAnimation {
  from: number;
  to: number;
  startedAt: number;
  duration: number;
  fire: boolean;
}

interface Silhouette {
  width: number;
  height: number;
  /** Barrel axis x for a pixel row (the photo may be a degree off vertical) */
  axisAt: (row: number) => number;
  /** Barrel radius per row, 0 where the row is empty */
  radius: Float32Array;
  topRow: number;
  bottomRow: number;
  /** Signed distance to the gun outline per pixel, px: positive inside */
  distance: Float32Array;
  /** Largest distance within a few px of each pixel: how thick the local feature is */
  reach: Float32Array;
  /** Per row: the moulding exists left of plateLeft and right of plateRight (px) */
  plateLeft: Float32Array;
  plateRight: Float32Array;
  /** Half of the full moulding thickness (grip, housing), px */
  halfThickness: number;
  /** The photo with its colours bled into the transparent area, safe to sample at edges */
  texture: HTMLCanvasElement;
}

/** The gun is always this long in scene units, whatever the photo resolution */
const GUN_LENGTH = 10;
/** How far the loaded spear sticks out of the muzzle, scene units */
const SPEAR_OUT = 3.2;
const ALPHA_THRESHOLD = 128;
/** Grip and housing thickness relative to the receiver diameter, from the real gun */
const MOULDING_THICKNESS_RATIO = 0.64;
/** How far from the outline the edge rounding reaches, relative to the receiver diameter */
const EDGE_ROUNDING_RATIO = 0.12;
/* three.js dropped the legacy lighting mode that scaled intensities by PI; the
   values below are tuned so that a white surface reads as roughly white. */
const LIGHT_SCALE = Math.PI;

export async function initPreviewGun(root: HTMLElement): Promise<void> {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-stage]');
  const photoUrl = canvas?.dataset.photo;
  if (!canvas || !photoUrl) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer: THREE.WebGLRenderer;
  let photo: HTMLImageElement;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    photo = await loadImage(photoUrl);
  } catch {
    return; // no WebGL or no photo: the static fallback stays visible
  }

  const silhouette = scanSilhouette(photo);
  if (!silhouette) return;

  root.classList.add('has-3d');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 400);
  scene.environment = buildStudioEnvironment(renderer);
  scene.add(new THREE.HemisphereLight(0xe8efe9, 0x0a0d0b, 0.55 * LIGHT_SCALE));
  const key = new THREE.DirectionalLight(0xfff4e6, 0.6 * LIGHT_SCALE);
  key.position.set(3, 9, 9);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fd8b8, 0.5 * LIGHT_SCALE);
  rim.position.set(-6, -3, -7);
  scene.add(rim);

  const texture = new THREE.CanvasTexture(silhouette.texture);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const pxPerUnit = (silhouette.bottomRow - silhouette.topRow) / GUN_LENGTH;
  const gunLength = GUN_LENGTH;
  const muzzleY = (silhouette.height - silhouette.topRow) / pxPerUnit;
  const body = buildBody(silhouette, texture);
  body.scale.setScalar(1 / pxPerUnit);
  const spear = buildSpear();
  const gun = new THREE.Group();
  gun.add(body, spear);
  // The photo has the grip on the left (-X); seen from the other side the grip hangs down
  gun.rotation.y = Math.PI;
  const tilt = new THREE.Group();
  tilt.add(gun);
  const spin = new THREE.Group();
  spin.add(tilt);
  scene.add(spin);

  // Camera framing: the loaded gun is longer, so the camera backs off as `fit` grows
  let aspect = 1;
  let fit = 0;
  const layout = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    aspect = width / height;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  };
  const frameCamera = () => {
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    gun.position.y = -(silhouette.height / pxPerUnit / 2 + (fit * SPEAR_OUT) / 2);
    let distance: number;
    let yOffset: number;
    let xOffset: number;
    if (aspect >= 0.95) {
      // wide screen: the gun lies across the viewport
      tilt.rotation.z = -Math.PI / 2 + 0.07;
      distance = Math.max((gunLength + 3.4 + fit * SPEAR_OUT) / 2 / (tan * aspect), 6.8 / 2 / tan);
      yOffset = -0.5 * distance * tan;
      xOffset = -0.04 * distance * tan * aspect;
    } else {
      // phone: the gun runs diagonally
      tilt.rotation.z = -0.95;
      distance = (gunLength - 0.5 + fit * SPEAR_OUT * 0.85) / 2 / (tan * aspect);
      yOffset = -0.46 * distance * tan;
      xOffset = 0.06 * distance * tan * aspect;
    }
    camera.position.set(xOffset, yOffset, distance);
    camera.lookAt(xOffset, yOffset, 0);
  };
  layout();
  frameCamera();
  window.addEventListener('resize', layout);

  // Interaction state
  const restYaw = 0.35;
  let yaw = reduceMotion ? restYaw : -1.9;
  let pitch = 0.12;
  let intro = !reduceMotion;
  let dragging = false;
  let visible = true;
  let idleSince = 0;
  let velocity = 0;
  let lastX = 0;
  let lastY = 0;
  let loaded = false;
  let spearAnimation: SpearAnimation | null = null;

  const loadButton = root.querySelector<HTMLButtonElement>('[data-load]');
  loadButton?.addEventListener('click', () => {
    loaded = !loaded;
    intro = false;
    loadButton.textContent = loaded ? (loadButton.dataset.labelFire ?? '') : (loadButton.dataset.labelLoad ?? '');
    const now = performance.now();
    const home = muzzleY + SPEAR_OUT;
    if (loaded) {
      spear.visible = true;
      spearAnimation = { from: home + 12, to: home, startedAt: now, duration: reduceMotion ? 1 : 900, fire: false };
    } else {
      spearAnimation = { from: spear.position.y, to: home + 60, startedAt: now, duration: reduceMotion ? 1 : 520, fire: true };
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    intro = false;
    lastX = event.clientX;
    lastY = event.clientY;
    velocity = 0;
    canvas.classList.add('is-dragging');
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      /* capture is optional */
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    velocity = dx * 0.008;
    yaw += velocity;
    pitch = Math.max(-0.7, Math.min(0.7, pitch + dy * 0.004));
  });
  const release = () => {
    dragging = false;
    canvas.classList.remove('is-dragging');
    idleSince = performance.now();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  canvas.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    yaw += event.key === 'ArrowLeft' ? -0.2 : 0.2;
    intro = false;
    idleSince = performance.now();
    event.preventDefault();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
      },
      { threshold: 0.05 },
    ).observe(canvas);
  }

  const frame = (now: number) => {
    requestAnimationFrame(frame);
    if (!visible) return;

    if (intro) {
      // one movement on load: the gun swims into the frame
      yaw += (restYaw - yaw) * 0.035;
      if (Math.abs(restYaw - yaw) < 0.01) {
        intro = false;
        idleSince = now;
      }
    } else if (!dragging) {
      yaw += velocity;
      velocity *= 0.94; // inertia after a flick
      if (!reduceMotion && now - idleSince > 1200) yaw += 0.0032; // slow idle turn
    }

    if (spearAnimation) {
      const k = Math.min(1, (now - spearAnimation.startedAt) / spearAnimation.duration);
      // the shot accelerates, loading decelerates
      const eased = spearAnimation.fire ? k * k * k : 1 - Math.pow(1 - k, 3);
      spear.position.y = spearAnimation.from + (spearAnimation.to - spearAnimation.from) * eased;
      if (k >= 1) {
        if (spearAnimation.fire) spear.visible = false;
        spearAnimation = null;
      }
    }

    const goal = loaded ? 1 : 0;
    fit = reduceMotion ? goal : fit + (goal - fit) * 0.06;
    frameCamera();
    spin.rotation.y = yaw;
    spin.rotation.x = pitch;
    if (!reduceMotion) {
      // a slight sway, as if in water
      spin.position.y = Math.sin(now / 1700) * 0.06;
      spin.rotation.z = Math.sin(now / 2300) * 0.012;
    }
    renderer.render(scene, camera);
  };
  requestAnimationFrame(frame);
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${url}`));
    image.src = url;
  });
}

/* ---------- Photo analysis ---------- */

/** Reads the alpha channel of the cut-out photo and describes the gun silhouette */
function scanSilhouette(photo: HTMLImageElement): Silhouette | null {
  const width = photo.naturalWidth;
  const height = photo.naturalHeight;
  const scratch = document.createElement('canvas');
  scratch.width = width;
  scratch.height = height;
  const ctx = scratch.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(photo, 0, 0);
  const image = ctx.getImageData(0, 0, width, height);
  const alpha = image.data;
  const opaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < width && y < height && alpha[(y * width + x) * 4 + 3] >= ALPHA_THRESHOLD;

  // Leftmost and rightmost opaque pixel per row
  const left = new Int32Array(height).fill(-1);
  const right = new Int32Array(height).fill(-1);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!opaque(x, y)) continue;
      if (left[y] < 0) left[y] = x;
      right[y] = x;
    }
  }
  const filled: number[] = [];
  for (let y = 0; y < height; y++) if (left[y] >= 0) filled.push(y);
  if (filled.length < 50) return null;
  const topRow = filled[0];
  const bottomRow = filled[filled.length - 1];

  // Barrel axis: fit a line through the centres of rows of typical barrel width
  // (rows with nothing attached). The right edge is the barrel everywhere.
  const widths = filled.map((y) => right[y] - left[y] + 1).sort((a, b) => a - b);
  const typicalWidth = widths[Math.floor(widths.length / 2)];
  const samples: Point[] = [];
  for (const y of filled) {
    const w = right[y] - left[y] + 1;
    if (Math.abs(w - typicalWidth) <= typicalWidth * 0.12) samples.push([y, (left[y] + right[y]) / 2]);
  }
  const axisAt = fitLine(samples);

  const radius = new Float32Array(height);
  // The barrel is the thinner side of the silhouette: the grip hangs off one side,
  // the line bridle may hang off either
  for (const y of filled) radius[y] = Math.max(1, Math.min(right[y] + 0.5 - axisAt(y), axisAt(y) - left[y] + 0.5));
  smoothInPlace(radius, topRow, bottomRow, 5);
  averageInPlace(radius, topRow, bottomRow, 4);

  const barrelDiameter = 2 * median(filled.map((y) => radius[y]));
  const halfThickness = (barrelDiameter * MOULDING_THICKNESS_RATIO) / 2;
  const edgeReach = Math.max(2, Math.round(barrelDiameter * EDGE_ROUNDING_RATIO));

  // Distance field of the whole silhouette, softened a little so the meshed outline
  // follows the anti-aliased edge instead of the pixel grid
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) mask[i] = alpha[i * 4 + 3] >= ALPHA_THRESHOLD ? 1 : 0;
  const distance = signedDistance(mask, width, height);
  blurInPlace(distance, width, height, 2);
  const reach = maxFilter(distance, width, height, edgeReach);

  // Moulding: rows where something sticks out of the barrel, widened by the
  // thickness so the part grows out of the tube instead of starting at a cut. On
  // those rows it reaches into the barrel up to the chord where the moulding
  // surface meets the cylinder, so no edge pokes out of the round surface.
  const protrudesLeft = new Uint8Array(height);
  const protrudesRight = new Uint8Array(height);
  for (const y of filled) {
    if (left[y] < axisAt(y) - radius[y] - 3) protrudesLeft[y] = 1;
    if (right[y] > axisAt(y) + radius[y] + 3) protrudesRight[y] = 1;
  }
  const grow = Math.ceil(halfThickness);
  const plateLeft = new Float32Array(height).fill(-Infinity);
  const plateRight = new Float32Array(height).fill(Infinity);
  for (const y of filled) {
    let nearLeft = false;
    let nearRight = false;
    for (let k = Math.max(0, y - grow); k <= Math.min(height - 1, y + grow); k++) {
      nearLeft ||= protrudesLeft[k] === 1;
      nearRight ||= protrudesRight[k] === 1;
    }
    const chord = Math.sqrt(Math.max(0, radius[y] * radius[y] - halfThickness * halfThickness));
    if (nearLeft) plateLeft[y] = axisAt(y) - chord;
    if (nearRight) plateRight[y] = axisAt(y) + chord;
  }

  // WebP stores fully transparent pixels as black; bleed the edge colours outwards so
  // texture filtering at the silhouette and inside the holes never picks them up.
  bleedEdges(image);
  ctx.putImageData(image, 0, 0);

  return { width, height, axisAt, radius, topRow, bottomRow, distance, reach, plateLeft, plateRight, halfThickness, texture: scratch };
}

/* ---------- Distance fields ---------- */

/**
 * Signed Euclidean distance to the mask outline, px: positive inside, negative
 * outside, about zero on the anti-aliased edge (Felzenszwalb and Huttenlocher).
 */
function signedDistance(mask: Uint8Array, width: number, height: number): Float32Array {
  const toOutside = squaredDistance(mask, width, height, 0);
  const toInside = squaredDistance(mask, width, height, 1);
  const out = new Float32Array(width * height);
  for (let i = 0; i < out.length; i++) {
    out[i] = mask[i] ? Math.sqrt(toOutside[i]) - 0.5 : 0.5 - Math.sqrt(toInside[i]);
  }
  return out;
}

/** Squared distance from every pixel to the nearest pixel whose mask equals `target` */
function squaredDistance(mask: Uint8Array, width: number, height: number, target: 0 | 1): Float32Array {
  const INF = 1e20;
  const grid = new Float32Array(width * height);
  for (let i = 0; i < grid.length; i++) grid[i] = mask[i] === target ? 0 : INF;
  const size = Math.max(width, height);
  const f = new Float32Array(size);
  const d = new Float32Array(size);
  const v = new Int32Array(size);
  const z = new Float32Array(size + 1);
  const pass = (n: number, get: (k: number) => number, set: (k: number, value: number) => void) => {
    for (let q = 0; q < n; q++) f[q] = get(q);
    let k = 0;
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
    for (let q = 0; q < n; q++) set(q, d[q]);
  };
  for (let x = 0; x < width; x++) pass(height, (y) => grid[y * width + x], (y, value) => (grid[y * width + x] = value));
  for (let y = 0; y < height; y++) pass(width, (x) => grid[y * width + x], (x, value) => (grid[y * width + x] = value));
  return grid;
}

/** A few passes of a [1 2 1] / 4 kernel in both directions */
function blurInPlace(values: Float32Array, width: number, height: number, passes: number): void {
  const copy = new Float32Array(values.length);
  for (let pass = 0; pass < passes; pass++) {
    copy.set(values);
    for (let y = 0; y < height; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        values[i] = (copy[i - 1] + 2 * copy[i] + copy[i + 1]) / 4;
      }
    }
    copy.set(values);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        values[i] = (copy[i - width] + 2 * copy[i] + copy[i + width]) / 4;
      }
    }
  }
}

/** Largest value within `radius` px (square window, separable) */
function maxFilter(values: Float32Array, width: number, height: number, radius: number): Float32Array {
  const rows = new Float32Array(values.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let best = -Infinity;
      for (let k = Math.max(0, x - radius); k <= Math.min(width - 1, x + radius); k++) best = Math.max(best, values[y * width + k]);
      rows[y * width + x] = best;
    }
  }
  const out = new Float32Array(values.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let best = -Infinity;
      for (let k = Math.max(0, y - radius); k <= Math.min(height - 1, y + radius); k++) best = Math.max(best, rows[k * width + x]);
      out[y * width + x] = best;
    }
  }
  return out;
}

/** Copies colours from opaque pixels into neighbouring transparent ones, a few pixels deep */
function bleedEdges(image: ImageData, passes = 8): void {
  const { width, height, data } = image;
  const filled = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) filled[i] = data[i * 4 + 3] >= ALPHA_THRESHOLD ? 1 : 0;
  for (let pass = 0; pass < passes; pass++) {
    const next = new Uint8Array(filled);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        if (filled[i]) continue;
        const neighbours = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, y > 0 ? i - width : -1, y < height - 1 ? i + width : -1];
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (const j of neighbours) {
          if (j < 0 || !filled[j]) continue;
          r += data[j * 4];
          g += data[j * 4 + 1];
          b += data[j * 4 + 2];
          n++;
        }
        if (!n) continue;
        data[i * 4] = r / n;
        data[i * 4 + 1] = g / n;
        data[i * 4 + 2] = b / n;
        next[i] = 1;
      }
    }
    filled.set(next);
  }
}

function fitLine(samples: Point[]): (row: number) => number {
  const n = samples.length;
  if (n < 2) {
    const x = n ? samples[0][1] : 0;
    return () => x;
  }
  let sumY = 0;
  let sumX = 0;
  let sumYY = 0;
  let sumYX = 0;
  for (const [y, x] of samples) {
    sumY += y;
    sumX += x;
    sumYY += y * y;
    sumYX += y * x;
  }
  const denominator = n * sumYY - sumY * sumY;
  const slope = denominator ? (n * sumYX - sumY * sumX) / denominator : 0;
  const intercept = (sumX - slope * sumY) / n;
  return (row) => intercept + slope * row;
}

/** Running median over 2 * half + 1 rows; keeps steps (muzzle, clamps) sharp */
function smoothInPlace(values: Float32Array, from: number, to: number, half: number): void {
  const copy = values.slice();
  for (let y = from; y <= to; y++) {
    const window: number[] = [];
    for (let k = -half; k <= half; k++) {
      const row = y + k;
      if (row >= from && row <= to) window.push(copy[row]);
    }
    window.sort((a, b) => a - b);
    values[y] = window[Math.floor(window.length / 2)];
  }
}

/** Running mean over 2 * half + 1 rows, after the median: takes the last pixel noise out of the profile */
function averageInPlace(values: Float32Array, from: number, to: number, half: number): void {
  const copy = values.slice();
  for (let y = from; y <= to; y++) {
    let sum = 0;
    let count = 0;
    for (let k = -half; k <= half; k++) {
      const row = y + k;
      if (row >= from && row <= to) {
        sum += copy[row];
        count++;
      }
    }
    values[y] = sum / count;
  }
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/* ---------- Geometry ---------- */

function buildBody(silhouette: Silhouette, texture: THREE.Texture): THREE.Group {
  const { width, height, axisAt, radius, topRow, bottomRow } = silhouette;
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.72, metalness: 0.05, envMapIntensity: 0.35 });

  // Barrel: body of revolution around the axis, profile sampled every few rows
  // Points run from the butt to the muzzle so the lathe faces point outwards
  const profile: THREE.Vector2[] = [new THREE.Vector2(0, height - bottomRow)];
  for (let y = bottomRow; y >= topRow; y -= 2) profile.push(new THREE.Vector2(radius[y], height - y));
  profile.push(new THREE.Vector2(radius[topRow], height - topRow), new THREE.Vector2(0, height - topRow));
  const barrelGeometry = new THREE.LatheGeometry(profile, 96);

  // The photo is projected straight onto the barrel: u from x, v from y. It samples
  // slightly inside the silhouette: the outermost edge pixels are stretched around
  // the sides and would show as bright dashes.
  const position = barrelGeometry.getAttribute('position');
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const row = height - position.getY(i);
    uv[i * 2] = (position.getX(i) * 0.85 + axisAt(row)) / width;
    uv[i * 2 + 1] = position.getY(i) / height;
  }
  barrelGeometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  group.add(new THREE.Mesh(barrelGeometry, material));

  const moulding = buildMoulding(silhouette);
  if (moulding) group.add(new THREE.Mesh(moulding, material));
  return group;
}

/**
 * The grip, trigger housing, guard and line bridle as one rounded surface.
 *
 * Marching squares on the field min(distance to the outline, distance past the
 * barrel chord) gives the outline with sub-pixel precision and the finger cut-out
 * as a hole. Every vertex then gets a thickness from its distance to the outline:
 * a quarter circle near the edge, flat in the middle. The rounding radius is
 * capped by the local feature size, so the trigger and the guard stay slender.
 * Front and back share the vertices on the outline, which closes the surface and
 * gives smooth normals across the edge.
 */
function buildMoulding(silhouette: Silhouette): THREE.BufferGeometry | null {
  const { width, height, axisAt, radius, distance, reach, plateLeft, plateRight, halfThickness } = silhouette;
  const step = Math.max(1, Math.round(height / 700));

  let firstRow = -1;
  let lastRow = -1;
  for (let y = 0; y < height; y++) {
    if (plateLeft[y] === -Infinity && plateRight[y] === Infinity) continue;
    if (firstRow < 0) firstRow = y;
    lastRow = y;
  }
  if (firstRow < 0) return null;

  const columns = Math.floor((width - 1) / step) + 1;
  const y0 = Math.max(0, firstRow - step);
  const rows = Math.floor((Math.min(height - 1, lastRow + step) - y0) / step) + 1;

  // Field, distance and rounding radius at every grid node (pixel centres)
  const nodeCount = columns * rows;
  const field = new Float32Array(nodeCount);
  const nodeDistance = new Float32Array(nodeCount);
  const nodeRounding = new Float32Array(nodeCount);
  for (let j = 0; j < rows; j++) {
    const y = y0 + j * step;
    const axis = axisAt(y);
    for (let i = 0; i < columns; i++) {
      const x = i * step;
      const n = j * columns + i;
      const p = y * width + x;
      const cx = x + 0.5;
      const pastChord = plateLeft[y] === -Infinity && plateRight[y] === Infinity ? -step : Math.max(plateLeft[y] - cx, cx - plateRight[y]);
      field[n] = Math.min(distance[p], pastChord);
      nodeDistance[n] = distance[p];
      let rounding = Math.min(halfThickness, Math.max(0.5, reach[p]));
      // inside a narrow barrel (the muzzle) the moulding must stay under its surface
      if (Math.abs(cx - axis) < radius[y]) rounding = Math.min(rounding, radius[y] * 0.9);
      nodeRounding[n] = rounding;
    }
  }

  // Vertices are shared between neighbouring cells: grid nodes by index, edge
  // crossings by the lower node index and direction
  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  const nodeVertex = new Int32Array(nodeCount).fill(-1);
  const edgeVertex = new Map<number, number>();
  const thickness = (d: number, rounding: number) => {
    const u = Math.max(0, d);
    return u >= rounding ? rounding : Math.sqrt(2 * rounding * u - u * u);
  };
  const addVertex = (x: number, y: number, d: number, rounding: number) => {
    xs.push(x);
    ys.push(y);
    zs.push(thickness(d, rounding));
    return xs.length - 1;
  };
  const cornerAt = (n: number) => {
    if (nodeVertex[n] < 0) {
      const i = n % columns;
      const j = (n - i) / columns;
      nodeVertex[n] = addVertex(i * step + 0.5, y0 + j * step + 0.5, nodeDistance[n], nodeRounding[n]);
    }
    return nodeVertex[n];
  };
  const crossingAt = (a: number, b: number) => {
    const low = Math.min(a, b);
    const high = Math.max(a, b);
    const key = low * 2 + (high - low === 1 ? 0 : 1);
    let index = edgeVertex.get(key);
    if (index === undefined) {
      const t = field[low] / (field[low] - field[high]);
      const li = low % columns;
      const lj = (low - li) / columns;
      const hi = high % columns;
      const hj = (high - hi) / columns;
      index = addVertex(
        (li + (hi - li) * t) * step + 0.5,
        y0 + (lj + (hj - lj) * t) * step + 0.5,
        nodeDistance[low] + (nodeDistance[high] - nodeDistance[low]) * t,
        nodeRounding[low] + (nodeRounding[high] - nodeRounding[low]) * t,
      );
      edgeVertex.set(key, index);
    }
    return index;
  };

  // Each cell contributes the part of the square inside the field: its inside
  // corners plus the crossings, walked around the square. All points lie on the
  // square's perimeter in order, so the polygon is convex and a fan triangulates it.
  const front: number[] = [];
  const polygon: number[] = [];
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < columns - 1; i++) {
      const corners = [j * columns + i, j * columns + i + 1, (j + 1) * columns + i + 1, (j + 1) * columns + i];
      if (corners.every((n) => field[n] <= 0)) continue;
      polygon.length = 0;
      for (let k = 0; k < 4; k++) {
        const a = corners[k];
        const b = corners[(k + 1) % 4];
        if (field[a] > 0) polygon.push(cornerAt(a));
        if (field[a] > 0 !== field[b] > 0) polygon.push(crossingAt(a, b));
      }
      // corners go clockwise in model space (image y points down), so the fan is
      // reversed to face +z
      for (let k = 1; k < polygon.length - 1; k++) front.push(polygon[0], polygon[k + 1], polygon[k]);
    }
  }
  if (!front.length) return null;

  // Back side: the mirror image; vertices on the outline (zero thickness) are shared
  const frontCount = xs.length;
  const backOf = new Int32Array(frontCount);
  let backCount = 0;
  for (let v = 0; v < frontCount; v++) backOf[v] = zs[v] < 0.05 ? v : frontCount + backCount++;
  const total = frontCount + backCount;
  const positions = new Float32Array(total * 3);
  const uvs = new Float32Array(total * 2);
  for (let v = 0; v < frontCount; v++) {
    const x = xs[v] - axisAt(ys[v]);
    const y = height - ys[v];
    const u = xs[v] / width;
    const w = 1 - ys[v] / height;
    positions.set([x, y, zs[v]], v * 3);
    uvs.set([u, w], v * 2);
    const back = backOf[v];
    if (back !== v) {
      positions.set([x, y, -zs[v]], back * 3);
      uvs.set([u, w], back * 2);
    }
  }
  const indices = front.slice();
  for (let t = 0; t < front.length; t += 3) indices.push(backOf[front[t]], backOf[front[t + 2]], backOf[front[t + 1]]);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Stainless spear with a double-flopper tip; the group origin is the point */
function buildSpear(): THREE.Group {
  const steel = new THREE.MeshStandardMaterial({ color: 0xcfd5d8, roughness: 0.2, metalness: 1 });
  const steelBrushed = new THREE.MeshStandardMaterial({ color: 0xb9c0c3, roughness: 0.42, metalness: 1 });
  const plastic = new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.56, metalness: 0.05 });

  const spear = new THREE.Group();
  spear.visible = false;

  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = spear) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const cylinder = (r0: number, r1: number, y0: number, y1: number, material: THREE.Material) =>
    add(new THREE.CylinderGeometry(r1, r0, y1 - y0, 40), material, 0, (y0 + y1) / 2, 0);

  add(new THREE.ConeGeometry(0.058, 0.24, 32), steel, 0, -0.12, 0);
  add(new THREE.BoxGeometry(0.1, 0.11, 0.075), steelBrushed, 0, -0.28, 0);
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 16), steel, 0, -0.28, 0).rotation.x = Math.PI / 2;
  [-1, 1].forEach((s) => {
    const flopper = new THREE.Group();
    flopper.position.set(0, -0.28, 0);
    flopper.rotation.z = s * 0.36;
    spear.add(flopper);
    const blade = new THREE.Shape();
    blade.moveTo(-0.035, 0);
    blade.lineTo(0.035, 0);
    blade.lineTo(0.03, -0.52);
    blade.lineTo(0, -0.66);
    blade.lineTo(-0.03, -0.52);
    blade.closePath();
    const geometry = new THREE.ExtrudeGeometry(blade, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
    geometry.translate(0, 0, -0.006);
    add(geometry, steelBrushed, 0, 0, s * 0.028, flopper);
  });
  cylinder(0.03, 0.03, -0.82, -0.2, steel);
  cylinder(0.046, 0.03, -0.9, -0.82, steel);
  cylinder(0.046, 0.046, -1.14, -0.9, steelBrushed);
  cylinder(0.07, 0.07, -1.4, -1.14, plastic);
  add(new THREE.TorusGeometry(0.036, 0.014, 8, 20), plastic, 0.09, -1.24, 0);
  cylinder(0.046, 0.046, -10, -1.4, steel);

  return spear;
}

/** Dark studio with soft light panels, used only for reflections */
function buildStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const source = document.createElement('canvas');
  source.width = 1024;
  source.height = 512;
  const ctx = source.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#9fd3cc');
  sky.addColorStop(0.35, '#2a3f44');
  sky.addColorStop(0.7, '#0c1a1e');
  sky.addColorStop(1, '#030606');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  const panel = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, color);
    glow.addColorStop(0.55, color);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  panel(200, 95, 150, 34, 'rgba(255,255,255,1)'); // long strip, top left
  panel(640, 70, 190, 26, 'rgba(255,255,255,1)'); // long strip, top right
  panel(900, 190, 60, 70, 'rgba(235,255,250,.9)'); // side light
  panel(430, 215, 36, 60, 'rgba(210,255,235,.55)'); // fill
  panel(520, 400, 220, 26, 'rgba(60,220,150,.3)'); // green bounce from below

  const texture = new THREE.CanvasTexture(source);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(texture).texture;
  texture.dispose();
  pmrem.dispose();
  return environment;
}
