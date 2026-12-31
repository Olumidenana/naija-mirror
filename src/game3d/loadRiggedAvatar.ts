import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { AvatarConfig } from '../types/avatar';

export interface LoadedGLBAvatar {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  walkAction: THREE.AnimationAction | null;
  runAction: THREE.AnimationAction | null;
  idleAction: THREE.AnimationAction | null;
  setMoving: (isMoving: boolean, posture?: 'walk' | 'sprint' | 'crouch') => void;
  update: (dt: number) => void;
}

/**
 * Loads a real rigged 3D human .glb (Mixamo / Xbot / Ready Player Me) with skeletal animations,
 * applies the player's chosen outfit & skin tones, auto-normalizes height to 2.05 world units,
 * and blends smoothly between Idle, Walk, Run, and Crouch postures!
 */
export async function loadRiggedGLB(
  url: string,
  config?: AvatarConfig
): Promise<LoadedGLBAvatar | null> {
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
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (config && mesh.material) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          if (/surface|body|cloth|shirt|suit/i.test(mesh.name)) {
            mat.color.set(config.outfitColor);
            mat.roughness = 0.42;
            mat.metalness = 0.15;
          } else if (/joint|skin|head/i.test(mesh.name)) {
            mat.color.set(config.skinTone);
            mat.roughness = 0.52;
            mat.metalness = 0.08;
          }
          mesh.material = mat;
        }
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
    let runAction: THREE.AnimationAction | null = null;
    let idleAction: THREE.AnimationAction | null = null;
    let currentState: 'idle' | 'walk' | 'run' = 'idle';

    if (gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
      const walkClip =
        gltf.animations.find((c) => /^walk$/i.test(c.name)) ??
        gltf.animations.find((c) => /walk|jog|move/i.test(c.name)) ??
        gltf.animations[0];
      const runClip =
        gltf.animations.find((c) => /^run$/i.test(c.name)) ??
        gltf.animations.find((c) => /run|sprint/i.test(c.name)) ??
        walkClip;
      const idleClip =
        gltf.animations.find((c) => /^idle$/i.test(c.name)) ??
        gltf.animations.find((c) => /idle|stand|breath/i.test(c.name)) ??
        gltf.animations[0];

      walkAction = mixer.clipAction(walkClip);
      runAction = mixer.clipAction(runClip);
      idleAction = mixer.clipAction(idleClip);
      idleAction.play();
    }

    const setMoving = (isMoving: boolean, posture: 'walk' | 'sprint' | 'crouch' = 'walk') => {
      const isCrouch = posture === 'crouch';
      bodyGroup.scale.y = THREE.MathUtils.lerp(bodyGroup.scale.y, isCrouch ? 0.72 : 1.0, 0.25);

      const nextState: 'idle' | 'walk' | 'run' = !isMoving
        ? 'idle'
        : posture === 'sprint'
        ? 'run'
        : 'walk';

      if (nextState === currentState || !walkAction || !idleAction || !runAction) return;
      const prevAction =
        currentState === 'idle' ? idleAction : currentState === 'run' ? runAction : walkAction;
      const nextAction =
        nextState === 'idle' ? idleAction : nextState === 'run' ? runAction : walkAction;
      currentState = nextState;

      if (prevAction !== nextAction) {
        nextAction.reset().fadeIn(0.16).play();
        prevAction.fadeOut(0.16);
      }
      if (walkAction) walkAction.timeScale = isCrouch ? 0.75 : 1.15;
    };

    const update = (dt: number) => {
      if (mixer) mixer.update(dt);
    };

    return { root, bodyGroup, mixer, walkAction, runAction, idleAction, setMoving, update };
  } catch {
    return null;
  }
}
