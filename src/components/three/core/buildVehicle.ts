import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { VehicleSpec } from './vehicleSpecs';
import { learnerPlateTexture, roofSignTexture } from './textures';

/**
 * Procedural stylized training car.
 * Built from the car's side profile (extruded with rounded bevels), a tinted glass
 * cabin, a body-coloured roof, lathe-turned tyres and a simple right-hand-drive
 * interior. Static parts are merged per material to keep draw calls low.
 * Car space: +Z forward, +X the car's left side, +Y up, origin at ground level
 * under the middle of the car.
 */

export interface VehicleParts {
  group: THREE.Group;
  /** Spin pivots (rotate around local X to roll): front-left, front-right, rear-left, rear-right. */
  wheels: THREE.Object3D[];
  /** Front steering pivots (rotate around local Y). */
  steering: THREE.Object3D[];
  headlights: THREE.MeshStandardMaterial;
  taillights: THREE.MeshStandardMaterial;
  headlightPositions: THREE.Vector3[];
  taillightPositions: THREE.Vector3[];
  spec: VehicleSpec;
  dispose: () => void;
}

export interface VehicleOptions {
  detail?: 'high' | 'low';
  /** Clear-coat paint (MeshPhysicalMaterial). Off for low-end devices. */
  physical?: boolean;
  roofSign?: boolean;
  learnerPlates?: boolean;
  interior?: boolean;
  bodyColor?: string;
}

type PartKey = 'body' | 'trim' | 'glass' | 'chrome' | 'plate' | 'interior' | 'seat' | 'headlight' | 'taillight';

function extrudeProfile(shape: THREE.Shape, width: number, bevel: number, bevelSegments: number, curveSegments: number) {
  const depth = Math.max(0.02, width - bevel * 2);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments,
    curveSegments,
    steps: 1,
  });
  // Profile x (length) → car +Z, extrusion → car X, centred.
  geometry.rotateY(-Math.PI / 2);
  geometry.translate(depth / 2, 0, 0);
  return geometry;
}

function lowerBodyShape(spec: VehicleSpec, bevel: number) {
  const hl = spec.length / 2 - bevel;
  const gc = spec.groundClearance + bevel;
  const belt = spec.beltline - bevel * 0.5;
  const nose = spec.noseHeight - bevel;
  const frontAxle = spec.length / 2 - spec.frontOverhang;
  const rearAxle = frontAxle - spec.wheelbase;
  const arch = spec.wheelRadius + 0.06 + bevel;
  const archY = spec.wheelRadius + 0.02;
  const ws = spec.windshieldBase;
  const tail = spec.rearGlassBase + 0.06;

  const shape = new THREE.Shape();
  shape.moveTo(-hl + 0.18, gc);
  shape.lineTo(rearAxle - arch, gc);
  shape.lineTo(rearAxle - arch, archY);
  shape.absarc(rearAxle, archY, arch, Math.PI, 0, true);
  shape.lineTo(rearAxle + arch, gc);
  shape.lineTo(frontAxle - arch, gc);
  shape.lineTo(frontAxle - arch, archY);
  shape.absarc(frontAxle, archY, arch, Math.PI, 0, true);
  shape.lineTo(frontAxle + arch, gc);
  shape.lineTo(hl - 0.2, gc);
  shape.quadraticCurveTo(hl, gc, hl, gc + 0.2);
  shape.lineTo(hl, nose - 0.16);
  shape.quadraticCurveTo(hl, nose, hl - 0.17, nose + 0.025);
  shape.quadraticCurveTo((hl + ws) * 0.5, nose + (belt - nose) * 0.88, ws, belt);
  shape.lineTo(tail, belt);
  shape.quadraticCurveTo(-hl, belt, -hl, belt - 0.22);
  shape.lineTo(-hl, gc + 0.22);
  shape.quadraticCurveTo(-hl, gc, -hl + 0.18, gc);
  return shape;
}

function cabinShape(spec: VehicleSpec, bevel: number) {
  const belt = spec.beltline - 0.04;
  const top = spec.roofHeight - 0.06 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(spec.windshieldBase - 0.02, belt);
  shape.lineTo(spec.roofFront + 0.1, top - 0.025);
  shape.quadraticCurveTo(spec.roofFront, top, spec.roofFront - 0.14, top);
  shape.lineTo(spec.roofRear + 0.14, top);
  shape.quadraticCurveTo(spec.roofRear, top, spec.roofRear - 0.04, top - 0.07);
  shape.lineTo(spec.rearGlassBase + 0.03, belt);
  shape.closePath();
  return shape;
}

function roofShape(spec: VehicleSpec) {
  const top = spec.roofHeight;
  const base = spec.roofHeight - 0.1;
  const shape = new THREE.Shape();
  shape.moveTo(spec.roofFront + 0.06, base);
  shape.quadraticCurveTo(spec.roofFront + 0.03, top, spec.roofFront - 0.18, top);
  shape.lineTo(spec.roofRear + 0.16, top);
  shape.quadraticCurveTo(spec.roofRear - 0.03, top - 0.004, spec.roofRear - 0.06, base);
  shape.closePath();
  return shape;
}

function box(width: number, height: number, depth: number, radius = 0.02, segments = 2) {
  return new RoundedBoxGeometry(width, height, depth, segments, Math.min(radius, width / 2, height / 2, depth / 2));
}

function place(geometry: THREE.BufferGeometry, x: number, y: number, z: number, rotation?: THREE.Euler) {
  const matrix = new THREE.Matrix4();
  matrix.compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(rotation ?? new THREE.Euler()),
    new THREE.Vector3(1, 1, 1),
  );
  geometry.applyMatrix4(matrix);
  return geometry;
}

function merge(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  if (!geometries.length) return null;
  const prepared = geometries.map((geometry) => {
    const plain = geometry.index ? geometry.toNonIndexed() : geometry;
    for (const name of Object.keys(plain.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') plain.deleteAttribute(name);
    }
    if (plain !== geometry) geometry.dispose();
    return plain;
  });
  const merged = mergeGeometries(prepared, false);
  prepared.forEach((geometry) => geometry.dispose());
  return merged;
}

function createMaterials(spec: VehicleSpec, options: Required<Pick<VehicleOptions, 'physical'>> & { bodyColor: string }) {
  const color = new THREE.Color(options.bodyColor);
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  const metalness = hsl.l > 0.85 ? 0.12 : 0.55;
  const body = options.physical
    ? new THREE.MeshPhysicalMaterial({
        color,
        metalness,
        roughness: 0.34,
        clearcoat: 1,
        clearcoatRoughness: 0.07,
      })
    : new THREE.MeshStandardMaterial({ color, metalness: metalness * 0.8, roughness: 0.3 });
  body.name = `${spec.id}-paint`;

  return {
    body,
    trim: new THREE.MeshStandardMaterial({ color: '#121212', roughness: 0.6, metalness: 0.15 }),
    glass: new THREE.MeshStandardMaterial({
      color: '#07090c',
      roughness: 0.04,
      metalness: 0.6,
      transparent: true,
      opacity: 0.86,
      envMapIntensity: 1.6,
    }),
    chrome: new THREE.MeshStandardMaterial({ color: '#d0cfcb', roughness: 0.16, metalness: 1 }),
    plate: new THREE.MeshStandardMaterial({ color: '#e9e6de', roughness: 0.5 }),
    interior: new THREE.MeshStandardMaterial({ color: '#1d1b19', roughness: 0.85 }),
    seat: new THREE.MeshStandardMaterial({ color: '#7d705c', roughness: 0.9 }),
    headlight: new THREE.MeshStandardMaterial({
      color: '#e6e2d8',
      emissive: new THREE.Color('#fff2d2'),
      emissiveIntensity: 0,
      roughness: 0.08,
      metalness: 0.3,
    }),
    taillight: new THREE.MeshStandardMaterial({
      color: '#4a0808',
      emissive: new THREE.Color('#ff2414'),
      emissiveIntensity: 0.35,
      roughness: 0.2,
    }),
    tyre: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.92, side: THREE.DoubleSide }),
    rim: new THREE.MeshStandardMaterial({ color: '#bdbcb8', roughness: 0.25, metalness: 0.95 }),
    rimDark: new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.5, metalness: 0.6 }),
  };
}

function buildWheel(spec: VehicleSpec, detail: 'high' | 'low', materials: ReturnType<typeof createMaterials>) {
  const r = spec.wheelRadius;
  const w = spec.tyreWidth;
  const segments = detail === 'high' ? 30 : 14;
  const visual = new THREE.Group();

  const profile = [
    new THREE.Vector2(r * 0.66, -w / 2),
    new THREE.Vector2(r * 0.9, -w / 2),
    new THREE.Vector2(r * 0.985, -w / 2 + w * 0.14),
    new THREE.Vector2(r, -w * 0.22),
    new THREE.Vector2(r, w * 0.22),
    new THREE.Vector2(r * 0.985, w / 2 - w * 0.14),
    new THREE.Vector2(r * 0.9, w / 2),
    new THREE.Vector2(r * 0.66, w / 2),
  ];
  const tyreGeometry = new THREE.LatheGeometry(profile, segments);
  tyreGeometry.rotateZ(Math.PI / 2);
  visual.add(new THREE.Mesh(tyreGeometry, materials.tyre));

  // Wheel face (outer side is +X; right-hand wheels are turned around).
  const recess = new THREE.CylinderGeometry(r * 0.66, r * 0.66, w * 0.7, segments);
  recess.rotateZ(Math.PI / 2);
  visual.add(new THREE.Mesh(recess, materials.rimDark));

  if (detail === 'high') {
    const faceParts: THREE.BufferGeometry[] = [];
    const lip = new THREE.TorusGeometry(r * 0.63, r * 0.035, 8, segments);
    lip.rotateY(Math.PI / 2);
    faceParts.push(place(lip, w * 0.36, 0, 0));
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2;
      const spoke = box(0.02, r * 0.5, r * 0.15, 0.008, 1);
      place(spoke, w * 0.37, Math.cos(angle) * r * 0.32, Math.sin(angle) * r * 0.32, new THREE.Euler(-angle, 0, 0));
      faceParts.push(spoke);
    }
    const cap = new THREE.CylinderGeometry(r * 0.15, r * 0.17, 0.03, 16);
    cap.rotateZ(Math.PI / 2);
    faceParts.push(place(cap, w * 0.38, 0, 0));
    const face = merge(faceParts);
    if (face) visual.add(new THREE.Mesh(face, materials.rim));
  } else {
    const disc = new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.02, segments);
    disc.rotateZ(Math.PI / 2);
    disc.translate(w * 0.36, 0, 0);
    visual.add(new THREE.Mesh(disc, materials.rim));
  }
  return visual;
}

export function buildVehicle(spec: VehicleSpec, options: VehicleOptions = {}): VehicleParts {
  const detail = options.detail ?? 'high';
  const high = detail === 'high';
  const materials = createMaterials(spec, {
    physical: options.physical ?? high,
    bodyColor: options.bodyColor ?? spec.bodyColor,
  });
  const parts: Record<PartKey, THREE.BufferGeometry[]> = {
    body: [],
    trim: [],
    glass: [],
    chrome: [],
    plate: [],
    interior: [],
    seat: [],
    headlight: [],
    taillight: [],
  };

  const W = spec.width;
  const hl = spec.length / 2;
  const gc = spec.groundClearance;
  const belt = spec.beltline;
  const nose = spec.noseHeight;
  const frontAxle = hl - spec.frontOverhang;
  const rearAxle = frontAxle - spec.wheelbase;
  const bevel = high ? 0.06 : 0.05;
  const bevelSegments = high ? 4 : 2;
  const curveSegments = high ? 14 : 6;

  // Body shell, cabin glass and roof
  parts.body.push(extrudeProfile(lowerBodyShape(spec, bevel), W, bevel, bevelSegments, curveSegments));
  const cabinWidth = W - 0.2;
  parts.glass.push(extrudeProfile(cabinShape(spec, 0.04), cabinWidth, 0.04, bevelSegments, curveSegments));
  parts.body.push(extrudeProfile(roofShape(spec), cabinWidth + 0.05, 0.025, 2, curveSegments));

  // Bumpers, skirts and grille
  parts.trim.push(place(box(W - 0.05, 0.2, 0.16, 0.06), 0, gc + 0.14, hl - 0.04));
  parts.trim.push(place(box(W - 0.05, 0.2, 0.16, 0.06), 0, gc + 0.14, -hl + 0.04));
  const skirtLength = frontAxle - rearAxle - (spec.wheelRadius + 0.12) * 2;
  for (const side of [1, -1]) {
    parts.trim.push(place(box(0.05, 0.09, skirtLength, 0.02), side * (W / 2 - 0.015), gc + 0.07, (frontAxle + rearAxle) / 2));
  }
  parts.trim.push(place(box(W * 0.44, 0.13, 0.05, 0.03), 0, nose - 0.24, hl - 0.005));
  parts.chrome.push(place(box(W * 0.44, 0.018, 0.02, 0.006), 0, nose - 0.165, hl + 0.012));

  // Lights
  const headlightPositions: THREE.Vector3[] = [];
  const taillightPositions: THREE.Vector3[] = [];
  for (const side of [1, -1]) {
    const hx = side * (W / 2 - 0.26);
    const hy = nose - 0.11;
    parts.headlight.push(place(box(0.34, 0.15, 0.09, 0.04), hx, hy, hl - 0.05, new THREE.Euler(0, side * 0.16, 0)));
    headlightPositions.push(new THREE.Vector3(hx, hy, hl + 0.02));
    const tx = side * (W / 2 - 0.1);
    const ty = belt - 0.24;
    parts.taillight.push(place(box(0.13, 0.28, 0.07, 0.03), tx, ty, -hl + 0.02));
    taillightPositions.push(new THREE.Vector3(tx, ty, -hl - 0.02));
  }

  // Mirrors, door seams and handles
  for (const side of [1, -1]) {
    parts.body.push(place(box(0.08, 0.11, 0.17, 0.035), side * (W / 2 + 0.05), belt + 0.08, spec.windshieldBase - 0.1));
    parts.trim.push(place(box(0.06, 0.03, 0.05, 0.01), side * (W / 2 + 0.005), belt + 0.06, spec.windshieldBase - 0.08));
    if (high) {
      const bPillar = (spec.roofFront + spec.roofRear) / 2 + 0.05;
      for (const z of [spec.windshieldBase - 0.06, bPillar, rearAxle + spec.wheelRadius + 0.14]) {
        parts.trim.push(place(new THREE.BoxGeometry(0.006, belt - gc - 0.22, 0.008), side * (W / 2 + 0.002), (belt + gc) / 2 + 0.04, z));
      }
      for (const z of [bPillar - 0.22, rearAxle + spec.wheelRadius + 0.38]) {
        parts.chrome.push(place(box(0.02, 0.03, 0.13, 0.01), side * (W / 2 + 0.006), belt - 0.11, z));
      }
    }
  }

  // Number plates (left blank)
  parts.plate.push(place(box(0.44, 0.12, 0.02, 0.01), 0, gc + 0.2, hl + 0.045));
  parts.plate.push(place(box(0.44, 0.12, 0.02, 0.01), 0, belt - 0.34, -hl - 0.03));

  // Right-hand-drive interior, visible through the tinted glass
  if (options.interior ?? high) {
    const driverX = -(W / 2 - 0.43);
    parts.interior.push(place(box(W - 0.32, 0.16, 0.34, 0.04), 0, belt + 0.02, spec.windshieldBase - 0.22));
    const wheelRing = new THREE.TorusGeometry(0.17, 0.022, 8, 22);
    parts.interior.push(place(wheelRing, driverX, belt + 0.13, spec.windshieldBase - 0.42, new THREE.Euler(-0.42, 0, 0)));
    const column = new THREE.CylinderGeometry(0.025, 0.03, 0.26, 8);
    parts.interior.push(place(column, driverX, belt + 0.07, spec.windshieldBase - 0.33, new THREE.Euler(1.15, 0, 0)));
    const frontSeatZ = spec.windshieldBase - 1.0;
    for (const x of [driverX, -driverX]) {
      parts.seat.push(place(box(0.46, 0.12, 0.48, 0.04), x, belt - 0.24, frontSeatZ));
      parts.seat.push(place(box(0.44, 0.56, 0.11, 0.05), x, belt + 0.06, frontSeatZ - 0.27, new THREE.Euler(-0.18, 0, 0)));
    }
    const rearSeatZ = spec.roofRear + 0.42;
    parts.seat.push(place(box(W - 0.36, 0.12, 0.44, 0.04), 0, belt - 0.24, rearSeatZ));
    parts.seat.push(place(box(W - 0.36, 0.5, 0.11, 0.05), 0, belt + 0.03, rearSeatZ - 0.25, new THREE.Euler(-0.16, 0, 0)));
  }

  const group = new THREE.Group();
  group.name = `vehicle-${spec.id}`;
  const materialFor: Record<PartKey, THREE.Material> = {
    body: materials.body,
    trim: materials.trim,
    glass: materials.glass,
    chrome: materials.chrome,
    plate: materials.plate,
    interior: materials.interior,
    seat: materials.seat,
    headlight: materials.headlight,
    taillight: materials.taillight,
  };
  (Object.keys(parts) as PartKey[]).forEach((key) => {
    const geometry = merge(parts[key]);
    if (!geometry) return;
    const mesh = new THREE.Mesh(geometry, materialFor[key]);
    mesh.name = key;
    mesh.castShadow = key === 'body' || key === 'trim';
    mesh.receiveShadow = key === 'body';
    if (key === 'glass') mesh.renderOrder = 2;
    group.add(mesh);
  });

  // Learner plates and the driving-school roof sign
  const extraMaterials: THREE.Material[] = [];
  if (options.learnerPlates ?? true) {
    const lMaterial = new THREE.MeshStandardMaterial({ map: learnerPlateTexture(), roughness: 0.6 });
    extraMaterials.push(lMaterial);
    const lGeometry = new THREE.PlaneGeometry(0.17, 0.17);
    const front = new THREE.Mesh(lGeometry, lMaterial);
    front.position.set(W / 2 - 0.34, gc + 0.21, hl + 0.042);
    const rear = new THREE.Mesh(lGeometry, lMaterial);
    rear.position.set(W / 2 - 0.36, belt - 0.12, -hl - 0.012);
    rear.rotation.y = Math.PI;
    group.add(front, rear);
  }
  if (options.roofSign ?? true) {
    const signMaterial = new THREE.MeshStandardMaterial({
      map: roofSignTexture(),
      roughness: 0.5,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: roofSignTexture(),
      emissiveIntensity: 0.25,
    });
    const signSide = new THREE.MeshStandardMaterial({ color: '#0e0e0e', roughness: 0.5 });
    extraMaterials.push(signMaterial, signSide);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.245, 0.11), [
      signSide,
      signSide,
      signSide,
      signSide,
      signMaterial,
      signMaterial,
    ]);
    const roofMid = (spec.roofFront + spec.roofRear) / 2;
    sign.position.set(0, spec.roofHeight + 0.2, roofMid);
    sign.castShadow = true;
    const legs = new THREE.Mesh(
      merge([
        place(new THREE.BoxGeometry(0.05, 0.08, 0.05), -0.32, spec.roofHeight + 0.04, roofMid),
        place(new THREE.BoxGeometry(0.05, 0.08, 0.05), 0.32, spec.roofHeight + 0.04, roofMid),
      ]) ?? new THREE.BufferGeometry(),
      materials.trim,
    );
    group.add(sign, legs);
  }

  // Wheels: steer pivot (front) → spin pivot → visual (mirrored for the right side)
  const wheels: THREE.Object3D[] = [];
  const steering: THREE.Object3D[] = [];
  const positions: Array<[number, number, boolean]> = [
    [1, frontAxle, true],
    [-1, frontAxle, true],
    [1, rearAxle, false],
    [-1, rearAxle, false],
  ];
  for (const [side, z, front] of positions) {
    const spin = new THREE.Group();
    const visual = buildWheel(spec, detail, materials);
    if (side < 0) visual.rotation.y = Math.PI;
    visual.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) child.castShadow = true;
    });
    spin.add(visual);
    const mount = new THREE.Group();
    mount.position.set(side * (spec.track / 2), spec.wheelRadius, z);
    mount.add(spin);
    group.add(mount);
    wheels.push(spin);
    if (front) steering.push(mount);
  }

  const dispose = () => {
    group.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) mesh.geometry.dispose();
    });
    [...Object.values(materials), ...extraMaterials].forEach((material) => material.dispose());
  };

  return {
    group,
    wheels,
    steering,
    headlights: materials.headlight,
    taillights: materials.taillight,
    headlightPositions,
    taillightPositions,
    spec,
    dispose,
  };
}
