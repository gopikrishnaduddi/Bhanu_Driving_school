import { describe, expect, it } from 'vitest';
import { buildManifest, naturalCompare, variantWidths, type MediaListing } from '../../vite/media-manifest';

function listing(partial: Partial<Record<keyof MediaListing, string[]>>): MediaListing {
  const toFiles = (names: string[] = []) => names.map((name) => ({ name, size: 1000 }));
  return {
    images: toFiles(partial.images),
    videos: toFiles(partial.videos),
    models: toFiles(partial.models),
    audio: toFiles(partial.audio),
    branding: toFiles(partial.branding),
  };
}

describe('buildManifest', () => {
  it('is empty (and valid) when nothing has been uploaded yet', () => {
    const { manifest, jobs } = buildManifest(listing({}));
    expect(manifest).toEqual({ images: [], videos: [], models: {}, audio: {}, branding: {}, warnings: [] });
    expect(jobs).toEqual([]);
  });

  it('orders numbered photos naturally: 1, 2, 10', () => {
    const { manifest } = buildManifest(listing({ images: ['10.jpg', '2.jpg', '1.jpg'] }));
    expect(manifest.images.map((image) => image.file)).toEqual(['1.jpg', '2.jpg', '10.jpg']);
    expect(manifest.images[0].src).toBe('assets/images/1.jpg');
  });

  it('keeps one file per number, preferring WebP, and accepts upper-case extensions', () => {
    const { manifest } = buildManifest(listing({ images: ['1.JPG', '1.webp', '2.PNG'] }));
    expect(manifest.images.map((image) => image.file)).toEqual(['1.webp', '2.PNG']);
  });

  it('warns about unsupported files instead of failing', () => {
    const { manifest } = buildManifest(listing({ images: ['IMG_0001.HEIC', '1.jpg'], videos: ['clip.mov'] }));
    expect(manifest.images).toHaveLength(1);
    expect(manifest.warnings).toHaveLength(2);
    expect(manifest.warnings[0]).toContain('IMG_0001.HEIC');
  });

  it('groups video formats and an optional poster by number', () => {
    const { manifest } = buildManifest(listing({ videos: ['2.mp4', '1.mp4', '1.webm', '1.jpg'] }));
    expect(manifest.videos).toEqual([
      {
        key: '1',
        sources: [
          { src: 'assets/videos/1.webm', type: 'video/webm' },
          { src: 'assets/videos/1.mp4', type: 'video/mp4' },
        ],
        poster: 'assets/videos/1.jpg',
        posterOptimized: null,
      },
      { key: '2', sources: [{ src: 'assets/videos/2.mp4', type: 'video/mp4' }], poster: null, posterOptimized: null },
    ]);
  });

  it('finds models, sounds and the logo by name', () => {
    const { manifest } = buildManifest(
      listing({
        models: ['alto.glb', 'WagonR.gltf', 'WagonR.bin'],
        audio: ['engine-start.mp3', 'gear-shift.wav'],
        branding: ['logo.png', 'logo.svg'],
      }),
    );
    expect(manifest.models).toEqual({ alto: 'assets/models/alto.glb', wagonr: 'assets/models/WagonR.gltf' });
    expect(manifest.audio).toEqual({ 'engine-start': 'assets/audio/engine-start.mp3', 'gear-shift': 'assets/audio/gear-shift.wav' });
    expect(manifest.branding).toEqual({ logo: 'assets/branding/logo.svg' });
    expect(manifest.warnings).toEqual([]);
  });

  it('URL-encodes file names with spaces', () => {
    const { manifest } = buildManifest(listing({ images: ['my photo.jpg'] }));
    expect(manifest.images[0].src).toBe('assets/images/my%20photo.jpg');
  });

  it('plans resized WebP copies in production builds', () => {
    const { manifest, jobs } = buildManifest(listing({ images: ['1.jpg', '2.jpg'] }), {
      optimize: true,
      measure: (_folder, file) => (file === '1.jpg' ? { width: 4000, height: 3000 } : { width: 900, height: 1200 }),
    });
    expect(manifest.images[0].variants.map((variant) => variant.width)).toEqual([640, 1280, 1920]);
    expect(manifest.images[1].variants.map((variant) => variant.width)).toEqual([640, 900]);
    expect(manifest.images[0].width).toBe(4000);
    expect(jobs).toHaveLength(5);
    expect(jobs[0]).toEqual({ sourceFolder: 'images', sourceFile: '1.jpg', output: 'assets/images/optimized/1-640.webp', width: 640 });
  });
});

describe('helpers', () => {
  it('never upscales', () => {
    expect(variantWidths(0)).toEqual([]);
    expect(variantWidths(500)).toEqual([500]);
    expect(variantWidths(1280)).toEqual([640, 1280]);
    expect(variantWidths(5000)).toEqual([640, 1280, 1920]);
  });
  it('compares numbers naturally', () => {
    expect(['10', '9', '1'].sort(naturalCompare)).toEqual(['1', '9', '10']);
  });
});
