import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import type {
  ImageVariant,
  ManifestImage,
  ManifestVideo,
  ManifestVideoSource,
  MediaFolder,
  MediaManifest,
} from '../src/types/media.ts';

/**
 * Media manifest
 * --------------
 * The owner uploads photos as `public/assets/images/1.jpg, 2.jpg …` and videos as
 * `public/assets/videos/1.mp4, 2.mp4 …`. A static site cannot list a folder at
 * runtime, so this plugin scans `public/assets` when the site is built (and live
 * while `npm run dev` runs) and exposes the result as `virtual:media-manifest`.
 * Adding or removing a file therefore needs no code change: rebuild and it shows up.
 *
 * In production builds, photos and video posters are also converted to resized
 * WebP copies (640/1280/1920 px wide) so phones never download full camera files.
 */

export const MEDIA_FOLDERS: MediaFolder[] = ['images', 'videos', 'models', 'audio', 'branding'];

/** Accepted extensions per folder, in order of preference when two files share a name. */
export const SUPPORTED: Record<MediaFolder, readonly string[]> = {
  images: ['.webp', '.avif', '.jpg', '.jpeg', '.png'],
  videos: ['.webm', '.mp4'],
  models: ['.glb', '.gltf'],
  audio: ['.mp3', '.m4a', '.ogg', '.wav'],
  branding: ['.svg', '.webp', '.png', '.jpg', '.jpeg'],
};

export const VARIANT_WIDTHS = [640, 1280, 1920];
const POSTER_WIDTH = 1280;
const POSTER_EXTENSIONS = ['.webp', '.avif', '.jpg', '.jpeg', '.png'];
/** Files that may sit next to a .gltf and are not media in their own right. */
const GLTF_COMPANIONS = ['.bin', '.ktx2', '.basis', '.png', '.jpg', '.jpeg', '.webp'];

/** Size above which the build prints a compression reminder. */
const SIZE_HINTS: Partial<Record<MediaFolder, number>> = {
  images: 4 * 1024 * 1024,
  videos: 40 * 1024 * 1024,
  models: 8 * 1024 * 1024,
  audio: 2 * 1024 * 1024,
};

const IGNORED = /^(\.|readme|thumbs\.db$|desktop\.ini$)/i;

export interface ListedFile {
  name: string;
  size: number;
}

export type MediaListing = Record<MediaFolder, ListedFile[]>;

export interface Dimensions {
  width: number;
  height: number;
}

export interface BuildOptions {
  /** Reads an image's intrinsic size. */
  measure?: (folder: MediaFolder, file: string) => Dimensions | null;
  /** Plan resized WebP copies (production builds only). */
  optimize?: boolean;
}

export interface OptimizeJob {
  sourceFolder: MediaFolder;
  sourceFile: string;
  /** Output path inside dist, without a leading slash. */
  output: string;
  width: number;
}

export function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });
}

function splitName(file: string): { key: string; ext: string } {
  const ext = path.extname(file);
  return { key: file.slice(0, file.length - ext.length), ext: ext.toLowerCase() };
}

function publicPath(folder: string, file: string): string {
  return `assets/${folder}/${encodeURIComponent(file)}`;
}

/** Group files by base name and keep the preferred format for each name. */
function pickPreferred(files: ListedFile[], preference: readonly string[]): Map<string, string> {
  const chosen = new Map<string, string>();
  for (const { name } of files) {
    const { key, ext } = splitName(name);
    if (!preference.includes(ext)) continue;
    const current = chosen.get(key);
    if (!current || preference.indexOf(ext) < preference.indexOf(splitName(current).ext)) {
      chosen.set(key, name);
    }
  }
  return chosen;
}

function toRecord(folder: MediaFolder, files: ListedFile[]): Record<string, string> {
  const record: Record<string, string> = {};
  for (const [key, file] of pickPreferred(files, SUPPORTED[folder])) {
    record[key.toLowerCase()] = publicPath(folder, file);
  }
  return record;
}

/** Widths to generate for an image of the given width (never upscales). */
export function variantWidths(width: number): number[] {
  if (!width) return [];
  const widths = VARIANT_WIDTHS.filter((candidate) => candidate < width);
  if (width <= VARIANT_WIDTHS[VARIANT_WIDTHS.length - 1]) widths.push(width);
  return [...new Set(widths)];
}

/** Pure function: turns a folder listing into the manifest (and the optimisation jobs). Unit-tested. */
export function buildManifest(listing: MediaListing, options: BuildOptions = {}): { manifest: MediaManifest; jobs: OptimizeJob[] } {
  const warnings: string[] = [];
  const jobs: OptimizeJob[] = [];

  for (const folder of MEDIA_FOLDERS) {
    for (const file of listing[folder]) {
      const { ext } = splitName(file.name);
      const acceptedHere =
        SUPPORTED[folder].includes(ext) ||
        (folder === 'videos' && POSTER_EXTENSIONS.includes(ext)) ||
        (folder === 'models' && GLTF_COMPANIONS.includes(ext));
      if (!acceptedHere) {
        warnings.push(
          `public/assets/${folder}/${file.name} is not a supported format and was skipped (use ${SUPPORTED[folder].join(', ')}).`,
        );
        continue;
      }
      const limit = SIZE_HINTS[folder];
      if (limit && file.size > limit) {
        const mb = (file.size / 1024 / 1024).toFixed(1);
        warnings.push(`public/assets/${folder}/${file.name} is ${mb} MB. Compress it for faster loading (see ASSETS.md).`);
      }
    }
  }

  const images: ManifestImage[] = [...pickPreferred(listing.images, SUPPORTED.images)]
    .sort(([a], [b]) => naturalCompare(a, b))
    .map(([key, file]) => {
      const size = options.measure?.('images', file) ?? null;
      const width = size?.width ?? 0;
      const height = size?.height ?? 0;
      const variants: ImageVariant[] = [];
      if (options.optimize) {
        for (const variantWidth of variantWidths(width)) {
          const output = `assets/images/optimized/${key}-${variantWidth}.webp`;
          jobs.push({ sourceFolder: 'images', sourceFile: file, output, width: variantWidth });
          variants.push({ src: `assets/images/optimized/${encodeURIComponent(key)}-${variantWidth}.webp`, width: variantWidth });
        }
      }
      return { key, file, src: publicPath('images', file), width, height, variants };
    });

  const webmFiles = pickPreferred(listing.videos, ['.webm']);
  const mp4Files = pickPreferred(listing.videos, ['.mp4']);
  const posterFiles = pickPreferred(listing.videos, POSTER_EXTENSIONS);
  const videoKeys = new Set([...webmFiles.keys(), ...mp4Files.keys()]);

  const videos: ManifestVideo[] = [...videoKeys].sort(naturalCompare).map((key) => {
    const sources: ManifestVideoSource[] = [];
    const webm = webmFiles.get(key);
    const mp4 = mp4Files.get(key);
    if (webm) sources.push({ src: publicPath('videos', webm), type: 'video/webm' });
    if (mp4) sources.push({ src: publicPath('videos', mp4), type: 'video/mp4' });
    const poster = posterFiles.get(key);
    let posterOptimized: string | null = null;
    if (poster && options.optimize) {
      const size = options.measure?.('videos', poster);
      const width = Math.min(POSTER_WIDTH, size?.width || POSTER_WIDTH);
      jobs.push({ sourceFolder: 'videos', sourceFile: poster, output: `assets/videos/optimized/${key}-poster.webp`, width });
      posterOptimized = `assets/videos/optimized/${encodeURIComponent(key)}-poster.webp`;
    }
    return { key, sources, poster: poster ? publicPath('videos', poster) : null, posterOptimized };
  });

  return {
    manifest: {
      images,
      videos,
      models: toRecord('models', listing.models),
      audio: toRecord('audio', listing.audio),
      branding: toRecord('branding', listing.branding),
      warnings,
    },
    jobs,
  };
}

/** Reads `public/assets/*` from disk. Missing folders are treated as empty. */
export function readListing(assetsDir: string): MediaListing {
  const listing = {} as MediaListing;
  for (const folder of MEDIA_FOLDERS) {
    const dir = path.join(assetsDir, folder);
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      entries = [];
    }
    listing[folder] = entries
      .filter((entry) => entry.isFile() && !IGNORED.test(entry.name))
      .map((entry) => ({ name: entry.name, size: fs.statSync(path.join(dir, entry.name)).size }));
  }
  return listing;
}

type SizeReader = (input: Uint8Array) => { width?: number; height?: number; orientation?: number };

function createMeasure(assetsDir: string, imageSize: SizeReader | null) {
  return (folder: MediaFolder, file: string): Dimensions | null => {
    if (!imageSize) return null;
    try {
      const result = imageSize(fs.readFileSync(path.join(assetsDir, folder, file)));
      if (!result.width || !result.height) return null;
      // EXIF orientations 5–8 are rotated by 90°: browsers display them swapped.
      const rotated = (result.orientation ?? 1) >= 5;
      return rotated ? { width: result.height, height: result.width } : { width: result.width, height: result.height };
    } catch {
      return null;
    }
  };
}

const VIRTUAL_ID = 'virtual:media-manifest';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

export function mediaManifest(): Plugin {
  let root = process.cwd();
  let isBuild = false;
  let jobs: OptimizeJob[] = [];

  return {
    name: 'sri-bhanu:media-manifest',
    configResolved(config) {
      root = config.root;
      isBuild = config.command === 'build';
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    async load(id) {
      if (id !== RESOLVED_ID) return undefined;
      const assetsDir = path.join(root, 'public', 'assets');
      let imageSize: SizeReader | null = null;
      try {
        imageSize = (await import('image-size')).imageSize as SizeReader;
      } catch {
        imageSize = null;
      }
      let canOptimize = false;
      if (isBuild) {
        try {
          await import('sharp');
          canOptimize = true;
        } catch {
          this.warn('sharp is not available: photos will be served at their original size.');
        }
      }
      const result = buildManifest(readListing(assetsDir), {
        measure: createMeasure(assetsDir, imageSize),
        optimize: canOptimize,
      });
      jobs = result.jobs;
      for (const warning of result.manifest.warnings) this.warn(warning);
      return `export default ${JSON.stringify(result.manifest, null, 2)};\n`;
    },
    async generateBundle() {
      if (!jobs.length) return;
      const sharp = (await import('sharp')).default;
      const assetsDir = path.join(root, 'public', 'assets');
      for (const job of jobs) {
        try {
          const source = path.join(assetsDir, job.sourceFolder, job.sourceFile);
          const buffer = await sharp(source)
            .rotate()
            .resize({ width: job.width, withoutEnlargement: true })
            .webp({ quality: 78, effort: 4 })
            .toBuffer();
          this.emitFile({ type: 'asset', fileName: job.output, source: buffer });
        } catch (error) {
          this.warn(`Could not optimise ${job.sourceFolder}/${job.sourceFile}: ${(error as Error).message}`);
        }
      }
    },
    configureServer(server) {
      const assetsDir = path.join(root, 'public', 'assets');
      const refresh = (file: string) => {
        if (!path.resolve(file).startsWith(assetsDir)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.add(assetsDir);
      server.watcher.on('add', refresh);
      server.watcher.on('unlink', refresh);
    },
  };
}
