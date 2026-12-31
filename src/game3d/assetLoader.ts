import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const modelCache = new Map<string, Promise<GLTF | null>>();

function getCachedModel(url: string): Promise<GLTF | null> {
  const existing = modelCache.get(url);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const head = await fetch(url, { method: 'HEAD' });
      if (!head.ok) return null;
      const loader = new GLTFLoader();
      return await loader.loadAsync(url);
    } catch {
      return null;
    }
  })();

  modelCache.set(url, promise);
  return promise;
}

/**
 * Loads a real artist-sculpted .glb 3D model (from Blender, Kenney, Quaternius, Khronos, VRoid),
 * caches it in memory, auto-normalizes its longest horizontal axis to `targetLength`,
 * grounds its tires/base cleanly at y = 0, and replaces placeholder procedural geometry inside `hostGroup`!
 */
export async function upgradeGroupWithGLB(
  hostGroup: THREE.Group,
  url: string,
  options: {
    targetLength: number;
    rotateY?: number;
    tintHex?: string;
  }
): Promise<boolean> {
  const gltf = await getCachedModel(url);
  if (!gltf) return false;

  const clone = gltf.scene.clone(true);
  if (options.rotateY) {
    clone.rotation.y = options.rotateY;
  }

  clone.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (options.tintHex && mesh.material) {
        const tint = new THREE.Color(options.tintHex);
        const applyTint = (m: THREE.Material) => {
          const clonedMat = m.clone();
          if (
            (clonedMat instanceof THREE.MeshStandardMaterial ||
              clonedMat instanceof THREE.MeshPhysicalMaterial) &&
            !/wheel|tire|glass|window|lamp|light/i.test(mesh.name)
          ) {
            clonedMat.color.lerp(tint, 0.55);
          }
          return clonedMat;
        };
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map(applyTint)
          : applyTint(mesh.material);
      }
    }
  });

  // Measure & auto-normalize to targetLength along X/Z, then ground tires cleanly at y = 0!
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxHoriz = Math.max(size.x, size.z);
  if (maxHoriz > 0.001) {
    const scale = options.targetLength / maxHoriz;
    clone.scale.setScalar(scale);
  }

  clone.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(clone);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y -= scaledBox.min.y;

  // Swap out placeholder procedural geometry inside hostGroup for the sculpted .glb!
  while (hostGroup.children.length > 0) {
    hostGroup.remove(hostGroup.children[0]);
  }
  hostGroup.add(clone);
  return true;
}
