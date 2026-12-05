import { useMemo, type RefObject } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { JourneyState } from '../core/journeyState';
import { milestoneTexture, stripeTexture, asphaltTexture } from '../core/textures';
import { Instances, placement, useDisposables, type Placement } from '../core/instancing';

export type Detail = 'high' | 'medium' | 'low';

export interface EnvironmentProps {
  state: JourneyState;
  detail: Detail;
}

/** Fewer roadside objects on phones and low-end devices. */
export function density(detail: Detail) {
  return detail === 'high' ? 1 : detail === 'medium' ? 0.65 : 0.4;
}

/** Shows a group only while the scroll progress is inside [from, to]. */
export function useZoneVisibility(group: RefObject<THREE.Group | null>, state: JourneyState, from: number, to: number) {
  useFrame(() => {
    if (group.current) group.current.visible = state.progress >= from && state.progress <= to;
  });
}

/** Tiled asphalt/concrete material with its own texture repeat. */
export function useSurfaceMaterial(color: string, repeat: [number, number], roughness = 0.92) {
  const material = useMemo(() => {
    const map = asphaltTexture().clone();
    map.repeat.set(repeat[0], repeat[1]);
    map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ color, map, roughness, metalness: 0.02 });
  }, [color, repeat[0], repeat[1], roughness]); // eslint-disable-line react-hooks/exhaustive-deps
  useDisposables([material, material.map]);
  return material;
}

/** Traffic cone: orange body with a reflective white band (vertex colours, one draw call). */
export function useConeGeometry() {
  const geometry = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.001, 0.72),
      new THREE.Vector2(0.05, 0.7),
      new THREE.Vector2(0.17, 0.08),
      new THREE.Vector2(0.17, 0.06),
    ];
    const cone = new THREE.LatheGeometry(profile, 12).toNonIndexed();
    const base = new THREE.BoxGeometry(0.44, 0.06, 0.44).toNonIndexed();
    base.translate(0, 0.03, 0);
    const parts = [cone, base].map((part) => {
      const colors: number[] = [];
      const position = part.getAttribute('position');
      for (let i = 0; i < position.count; i += 1) {
        const y = position.getY(i);
        const band = part === cone && y > 0.32 && y < 0.48;
        const color = band ? new THREE.Color('#f2f0ea') : new THREE.Color(part === base ? '#c2410c' : '#ea580c');
        colors.push(color.r, color.g, color.b);
      }
      part.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      part.deleteAttribute('uv');
      return part;
    });
    const merged = new THREE.BufferGeometry();
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    for (const part of parts) {
      positions.push(...(part.getAttribute('position').array as Float32Array));
      normals.push(...(part.getAttribute('normal').array as Float32Array));
      colors.push(...(part.getAttribute('color').array as Float32Array));
      part.dispose();
    }
    merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return merged;
  }, []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), []);
  useDisposables([geometry, material]);
  return { geometry, material };
}

export function Cones({ items }: { items: Placement[] }) {
  const { geometry, material } = useConeGeometry();
  return <Instances geometry={geometry} material={material} items={items} castShadow />;
}

/** Roadside milestone marking the first day of each stage. */
export function Milestone({ day, label, position, rotationY = 0 }: { day: string; label: string; position: [number, number, number]; rotationY?: number }) {
  const { geometry, materials, capGeometry, capMaterial } = useMemo(() => {
    const face = new THREE.MeshStandardMaterial({ map: milestoneTexture(day, label), roughness: 0.7 });
    const side = new THREE.MeshStandardMaterial({ color: '#efece5', roughness: 0.8 });
    // Half cylinder: axis front-to-back, dome on top.
    const cap = new THREE.CylinderGeometry(0.31, 0.31, 0.24, 16, 1, false, 0, Math.PI);
    cap.rotateX(Math.PI / 2);
    cap.rotateZ(Math.PI / 2);
    return {
      geometry: new THREE.BoxGeometry(0.62, 0.78, 0.24),
      materials: [side, side, side, side, face, side],
      capGeometry: cap,
      capMaterial: new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.5, metalness: 0.2 }),
    };
  }, [day, label]);
  useDisposables([geometry, capGeometry, capMaterial, ...materials]);
  return (
    <group position={position} rotation-y={rotationY} scale={1.6}>
      <mesh geometry={geometry} material={materials} position-y={0.39} castShadow />
      <mesh geometry={capGeometry} material={capMaterial} position-y={0.78} />
    </group>
  );
}

/** Striped practice barriers / poles. */
export function useStripeMaterial(colorA: string, colorB: string, repeat: [number, number]) {
  const material = useMemo(() => {
    const map = stripeTexture(colorA, colorB).clone();
    map.repeat.set(repeat[0], repeat[1]);
    map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.6 });
  }, [colorA, colorB, repeat[0], repeat[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  useDisposables([material, material.map]);
  return material;
}

/** Dashed markings sampled along a curve, offset sideways. */
export function dashesAlongCurve(
  curve: THREE.Curve<THREE.Vector3>,
  offsets: number[],
  spacing: number,
  y = 0.02,
): Placement[] {
  const length = curve.getLength();
  const count = Math.floor(length / spacing);
  const items: Placement[] = [];
  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  for (let i = 0; i <= count; i += 1) {
    const u = i / count;
    curve.getPointAt(u, point);
    curve.getTangentAt(Math.min(0.999, Math.max(0.001, u)), tangent);
    const yaw = Math.atan2(tangent.x, tangent.z);
    const side = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    for (const offset of offsets) {
      items.push(placement(point.x + side.x * offset, y, point.z + side.z * offset, { rotY: yaw }));
    }
  }
  return items;
}
