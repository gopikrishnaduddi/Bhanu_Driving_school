/**
 * CENTRAL ASSET CONFIGURATION
 * Every component gets file paths from here; nothing else hard-codes /assets/… paths.
 * The file lists come from the build-time scan of public/assets (see vite/media-manifest.ts),
 * so missing files simply resolve to null and the related feature falls back gracefully.
 */
import manifest from 'virtual:media-manifest';
import { mediaConfig } from './media';

const base = import.meta.env.BASE_URL;

export function assetUrl(path: string): string {
  return `${base}${path.replace(/^\/+/, '')}`;
}

export interface Photo {
  key: string;
  src: string;
  /** WebP srcset built at deploy time ("…-640.webp 640w, …"), empty in development. */
  srcSet: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
}

export interface Video {
  key: string;
  title: string;
  description?: string;
  sources: { src: string; type: string }[];
  poster: string | null;
}

const ownerKey = mediaConfig.ownerPortrait.trim();
const ownerImage = ownerKey ? manifest.images.find((image) => image.key === ownerKey) : undefined;

const photos: Photo[] = manifest.images
  .filter((image) => image !== ownerImage)
  .map((image) => {
    const details = mediaConfig.photos[image.key];
    return {
      key: image.key,
      src: assetUrl(image.src),
      srcSet: image.variants.map((variant) => `${assetUrl(variant.src)} ${variant.width}w`).join(', '),
      width: image.width,
      height: image.height,
      alt: details?.alt ?? `Photo ${image.key} from Sri Bhanu Motor Driving School`,
      caption: details?.caption,
    };
  });

const videos: Video[] = manifest.videos.map((video, index) => {
  const details = mediaConfig.videos[video.key];
  return {
    key: video.key,
    title: details?.title ?? `Training film ${String(index + 1).padStart(2, '0')}`,
    description: details?.description,
    sources: video.sources.map((source) => ({ ...source, src: assetUrl(source.src) })),
    poster: video.posterOptimized ? assetUrl(video.posterOptimized) : video.poster ? assetUrl(video.poster) : null,
  };
});

function pick(record: Record<string, string>, ...keys: string[]): string | null {
  for (const key of keys) {
    if (record[key]) return assetUrl(record[key]);
  }
  return null;
}

export const assets = {
  /** public/assets/branding/logo.svg (or .png/.webp). Null → the text logo is used. */
  logo: pick(manifest.branding, 'logo'),
  /** public/assets/models/alto.glb and wagonr.glb. Null → procedural placeholder models. */
  models: {
    alto: pick(manifest.models, 'alto'),
    wagonr: pick(manifest.models, 'wagonr'),
  },
  /** public/assets/audio/*. All null → the sound toggle is hidden. */
  audio: {
    engineStart: pick(manifest.audio, 'engine-start', 'engine'),
    gearShift: pick(manifest.audio, 'gear-shift', 'gear'),
    roadAmbient: pick(manifest.audio, 'road-ambient', 'ambient'),
  },
  ownerPortrait: ownerImage ? assetUrl(ownerImage.src) : null,
  photos,
  videos,
  hasAudio: Object.keys(manifest.audio).length > 0,
} as const;
