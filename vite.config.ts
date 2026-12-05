import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { mediaManifest } from './vite/media-manifest.ts';
import { seoPlugin } from './vite/seo.ts';

export default defineConfig({
  plugins: [react(), tailwindcss(), mediaManifest(), seoPlugin()],
  build: {
    // Hashed build files go to /static (cached forever); owner media stays in /assets
    // (cached briefly) so replacing 1.jpg with a new 1.jpg shows up without renaming.
    assetsDir: 'static',
    chunkSizeWarningLimit: 1100,
    rolldownOptions: {
      output: {
        // Named, cacheable vendor chunks. The 3D libraries are only ever loaded by the
        // lazy 3D scenes, never by the first page load.
        codeSplitting: {
          // Without this, React would be pulled into the 3D chunk as a dependency of @react-three.
          includeDependenciesRecursively: false,
          groups: [
            {
              name: 'vendor-3d',
              test: /[\\/]node_modules[\\/](three|three-stdlib|@react-three|react-reconciler|its-fine|suspend-react|zustand|maath|meshline|troika-[\w-]+|camera-controls|@monogrid|stats-gl|stats\.js|detect-gpu|tunnel-rat|@use-gesture|hls\.js|@mediapipe|three-mesh-bvh|@dimforge)[\\/]/,
              priority: 30,
            },
            { name: 'vendor-react', test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 20 },
            { name: 'vendor-gsap', test: /[\\/]node_modules[\\/](gsap|@gsap)[\\/]/, priority: 10 },
            { name: 'scene-core', test: /[\\/]src[\\/]components[\\/]three[\\/](core[\\/]|VehicleModel)/, priority: 5 },
          ],
        },
      },
    },
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
