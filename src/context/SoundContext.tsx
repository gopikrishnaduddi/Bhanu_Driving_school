import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { assets } from '../config/assets';

/**
 * Optional sound effects. Off by default, only ever started by a click or key press,
 * and hidden entirely when no audio files exist in public/assets/audio.
 */

type EffectName = 'engineStart' | 'gearShift';

interface SoundContextValue {
  available: boolean;
  enabled: boolean;
  toggle: () => void;
  play: (name: EffectName) => void;
  /** Loop the road ambience while a scene that wants it is on screen. */
  setAmbient: (active: boolean) => void;
}

const STORAGE_KEY = 'sb-sound';
const VOLUME = { engineStart: 0.35, gearShift: 0.3, roadAmbient: 0.16 } as const;

const SoundContext = createContext<SoundContextValue | null>(null);

function readPreference(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

function savePreference(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    /* storage unavailable (private mode): preference simply isn't remembered */
  }
}

export function SoundProvider({ children }: { children: ReactNode }) {
  const available = assets.hasAudio;
  const [enabled, setEnabled] = useState(() => available && readPreference());
  const effects = useRef<Partial<Record<EffectName, HTMLAudioElement>>>({});
  const ambient = useRef<HTMLAudioElement | null>(null);
  const ambientWanted = useRef(false);

  const getEffect = useCallback((name: EffectName) => {
    const src = assets.audio[name];
    if (!src) return null;
    if (!effects.current[name]) {
      const audio = new Audio(src);
      audio.preload = 'auto';
      audio.volume = VOLUME[name];
      effects.current[name] = audio;
    }
    return effects.current[name] ?? null;
  }, []);

  const getAmbient = useCallback(() => {
    const src = assets.audio.roadAmbient;
    if (!src) return null;
    if (!ambient.current) {
      const audio = new Audio(src);
      audio.loop = true;
      audio.preload = 'none';
      audio.volume = VOLUME.roadAmbient;
      ambient.current = audio;
    }
    return ambient.current;
  }, []);

  const safePlay = (audio: HTMLAudioElement | null) => {
    if (!audio) return;
    // Browsers reject play() without a user gesture; that is fine, it simply stays quiet.
    audio.play().catch(() => undefined);
  };

  const play = useCallback(
    (name: EffectName) => {
      if (!enabled) return;
      const audio = getEffect(name);
      if (!audio) return;
      audio.currentTime = 0;
      safePlay(audio);
    },
    [enabled, getEffect],
  );

  const syncAmbient = useCallback(
    (isEnabled: boolean) => {
      const audio = getAmbient();
      if (!audio) return;
      if (isEnabled && ambientWanted.current && document.visibilityState === 'visible') safePlay(audio);
      else audio.pause();
    },
    [getAmbient],
  );

  const setAmbient = useCallback(
    (active: boolean) => {
      ambientWanted.current = active;
      syncAmbient(enabled);
    },
    [enabled, syncAmbient],
  );

  const toggle = useCallback(() => {
    const next = !enabled;
    setEnabled(next);
    savePreference(next);
    if (next) {
      const engine = getEffect('engineStart');
      if (engine) {
        engine.currentTime = 0;
        safePlay(engine);
      }
    } else {
      Object.values(effects.current).forEach((audio) => audio?.pause());
    }
    syncAmbient(next);
  }, [enabled, getEffect, syncAmbient]);

  useEffect(() => {
    const onVisibility = () => syncAmbient(enabled);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [enabled, syncAmbient]);

  useEffect(
    () => () => {
      Object.values(effects.current).forEach((audio) => audio?.pause());
      ambient.current?.pause();
    },
    [],
  );

  const value = useMemo(
    () => ({ available, enabled, toggle, play, setAmbient }),
    [available, enabled, toggle, play, setAmbient],
  );

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export function useSound(): SoundContextValue {
  const value = useContext(SoundContext);
  if (!value) throw new Error('useSound must be used inside <SoundProvider>');
  return value;
}
