import * as THREE from 'three';
import { loader } from '../../../utils/loader';

let installed = false;

/** Reports three.js file loading (supplied GLB models) to the opening screen's progress bar. */
export function installLoadingBridge() {
  if (installed) return;
  installed = true;
  const manager = THREE.DefaultLoadingManager;
  manager.onStart = (_url, loaded, total) => loader.setAssetProgress(total ? loaded / total : 0);
  manager.onProgress = (_url, loaded, total) => loader.setAssetProgress(total ? loaded / total : 1);
  manager.onLoad = () => loader.setAssetProgress(1);
  manager.onError = () => loader.setAssetProgress(1);
}
