import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { detectTier, probeWebGL, readThreeDOverride, readTierOverride, type DeviceTier } from '../utils/device';
import { useMediaQuery, useReducedMotion } from '../hooks/useMediaQuery';

export interface Experience {
  /** Whether WebGL scenes should render. False → 2D fallbacks everywhere. */
  threeD: boolean;
  tier: DeviceTier;
  reducedMotion: boolean;
  coarsePointer: boolean;
  /** Why 3D is off, if it is (no-webgl, software-renderer, override, context-lost, low-fps, error). */
  reason: string | null;
  /** Switch the whole site to the 2D fallbacks, e.g. after a WebGL error or sustained low frame rate. */
  disableThreeD: (reason: string) => void;
}

const ExperienceContext = createContext<Experience | null>(null);

function initialState(): { threeD: boolean; tier: DeviceTier; reason: string | null } {
  const override = readThreeDOverride();
  if (override === 'off') return { threeD: false, tier: 'low', reason: 'override' };
  const report = probeWebGL();
  if (!report.supported) return { threeD: false, tier: 'low', reason: 'no-webgl' };
  if (report.software && override !== 'force') return { threeD: false, tier: 'low', reason: 'software-renderer' };
  return { threeD: true, tier: readTierOverride() ?? detectTier(report), reason: null };
}

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialState);
  const reducedMotion = useReducedMotion();
  const coarsePointer = useMediaQuery('(pointer: coarse)');

  const disableThreeD = useCallback((reason: string) => {
    setState((current) => (current.threeD ? { ...current, threeD: false, reason } : current));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.threeD = state.threeD ? 'on' : 'off';
    root.dataset.tier = state.tier;
    if (state.reason) root.dataset.threeDReason = state.reason;
    else delete root.dataset.threeDReason;
  }, [state]);

  const value = useMemo<Experience>(
    () => ({ ...state, reducedMotion, coarsePointer, disableThreeD }),
    [state, reducedMotion, coarsePointer, disableThreeD],
  );

  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>;
}

export function useExperience(): Experience {
  const value = useContext(ExperienceContext);
  if (!value) throw new Error('useExperience must be used inside <ExperienceProvider>');
  return value;
}
