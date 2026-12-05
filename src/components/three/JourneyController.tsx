import { useMemo, type RefObject } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { JourneyState } from './core/journeyState';
import { poseAt } from './core/journeyPath';
import type { CarPose } from './SceneLighting';
import type { VehicleRig } from './VehicleModel';

interface JourneyControllerProps {
  state: JourneyState;
  timeline: gsap.core.Timeline;
  /** Raw scroll progress (0–1) written by the section's ScrollTrigger. */
  progressRef: RefObject<number>;
  pose: CarPose;
  car: RefObject<THREE.Group | null>;
  rig: RefObject<VehicleRig | null>;
  reducedMotion: boolean;
}

function wrapAngle(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/**
 * Runs first every frame: eases the scroll progress, evaluates the GSAP timeline
 * at that progress, places the car on the route and turns its wheels (rolling
 * from the distance travelled, steering from the curvature, reversing included).
 */
export function JourneyController({ state, timeline, progressRef, pose, car, rig, reducedMotion }: JourneyControllerProps) {
  const memory = useMemo(
    () => ({
      initialised: false,
      last: new THREE.Vector3(),
      lastYaw: 0,
      steer: 0,
      brake: 1,
      target: new THREE.Object3D(),
      ahead: new THREE.Vector3(),
      moved: new THREE.Vector3(),
    }),
    [],
  );

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const target = progressRef.current ?? 0;
    // Ease towards the scroll position (instant with reduced motion or on the first frame).
    if (!memory.initialised || reducedMotion) state.progress = target;
    else state.progress += (target - state.progress) * (1 - Math.exp(-5.5 * delta));
    if (Math.abs(target - state.progress) < 0.00005) state.progress = target;
    timeline.progress(state.progress);

    poseAt(state.s, pose.position, pose.facing);

    const group = car.current;
    if (!group) return;
    group.position.copy(pose.position);
    memory.target.position.copy(pose.position);
    memory.target.lookAt(memory.ahead.copy(pose.position).add(pose.facing));
    if (!memory.initialised) group.quaternion.copy(memory.target.quaternion);
    else group.quaternion.slerp(memory.target.quaternion, 1 - Math.exp(-14 * delta));

    // Signed distance along the car's nose direction (negative while reversing).
    const travelled = memory.initialised ? memory.moved.subVectors(pose.position, memory.last).dot(pose.facing) : 0;
    memory.last.copy(pose.position);
    const yaw = Math.atan2(pose.facing.x, pose.facing.z);
    const yawChange = memory.initialised ? wrapAngle(yaw - memory.lastYaw) : 0;
    memory.lastYaw = yaw;
    memory.initialised = true;

    const current = rig.current;
    if (current) {
      current.wheels.forEach((wheel) => {
        wheel.rotation.x += travelled / current.wheelRadius;
      });
      if (Math.abs(travelled) > 0.002) {
        const wheelbase = current.length * 0.68;
        const steer = THREE.MathUtils.clamp(Math.atan((wheelbase * yawChange) / travelled), -0.55, 0.55);
        memory.steer += (steer - memory.steer) * (1 - Math.exp(-10 * delta));
      } else {
        memory.steer += (0 - memory.steer) * (1 - Math.exp(-2 * delta));
      }
      current.steering.forEach((pivot) => {
        pivot.rotation.y = memory.steer;
      });
      pose.speed = Math.abs(travelled) / Math.max(delta, 0.001);
      const braking = pose.speed < 0.6 ? 1 : 0;
      memory.brake += (braking - memory.brake) * (1 - Math.exp(-6 * delta));
      current.setBrakeLights(0.35 + memory.brake * 2.4);
    }
  });

  return null;
}
