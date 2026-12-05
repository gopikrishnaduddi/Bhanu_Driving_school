import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useExperience } from '../../../context/ExperienceContext';
import { readThreeDOverride } from '../../../utils/device';

/**
 * Switches the site to its lightweight 2D fallbacks when a device clearly cannot
 * sustain the 3D scenes: average frame rate below `minFps` for two measuring
 * windows in a row (after a warm-up for shader compilation).
 */
export function FpsGuard({ minFps = 20, windowSeconds = 4 }: { minFps?: number; windowSeconds?: number }) {
  const { disableThreeD } = useExperience();
  const forced = useRef(readThreeDOverride() === 'force');
  const stats = useRef({ warmUp: 0, time: 0, frames: 0, strikes: 0 });

  useFrame((_, delta) => {
    if (forced.current) return;
    const value = stats.current;
    if (delta > 0.5) return; // paused or tab switched
    if (value.warmUp < 2.5) {
      value.warmUp += delta;
      return;
    }
    value.time += delta;
    value.frames += 1;
    if (value.time >= windowSeconds) {
      const fps = value.frames / value.time;
      value.strikes = fps < minFps ? value.strikes + 1 : 0;
      value.time = 0;
      value.frames = 0;
      if (value.strikes >= 2) disableThreeD('low-fps');
    }
  });

  return null;
}
