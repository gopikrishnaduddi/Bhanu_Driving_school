import { useCallback } from 'react';
import type { RootState } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperience } from '../../../context/ExperienceContext';

/**
 * Shared renderer setup for every canvas: filmic tone mapping, and a switch to
 * the 2D fallbacks if the browser drops the WebGL context.
 */
export function useCanvasGuards() {
  const { disableThreeD } = useExperience();
  return useCallback(
    (state: RootState) => {
      state.gl.toneMapping = THREE.ACESFilmicToneMapping;
      state.gl.toneMappingExposure = 1;
      state.gl.domElement.addEventListener(
        'webglcontextlost',
        (event) => {
          event.preventDefault();
          disableThreeD('context-lost');
        },
        { once: true },
      );
    },
    [disableThreeD],
  );
}

/** Device pixel ratio range per tier. */
export function dprFor(tier: 'high' | 'medium' | 'low'): [number, number] {
  if (tier === 'high') return [1, 1.75];
  if (tier === 'medium') return [1, 1.5];
  return [0.75, 1];
}
