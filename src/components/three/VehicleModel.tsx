import { Suspense, useEffect, useMemo, type ComponentProps } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { assets } from '../../config/assets';
import { mediaConfig } from '../../config/media';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { buildVehicle, type VehicleParts } from './core/buildVehicle';
import { vehicleSpecs } from './core/vehicleSpecs';

/** Controls shared by procedural and supplied (GLB) cars. */
export interface VehicleRig {
  /** Spin pivots for rolling (procedural cars only; empty for GLB models). */
  wheels: THREE.Object3D[];
  steering: THREE.Object3D[];
  wheelRadius: number;
  length: number;
  width: number;
  headlightPositions: THREE.Vector3[];
  setHeadlights: (intensity: number) => void;
  setBrakeLights: (intensity: number) => void;
}

type GroupProps = ComponentProps<'group'>;

export interface VehicleModelProps extends Omit<GroupProps, 'id'> {
  vehicle: 'alto' | 'wagonr';
  detail?: 'high' | 'low';
  physical?: boolean;
  roofSign?: boolean;
  /** Use the supplied GLB when it exists (default true). */
  allowModel?: boolean;
  onRig?: (rig: VehicleRig) => void;
}

function rigFromParts(parts: VehicleParts): VehicleRig {
  return {
    wheels: parts.wheels,
    steering: parts.steering,
    wheelRadius: parts.spec.wheelRadius,
    length: parts.spec.length,
    width: parts.spec.width,
    headlightPositions: parts.headlightPositions,
    setHeadlights: (intensity) => {
      parts.headlights.emissiveIntensity = intensity;
    },
    setBrakeLights: (intensity) => {
      parts.taillights.emissiveIntensity = intensity;
    },
  };
}

function ProceduralVehicle({ vehicle, detail = 'high', physical, roofSign = true, onRig, ...group }: VehicleModelProps) {
  const parts = useMemo(
    () => buildVehicle(vehicleSpecs[vehicle], { detail, physical, roofSign }),
    [vehicle, detail, physical, roofSign],
  );
  useEffect(() => () => parts.dispose(), [parts]);
  useEffect(() => {
    onRig?.(rigFromParts(parts));
  }, [parts, onRig]);
  return (
    <group {...group}>
      <primitive object={parts.group} />
    </group>
  );
}

/** Loads a supplied GLB/GLTF and fits it to the same size and position as the placeholder. */
function SuppliedVehicle({ url, vehicle, onRig, ...group }: VehicleModelProps & { url: string }) {
  const gltf = useGLTF(url, true, true);
  const spec = vehicleSpecs[vehicle];

  const { root, lights } = useMemo(() => {
    const model = gltf.scene.clone(true);
    const wrapper = new THREE.Group();
    wrapper.add(model);
    const size = new THREE.Vector3();
    new THREE.Box3().setFromObject(model).getSize(size);
    // Lay the longest horizontal side along +Z, then apply the owner's orientation fix.
    model.rotation.y = (size.x > size.z ? Math.PI / 2 : 0) + mediaConfig.models[vehicle].rotationY;
    wrapper.updateMatrixWorld(true);
    const rotated = new THREE.Box3().setFromObject(model);
    rotated.getSize(size);
    const scale = spec.length / Math.max(size.z, 0.001);
    model.scale.multiplyScalar(scale);
    wrapper.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(model);
    const center = fitted.getCenter(new THREE.Vector3());
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= fitted.min.y;

    const headlightMaterials: THREE.MeshStandardMaterial[] = [];
    model.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        if (/head.?light|head.?lamp/i.test(`${material.name} ${mesh.name}`) && 'emissive' in material) {
          headlightMaterials.push(material as THREE.MeshStandardMaterial);
        }
      }
    });
    return { root: wrapper, lights: headlightMaterials };
  }, [gltf, vehicle, spec.length]);

  useEffect(() => {
    onRig?.({
      wheels: [],
      steering: [],
      wheelRadius: spec.wheelRadius,
      length: spec.length,
      width: spec.width,
      headlightPositions: [
        new THREE.Vector3(spec.width / 2 - 0.26, spec.noseHeight - 0.1, spec.length / 2),
        new THREE.Vector3(-(spec.width / 2 - 0.26), spec.noseHeight - 0.1, spec.length / 2),
      ],
      setHeadlights: (intensity) => lights.forEach((material) => (material.emissiveIntensity = intensity)),
      setBrakeLights: () => undefined,
    });
  }, [lights, onRig, spec]);

  return (
    <group {...group}>
      <primitive object={root} />
    </group>
  );
}

/**
 * A training car. Uses public/assets/models/<vehicle>.glb when supplied, otherwise
 * (or if that file fails to load) the procedural stylized placeholder.
 */
export function VehicleModel(props: VehicleModelProps) {
  const url = props.allowModel === false ? null : assets.models[props.vehicle];
  const fallback = <ProceduralVehicle {...props} />;
  if (!url) return fallback;
  return (
    <ErrorBoundary fallback={fallback}>
      <Suspense fallback={null}>
        <SuppliedVehicle {...props} url={url} />
      </Suspense>
    </ErrorBoundary>
  );
}
