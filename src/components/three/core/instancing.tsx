import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { glowTexture } from './textures';

/** Deterministic pseudo-random numbers, so the city looks the same on every visit. */
export function seeded(seed: number) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

export interface Placement {
  matrix: THREE.Matrix4;
  color?: THREE.Color;
}

interface PlaceOptions {
  rotY?: number;
  rotX?: number;
  rotZ?: number;
  scale?: number | [number, number, number];
  color?: THREE.ColorRepresentation;
}

const euler = new THREE.Euler();
const quaternion = new THREE.Quaternion();
const scaleVector = new THREE.Vector3();
const positionVector = new THREE.Vector3();

export function placement(x: number, y: number, z: number, options: PlaceOptions = {}): Placement {
  const { rotX = 0, rotY = 0, rotZ = 0, scale = 1, color } = options;
  euler.set(rotX, rotY, rotZ);
  quaternion.setFromEuler(euler);
  if (typeof scale === 'number') scaleVector.setScalar(scale);
  else scaleVector.set(scale[0], scale[1], scale[2]);
  positionVector.set(x, y, z);
  return {
    matrix: new THREE.Matrix4().compose(positionVector, quaternion, scaleVector),
    color: color !== undefined ? new THREE.Color(color) : undefined,
  };
}

interface InstancesProps {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  items: Placement[];
  castShadow?: boolean;
  receiveShadow?: boolean;
  renderOrder?: number;
  instanceRef?: RefObject<THREE.InstancedMesh | null>;
}

/** One draw call for many copies of the same mesh. */
export function Instances({ geometry, material, items, castShadow, receiveShadow, renderOrder, instanceRef }: InstancesProps) {
  const local = useRef<THREE.InstancedMesh>(null);
  const ref = instanceRef ?? local;

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach((item, index) => {
      mesh.setMatrixAt(index, item.matrix);
      if (item.color) mesh.setColorAt(index, item.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, ref]);

  if (!items.length) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, items.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      renderOrder={renderOrder}
    />
  );
}

/** Disposes geometries/materials created with useMemo when the component unmounts. */
export function useDisposables(objects: Array<{ dispose: () => void } | null | undefined>) {
  useEffect(
    () => () => {
      objects.forEach((object) => object?.dispose());
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    objects,
  );
}

/** Additive glow sprites (lamps, signals, headlights) as a single Points draw call. */
export function useGlowMaterial(color: THREE.ColorRepresentation, size: number, opacity = 1) {
  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        map: glowTexture(),
        color,
        size,
        sizeAttenuation: true,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: true,
      }),
    [color, size, opacity],
  );
  useEffect(() => () => material.dispose(), [material]);
  return material;
}

export function pointsGeometry(points: Array<[number, number, number]>) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  return geometry;
}

/** Flat plane lying on the ground (normal +Y). */
export function groundPlane(width: number, length: number) {
  const geometry = new THREE.PlaneGeometry(width, length);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/** Soft circles of light on the ground under lamps (additive). */
export function createPoolMaterial(color: THREE.ColorRepresentation) {
  return new THREE.MeshBasicMaterial({
    map: glowTexture(),
    color,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

export function createMarkingMaterial(color: THREE.ColorRepresentation = '#ecebe4') {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.12,
    roughness: 0.75,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}
