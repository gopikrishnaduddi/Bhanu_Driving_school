import * as THREE from 'three';
import { gsap } from '../../../animations/gsap';

/**
 * Everything the journey scene animates, in one plain object. A paused GSAP
 * timeline (duration 1) tweens it; each frame the controller sets the
 * timeline's progress to the (smoothed) scroll progress, so scrolling forwards
 * and backwards always produces the same picture. No React state per frame.
 */
export interface JourneyState {
  progress: number;
  /** Position along the route (see journeyPath segments). */
  s: number;
  camAngle: number;
  camDist: number;
  camHeight: number;
  lookAhead: number;
  lookY: number;
  fov: number;
  /** Lighting: 0 dusk practice ground → 1 night city → 2 sunrise highway. */
  sky: number;
  /** Traffic signal: 0 red → 1 green. */
  signal: number;
  /** Cross traffic passing the junction while we wait: 0 → 1. */
  cross: number;
}

export function createJourneyState(): JourneyState {
  return {
    progress: 0,
    s: 0,
    camAngle: 2.3,
    camDist: 7.6,
    camHeight: 1.5,
    lookAhead: 0,
    lookY: 0.55,
    fov: 34,
    sky: 0,
    signal: 0,
    cross: 0,
  };
}

/** Builds the scroll timeline. Windows match `journeyTimeline` in data/trainingStages.ts. */
export function createJourneyTimeline(state: JourneyState): gsap.core.Timeline {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });

  // Intro 0 → 0.07: from a close look at the car to the practice ground
  tl.to(state, { camAngle: 1.25, camDist: 8.6, camHeight: 3.3, lookAhead: 3, lookY: 0.4, fov: 38, duration: 0.07 }, 0);

  // Stage 1 · Days 1–7 (0.07 → 0.29): slow slalom through the cones
  tl.to(state, { s: 1, duration: 0.205, ease: 'power1.inOut' }, 0.075);
  tl.to(state, { camAngle: 0.7, camDist: 14, camHeight: 9.5, lookAhead: 10, duration: 0.09 }, 0.085);
  tl.to(state, { camAngle: 0.42, camDist: 10, camHeight: 4.6, lookAhead: 9, duration: 0.09 }, 0.19);

  // Stage 2 · Days 8–14 (0.29 → 0.52): curves, reversing into a bay, pulling out
  tl.to(state, { s: 2, duration: 0.07, ease: 'power1.inOut' }, 0.29);
  tl.to(state, { camAngle: 0.22, camDist: 3.2, camHeight: 19, lookAhead: 0, lookY: 0, fov: 40, duration: 0.06 }, 0.33);
  tl.to(state, { s: 3, duration: 0.075 }, 0.372);
  tl.to(state, { s: 4, duration: 0.035 }, 0.455);
  tl.to(state, { camAngle: 0.5, camDist: 9.5, camHeight: 3.8, lookAhead: 9, lookY: 0.6, fov: 38, duration: 0.05 }, 0.46);
  tl.to(state, { s: 5, duration: 0.035, ease: 'power1.in' }, 0.49);
  tl.to(state, { sky: 1, duration: 0.1, ease: 'none' }, 0.44);

  // Stage 3 · Days 15–21 (0.52 → 0.76): city traffic, junction, hill start
  tl.to(state, { s: 6, duration: 0.07, ease: 'power2.out' }, 0.525);
  tl.to(state, { camAngle: 0.35, camDist: 8.5, camHeight: 2.6, lookAhead: 12, lookY: 1.4, duration: 0.05 }, 0.53);
  tl.to(state, { camAngle: 0.85, camDist: 12, camHeight: 4.2, lookAhead: 2, duration: 0.05 }, 0.585);
  tl.to(state, { cross: 1, duration: 0.05, ease: 'none' }, 0.59);
  tl.to(state, { signal: 1, duration: 0.012, ease: 'none' }, 0.632);
  tl.to(state, { s: 7, duration: 0.05, ease: 'power2.in' }, 0.645);
  tl.to(state, { camAngle: 0.55, camDist: 9, camHeight: 3, lookAhead: 10, duration: 0.04 }, 0.65);
  tl.to(state, { s: 8, duration: 0.03, ease: 'power2.out' }, 0.695);
  tl.to(state, { camAngle: 1.2, camDist: 15, camHeight: 4.6, lookAhead: 5, lookY: 1.2, duration: 0.03 }, 0.69);
  tl.to(state, { s: 9, duration: 0.035, ease: 'power1.in' }, 0.728);
  tl.to(state, { sky: 2, duration: 0.09, ease: 'none' }, 0.7);

  // Stage 4 · Days 22–30 (0.76 → 0.95) and the closing shot (→ 1)
  tl.to(state, { s: 10, duration: 0.235, ease: 'power1.inOut' }, 0.765);
  tl.to(state, { camAngle: 0.4, camDist: 9, camHeight: 2.1, lookAhead: 16, lookY: 1, fov: 42, duration: 0.05 }, 0.765);
  tl.to(state, { camAngle: 1.25, camDist: 8, camHeight: 1.3, lookAhead: 1.5, duration: 0.07 }, 0.84);
  tl.to(state, { camAngle: 0.16, camDist: 27, camHeight: 14.5, lookAhead: 80, lookY: 4, fov: 38, duration: 0.07 }, 0.925);

  tl.set({}, {}, 1);
  return tl;
}

/** Lighting keyframes for sky values 0, 1 and 2. */
interface Palette {
  top: string;
  horizon: string;
  bottom: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemi: number;
  sun: string;
  sunIntensity: number;
  sunDir: [number, number, number];
  env: number;
  /** City windows and street lamps. */
  lamps: number;
  stars: number;
  sunDisc: number;
}

export const palettes: Palette[] = [
  {
    top: '#070b17',
    horizon: '#3d2b22',
    bottom: '#0a0806',
    fog: '#1a1511',
    fogNear: 28,
    fogFar: 170,
    hemiSky: '#46506a',
    hemiGround: '#17120d',
    hemi: 0.75,
    sun: '#ffd2a1',
    sunIntensity: 0.8,
    sunDir: [0.55, 0.16, 0.82],
    env: 0.5,
    lamps: 1,
    stars: 0.35,
    sunDisc: 0,
  },
  {
    top: '#02040b',
    horizon: '#121a2e',
    bottom: '#050608',
    fog: '#0c1221',
    fogNear: 24,
    fogFar: 190,
    hemiSky: '#2c3a5c',
    hemiGround: '#0b0b0d',
    hemi: 0.5,
    sun: '#a9bde0',
    sunIntensity: 0.45,
    sunDir: [-0.3, 0.6, -0.5],
    env: 0.35,
    lamps: 1,
    stars: 1,
    sunDisc: 0,
  },
  {
    top: '#36578a',
    horizon: '#f0a660',
    bottom: '#1d150e',
    fog: '#cf986a',
    fogNear: 80,
    fogFar: 1500,
    hemiSky: '#aec3e0',
    hemiGround: '#4b3a26',
    hemi: 1.05,
    sun: '#ffc78a',
    sunIntensity: 2.6,
    sunDir: [-0.26, 0.085, -1],
    env: 1,
    lamps: 0,
    stars: 0,
    sunDisc: 1,
  },
];

const colorA = new THREE.Color();
const colorB = new THREE.Color();

function lerpColor(a: string, b: string, t: number, target: THREE.Color) {
  colorA.set(a);
  colorB.set(b);
  return target.copy(colorA).lerp(colorB, t);
}

export interface ResolvedPalette {
  top: THREE.Color;
  horizon: THREE.Color;
  bottom: THREE.Color;
  fog: THREE.Color;
  fogNear: number;
  fogFar: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemi: number;
  sun: THREE.Color;
  sunIntensity: number;
  sunDir: THREE.Vector3;
  env: number;
  lamps: number;
  stars: number;
  sunDisc: number;
}

export function createResolvedPalette(): ResolvedPalette {
  return {
    top: new THREE.Color(),
    horizon: new THREE.Color(),
    bottom: new THREE.Color(),
    fog: new THREE.Color(),
    fogNear: 0,
    fogFar: 0,
    hemiSky: new THREE.Color(),
    hemiGround: new THREE.Color(),
    hemi: 0,
    sun: new THREE.Color(),
    sunIntensity: 0,
    sunDir: new THREE.Vector3(),
    env: 0,
    lamps: 0,
    stars: 0,
    sunDisc: 0,
  };
}

/** Interpolates the palettes for a sky value (0–2) into `out`. */
export function resolvePalette(sky: number, out: ResolvedPalette): ResolvedPalette {
  const clamped = Math.min(2, Math.max(0, sky));
  const index = Math.min(1, Math.floor(clamped));
  const t = clamped - index;
  const a = palettes[index];
  const b = palettes[index + 1];
  const mix = (x: number, y: number) => x + (y - x) * t;
  lerpColor(a.top, b.top, t, out.top);
  lerpColor(a.horizon, b.horizon, t, out.horizon);
  lerpColor(a.bottom, b.bottom, t, out.bottom);
  lerpColor(a.fog, b.fog, t, out.fog);
  lerpColor(a.hemiSky, b.hemiSky, t, out.hemiSky);
  lerpColor(a.hemiGround, b.hemiGround, t, out.hemiGround);
  lerpColor(a.sun, b.sun, t, out.sun);
  out.fogNear = mix(a.fogNear, b.fogNear);
  out.fogFar = mix(a.fogFar, b.fogFar);
  out.hemi = mix(a.hemi, b.hemi);
  out.sunIntensity = mix(a.sunIntensity, b.sunIntensity);
  out.sunDir.set(mix(a.sunDir[0], b.sunDir[0]), mix(a.sunDir[1], b.sunDir[1]), mix(a.sunDir[2], b.sunDir[2])).normalize();
  out.env = mix(a.env, b.env);
  out.lamps = mix(a.lamps, b.lamps);
  out.stars = mix(a.stars, b.stars);
  out.sunDisc = mix(a.sunDisc, b.sunDisc);
  return out;
}
