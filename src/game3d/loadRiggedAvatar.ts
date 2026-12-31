import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface LoadedGLBAvatar {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  walkAction: THREE.AnimationAction | null;
  idleAction: THREE.AnimationAction | null;
  setMoving: (isMoving: boolean) => void;
  update: (dt: number) => void;
}

/**
 * Loads any rigged 3D human .glb (Mixamo, Ready Player Me, Blender) from a URL or blob URL,
 * auto-normalizes its height to 2.0 world units (matching Nigerian Danfos & buildings),
 * and sets up smooth Idle <-> Walk/Run skeletal animation blending.
 */
export async function loadRiggedGLB(url: string): Promise<LoadedGLBAvatar | null> {
  try {
    if (!url.startsWith('blob:')) {
      const headRes = await fetch(url, { method: 'HEAD' });
      if (!headRes.ok) return null;
    }

    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url);

    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const model = gltf.scene;
    model.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    // Auto-normalize height to ~2.05 units and ground feet at y = 0
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const targetHeight = 2.05;
    if (size.y > 0.001) {
      const scale = targetHeight / size.y;
      model.scale.setScalar(scale);
    }
    const scaledBox = new THREE.Box3().setFromObject(model);
    model.position.y -= scaledBox.min.y;
    bodyGroup.add(model);

    let mixer: THREE.AnimationMixer | null = null;
    let walkAction: THREE.AnimationAction | null = null;
    let idleAction: THREE.AnimationAction | null = null;
    let currentlyMoving = false;

    if (gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
      const walkClip =
        gltf.animations.find((c) => /walk|run|jog|move/i.test(c.name)) ?? gltf.animations[0];
      const idleClip =
        gltf.animations.find((c) => /idle|stand|breath/i.test(c.name)) ?? gltf.animations[0];

      walkAction = mixer.clipAction(walkClip);
      idleAction = mixer.clipAction(idleClip);
      idleAction.play();
    }

    const setMoving = (isMoving: boolean) => {
      if (isMoving === currentlyMoving || !walkAction || !idleAction) return;
      currentlyMoving = isMoving;
      if (walkAction === idleAction) {
        walkAction.timeScale = isMoving ? 1.15 : 0.25;
        return;
      }
      if (isMoving) {
        walkAction.reset().fadeIn(0.18).play();
        idleAction.fadeOut(0.18);
      } else {
        idleAction.reset().fadeIn(0.2).play();
        walkAction.fadeOut(0.2);
      }
    };

    const update = (dt: number) => {
      if (mixer) mixer.update(dt);
    };

    return { root, bodyGroup, mixer, walkAction, idleAction, setMoving, update };
  } catch {
    return null;
  }
}
