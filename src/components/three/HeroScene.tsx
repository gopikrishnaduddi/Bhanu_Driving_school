import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei';
import { gsap } from '../../animations/gsap';
import { useExperience } from '../../context/ExperienceContext';
import { assets } from '../../config/assets';
import { VehicleModel, type VehicleRig } from './VehicleModel';
import { vehicleSpecs } from './core/vehicleSpecs';
import { beamTexture, glowTexture, shadowTexture } from './core/textures';
import { dprFor, useCanvasGuards } from './core/useCanvasGuards';
import { installLoadingBridge } from './core/loadingBridge';
import { FpsGuard } from './core/FpsGuard';

interface HeroSceneProps {
  /** Render loop runs only while the hero is on screen. */
  active: boolean;
  /** 0 → 1 as the hero scrolls out of view. */
  scrollRef: RefObject<number>;
  /** Starts the reveal (lights, headlights, camera move) once the intro has gone. */
  start: boolean;
  onReady: () => void;
}

const HERO_VEHICLE = 'alto' as const;
const spec = vehicleSpecs[HERO_VEHICLE];

interface Framing {
  from: THREE.Vector3;
  to: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  offsetX: number;
  offsetY: number;
}

function framingFor(width: number, height: number): Framing {
  const aspect = width / height;
  if (aspect >= 1.15) {
    return {
      from: new THREE.Vector3(2.3, 0.5, 3.8),
      to: new THREE.Vector3(7.1, 1.85, 8.4),
      target: new THREE.Vector3(0, 0.6, 0.2),
      fov: 30,
      offsetX: -0.23,
      offsetY: 0.1,
    };
  }
  if (aspect >= 0.8) {
    return {
      from: new THREE.Vector3(2.4, 0.55, 4.2),
      to: new THREE.Vector3(5.8, 1.9, 8),
      target: new THREE.Vector3(0, 0.7, 0),
      fov: 34,
      offsetX: -0.08,
      offsetY: 0.12,
    };
  }
  return {
    from: new THREE.Vector3(2.6, 0.6, 5),
    to: new THREE.Vector3(5.6, 2.3, 9.4),
    target: new THREE.Vector3(0, 0.7, 0.4),
    fov: 40,
    offsetX: 0,
    offsetY: 0.19,
  };
}

function HeroStage({ scrollRef, start, onReady }: Omit<HeroSceneProps, 'active'>) {
  const { tier, reducedMotion, coarsePointer } = useExperience();
  const { camera, size, scene } = useThree();
  const car = useRef<THREE.Group>(null);
  const rig = useRef<VehicleRig | null>(null);
  const key = useRef<THREE.SpotLight>(null);
  const rim = useRef<THREE.SpotLight>(null);
  const beams = useRef<THREE.MeshBasicMaterial>(null);
  const glows = useRef<THREE.PointsMaterial>(null);
  const dashes = useRef<THREE.MeshStandardMaterial>(null);
  const reveal = useRef({ light: reducedMotion ? 1 : 0, head: reducedMotion ? 1 : 0, cam: reducedMotion ? 1 : 0 });
  const pointer = useRef(new THREE.Vector2());
  const frames = useRef(0);
  const lastZ = useRef(0);
  const look = useRef(new THREE.Vector3());
  const framing = useMemo(() => framingFor(size.width, size.height), [size.width, size.height]);

  const onRig = useCallback((value: VehicleRig) => {
    rig.current = value;
  }, []);

  useEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    perspective.fov = framing.fov;
    perspective.setViewOffset(
      size.width,
      size.height,
      framing.offsetX * size.width,
      framing.offsetY * size.height,
      size.width,
      size.height,
    );
    perspective.updateProjectionMatrix();
    return () => {
      perspective.clearViewOffset();
    };
  }, [camera, framing, size.width, size.height]);

  useEffect(() => {
    if (!start || reducedMotion) {
      if (reducedMotion) reveal.current = { light: 1, head: 1, cam: 1 };
      return;
    }
    const state = reveal.current;
    const timeline = gsap.timeline();
    timeline
      .to(state, { light: 1, duration: 2.6, ease: 'power2.inOut' }, 0.05)
      .to(state, { cam: 1, duration: 3.6, ease: 'power3.inOut' }, 0)
      .to(
        state,
        {
          keyframes: [
            { head: 0.75, duration: 0.07 },
            { head: 0.08, duration: 0.12 },
            { head: 1, duration: 0.3 },
          ],
          ease: 'none',
        },
        1.15,
      );
    return () => {
      timeline.kill();
    };
  }, [start, reducedMotion]);

  useEffect(() => {
    if (coarsePointer || reducedMotion) return;
    const onMove = (event: PointerEvent) => {
      pointer.current.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [coarsePointer, reducedMotion]);

  useFrame((state, delta) => {
    const { light, head, cam } = reveal.current;
    const scroll = reducedMotion ? 0 : (scrollRef.current ?? 0);
    const fade = 1 - scroll * 0.55;

    // Lights
    if (key.current) key.current.intensity = 140 * light * fade;
    if (rim.current) rim.current.intensity = 120 * light * fade;
    scene.environmentIntensity = (0.08 + 0.92 * light) * fade;
    rig.current?.setHeadlights(head * 5.5);
    if (beams.current) beams.current.opacity = head * 0.32;
    if (glows.current) glows.current.opacity = head * 0.95;
    if (dashes.current) dashes.current.emissiveIntensity = 0.1 + light * 0.45;

    // Car rolls forward as the hero scrolls away
    if (car.current) {
      const z = scroll * 6;
      car.current.position.z = z;
      const travelled = z - lastZ.current;
      lastZ.current = z;
      const r = rig.current?.wheelRadius ?? spec.wheelRadius;
      rig.current?.wheels.forEach((wheel) => {
        wheel.rotation.x += travelled / r;
      });
    }

    // Camera: reveal move, then a slow drift and a little pointer parallax
    const t = state.clock.elapsedTime;
    const position = new THREE.Vector3().lerpVectors(framing.from, framing.to, cam);
    if (!reducedMotion) {
      const drift = cam;
      const angle = Math.sin(t * 0.16) * 0.06 * drift + pointer.current.x * 0.05 * drift;
      position.applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle);
      position.y += Math.sin(t * 0.23) * 0.06 * drift - pointer.current.y * 0.08 * drift + scroll * 0.6;
    }
    const target = framing.target.clone();
    target.z += scroll * 2.5;
    camera.position.lerp(position, Math.min(1, delta * 5));
    look.current.lerp(target, Math.min(1, delta * 5));
    camera.lookAt(look.current);

    frames.current += 1;
    if (frames.current === 3) onReady();
  });

  const floor =
    tier === 'high' ? (
      <MeshReflectorMaterial
        resolution={512}
        blur={[280, 70]}
        mixBlur={1}
        mixStrength={5}
        roughness={0.85}
        depthScale={1.1}
        minDepthThreshold={0.35}
        maxDepthThreshold={1.3}
        color="#060606"
        metalness={0.55}
        mirror={0.65}
      />
    ) : (
      <meshStandardMaterial color="#080808" roughness={0.42} metalness={0.55} />
    );

  const dashGeometry = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(0.1, 1.1);
    geometry.rotateX(-Math.PI / 2);
    return geometry;
  }, []);
  const dashMatrices = useMemo(() => {
    const list: THREE.Matrix4[] = [];
    for (let i = -7; i <= 7; i += 1) list.push(new THREE.Matrix4().makeTranslation(-1.7, 0.004, i * 2.3));
    return list;
  }, []);
  const dashMesh = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const mesh = dashMesh.current;
    if (!mesh) return;
    dashMatrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
  }, [dashMatrices]);

  const glowPositions = useMemo(() => {
    const array = new Float32Array(6);
    const hx = spec.width / 2 - 0.26;
    array.set([hx, spec.noseHeight - 0.11, spec.length / 2 + 0.06, -hx, spec.noseHeight - 0.11, spec.length / 2 + 0.06]);
    return array;
  }, []);

  return (
    <>
      <color attach="background" args={['#050505']} />
      <fog attach="fog" args={['#050505', 9, 26]} />
      <ambientLight intensity={0.06} />
      <spotLight
        ref={key}
        position={[1.8, 7.5, 3]}
        angle={0.5}
        penumbra={1}
        intensity={0}
        color="#ffe3ad"
        castShadow={tier === 'high'}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0002}
      />
      <spotLight ref={rim} position={[-6, 3.2, -6]} angle={0.6} penumbra={1} intensity={0} color="#d4af37" />

      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.4} color="#fff2d6" position={[0, 5.5, 0]} rotation-x={Math.PI / 2} scale={[9, 1.4, 1]} />
        <Lightformer form="rect" intensity={1.8} color="#d4af37" position={[-6, 1.6, 0]} rotation-y={Math.PI / 2} scale={[12, 0.6, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#e5c76b" position={[6, 1.2, 1]} rotation-y={-Math.PI / 2} scale={[12, 0.45, 1]} />
        <Lightformer form="ring" intensity={1.4} color="#ffffff" position={[3, 3, 9]} scale={2.2} />
      </Environment>

      <group ref={car} rotation-y={0.08}>
        <VehicleModel vehicle={HERO_VEHICLE} detail={tier === 'low' ? 'low' : 'high'} physical={tier !== 'low'} onRig={onRig} />
        {/* Contact shadow */}
        <mesh rotation-x={-Math.PI / 2} position-y={0.006} renderOrder={1}>
          <planeGeometry args={[spec.width * 1.55, spec.length * 1.3]} />
          <meshBasicMaterial map={shadowTexture()} transparent opacity={0.85} depthWrite={false} />
        </mesh>
        {/* Headlight spill on the floor */}
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.008, spec.length / 2 + 2.9]} renderOrder={2}>
          <planeGeometry args={[3.4, 5.4]} />
          <meshBasicMaterial
            ref={beams}
            map={beamTexture()}
            color="#fff1d8"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <points renderOrder={3} visible={!assets.models[HERO_VEHICLE]}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[glowPositions, 3]} />
          </bufferGeometry>
          <pointsMaterial
            ref={glows}
            map={glowTexture()}
            size={1.1}
            color="#fff4dc"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>
      </group>

      {/* Gold lane marking under the car */}
      <instancedMesh ref={dashMesh} args={[dashGeometry, undefined, dashMatrices.length]}>
        <meshStandardMaterial ref={dashes} color="#8a6d1c" emissive="#d4af37" emissiveIntensity={0.25} roughness={0.6} />
      </instancedMesh>

      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[30, 64]} />
        {floor}
      </mesh>
    </>
  );
}

/** Full-bleed hero canvas. Lazy-loaded; the hero shows a 2D backdrop until it is ready. */
export default function HeroScene({ active, ...props }: HeroSceneProps) {
  const { tier } = useExperience();
  const onCreated = useCanvasGuards();
  useEffect(() => installLoadingBridge(), []);

  return (
    <Canvas
      dpr={dprFor(tier)}
      frameloop={active ? 'always' : 'never'}
      shadows={tier === 'high'}
      camera={{ fov: 30, near: 0.3, far: 80, position: [5.6, 1.5, 6.6] }}
      gl={{ antialias: tier !== 'low', powerPreference: 'high-performance', stencil: false }}
      onCreated={onCreated}
      aria-hidden="true"
    >
      <FpsGuard />
      <HeroStage {...props} />
    </Canvas>
  );
}
