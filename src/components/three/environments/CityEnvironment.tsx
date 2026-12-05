import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { HILL, JUNCTION_Z, STOP_LINE_Z, hillY } from '../core/journeyPath';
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

const CITY_START = -150;
const CITY_END = -298;
const GAP: [number, number] = [JUNCTION_Z - 9, JUNCTION_Z + 9];
const PASTELS = ['#d8c6a6', '#c9b7a4', '#b9c4ae', '#d4b2a1', '#cfcec5', '#b7c1cb', '#dfd1b5', '#c8a98c'];
const SHOP_LIGHTS = ['#ffd08a', '#ffe7c0', '#a8e6da', '#ffcf6b', '#f7b9a0'];

/** Facade material with procedural windows, lit at night (one shader for every building size). */
function createBuildingMaterial() {
  const uniforms = { uWindows: { value: 1 } };
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindows = uniforms.uWindows;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSbWorld;\nvarying vec3 vSbNormal;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 sbWorld = vec4(transformed, 1.0);
        vec3 sbNormal = objectNormal;
        #ifdef USE_INSTANCING
          sbWorld = instanceMatrix * sbWorld;
          sbNormal = mat3(instanceMatrix) * sbNormal;
        #endif
        vSbWorld = (modelMatrix * sbWorld).xyz;
        vSbNormal = normalize(mat3(modelMatrix) * sbNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vSbWorld;
        varying vec3 vSbNormal;
        uniform float uWindows;
        float sbHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          float wall = step(abs(vSbNormal.y), 0.5);
          float along = abs(vSbNormal.x) > 0.5 ? vSbWorld.z : vSbWorld.x;
          vec2 cell = vec2(along / 2.6, (vSbWorld.y - 0.4) / 3.1);
          vec2 id = floor(cell);
          vec2 f = fract(cell);
          float pane = step(0.2, f.x) * step(f.x, 0.8) * step(0.26, f.y) * step(f.y, 0.78);
          float upper = step(1.0, cell.y);
          // Quantise everything that feeds the hash so it is constant across each window
          // (interpolated normals and large inputs make sin() noisy on some GPUs).
          vec2 face = floor(vSbNormal.xz + 0.5);
          vec2 block = floor(vSbWorld.xz / 30.0);
          float seed = sbHash(mod(id + face * 13.0 + block * 3.7, 289.0));
          float lit = step(0.45, seed);
          vec3 tint = mix(vec3(1.0, 0.7, 0.36), vec3(0.72, 0.84, 1.0), step(0.86, seed));
          float mask = pane * upper * wall;
          totalEmissiveRadiance += tint * mask * lit * uWindows * 1.5;
          diffuseColor.rgb *= mix(1.0, 0.32, mask);
        }`,
      );
  };
  material.customProgramCacheKey = () => 'sri-bhanu-building';
  return { material, uniforms };
}

function buildCityLayout(detail: EnvironmentProps['detail']) {
  const random = seeded(2010);
  const keep = density(detail);
  const buildings: Placement[] = [];
  const tanks: Placement[] = [];
  const shops: Placement[] = [];
  const shopsColors: string[] = [];

  for (const side of [-1, 1]) {
    for (const row of [0, 1]) {
      if (row === 1 && keep < 0.6) continue;
      let z = CITY_START - 6 - row * 4;
      while (z > CITY_END) {
        const width = row === 0 ? 7 + random() * 7 : 10 + random() * 10;
        const center = z - width / 2;
        if (center + width / 2 > GAP[0] && center - width / 2 < GAP[1]) {
          z = GAP[0] - 0.5;
          continue;
        }
        const depth = row === 0 ? 9 + random() * 6 : 12 + random() * 10;
        const height = row === 0 ? 7 + random() * 18 : 18 + random() * 26;
        const inner = row === 0 ? 8.6 : 8.6 + 17 + random() * 4;
        const x = side * (inner + depth / 2);
        const color = PASTELS[Math.floor(random() * PASTELS.length)];
        buildings.push(placement(x, 0, center, { scale: [depth, height, width - 0.5], color }));
        if (random() < 0.6) {
          tanks.push(placement(x + (random() - 0.5) * depth * 0.5, height + 0.55, center + (random() - 0.5) * width * 0.5));
        }
        if (row === 0 && random() < 0.85) {
          const shopColor = SHOP_LIGHTS[Math.floor(random() * SHOP_LIGHTS.length)];
          shops.push(
            placement(side * (inner - 0.03), 1.5, center, {
              rotY: side < 0 ? Math.PI / 2 : -Math.PI / 2,
              scale: [width * 0.78, 2.3, 1],
              color: shopColor,
            }),
          );
          shopsColors.push(shopColor);
        }
        z -= width + 0.4 + random() * 1.6;
      }
    }
  }
  return { buildings, tanks, shops };
}

/** Kerb stones painted black and white, as on Indian city roads. */
function kerbs(): Placement[] {
  const items: Placement[] = [];
  for (const side of [-1, 1]) {
    let index = 0;
    for (let z = CITY_START - 2; z > CITY_END; z -= 1) {
      index += 1;
      if (z < GAP[1] && z > GAP[0]) continue;
      items.push(placement(side * 4.28, 0.09, z, { color: index % 2 ? '#e9e5dc' : '#151515' }));
    }
  }
  return items;
}

function centreDashes(): Placement[] {
  const items: Placement[] = [];
  for (let z = CITY_START - 3; z > HILL.start; z -= 6) {
    if (z < GAP[1] + 9 && z > GAP[0]) continue;
    items.push(placement(0, 0.03, z));
  }
  for (let x = -76; x <= 76; x += 6) {
    if (Math.abs(x) < 6) continue;
    items.push(placement(x, 0.03, JUNCTION_Z, { rotY: Math.PI / 2 }));
  }
  // Up and over the hill
  for (let z = HILL.start - 2; z > HILL.end - 4; z -= 6) {
    const rise = (hillY(z - 1) - hillY(z + 1)) / 2;
    items.push(placement(0, hillY(z) + 0.05, z, { rotX: Math.atan(rise) }));
  }
  return items;
}

function crossingStripes(): Placement[] {
  const items: Placement[] = [];
  for (const z of [STOP_LINE_Z - 2.9, JUNCTION_Z - 11.6]) {
    for (let i = 0; i < 9; i += 1) items.push(placement(-3.6 + i * 0.9, 0.03, z, { scale: [0.45, 1, 4] }));
  }
  // Stop line across our lane, and edge lines
  items.push(placement(-1.98, 0.03, STOP_LINE_Z, { scale: [3.9, 1, 0.4] }));
  for (const x of [-3.95, 3.95]) {
    items.push(placement(x, 0.03, (CITY_START + GAP[1]) / 2, { scale: [0.14, 1, Math.abs(GAP[1] - CITY_START)] }));
    items.push(placement(x, 0.03, (GAP[0] + HILL.start) / 2, { scale: [0.14, 1, Math.abs(HILL.start - GAP[0])] }));
  }
  return items;
}

/** Road surface over the hill plus grassy embankments, built from the same height profile the car follows. */
function createHillGeometry() {
  const road = new THREE.BufferGeometry();
  const bank = new THREE.BufferGeometry();
  const roadPositions: number[] = [];
  const roadUvs: number[] = [];
  const bankPositions: number[] = [];
  const roadIndex: number[] = [];
  const bankIndex: number[] = [];
  const columns = [-70, -18, -4.2, 4.2, 18, 70];
  const heights = (y: number) => [0, y * 0.6, y - 0.05, y - 0.05, y * 0.6, 0];
  const from = HILL.start + 4;
  const to = HILL.end - 4;
  let row = 0;
  for (let z = from; z >= to; z -= 1, row += 1) {
    const y = hillY(z);
    roadPositions.push(-4.2, y + 0.02, z, 4.2, y + 0.02, z);
    roadUvs.push(0, -z / 4, 1, -z / 4);
    heights(y).forEach((height, index) => bankPositions.push(columns[index], height, z));
    if (row > 0) {
      const a = (row - 1) * 2;
      roadIndex.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      const b = (row - 1) * columns.length;
      const c = row * columns.length;
      for (let col = 0; col < columns.length - 1; col += 1) {
        bankIndex.push(b + col, b + col + 1, c + col, b + col + 1, c + col + 1, c + col);
      }
    }
  }
  road.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  road.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
  road.setIndex(roadIndex);
  road.computeVertexNormals();
  bank.setAttribute('position', new THREE.Float32BufferAttribute(bankPositions, 3));
  bank.setIndex(bankIndex);
  bank.computeVertexNormals();
  return { road, bank };
}

/**
 * Stage 3 — the city at night: a two-lane street (we keep left), a junction with
 * a zebra crossing and working signals, street lamps, shops and lit windows,
 * then a hill for the hill-start before the highway.
 */
export function CityEnvironment({ state, detail }: EnvironmentProps) {
  const group = useRef<THREE.Group>(null);
  useZoneVisibility(group, state, 0.4, 0.9);

  const asphalt = useSurfaceMaterial('#3a3a3c', [2, 40], 0.95);
  const crossAsphalt = useSurfaceMaterial('#3a3a3c', [40, 3], 0.95);
  const hillAsphalt = useSurfaceMaterial('#3a3a3c', [2, 1], 0.95);
  const pavement = useSurfaceMaterial('#77736a', [2, 30], 0.95);

  const layout = useMemo(() => buildCityLayout(detail), [detail]);
  const building = useMemo(() => createBuildingMaterial(), []);
  const hill = useMemo(() => createHillGeometry(), []);

  const geometries = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    return {
      box,
      unit: new THREE.BoxGeometry(1, 1, 1),
      kerb: new THREE.BoxGeometry(0.2, 0.2, 1),
      tank: new THREE.CylinderGeometry(0.55, 0.55, 1.1, 10),
      dash: groundPlane(0.16, 3),
      line: groundPlane(1, 1),
      shop: new THREE.PlaneGeometry(1, 1),
      road: groundPlane(8.4, Math.abs(HILL.start - CITY_START) + 4),
      cross: groundPlane(160, 12),
      pool: groundPlane(1, 1),
      pole: new THREE.CylinderGeometry(0.08, 0.11, 1, 8),
      lens: new THREE.CircleGeometry(0.13, 16),
      housing: new THREE.BoxGeometry(0.42, 1.15, 0.3),
      post: new THREE.BoxGeometry(0.1, 0.9, 0.1),
    };
  }, []);

  const materials = useMemo(
    () => ({
      kerb: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }),
      tank: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.7 }),
      marking: createMarkingMaterial(),
      shop: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, opacity: 0.85 }),
      pole: new THREE.MeshStandardMaterial({ color: '#3a3b3d', roughness: 0.5, metalness: 0.6 }),
      lampHead: new THREE.MeshStandardMaterial({ color: '#2a2a2a', emissive: new THREE.Color('#ffb35c'), emissiveIntensity: 3 }),
      pool: createPoolMaterial('#ffb766'),
      housing: new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.6 }),
      red: new THREE.MeshBasicMaterial({ color: '#ff2b1f', toneMapped: false }),
      amber: new THREE.MeshBasicMaterial({ color: '#ffb020', toneMapped: false }),
      green: new THREE.MeshBasicMaterial({ color: '#2cff8a', toneMapped: false }),
      bank: new THREE.MeshStandardMaterial({ color: '#3b3a26', roughness: 1 }),
      post: new THREE.MeshStandardMaterial({ color: '#eeeeee', emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.15 }),
    }),
    [],
  );
  useDisposables([
    ...Object.values(geometries),
    ...Object.values(materials),
    building.material,
    hill.road,
    hill.bank,
  ]);

  const items = useMemo(() => {
    const lampZ: number[] = [];
    for (let z = CITY_START - 8; z > CITY_END; z -= 18) {
      if (z < GAP[1] + 1 && z > GAP[0] - 1) continue;
      lampZ.push(z);
    }
    const poles: Placement[] = [];
    const arms: Placement[] = [];
    const heads: Placement[] = [];
    const pools: Placement[] = [];
    const glows: Array<[number, number, number]> = [];
    for (const side of [-1, 1]) {
      for (const z of lampZ) {
        poles.push(placement(side * 7.7, 3.75, z, { scale: [1, 7.5, 1] }));
        arms.push(placement(side * 6.45, 7.45, z, { scale: [2.6, 0.1, 0.12] }));
        heads.push(placement(side * 5.2, 7.35, z, { scale: [0.7, 0.16, 0.3] }));
        pools.push(placement(side * 3.6, 0.04, z, { scale: [11, 1, 11] }));
        glows.push([side * 5.2, 7.25, z]);
      }
    }
    const posts: Placement[] = [];
    for (let z = HILL.start - 2; z > HILL.end - 2; z -= 5) {
      for (const side of [-1, 1]) posts.push(placement(side * 4.55, hillY(z) + 0.45, z));
    }
    return { poles, arms, heads, pools, glows, posts };
  }, []);

  const lampGlowGeometry = useMemo(() => pointsGeometry(items.glows), [items.glows]);
  const signalGlows = useMemo(() => {
    const at = (y: number): Array<[number, number, number]> => [
      [-5.0, y, STOP_LINE_Z - 4.82],
      [5.0, y, JUNCTION_Z - 9.22],
    ];
    return { red: pointsGeometry(at(4.36)), amber: pointsGeometry(at(4.0)), green: pointsGeometry(at(3.64)) };
  }, []);
  useDisposables([lampGlowGeometry, signalGlows.red, signalGlows.amber, signalGlows.green]);
  const lampGlow = useGlowMaterial('#ffbf72', 3.2);
  const redGlow = useGlowMaterial('#ff3a24', 2.4);
  const amberGlow = useGlowMaterial('#ffb020', 2.4);
  const greenGlow = useGlowMaterial('#33ff96', 2.4);

  const kerbItems = useMemo(() => kerbs(), []);
  const dashItems = useMemo(() => centreDashes(), []);
  const stripeItems = useMemo(() => crossingStripes(), []);
  const signalPoles = useMemo(
    () => [placement(-5.0, 2.3, STOP_LINE_Z - 5.0, { scale: [1, 4.6, 1] }), placement(5.0, 2.3, JUNCTION_Z - 9.4, { scale: [1, 4.6, 1] })],
    [],
  );

  // Draw each signal's three lenses with its own material so they can switch independently.
  const signalGroups = useMemo(() => [new THREE.Vector3(-5.0, 0, STOP_LINE_Z - 5.0), new THREE.Vector3(5.0, 0, JUNCTION_Z - 9.4)], []);

  const palette = useMemo(() => createResolvedPalette(), []);
  useFrame(() => {
    resolvePalette(state.sky, palette);
    const lamps = palette.lamps;
    building.uniforms.uWindows.value = 0.25 + lamps * 0.75;
    materials.shop.opacity = 0.2 + lamps * 0.7;
    materials.lampHead.emissiveIntensity = 3 * lamps;
    materials.pool.opacity = 0.42 * lamps;
    lampGlow.opacity = lamps;

    const red = 1 - THREE.MathUtils.smoothstep(state.signal, 0.25, 0.4);
    const amber = Math.max(0, 1 - Math.abs(state.signal - 0.5) * 4);
    const green = THREE.MathUtils.smoothstep(state.signal, 0.6, 0.8);
    materials.red.color.setRGB(1 * (0.12 + 0.88 * red), 0.17 * (0.12 + 0.88 * red), 0.12 * (0.12 + 0.88 * red));
    materials.amber.color.setRGB(1 * (0.1 + 0.9 * amber), 0.69 * (0.1 + 0.9 * amber), 0.12 * (0.1 + 0.9 * amber));
    materials.green.color.setRGB(0.17 * (0.1 + 0.9 * green), 1 * (0.1 + 0.9 * green), 0.54 * (0.1 + 0.9 * green));
    redGlow.opacity = red;
    amberGlow.opacity = amber;
    greenGlow.opacity = green;
  });

  return (
    <group ref={group}>
      {/* Streets */}
      <mesh geometry={geometries.road} material={asphalt} position={[0, 0.012, (CITY_START + HILL.start) / 2]} receiveShadow />
      <mesh geometry={geometries.cross} material={crossAsphalt} position={[0, 0.014, JUNCTION_Z]} receiveShadow />
      <Instances geometry={geometries.dash} material={materials.marking} items={dashItems} />
      <Instances geometry={geometries.line} material={materials.marking} items={stripeItems} />

      {/* Pavements and kerbs */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            geometry={geometries.unit}
            material={pavement}
            position={[side * 6.4, 0.08, (CITY_START - 2 + GAP[1]) / 2]}
            scale={[4.2, 0.16, Math.abs(GAP[1] - CITY_START + 2)]}
            receiveShadow
          />
          <mesh
            geometry={geometries.unit}
            material={pavement}
            position={[side * 6.4, 0.08, (GAP[0] + CITY_END) / 2]}
            scale={[4.2, 0.16, Math.abs(CITY_END - GAP[0])]}
            receiveShadow
          />
        </group>
      ))}
      <Instances geometry={geometries.kerb} material={materials.kerb} items={kerbItems} />

      {/* Buildings, rooftop water tanks and shopfronts */}
      <Instances geometry={geometries.box} material={building.material} items={layout.buildings} receiveShadow />
      <Instances geometry={geometries.tank} material={materials.tank} items={layout.tanks} />
      <Instances geometry={geometries.shop} material={materials.shop} items={layout.shops} />

      {/* Street lamps */}
      <Instances geometry={geometries.pole} material={materials.pole} items={items.poles} />
      <Instances geometry={geometries.unit} material={materials.pole} items={items.arms} />
      <Instances geometry={geometries.unit} material={materials.lampHead} items={items.heads} />
      <Instances geometry={geometries.pool} material={materials.pool} items={items.pools} renderOrder={1} />
      <points geometry={lampGlowGeometry} material={lampGlow} renderOrder={3} />

      {/* Traffic signals (we stop at the first one) */}
      <Instances geometry={geometries.pole} material={materials.pole} items={signalPoles} />
      {signalGroups.map((position, index) => (
        <group key={index} position={position}>
          <mesh geometry={geometries.housing} material={materials.housing} position={[0, 4, 0]} />
          <mesh geometry={geometries.lens} material={materials.red} position={[0, 4.36, 0.155]} />
          <mesh geometry={geometries.lens} material={materials.amber} position={[0, 4.0, 0.155]} />
          <mesh geometry={geometries.lens} material={materials.green} position={[0, 3.64, 0.155]} />
        </group>
      ))}
      <points geometry={signalGlows.red} material={redGlow} renderOrder={3} />
      <points geometry={signalGlows.amber} material={amberGlow} renderOrder={3} />
      <points geometry={signalGlows.green} material={greenGlow} renderOrder={3} />

      {/* Hill road with embankments and reflector posts */}
      <mesh geometry={hill.bank} material={materials.bank} receiveShadow />
      <mesh geometry={hill.road} material={hillAsphalt} receiveShadow />
      <Instances geometry={geometries.post} material={materials.post} items={items.posts} />

      <Milestone day="15" label="STAGE 3" position={[-5.7, 0.16, CITY_START - 8]} />
    </group>
  );
}
