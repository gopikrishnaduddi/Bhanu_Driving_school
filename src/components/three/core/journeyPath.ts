import * as THREE from 'three';

/**
 * The route the learner drives through the 30-day journey, in world units (metres).
 * The car travels towards −Z. Indian roads keep left, so on two-way roads the car
 * uses the lane at x = −1.8 and oncoming traffic uses x = +1.8.
 *
 *  0  slalom through cones on the practice ground          (stage 1)
 *  1  S-bend to the parking bays                           (stage 2)
 *  2  reverse into a bay (driven backwards)                (stage 2)
 *  3  pull out, turning left onto the road                 (stage 2)
 *  4  road to the city                                     (stage 2)
 *  5  city street, stopping at the red light               (stage 3)
 *  6  through the junction                                 (stage 3)
 *  7  up the hill, stopping on the slope (hill start)      (stage 3)
 *  8  over the crest                                       (stage 3)
 *  9  the open highway                                     (stage 4)
 */

export const LANE_X = -1.8;
export const STOP_LINE_Z = -225.6;
export const JUNCTION_Z = -240;
export const BAY = { x: -6.5, z: -112, depth: 5, width: 2.8 };

export const HILL = { start: -296, top: -326, crestEnd: -340, end: -372, height: 3.2 };

function smooth(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

/** Height of the road at z (the hill between the city and the highway). */
export function hillY(z: number): number {
  if (z > HILL.start || z < HILL.end) return 0;
  if (z >= HILL.top) return HILL.height * smooth((HILL.start - z) / (HILL.start - HILL.top));
  if (z >= HILL.crestEnd) return HILL.height;
  return HILL.height * (1 - smooth((HILL.crestEnd - z) / (HILL.crestEnd - HILL.end)));
}

/** Circular arc in the XZ plane, parametrised by angle (uniform speed). */
class ArcCurve3 extends THREE.Curve<THREE.Vector3> {
  private readonly cx: number;
  private readonly cz: number;
  private readonly radius: number;
  private readonly from: number;
  private readonly to: number;

  constructor(cx: number, cz: number, radius: number, from: number, to: number) {
    super();
    this.cx = cx;
    this.cz = cz;
    this.radius = radius;
    this.from = from;
    this.to = to;
  }

  getPoint(t: number, target = new THREE.Vector3()) {
    const angle = this.from + (this.to - this.from) * t;
    return target.set(this.cx + this.radius * Math.cos(angle), 0, this.cz + this.radius * Math.sin(angle));
  }
}

function polyline(points: Array<[number, number, number]>) {
  return new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'centripetal',
  );
}

function hillCurve(fromZ: number, toZ: number) {
  const points: Array<[number, number, number]> = [];
  const steps = Math.ceil(Math.abs(toZ - fromZ) / 2);
  for (let i = 0; i <= steps; i += 1) {
    const z = fromZ + ((toZ - fromZ) * i) / steps;
    points.push([LANE_X, hillY(z), z]);
  }
  return polyline(points);
}

export interface Segment {
  curve: THREE.Curve<THREE.Vector3>;
  /** Driven backwards: the car faces opposite to the direction of travel. */
  reverse: boolean;
}

export const segments: Segment[] = [
  {
    curve: polyline([
      [0, 0, 6],
      [0, 0, -4],
      [-2.4, 0, -14],
      [2.4, 0, -23],
      [-2.4, 0, -32],
      [2.4, 0, -41],
      [0, 0, -50],
      [0.6, 0, -60],
    ]),
    reverse: false,
  },
  {
    curve: polyline([
      [0.6, 0, -60],
      [1.2, 0, -70],
      [3.6, 0, -82],
      [2.2, 0, -95],
      [1, 0, -108],
      [1, 0, -119.5],
    ]),
    reverse: false,
  },
  { curve: new ArcCurve3(BAY.x, -119.5, 7.5, 0, Math.PI / 2), reverse: true },
  { curve: new ArcCurve3(BAY.x, -116.7, 4.7, Math.PI / 2, 0), reverse: false },
  { curve: polyline([[LANE_X, 0, -116.7], [LANE_X, 0, -160]]), reverse: false },
  { curve: polyline([[LANE_X, 0, -160], [LANE_X, 0, -223.5]]), reverse: false },
  { curve: polyline([[LANE_X, 0, -223.5], [LANE_X, 0, -296]]), reverse: false },
  { curve: hillCurve(-296, -314), reverse: false },
  { curve: hillCurve(-314, -372), reverse: false },
  { curve: polyline([[LANE_X, 0, -372], [LANE_X, 0, -720]]), reverse: false },
];

export const SEGMENT_COUNT = segments.length;

const scratch = new THREE.Vector3();

/** Position and facing direction of the car at path parameter s (0 … SEGMENT_COUNT). */
export function poseAt(s: number, position: THREE.Vector3, facing: THREE.Vector3) {
  const clamped = Math.min(SEGMENT_COUNT - 1e-6, Math.max(0, s));
  const index = Math.floor(clamped);
  const t = clamped - index;
  const segment = segments[index];
  segment.curve.getPointAt(t, position);
  segment.curve.getTangentAt(Math.min(0.9999, Math.max(0.0001, t)), scratch).normalize();
  facing.copy(scratch);
  if (segment.reverse) facing.negate();
  return { reverse: segment.reverse };
}
