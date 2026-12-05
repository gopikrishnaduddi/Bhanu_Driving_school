import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { groundLabelTexture } from '../core/textures';
import {
  Instances,
  createMarkingMaterial,
  createPoolMaterial,
  groundPlane,
  placement,
  pointsGeometry,
  useDisposables,
  useGlowMaterial,
  type Placement,
} from '../core/instancing';
import { Cones, Milestone, useSurfaceMaterial, useZoneVisibility, type EnvironmentProps } from './shared';

/** Floodlight tower positions around the practice ground (x, z). */
const TOWERS: Array<[number, number]> = [
  [-19.5, -8],
  [19.5, -8],
  [-19.5, -58],
  [19.5, -58],
  [-19.5, -108],
  [19.5, -108],
];

/**
 * Stage 1 — the practice ground: a floodlit concrete pad with painted lanes,
 * a start box and a slalom of traffic cones. The pad continues south into the
 * parking area used in stage 2.
 */
export function TrainingGround({ state }: EnvironmentProps) {
  const group = useRef<THREE.Group>(null);
  useZoneVisibility(group, state, 0, 0.6);

  const pad = useSurfaceMaterial('#5a5751', [7, 26]);
  const geometries = useMemo(
    () => ({
      pad: groundPlane(46, 172),
      line: groundPlane(1, 1),
      pole: new THREE.CylinderGeometry(0.13, 0.22, 1, 8),
      head: new THREE.BoxGeometry(1.9, 0.7, 0.35),
      pool: groundPlane(1, 1),
      label: groundPlane(3.6, 0.9),
    }),
    [],
  );
  const materials = useMemo(
    () => ({
      marking: createMarkingMaterial(),
      pole: new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.6, metalness: 0.5 }),
      head: new THREE.MeshStandardMaterial({ color: '#222', emissive: new THREE.Color('#ffe2a6'), emissiveIntensity: 2.2 }),
      pool: createPoolMaterial('#ffd79a'),
      label: new THREE.MeshBasicMaterial({ map: groundLabelTexture('START'), transparent: true, depthWrite: false }),
    }),
    [],
  );
  useDisposables([...Object.values(geometries), ...Object.values(materials)]);
  const glow = useGlowMaterial('#ffe4b0', 7);
  const glowPoints = useMemo(() => pointsGeometry(TOWERS.map(([x, z]) => [x * 0.97, 11.2, z])), []);
  useDisposables([glowPoints]);

  const lines = useMemo<Placement[]>(() => {
    const items: Placement[] = [];
    const line = (x: number, z: number, width: number, length: number) =>
      items.push(placement(x, 0.02, z, { scale: [width, 1, length] }));
    // Pad edges
    line(-22.6, -66, 0.22, 172);
    line(22.6, -66, 0.22, 172);
    line(0, 19.6, 45.2, 0.22);
    // Start box
    line(-1.75, 6, 0.14, 5.6);
    line(1.75, 6, 0.14, 5.6);
    line(0, 8.8, 3.64, 0.14);
    line(0, 3.2, 3.64, 0.14);
    // Slalom lane
    line(-5.6, -27, 0.14, 58);
    line(5.6, -27, 0.14, 58);
    return items;
  }, []);

  const cones = useMemo<Placement[]>(() => {
    const items: Placement[] = [];
    for (const z of [-14, -23, -32, -41]) items.push(placement(0, 0, z));
    for (let z = -2; z >= -55; z -= 7) {
      items.push(placement(-5.6, 0, z));
      items.push(placement(5.6, 0, z));
    }
    return items;
  }, []);

  const towers = useMemo(
    () => ({
      poles: TOWERS.map(([x, z]) => placement(x, 5.5, z, { scale: [1, 11, 1] })),
      heads: TOWERS.map(([x, z]) => placement(x * 0.97, 11.2, z, { rotY: x < 0 ? Math.PI / 2 : -Math.PI / 2, rotX: -0.35 })),
      pools: TOWERS.map(([x, z]) => placement(x * 0.6, 0.03, z, { scale: [30, 1, 34] })),
    }),
    [],
  );

  useFrame(() => {
    // Floodlights dim as night falls over the city and are off at sunrise.
    const level = Math.max(0, 1 - Math.max(0, state.sky - 0.6) * 1.6);
    materials.pool.opacity = 0.34 * level;
    materials.head.emissiveIntensity = 2.2 * level;
    glow.opacity = level;
  });

  return (
    <group ref={group}>
      <mesh geometry={geometries.pad} material={pad} position={[0, 0, -66]} receiveShadow />
      <Instances geometry={geometries.line} material={materials.marking} items={lines} />
      <mesh geometry={geometries.label} material={materials.label} position={[0, 0.03, 10.4]} rotation-y={Math.PI} />
      <Cones items={cones} />
      <Instances geometry={geometries.pole} material={materials.pole} items={towers.poles} />
      <Instances geometry={geometries.head} material={materials.head} items={towers.heads} />
      <Instances geometry={geometries.pool} material={materials.pool} items={towers.pools} renderOrder={1} />
      <points geometry={glowPoints} material={glow} renderOrder={3} />
      <Milestone day="01" label="STAGE 1" position={[-3.6, 0, 3.4]} />
      <Milestone day="08" label="STAGE 2" position={[-3.2, 0, -61]} />
    </group>
  );
}
