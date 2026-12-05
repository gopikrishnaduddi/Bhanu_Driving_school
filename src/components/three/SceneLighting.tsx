import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { createResolvedPalette, resolvePalette, type JourneyState } from './core/journeyState';
import { seeded, useDisposables } from './core/instancing';

export interface CarPose {
  position: THREE.Vector3;
  facing: THREE.Vector3;
  speed: number;
}

const skyVertex = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const skyFragment = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uBottom;
  uniform vec3 uSunColor;
  uniform vec3 uSunDirection;
  uniform float uSunDisc;
  varying vec3 vDirection;
  void main() {
    vec3 direction = normalize(vDirection);
    float height = direction.y;
    vec3 color = mix(uHorizon, uTop, smoothstep(0.0, 0.48, height));
    color = mix(color, uBottom, smoothstep(0.0, -0.22, height));
    float sun = max(dot(direction, normalize(uSunDirection)), 0.0);
    color += uSunColor * (pow(sun, 1400.0) * 8.0 + pow(sun, 60.0) * 0.45 + pow(sun, 6.0) * 0.22) * uSunDisc;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

/**
 * Sky dome, stars, fog, hemisphere fill and a sun/moon light that follows the car
 * (with shadows on capable devices). All driven by the journey's sky value.
 */
export function JourneyLighting({ state, pose, shadows }: { state: JourneyState; pose: CarPose; shadows: boolean }) {
  const { scene, camera } = useThree();
  const sky = useRef<THREE.Mesh>(null);
  const stars = useRef<THREE.Points>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const palette = useMemo(() => createResolvedPalette(), []);

  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        uniforms: {
          uTop: { value: new THREE.Color() },
          uHorizon: { value: new THREE.Color() },
          uBottom: { value: new THREE.Color() },
          uSunColor: { value: new THREE.Color() },
          uSunDirection: { value: new THREE.Vector3(0, 0.1, -1) },
          uSunDisc: { value: 0 },
        },
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
      }),
    [],
  );
  const skyGeometry = useMemo(() => new THREE.SphereGeometry(1400, 32, 16), []);
  const starGeometry = useMemo(() => {
    const random = seeded(42);
    const points: number[] = [];
    for (let i = 0; i < 700; i += 1) {
      const theta = random() * Math.PI * 2;
      const y = 0.08 + random() * 0.92;
      const r = Math.sqrt(1 - y * y);
      points.push(Math.cos(theta) * r * 1300, y * 1300, Math.sin(theta) * r * 1300);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, []);
  const starMaterial = useMemo(
    () => new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }),
    [],
  );
  const fog = useMemo(() => new THREE.Fog('#000000', 30, 200), []);
  useDisposables([skyMaterial, skyGeometry, starGeometry, starMaterial]);

  useEffect(() => {
    scene.fog = fog;
    return () => {
      scene.fog = null;
    };
  }, [scene, fog]);

  useFrame(() => {
    resolvePalette(state.sky, palette);
    const uniforms = skyMaterial.uniforms;
    uniforms.uTop.value.copy(palette.top);
    uniforms.uHorizon.value.copy(palette.horizon);
    uniforms.uBottom.value.copy(palette.bottom);
    uniforms.uSunColor.value.copy(palette.sun);
    uniforms.uSunDirection.value.copy(palette.sunDir);
    uniforms.uSunDisc.value = palette.sunDisc;
    sky.current?.position.copy(camera.position);
    stars.current?.position.copy(camera.position);
    starMaterial.opacity = palette.stars * 0.85;

    fog.color.copy(palette.fog);
    fog.near = palette.fogNear;
    fog.far = palette.fogFar;

    if (hemi.current) {
      hemi.current.color.copy(palette.hemiSky);
      hemi.current.groundColor.copy(palette.hemiGround);
      hemi.current.intensity = palette.hemi;
    }
    if (sun.current) {
      sun.current.color.copy(palette.sun);
      sun.current.intensity = palette.sunIntensity;
      sun.current.position.copy(pose.position).addScaledVector(palette.sunDir, 60);
      sun.current.target.position.copy(pose.position);
      sun.current.target.updateMatrixWorld();
    }
    scene.environmentIntensity = palette.env;
  });

  return (
    <>
      <mesh ref={sky} geometry={skyGeometry} material={skyMaterial} renderOrder={-1} frustumCulled={false} />
      <points ref={stars} geometry={starGeometry} material={starMaterial} renderOrder={-1} frustumCulled={false} />
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={sun}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={140}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.6} color="#fff3dc" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 2, 1]} />
        <Lightformer form="rect" intensity={1} color="#d4af37" position={[-7, 2, 0]} rotation-y={Math.PI / 2} scale={[14, 1, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#b8c8e8" position={[7, 2, 0]} rotation-y={-Math.PI / 2} scale={[14, 1, 1]} />
      </Environment>
    </>
  );
}

/** Earth around the roads: one large plane far below everything else. */
export function Ground() {
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(5000, 5000);
    plane.rotateX(-Math.PI / 2);
    return plane;
  }, []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2f2c20', roughness: 1 }), []);
  useDisposables([geometry, material]);
  return <mesh geometry={geometry} material={material} position={[0, -0.04, -700]} receiveShadow />;
}
