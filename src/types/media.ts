/**
 * Shape of the media manifest that the build generates from the files in
 * `public/assets`. Shared by the Vite plugin (Node) and the website (browser),
 * so it must not import anything platform-specific.
 */

export type MediaFolder = 'images' | 'videos' | 'models' | 'audio' | 'branding';

export interface ImageVariant {
  /** Path relative to the site root, without a leading slash. */
  src: string;
  width: number;
}

export interface ManifestImage {
  /** File name as uploaded, e.g. `1.jpg`. */
  file: string;
  /** File name without extension, e.g. `1`. Used to look up captions. */
  key: string;
  /** Path relative to the site root, without a leading slash. */
  src: string;
  /** Intrinsic size (0 when it could not be read), used to reserve space and avoid layout shift. */
  width: number;
  height: number;
  /** Resized WebP copies generated at build time (empty in development). */
  variants: ImageVariant[];
}

export interface ManifestVideoSource {
  src: string;
  type: 'video/mp4' | 'video/webm';
}

export interface ManifestVideo {
  /** File name without extension, e.g. `1` for `1.mp4`. */
  key: string;
  /** WebM first (smaller), then MP4 (plays everywhere). */
  sources: ManifestVideoSource[];
  /** Optional poster: an image with the same name in the videos folder, e.g. `1.jpg`. */
  poster: string | null;
  /** WebP copy of the poster generated at build time, if any. */
  posterOptimized: string | null;
}

export interface MediaManifest {
  images: ManifestImage[];
  videos: ManifestVideo[];
  /** Lower-case base name → path, e.g. `alto` → `assets/models/alto.glb`. */
  models: Record<string, string>;
  audio: Record<string, string>;
  branding: Record<string, string>;
  /** Problems found while scanning (unsupported formats, very large files). */
  warnings: string[];
}
