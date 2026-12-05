/// <reference types="vite/client" />

declare module 'virtual:media-manifest' {
  const manifest: import('./types/media').MediaManifest;
  export default manifest;
}

interface ImportMetaEnv {
  readonly VITE_SITE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
