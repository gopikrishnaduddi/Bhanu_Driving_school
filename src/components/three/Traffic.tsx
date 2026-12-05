import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildVehicle } from './core/buildVehicle';
import { trafficSpec } from './core/vehicleSpecs';
import { BAY, JUNCTION_Z, hillY } from './core/journeyPath';
import { createResolvedPalette, resolvePalette, type JourneyState } from './core/journeyState';
import { pointsGeometry, useDisposables, useGlowMaterial } from './core/instancing';

interface TrafficCar {
  color: string;
  /** World position and heading (yaw: 0 faces +Z, π faces −Z) for a journey state. */
  pose: (state: JourneyState) => { x: number; z: number; yaw: number };
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Limited surrounding traffic: parked cars, oncoming cars (on the right, as we keep left) and a car crossing the junction. */
const CARS: TrafficCar[] = [
  { color: '#7d2424', pose: () => ({ x: BAY.x, z: BAY.z + 8.4, yaw: Math.PI / 2 }) },
  { color: '#2f4a6b', pose: () => ({ x: BAY.x, z: BAY.z + 5.6, yaw: -Math.PI / 2 }) },
  { color: '#d9d6cf', pose: () => ({ x: BAY.x, z: BAY.z - 8.4, yaw: Math.PI / 2 }) },
  { color: '#b7b9bc', pose: (s) => ({ x: 1.8, z: lerp(-330, -150, clamp01((s.progress - 0.5) / 0.26)), yaw: 0 }) },
  { color: '#5a1d1d', pose: (s) => ({ x: 1.8, z: lerp(-305, -140, clamp01((s.progress - 0.6) / 0.22)), yaw: 0 }) },
  { color: '#e3e0d8', pose: (s) => ({ x: lerp(-75, 75, s.cross), z: JUNCTION_Z - 1.8, yaw: Math.PI / 2 }) },
  { color: '#33475a', pose: (s) => ({ x: 1.8, z: lerp(-410, -980, clamp01((s.progress - 0.76) / 0.24)), yaw: Math.PI }) },
  { color: '#cfc9bd', pose: (s) => ({ x: 8.6, z: lerp(-1150, -390, clamp01((s.progress - 0.76) / 0.24)), yaw: 0 }) },
  { color: '#8c8f94', pose: (s) => ({ x: 12.2, z: lerp(-1400, -600, clamp01((s.progress - 0.8) / 0.2)), yaw: 0 }) },
];

interface Part {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  isBody: boolean;
}

/** Turns the procedural low-detail car into a handful of merged geometries (one per material). */
function buildTrafficParts(): { parts: Part[]; headlights: THREE.Vector3[]; dispose: () => void } {
  const vehicle = buildVehicle(trafficSpec, {
    detail: 'low',
    physical: false,
    roofSign: false,
    learnerPlates: false,
    interior: false,
  });
  vehicle.group.updateMatrixWorld(true);
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
  vehicle.group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const geometry = (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()).applyMatrix4(mesh.matrixWorld);
    for (const name of Object.keys(geometry.attributes)) {
      if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
    }
    const list = byMaterial.get(mesh.material) ?? [];
    list.push(geometry);
    byMaterial.set(mesh.material, list);
  });
  const parts: Part[] = [];
  for (const [material, geometries] of byMaterial) {
    const merged = mergeGeometries(geometries, false);
    geometries.forEach((geometry) => geometry.dispose());
    if (!merged) continue;
    const isBody = (material as THREE.MeshStandardMaterial).name?.endsWith('-paint') ?? false;
    const copy = (material as THREE.MeshStandardMaterial).clone();
    if (isBody) copy.color.set('#ffffff');
    parts.push({ geometry: merged, material: copy, isBody });
  }
  const headlights = vehicle.headlightPositions.map((point) => point.clone());
  vehicle.dispose();
  return {
    parts,
    headlights,
    dispose: () => parts.forEach((part) => {
      part.geometry.dispose();
      part.material.dispose();
    }),
  };
}

export function Traffic({ state }: { state: JourneyState }) {
  const { parts, headlights, dispose } = useMemo(() => buildTrafficParts(), []);
  useDisposables([{ dispose }]);
  const meshes = useRef<Array<THREE.InstancedMesh | null>>([]);
  const glowGeometry = useMemo(
    () => pointsGeometry(Array.from({ length: CARS.length * 2 }, () => [0, -100, 0] as [number, number, number])),
    [],
  );
  useDisposables([glowGeometry]);
  const glow = useGlowMaterial('#fff1d2', 1.6);
  const palette = useMemo(() => createResolvedPalette(), []);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const quaternion = useMemo(() => new THREE.Quaternion(), []);
  const position = useMemo(() => new THREE.Vector3(), []);
  const scale = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const lamp = useMemo(() => new THREE.Vector3(), []);

  useLayoutEffect(() => {
    parts.forEach((part, index) => {
      const mesh = meshes.current[index];
      if (!mesh || !part.isBody) return;
      CARS.forEach((car, carIndex) => mesh.setColorAt(carIndex, new THREE.Color(car.color)));
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [parts]);

  useFrame(() => {
    resolvePalette(state.sky, palette);
    const glowPositions = glowGeometry.getAttribute('position') as THREE.BufferAttribute;
    CARS.forEach((car, carIndex) => {
      const pose = car.pose(state);
      position.set(pose.x, hillY(pose.z), pose.z);
      quaternion.setFromAxisAngle(up, pose.yaw);
      matrix.compose(position, quaternion, scale);
      parts.forEach((_, partIndex) => meshes.current[partIndex]?.setMatrixAt(carIndex, matrix));
      headlights.forEach((point, lightIndex) => {
        lamp.copy(point).applyQuaternion(quaternion).add(position);
        glowPositions.setXYZ(carIndex * 2 + lightIndex, lamp.x, lamp.y, lamp.z);
      });
    });
    meshes.current.forEach((mesh) => {
      if (mesh) mesh.instanceMatrix.needsUpdate = true;
    });
    glowPositions.needsUpdate = true;
    glow.opacity = Math.min(1, palette.lamps * 0.9 + 0.1);
    parts.forEach((part) => {
      const material = part.material as THREE.MeshStandardMaterial;
      if (material.emissiveIntensity !== undefined && material.emissive && material.emissive.r > 0.5 && material.emissive.g > 0.5) {
        material.emissiveIntensity = 0.4 + palette.lamps * 3;
      }
    });
  });

  return (
    <>
      {parts.map((part, index) => (
        <instancedMesh
          key={index}
          ref={(mesh) => {
            meshes.current[index] = mesh;
          }}
          args={[part.geometry, part.material, CARS.length]}
          castShadow
          frustumCulled={false}
        />
      ))}
      <points geometry={glowGeometry} material={glow} renderOrder={3} frustumCulled={false} />
    </>
  );
}
