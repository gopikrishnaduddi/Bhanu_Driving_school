import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { JourneyState } from './core/journeyState';
import type { CarPose } from './SceneLighting';
import { hillY } from './core/journeyPath';

/**
 * Follows the car with the framing set by the journey timeline (angle around the
 * car, distance, height, look-ahead, field of view). Offsets are in world space so
 * the camera does not swing round when the car turns or reverses. Damped for
 * smooth motion; narrow (portrait) screens get a wider, more distant view.
 */
export function CameraController({ state, pose }: { state: JourneyState; pose: CarPose }) {
  const { camera, size } = useThree();
  const desired = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);
  const flat = useMemo(() => new THREE.Vector3(), []);
  const initialised = useMemo(() => ({ value: false }), []);

  useFrame((_, delta) => {
    const perspective = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const portrait = aspect < 1 ? 1 + (1 - aspect) * 1.05 : 1;
    const distance = state.camDist * portrait;
    // On tall screens, stay closer behind the car so it sits in the middle of the narrow frame.
    const angle = portrait > 1 ? state.camAngle * 0.7 : state.camAngle;

    desired.set(
      pose.position.x + Math.sin(angle) * distance,
      pose.position.y + state.camHeight * (portrait > 1 ? 1 + (portrait - 1) * 0.6 : 1),
      pose.position.z + Math.cos(angle) * distance,
    );
    desired.y = Math.max(desired.y, hillY(desired.z) + 0.7);

    flat.set(pose.facing.x, 0, pose.facing.z).normalize();
    lookTarget.copy(pose.position).addScaledVector(flat, state.lookAhead);
    lookTarget.y += state.lookY;

    const ease = initialised.value ? 1 - Math.exp(-7 * Math.min(delta, 0.1)) : 1;
    initialised.value = true;
    camera.position.lerp(desired, ease);
    look.lerp(lookTarget, ease);
    camera.lookAt(look);

    const fov = state.fov + (portrait > 1 ? 6 : 0);
    if (Math.abs(perspective.fov - fov) > 0.01) {
      perspective.fov += (fov - perspective.fov) * ease;
      perspective.updateProjectionMatrix();
    }
  });

  // The stage cards sit on the left (desktop) or at the bottom (phones): shift the
  // picture so the car stays in the open part of the screen.
  useEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    const wide = size.width >= 768;
    perspective.setViewOffset(
      size.width,
      size.height,
      wide ? -size.width * 0.14 : 0,
      wide ? 0 : size.height * 0.24,
      size.width,
      size.height,
    );
    perspective.updateProjectionMatrix();
    return () => {
      perspective.clearViewOffset();
    };
  }, [camera, size.width, size.height]);

  return null;
}
