import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { gsap } from '../../animations/gsap';
import { useExperience } from '../../context/ExperienceContext';
import { assets } from '../../config/assets';
import type { VehicleId } from '../../data/vehicles';
import { VehicleModel, type VehicleRig } from './VehicleModel';
import { vehicleSpecs } from './core/vehicleSpecs';
import { glowTexture, shadowTexture } from './core/textures';
import { dprFor, useCanvasGuards } from './core/useCanvasGuards';
import { FpsGuard } from './core/FpsGuard';

export interface ShowroomApi {
  reset: () => void;
  zoom: (direction: 1 | -1) => void;
}

interface ShowroomProps {
  vehicle: VehicleId;
  active: boolean;
  apiRef: RefObject<ShowroomApi | null>;
}

const DEFAULT_CAMERA = new THREE.Vector3(5.6, 1.9, 6.4);
const TARGET = new THREE.Vector3(0, 0.62, 0);
const MIN_DISTANCE = 4.4;
const MAX_DISTANCE = 11;
const IDLE_RESUME_MS = 4000;

function Stage({ vehicle, apiRef }: Omit<ShowroomProps, 'active'>) {
  const { tier, reducedMotion, coarsePointer } = useExperience();
  const { camera, gl, size } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const lift = useRef<THREE.Group>(null);
  const rig = useRef<VehicleRig | null>(null);
  const ring = useRef<THREE.MeshStandardMaterial>(null);
  const [shown, setShown] = useState<VehicleId>(vehicle);
  const [autoRotate, setAutoRotate] = useState(!reducedMotion);
  const idleTimer = useRef<number>(0);
  const spec = vehicleSpecs[shown];

  const onRig = useCallback((value: VehicleRig) => {
    rig.current = value;
    value.setHeadlights(2.2);
  }, []);

  // Portrait screens: start a little further back so the whole car fits.
  const startPosition = useMemo(() => {
    const aspect = size.width / Math.max(1, size.height);
    return aspect < 1 ? DEFAULT_CAMERA.clone().multiplyScalar(1.35) : DEFAULT_CAMERA.clone();
  }, [size.width, size.height]);

  useEffect(() => {
    camera.position.copy(startPosition);
    camera.lookAt(TARGET);
    controls.current?.update();
  }, [camera, startPosition]);

  // "Car lift" transition: the current car sinks through the turntable, the next one rises.
  const shownRef = useRef<VehicleId>(vehicle);
  useEffect(() => {
    const group = lift.current;
    if (vehicle === shownRef.current) {
      if (group && group.position.y !== 0) {
        const settle = gsap.to(group.position, { y: 0, duration: reducedMotion ? 0 : 0.5, ease: 'power3.out' });
        return () => {
          settle.kill();
        };
      }
      return undefined;
    }
    if (!group || reducedMotion) {
      shownRef.current = vehicle;
      setShown(vehicle);
      return undefined;
    }
    const timeline = gsap.timeline();
    timeline.to(group.position, { y: -1.9, duration: 0.5, ease: 'power2.in' });
    timeline.add(() => {
      shownRef.current = vehicle;
      setShown(vehicle);
    });
    timeline.to(group.position, { y: 0, duration: 0.75, ease: 'power3.out' }, '+=0.08');
    return () => {
      timeline.kill();
    };
  }, [vehicle, reducedMotion]);

  // Pause auto-rotation while the visitor is interacting; resume after a few idle seconds.
  useEffect(() => {
    const instance = controls.current;
    if (!instance || reducedMotion) return;
    const onStart = () => {
      window.clearTimeout(idleTimer.current);
      setAutoRotate(false);
    };
    const onEnd = () => {
      window.clearTimeout(idleTimer.current);
      idleTimer.current = window.setTimeout(() => setAutoRotate(true), IDLE_RESUME_MS);
    };
    instance.addEventListener('start', onStart);
    instance.addEventListener('end', onEnd);
    return () => {
      instance.removeEventListener('start', onStart);
      instance.removeEventListener('end', onEnd);
      window.clearTimeout(idleTimer.current);
    };
  }, [reducedMotion]);

  // Touch: vertical swipes keep scrolling the page; horizontal drags rotate the car.
  useEffect(() => {
    gl.domElement.style.touchAction = 'pan-y';
  }, [gl]);

  // Desktop: plain wheel scrolls the page; Ctrl/⌘ + wheel (and trackpad pinch) zooms.
  const dolly = useCallback(
    (factor: number) => {
      const offset = camera.position.clone().sub(TARGET);
      const distance = THREE.MathUtils.clamp(offset.length() * factor, MIN_DISTANCE, MAX_DISTANCE);
      offset.setLength(distance);
      camera.position.copy(TARGET).add(offset);
      controls.current?.update();
    },
    [camera],
  );

  useEffect(() => {
    if (coarsePointer) return;
    const element = gl.domElement;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      dolly(event.deltaY > 0 ? 1.08 : 0.92);
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [gl, coarsePointer, dolly]);

  useEffect(() => {
    apiRef.current = {
      reset: () => {
        const instance = controls.current;
        window.clearTimeout(idleTimer.current);
        const from = camera.position.clone();
        const progress = { t: 0 };
        gsap.to(progress, {
          t: 1,
          duration: reducedMotion ? 0 : 0.9,
          ease: 'power3.inOut',
          onUpdate: () => {
            camera.position.lerpVectors(from, startPosition, progress.t);
            instance?.target.copy(TARGET);
            instance?.update();
          },
          onComplete: () => {
            if (!reducedMotion) setAutoRotate(true);
          },
        });
      },
      zoom: (direction) => {
        const from = camera.position.distanceTo(TARGET);
        const state = { distance: from };
        gsap.to(state, {
          distance: THREE.MathUtils.clamp(from * (direction > 0 ? 0.8 : 1.25), MIN_DISTANCE, MAX_DISTANCE),
          duration: reducedMotion ? 0 : 0.45,
          ease: 'power2.out',
          onUpdate: () => {
            const offset = camera.position.clone().sub(TARGET).setLength(state.distance);
            camera.position.copy(TARGET).add(offset);
            controls.current?.update();
          },
        });
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, camera, startPosition, reducedMotion]);

  useFrame((state) => {
    if (ring.current) ring.current.emissiveIntensity = 0.9 + Math.sin(state.clock.elapsedTime * 1.4) * (reducedMotion ? 0 : 0.25);
  });

  const glowPositions = useMemo(() => {
    const x = spec.width / 2 - 0.26;
    const y = spec.noseHeight - 0.11;
    const z = spec.length / 2 + 0.06;
    return new Float32Array([x, y, z, -x, y, z]);
  }, [spec]);

  return (
    <>
      <color attach="background" args={['#0a0a0a']} />
      <fog attach="fog" args={['#0a0a0a', 12, 30]} />
      <ambientLight intensity={0.12} />
      <spotLight position={[0, 9, 2]} angle={0.55} penumbra={1} intensity={160} color="#fff1d6" castShadow={tier === 'high'} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0002} />
      <spotLight position={[-7, 3, -5]} angle={0.6} penumbra={1} intensity={110} color="#d4af37" />
      <spotLight position={[7, 2.5, 5]} angle={0.6} penumbra={1} intensity={60} color="#ffe9c2" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.6} color="#fff6e6" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#d4af37" position={[-6, 1.5, 0]} rotation-y={Math.PI / 2} scale={[10, 0.5, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ffe2a8" position={[6, 1.5, 0]} rotation-y={-Math.PI / 2} scale={[10, 0.5, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 2, 7]} scale={[6, 1, 1]} />
      </Environment>

      <group ref={lift}>
        <VehicleModel key={shown} vehicle={shown} detail={tier === 'low' ? 'low' : 'high'} physical={tier !== 'low'} onRig={onRig} />
        {/* Headlight glows are positioned for the placeholder car only. */}
        {assets.models[shown] ? null : (
          <points renderOrder={3}>
            <bufferGeometry key={shown}>
              <bufferAttribute attach="attributes-position" args={[glowPositions, 3]} />
            </bufferGeometry>
            <pointsMaterial map={glowTexture()} size={0.8} color="#fff4dc" transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
          </points>
        )}
        <mesh rotation-x={-Math.PI / 2} position-y={0.075} renderOrder={1}>
          <planeGeometry args={[spec.width * 1.6, spec.length * 1.3]} />
          <meshBasicMaterial map={shadowTexture()} transparent opacity={0.85} depthWrite={false} />
        </mesh>
      </group>

      {/* Turntable */}
      <mesh position-y={0.03} receiveShadow>
        <cylinderGeometry args={[3.3, 3.35, 0.07, 72]} />
        <meshStandardMaterial color="#111111" roughness={0.35} metalness={0.7} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.068}>
        <ringGeometry args={[3.22, 3.27, 96]} />
        <meshStandardMaterial ref={ring} color="#5c4710" emissive="#d4af37" emissiveIntensity={1} />
      </mesh>

      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[30, 64]} />
        {tier === 'high' ? (
          <MeshReflectorMaterial
            resolution={512}
            blur={[240, 60]}
            mixBlur={1}
            mixStrength={4}
            roughness={0.85}
            depthScale={1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.2}
            color="#080808"
            metalness={0.5}
            mirror={0.6}
          />
        ) : (
          <meshStandardMaterial color="#0b0b0b" roughness={0.4} metalness={0.5} />
        )}
      </mesh>

      <OrbitControls
        ref={controls}
        target={TARGET}
        enablePan={false}
        enableZoom={coarsePointer}
        minDistance={MIN_DISTANCE}
        maxDistance={MAX_DISTANCE}
        minPolarAngle={0.75}
        maxPolarAngle={1.47}
        enableDamping
        dampingFactor={0.08}
        autoRotate={autoRotate}
        autoRotateSpeed={0.9}
        rotateSpeed={0.7}
      />
    </>
  );
}

/** Interactive 360° showroom for the training cars. */
export default function VehicleShowroom({ vehicle, active, apiRef }: ShowroomProps) {
  const { tier } = useExperience();
  const onCreated = useCanvasGuards();
  return (
    <Canvas
      dpr={dprFor(tier)}
      frameloop={active ? 'always' : 'never'}
      shadows={tier === 'high'}
      camera={{ fov: 32, near: 0.3, far: 60, position: [DEFAULT_CAMERA.x, DEFAULT_CAMERA.y, DEFAULT_CAMERA.z] }}
      gl={{ antialias: tier !== 'low', powerPreference: 'high-performance', stencil: false }}
      onCreated={onCreated}
    >
      <FpsGuard />
      <Stage vehicle={vehicle} apiRef={apiRef} />
    </Canvas>
  );
}
