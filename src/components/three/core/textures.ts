import * as THREE from 'three';

/**
 * Small procedural textures drawn on canvases: no image downloads needed.
 * Cached so every scene shares the same GPU textures.
 */

const cache = new Map<string, THREE.Texture>();

function canvas(width: number, height: number) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  const context = element.getContext('2d');
  if (!context) throw new Error('2D canvas unavailable');
  return { element, context };
}

function cached(key: string, create: () => THREE.Texture): THREE.Texture {
  let texture = cache.get(key);
  if (!texture) {
    texture = create();
    cache.set(key, texture);
  }
  return texture;
}

/** Soft round glow for headlights, street lamps and signals (additive sprites/points). */
export function glowTexture(): THREE.Texture {
  return cached('glow', () => {
    const { element, context } = canvas(128, 128);
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.18, 'rgba(255,255,255,0.75)');
    gradient.addColorStop(0.45, 'rgba(255,255,255,0.18)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(element);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  });
}

/** Elongated light spill drawn on the road in front of the headlights. */
export function beamTexture(): THREE.Texture {
  return cached('beam', () => {
    const { element, context } = canvas(128, 256);
    const length = context.createLinearGradient(0, 256, 0, 0);
    length.addColorStop(0, 'rgba(255,255,255,0.95)');
    length.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    length.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = length;
    context.beginPath();
    context.moveTo(52, 256);
    context.lineTo(76, 256);
    context.lineTo(128, 0);
    context.lineTo(0, 0);
    context.closePath();
    context.fill();
    // Soften the edges.
    context.globalCompositeOperation = 'destination-in';
    const sides = context.createLinearGradient(0, 0, 128, 0);
    sides.addColorStop(0, 'rgba(0,0,0,0)');
    sides.addColorStop(0.3, 'rgba(0,0,0,1)');
    sides.addColorStop(0.7, 'rgba(0,0,0,1)');
    sides.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = sides;
    context.fillRect(0, 0, 128, 256);
    const texture = new THREE.CanvasTexture(element);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  });
}

/** Soft dark ellipse used as a cheap contact shadow under cars. */
export function shadowTexture(): THREE.Texture {
  return cached('shadow', () => {
    const { element, context } = canvas(128, 256);
    const gradient = context.createRadialGradient(64, 128, 8, 64, 128, 120);
    gradient.addColorStop(0, 'rgba(0,0,0,0.85)');
    gradient.addColorStop(0.55, 'rgba(0,0,0,0.45)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 256);
    return new THREE.CanvasTexture(element);
  });
}

/** Fine grain for asphalt and concrete, tiled. */
export function asphaltTexture(): THREE.Texture {
  return cached('asphalt', () => {
    const size = 256;
    const { element, context } = canvas(size, size);
    const image = context.createImageData(size, size);
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < size * size; i += 1) {
      const grain = 150 + random() * 70 + (random() > 0.985 ? 40 : 0);
      image.data[i * 4] = grain;
      image.data[i * 4 + 1] = grain;
      image.data[i * 4 + 2] = grain;
      image.data[i * 4 + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    const texture = new THREE.CanvasTexture(element);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  });
}

const DISPLAY_FONT = "'Manrope Variable', Manrope, 'Segoe UI', system-ui, sans-serif";

/** Text drawn once fonts are ready (redrawn if the web font arrives late). */
function textTexture(key: string, width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  return cached(key, () => {
    const { element, context } = canvas(width, height);
    draw(context);
    const texture = new THREE.CanvasTexture(element);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    if (document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready
        .then(() => {
          context.clearRect(0, 0, width, height);
          draw(context);
          texture.needsUpdate = true;
        })
        .catch(() => undefined);
    }
    return texture;
  });
}

/** Roof sign of the training car: brand name in gold on black, learner "L" at each end. */
export function roofSignTexture(): THREE.Texture {
  return textTexture('roof-sign', 512, 128, (context) => {
    context.fillStyle = '#0b0b0b';
    context.fillRect(0, 0, 512, 128);
    context.strokeStyle = '#d4af37';
    context.lineWidth = 6;
    context.strokeRect(6, 6, 500, 116);
    // Learner plates
    for (const x of [18, 422]) {
      context.fillStyle = '#f5f3ee';
      context.fillRect(x, 22, 72, 84);
      context.fillStyle = '#c8102e';
      context.font = `800 72px ${DISPLAY_FONT}`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('L', x + 36, 68);
    }
    context.fillStyle = '#e5c76b';
    context.font = `800 46px ${DISPLAY_FONT}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('SRI BHANU', 256, 54);
    context.fillStyle = '#f5f3ee';
    context.font = `700 17px ${DISPLAY_FONT}`;
    context.fillText('MOTOR  DRIVING  SCHOOL', 256, 92);
  });
}

/** Learner plate: red L on white. */
export function learnerPlateTexture(): THREE.Texture {
  return textTexture('l-plate', 128, 128, (context) => {
    context.fillStyle = '#f5f3ee';
    context.fillRect(0, 0, 128, 128);
    context.fillStyle = '#c8102e';
    context.font = `800 104px ${DISPLAY_FONT}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('L', 64, 70);
  });
}

/** Roadside milestone marking each stage of the 30-day journey. */
export function milestoneTexture(label: string, sub: string): THREE.Texture {
  return textTexture(`milestone-${label}`, 256, 320, (context) => {
    context.fillStyle = '#f2efe8';
    context.fillRect(0, 0, 256, 320);
    context.fillStyle = '#d4af37';
    context.fillRect(0, 0, 256, 112);
    context.fillStyle = '#111111';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `800 44px ${DISPLAY_FONT}`;
    context.fillText('DAY', 128, 62);
    context.font = `800 112px ${DISPLAY_FONT}`;
    context.fillText(label, 128, 200);
    context.font = `700 26px ${DISPLAY_FONT}`;
    context.fillStyle = '#5b5b5b';
    context.fillText(sub, 128, 284);
  });
}

/** "START" painted on the practice ground. */
export function groundLabelTexture(text: string): THREE.Texture {
  return textTexture(`ground-${text}`, 512, 128, (context) => {
    context.clearRect(0, 0, 512, 128);
    context.fillStyle = 'rgba(245,243,238,0.92)';
    context.font = `800 96px ${DISPLAY_FONT}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 256, 70);
  });
}

/** Black-and-white kerb paint, as on Indian city roads. */
export function kerbTexture(): THREE.Texture {
  return cached('kerb', () => {
    const { element, context } = canvas(64, 8);
    context.fillStyle = '#e8e4da';
    context.fillRect(0, 0, 32, 8);
    context.fillStyle = '#151515';
    context.fillRect(32, 0, 32, 8);
    const texture = new THREE.CanvasTexture(element);
    texture.wrapS = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  });
}

/** Red-and-white stripes for practice barriers and poles. */
export function stripeTexture(colorA = '#c8102e', colorB = '#f2efe8'): THREE.Texture {
  return cached(`stripe-${colorA}-${colorB}`, () => {
    const { element, context } = canvas(64, 64);
    context.fillStyle = colorB;
    context.fillRect(0, 0, 64, 64);
    context.fillStyle = colorA;
    for (let i = -64; i < 128; i += 32) {
      context.beginPath();
      context.moveTo(i, 0);
      context.lineTo(i + 16, 0);
      context.lineTo(i + 16 + 64, 64);
      context.lineTo(i + 64, 64);
      context.closePath();
      context.fill();
    }
    const texture = new THREE.CanvasTexture(element);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  });
}
