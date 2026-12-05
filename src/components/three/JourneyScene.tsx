import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { useExperience } from '../../context/ExperienceContext';
import { createJourneyState, createJourneyTimeline, createResolvedPalette, resolvePalette, type JourneyState } from './core/journeyState';
import { beamTexture, glowTexture, shadowTexture } from './core/textures';
import { vehicleSpecs } from './core/vehicleSpecs';
import { dprFor, useCanvasGuards } from './core/useCanvasGuards';
import { FpsGuard } from './core/FpsGuard';
import { VehicleModel, type VehicleRig } from './VehicleModel';
import { JourneyLighting, Ground, type CarPose } from './SceneLighting';
import { JourneyController } from './JourneyController';
import { CameraController } from './CameraController';
import { Traffic } from './Traffic';
import { TrainingGround } from './environments/TrainingGround';
import { ParkingEnvironment } from './environments/ParkingEnvironment';
import { CityEnvironment } from './environments/CityEnvironment';
import { HighwayEnvironment } from './environments/HighwayEnvironment';

const spec = vehicleSpecs.alto;

/** Contact shadow, headlight glows and the light spill on the road, attached to the learner's car. */
function CarLights({ state, tier }: { state: JourneyState; tier: 'high' | 'medium' | 'low' }) {
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.PointsMaterial>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const spotTarget = useMemo(() => {
    const object = new THREE.Object3D();
    object.position.set(0, 0, spec.length / 2 + 14);
    return object;
  }, []);
  const palette = useMemo(() => createResolvedPalette(), []);
  const glowPositions = useMemo(() => {
    const x = spec.width / 2 - 0.26;
    const y = spec.noseHeight - 0.11;
    const z = spec.length / 2 + 0.06;
    return new Float32Array([x, y, z, -x, y, z]);
  }, []);

  useFrame(() => {
    resolvePalette(state.sky, palette);
    const night = Math.max(0.15, palette.lamps);
    if (beam.current) beam.current.opacity = 0.42 * night;
    if (glow.current) glow.current.opacity = 0.5 + 0.5 * night;
    if (spot.current) spot.current.intensity = 60 * palette.lamps;
  });

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={0.02} renderOrder={1}>
        <planeGeometry args={[spec.width * 1.6, spec.length * 1.3]} />
        <meshBasicMaterial map={shadowTexture()} transparent opacity={0.8} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, spec.length / 2 + 3.4]} renderOrder={2}>
        <planeGeometry args={[4, 6.5]} />
        <meshBasicMaterial
          ref={beam}
          map={beamTexture()}
          color="#fff1d6"
          transparent
          opacity={0.4}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <points renderOrder={3}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[glowPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={glow}
          map={glowTexture()}
          size={1}
          color="#fff4dc"
          transparent
          opacity={1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
      {tier === 'high' ? (
        <>
          <primitive object={spotTarget} />
          <spotLight
            ref={spot}
            position={[0, 0.75, spec.length / 2]}
            target={spotTarget}
            angle={0.55}
            penumbra={0.8}
            distance={40}
            color="#fff0d0"
          />
        </>
      ) : null}
    </>
  );
}

function JourneyWorld({ progressRef }: { progressRef: RefObject<number> }) {
  const { tier, reducedMotion } = useExperience();
  const state = useMemo(() => createJourneyState(), []);
  const timeline = useMemo(() => createJourneyTimeline(state), [state]);
  useEffect(() => () => void timeline.kill(), [timeline]);
  const pose = useMemo<CarPose>(() => ({ position: new THREE.Vector3(0, 0, 6), facing: new THREE.Vector3(0, 0, -1), speed: 0 }), []);
  const car = useRef<THREE.Group>(null);
  const rig = useRef<VehicleRig | null>(null);
  const onRig = useCallback((value: VehicleRig) => {
    rig.current = value;
    value.setHeadlights(4);
  }, []);

  return (
    <>
      <JourneyController
        state={state}
        timeline={timeline}
        progressRef={progressRef}
        pose={pose}
        car={car}
        rig={rig}
        reducedMotion={reducedMotion}
      />
      <JourneyLighting state={state} pose={pose} shadows={tier === 'high'} />
      <Ground />
      <TrainingGround state={state} detail={tier} />
      <ParkingEnvironment state={state} detail={tier} />
      <CityEnvironment state={state} detail={tier} />
      <HighwayEnvironment state={state} detail={tier} />
      <Traffic state={state} />
      <group ref={car}>
        <VehicleModel vehicle="alto" detail={tier === 'low' ? 'low' : 'high'} physical={tier === 'high'} onRig={onRig} allowModel={false} />
        <CarLights state={state} tier={tier} />
      </group>
      <CameraController state={state} pose={pose} />
    </>
  );
}

interface JourneySceneProps {
  progressRef: RefObject<number>;
  active: boolean;
}

/** The scroll-driven 3D training journey. Lazy-loaded when the section approaches. */
export default function JourneyScene({ progressRef, active }: JourneySceneProps) {
  const { tier } = useExperience();
  const onCreated = useCanvasGuards();
  return (
    <Canvas
      dpr={dprFor(tier)}
      frameloop={active ? 'always' : 'never'}
      shadows={tier === 'high'}
      camera={{ fov: 34, near: 0.5, far: 3200, position: [4, 1.6, 10] }}
      gl={{ antialias: tier !== 'low', powerPreference: 'high-performance', stencil: false }}
      onCreated={onCreated}
      aria-hidden="true"
    >
      <FpsGuard />
      <JourneyWorld progressRef={progressRef} />
    </Canvas>
  );
}
