/** WebGL capability probe and a coarse device performance tier. */

export type DeviceTier = 'high' | 'medium' | 'low';

export interface WebGLReport {
  supported: boolean;
  webgl2: boolean;
  renderer: string;
  /** Software rasterisers (SwiftShader, llvmpipe …) cannot sustain the 3D scenes. */
  software: boolean;
}

export function probeWebGL(): WebGLReport {
  const unsupported: WebGLReport = { supported: false, webgl2: false, renderer: '', software: false };
  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2');
    const gl = (gl2 ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return unsupported;
    let renderer = '';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
    const software = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/i.test(renderer);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { supported: true, webgl2: Boolean(gl2), renderer, software };
  } catch {
    return unsupported;
  }
}

interface NavigatorHints extends Navigator {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
}

export function detectTier(report: WebGLReport): DeviceTier {
  const nav = navigator as NavigatorHints;
  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory ?? 4;
  const saveData = Boolean(nav.connection?.saveData);
  const slowNetwork = /(^|-)2g$/.test(nav.connection?.effectiveType ?? '');
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const smallScreen = Math.min(window.screen.width, window.screen.height) < 768;

  if (report.software || saveData || slowNetwork || memory <= 2 || cores <= 2) return 'low';
  if (coarse || smallScreen || memory <= 4 || cores <= 4) return 'medium';
  return 'high';
}

/** `?tier=high|medium|low` overrides the detected tier (testing). */
export function readTierOverride(): DeviceTier | null {
  try {
    const value = new URLSearchParams(window.location.search).get('tier');
    return value === 'high' || value === 'medium' || value === 'low' ? value : null;
  } catch {
    return null;
  }
}

/** `?3d=off` forces the 2D fallback, `?3d=force` renders 3D even on software renderers (testing). */
export function readThreeDOverride(): 'off' | 'force' | null {
  try {
    const value = new URLSearchParams(window.location.search).get('3d');
    return value === 'off' || value === 'force' ? value : null;
  } catch {
    return null;
  }
}
