/**
 * Tracks what the opening screen waits for. Progress reflects real work:
 * the app mounting, web fonts, the hero 3D scene (code + first rendered frame)
 * and any 3D files loaded through three.js. Nothing is delayed artificially.
 */

export type LoadTask = 'app' | 'fonts' | 'hero';

type Listener = (state: LoaderState) => void;

export interface LoaderState {
  progress: number;
  done: boolean;
}

const required: LoadTask[] = ['app', 'fonts', 'hero'];
const completed = new Set<LoadTask>();
const listeners = new Set<Listener>();
let assetProgress = 1;
let finished = false;

function snapshot(): LoaderState {
  const taskShare = completed.size / required.length;
  const progress = Math.round(Math.min(1, taskShare * 0.85 + assetProgress * 0.15) * 100);
  return { progress: finished ? 100 : progress, done: finished };
}

function emit() {
  const state = snapshot();
  listeners.forEach((listener) => listener(state));
}

export const loader = {
  complete(task: LoadTask) {
    if (completed.has(task)) return;
    completed.add(task);
    if (required.every((item) => completed.has(item)) && assetProgress >= 1) finished = true;
    emit();
  },
  /** three.js DefaultLoadingManager progress (0–1) for GLB/texture files. */
  setAssetProgress(value: number) {
    assetProgress = Math.max(0, Math.min(1, value));
    if (required.every((item) => completed.has(item)) && assetProgress >= 1) finished = true;
    emit();
  },
  /** Give up waiting (timeout or failure): the page is usable without 3D. */
  finish() {
    if (finished) return;
    finished = true;
    emit();
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    listener(snapshot());
    return () => {
      listeners.delete(listener);
    };
  },
  get state() {
    return snapshot();
  },
};

/** Resolves once the intro has left the screen (or immediately if it was skipped). */
let introResolve: () => void = () => {};
export const introFinished = new Promise<void>((resolve) => {
  introResolve = resolve;
});
export function markIntroFinished() {
  introResolve();
}
