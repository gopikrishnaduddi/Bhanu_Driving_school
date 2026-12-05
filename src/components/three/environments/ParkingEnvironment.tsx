import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { BAY, segments } from '../core/journeyPath';
import {
  Instances,
  createMarkingMaterial,
  groundPlane,
  placement,
  useDisposables,
  type Placement,
} from '../core/instancing';
import { Cones, dashesAlongCurve, useStripeMaterial, useZoneVisibility, type EnvironmentProps } from './shared';

/**
 * Stage 2 — fundamentals: an S-bend marked with dashed edges and cones, a row of
 * parking bays (the car reverses into one), practice barriers and an H-shaped
 * reversing track.
 */
export function ParkingEnvironment({ state }: EnvironmentProps) {
  const group = useRef<THREE.Group>(null);
  useZoneVisibility(group, state, 0.12, 0.6);

  const geometries = useMemo(
    () => ({
      dash: groundPlane(0.16, 1.7),
      line: groundPlane(1, 1),
      barrier: new THREE.BoxGeometry(0.55, 0.8, 2.2),
      pole: new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8),
    }),
    [],
  );
  const marking = useMemo(() => createMarkingMaterial(), []);
  useDisposables([...Object.values(geometries), marking]);
  const barrierMaterial = useStripeMaterial('#c8102e', '#f2efe8', [1, 1]);
  const poleMaterial = useStripeMaterial('#111111', '#e8c547', [1, 2]);

  const curveDashes = useMemo(() => dashesAlongCurve(segments[1].curve, [-3.3, 3.3], 3.4), []);

  const bayLines = useMemo<Placement[]>(() => {
    const items: Placement[] = [];
    const x = BAY.x;
    for (let k = -4; k <= 3; k += 1) {
      const z = BAY.z + (k + 0.5) * BAY.width;
      items.push(placement(x, 0.02, z, { scale: [BAY.depth, 1, 0.12] }));
    }
    items.push(placement(x - BAY.depth / 2, 0.02, BAY.z, { scale: [0.12, 1, BAY.width * 7] }));
    // H-shaped reversing track outline
    items.push(placement(7, 0.02, -132, { scale: [0.12, 1, 16] }));
    items.push(placement(13, 0.02, -132, { scale: [0.12, 1, 16] }));
    items.push(placement(10, 0.02, -132, { scale: [6, 1, 0.12] }));
    return items;
  }, []);

  const barriers = useMemo<Placement[]>(() => {
    const items: Placement[] = [];
    const curve = segments[1].curve;
    const point = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    for (const u of [0.28, 0.36, 0.44, 0.52, 0.6]) {
      curve.getPointAt(u, point);
      curve.getTangentAt(u, tangent);
      const side = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
      // Outer side of the first bend (towards +x).
      const offset = side.x > 0 ? 5 : -5;
      items.push(placement(point.x + side.x * offset, 0.4, point.z + side.z * offset, { rotY: Math.atan2(tangent.x, tangent.z) }));
    }
    return items;
  }, []);

  const cones = useMemo<Placement[]>(() => {
    const items: Placement[] = [];
    const curve = segments[1].curve;
    const point = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    for (const u of [0.12, 0.7, 0.82]) {
      curve.getPointAt(u, point);
      curve.getTangentAt(u, tangent);
      const side = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
      for (const offset of [-3.3, 3.3]) items.push(placement(point.x + side.x * offset, 0, point.z + side.z * offset));
    }
    return items;
  }, []);

  const poles = useMemo<Placement[]>(() => {
    const items: Placement[] = [];
    for (const z of [-124, -128, -136, -140]) {
      items.push(placement(7, 0.55, z));
      items.push(placement(13, 0.55, z));
    }
    for (const x of [8.5, 11.5]) items.push(placement(x, 0.55, -132));
    return items;
  }, []);

  return (
    <group ref={group}>
      <Instances geometry={geometries.dash} material={marking} items={curveDashes} />
      <Instances geometry={geometries.line} material={marking} items={bayLines} />
      <Instances geometry={geometries.barrier} material={barrierMaterial} items={barriers} castShadow />
      <Instances geometry={geometries.pole} material={poleMaterial} items={poles} castShadow />
      <Cones items={cones} />
    </group>
  );
}
