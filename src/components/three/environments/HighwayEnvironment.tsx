import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { HILL } from '../core/journeyPath';
import { createResolvedPalette, resolvePalette } from '../core/journeyState';
import {
  Instances,
  createMarkingMaterial,
  createPoolMaterial,
  groundPlane,
  placement,
  pointsGeometry,
  seeded,
  useDisposables,
  useGlowMaterial,
  type Placement,
} from '../core/instancing';
import { Milestone, density, useSurfaceMaterial, useZoneVisibility, type EnvironmentProps } from './shared';

const START = HILL.end - 2;
const END = -1520;
const LENGTH = Math.abs(END - START);
const MID = (START + END) / 2;
const TREE_GREENS = ['#2f4a22', '#3b5a2a', '#4a6b30', '#56702f', '#3f5326'];

function buildHighway(detail: EnvironmentProps['detail']) {
  const random = seeded(30);
  const keep = density(detail);

  const dashes: Placement[] = [];
  for (let z = START - 4; z > END; z -= 12) {
    dashes.push(placement(0, 0.03, z));
    dashes.push(placement(10.4, 0.03, z));
  }

  const posts: Placement[] = [];
  const postSpacing = keep >= 1 ? 4 : 8;
  for (let z = START; z > END; z -= postSpacing) posts.push(placement(-4.6, 0.35, z));

  const lampPoles: Placement[] = [];
  const lampArms: Placement[] = [];
  const lampHeads: Placement[] = [];
  const lampPools: Placement[] = [];
  const glows: Array<[number, number, number]> = [];
  for (let z = START - 10; z > END + 100; z -= 40) {
    lampPoles.push(placement(5.2, 5, z, { scale: [1, 10, 1] }));
    lampArms.push(placement(5.2, 9.9, z, { scale: [5.6, 0.1, 0.14] }));
    for (const x of [2.6, 7.8]) {
      lampHeads.push(placement(x, 9.8, z, { scale: [0.8, 0.16, 0.32] }));
      lampPools.push(placement(x - (x < 5.2 ? 1.2 : -1.2), 0.04, z, { scale: [12, 1, 12] }));
      glows.push([x, 9.7, z]);
    }
  }

  const trunks: Placement[] = [];
  const canopies: Placement[] = [];
  const treeCount = Math.round(190 * keep);
  for (let i = 0; i < treeCount; i += 1) {
    const left = random() < 0.55;
    const x = left ? -9 - random() * 55 : 18 + random() * 55;
    const z = START - 10 - random() * (LENGTH - 80);
    const size = 2.2 + random() * 2.6;
    const height = 2.4 + random() * 2.2;
    trunks.push(placement(x, height / 2, z, { scale: [0.35, height, 0.35] }));
    canopies.push(
      placement(x, height + size * 0.62, z, {
        scale: [size * (0.9 + random() * 0.3), size * (0.75 + random() * 0.2), size * (0.9 + random() * 0.3)],
        rotY: random() * Math.PI,
        color: TREE_GREENS[Math.floor(random() * TREE_GREENS.length)],
      }),
    );
  }

  const shrubs: Placement[] = [];
  for (let z = START - 2; z > END; z -= keep >= 1 ? 3.5 : 7) {
    shrubs.push(placement(5.2 + (random() - 0.5) * 0.8, 0.55, z, { scale: 0.55 + random() * 0.35, color: TREE_GREENS[Math.floor(random() * 3)] }));
  }

  const stones: Placement[] = [];
  for (let z = START - 60; z > END; z -= 120) stones.push(placement(-6.2, 0.4, z));

  // Mountains: a far range with a valley around the road, and nearer low hills.
  const mountains: Placement[] = [];
  for (let i = 0; i < 26; i += 1) {
    let x = -1000 + random() * 2000;
    if (x > -330 && x < 170) x = x < -80 ? x - 300 : x + 300;
    const radius = 140 + random() * 220;
    const height = 110 + random() * 190;
    mountains.push(placement(x, height / 2 - 4, -1420 - random() * 420, { scale: [radius, height, radius * (0.7 + random() * 0.5)], rotY: random() * Math.PI, color: random() < 0.5 ? '#3a3550' : '#47405a' }));
  }
  for (let i = 0; i < 18; i += 1) {
    const side = random() < 0.5 ? -1 : 1;
    const x = side * (90 + random() * 420);
    const radius = 60 + random() * 90;
    const height = 26 + random() * 40;
    mountains.push(placement(x, height / 2 - 2, -980 - random() * 300, { scale: [radius, height, radius], rotY: random() * Math.PI, color: random() < 0.5 ? '#4a4a36' : '#565238' }));
  }

  return { dashes, posts, lampPoles, lampArms, lampHeads, lampPools, glows, trunks, canopies, shrubs, stones, mountains };
}

/**
 * Stage 4 — the open highway at sunrise: a divided four-lane road, crash
 * barrier, median lamps, roadside trees and hills on the horizon.
 */
export function HighwayEnvironment({ state, detail }: EnvironmentProps) {
  const group = useRef<THREE.Group>(null);
  useZoneVisibility(group, state, 0.665, 1.01);

  const asphalt = useSurfaceMaterial('#3c3c3e', [2, 300], 0.95);
  const layout = useMemo(() => buildHighway(detail), [detail]);

  const geometries = useMemo(() => {
    const canopy = new THREE.IcosahedronGeometry(1, 1);
    const mountain = new THREE.ConeGeometry(1, 1, 7, 1);
    return {
      road: groundPlane(8, LENGTH),
      shoulder: groundPlane(2.2, LENGTH),
      median: new THREE.BoxGeometry(2.2, 0.3, LENGTH),
      dash: groundPlane(0.16, 4.5),
      edge: groundPlane(0.14, LENGTH),
      rail: new THREE.BoxGeometry(0.06, 0.32, LENGTH),
      post: new THREE.BoxGeometry(0.1, 0.7, 0.1),
      unit: new THREE.BoxGeometry(1, 1, 1),
      pole: new THREE.CylinderGeometry(0.1, 0.14, 1, 8),
      pool: groundPlane(1, 1),
      trunk: new THREE.CylinderGeometry(0.5, 0.6, 1, 6),
      canopy,
      shrub: new THREE.IcosahedronGeometry(1, 0),
      stone: new THREE.BoxGeometry(0.45, 0.8, 0.2),
      mountain,
    };
  }, []);
  const materials = useMemo(
    () => ({
      shoulder: new THREE.MeshStandardMaterial({ color: '#5a4c3a', roughness: 1 }),
      median: new THREE.MeshStandardMaterial({ color: '#33402a', roughness: 1 }),
      marking: createMarkingMaterial(),
      edgeYellow: createMarkingMaterial('#e8c547'),
      rail: new THREE.MeshStandardMaterial({ color: '#b9bcc0', roughness: 0.35, metalness: 0.8 }),
      post: new THREE.MeshStandardMaterial({ color: '#6b6e72', roughness: 0.6, metalness: 0.5 }),
      pole: new THREE.MeshStandardMaterial({ color: '#4a4c50', roughness: 0.5, metalness: 0.6 }),
      head: new THREE.MeshStandardMaterial({ color: '#2a2a2a', emissive: new THREE.Color('#ffd19a'), emissiveIntensity: 3 }),
      pool: createPoolMaterial('#ffcf8f'),
      trunk: new THREE.MeshStandardMaterial({ color: '#3b2c20', roughness: 1 }),
      canopy: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true }),
      stone: new THREE.MeshStandardMaterial({ color: '#f0ede6', roughness: 0.8 }),
      mountain: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true }),
    }),
    [],
  );
  useDisposables([...Object.values(geometries), ...Object.values(materials)]);
  const glowGeometry = useMemo(() => pointsGeometry(layout.glows), [layout.glows]);
  useDisposables([glowGeometry]);
  const glow = useGlowMaterial('#ffd7a0', 3.4);

  const palette = useMemo(() => createResolvedPalette(), []);
  useFrame(() => {
    resolvePalette(state.sky, palette);
    materials.head.emissiveIntensity = 3 * palette.lamps;
    materials.pool.opacity = 0.4 * palette.lamps;
    glow.opacity = palette.lamps;
  });

  return (
    <group ref={group}>
      <mesh geometry={geometries.road} material={asphalt} position={[0, 0.012, MID]} receiveShadow />
      <mesh geometry={geometries.road} material={asphalt} position={[10.4, 0.012, MID]} receiveShadow />
      <mesh geometry={geometries.shoulder} material={materials.shoulder} position={[-5.1, 0.008, MID]} receiveShadow />
      <mesh geometry={geometries.shoulder} material={materials.shoulder} position={[15.5, 0.008, MID]} />
      <mesh geometry={geometries.median} material={materials.median} position={[5.2, 0.15, MID]} receiveShadow />
      <Instances geometry={geometries.dash} material={materials.marking} items={layout.dashes} />
      <mesh geometry={geometries.edge} material={materials.marking} position={[-3.8, 0.03, MID]} />
      <mesh geometry={geometries.edge} material={materials.edgeYellow} position={[3.85, 0.03, MID]} />
      <mesh geometry={geometries.edge} material={materials.edgeYellow} position={[6.55, 0.03, MID]} />
      <mesh geometry={geometries.edge} material={materials.marking} position={[14.25, 0.03, MID]} />

      <mesh geometry={geometries.rail} material={materials.rail} position={[-4.55, 0.62, MID]} castShadow />
      <Instances geometry={geometries.post} material={materials.post} items={layout.posts} />

      <Instances geometry={geometries.pole} material={materials.pole} items={layout.lampPoles} />
      <Instances geometry={geometries.unit} material={materials.pole} items={layout.lampArms} />
      <Instances geometry={geometries.unit} material={materials.head} items={layout.lampHeads} />
      <Instances geometry={geometries.pool} material={materials.pool} items={layout.lampPools} renderOrder={1} />
      <points geometry={glowGeometry} material={glow} renderOrder={3} />

      <Instances geometry={geometries.trunk} material={materials.trunk} items={layout.trunks} />
      <Instances geometry={geometries.canopy} material={materials.canopy} items={layout.canopies} castShadow={detail === 'high'} />
      <Instances geometry={geometries.shrub} material={materials.canopy} items={layout.shrubs} />
      <Instances geometry={geometries.stone} material={materials.stone} items={layout.stones} />
      <Instances geometry={geometries.mountain} material={materials.mountain} items={layout.mountains} />

      <Milestone day="22" label="STAGE 4" position={[-6.1, 0, START - 6]} />
    </group>
  );
}
