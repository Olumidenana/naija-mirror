import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { AvatarConfig } from '../types/avatar';
import { applyAfroComicStyle } from './toonStyle';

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

// Cache the parsed GLTF in memory so switching hair/skin/outfit/scenes is INSTANT (zero flash/glitch!)
const gltfCache = new Map<string, Promise<GLTF | null>>();

function getCachedGltf(url: string): Promise<GLTF | null> {
  if (url.startsWith('blob:')) {
    const loader = new GLTFLoader();
    return loader.loadAsync(url).catch(() => null);
  }
  const existing = gltfCache.get(url);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const headRes = await fetch(url, { method: 'HEAD' });
      if (!headRes.ok) return null;
      const loader = new GLTFLoader();
      return await loader.loadAsync(url);
    } catch {
      return null;
    }
  })();

  gltfCache.set(url, promise);
  return promise;
}

/**
 * Loads a real rigged 3D human .glb (Mixamo / Xbot / Ready Player Me) with skeletal animations,
 * clones it cleanly via SkeletonUtils, applies outfit & skin tones, mounts an expressive 3D face
 * + Nigerian hair/headwear flush onto the Head bone, and blends Idle / Walk / Run / Crouch!
 */
export async function loadRiggedGLB(
  url: string,
  config?: AvatarConfig
): Promise<LoadedGLBAvatar | null> {
  try {
    const gltf = await getCachedGltf(url);
    if (!gltf) return null;

    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const model = SkeletonUtils.clone(gltf.scene) as THREE.Group;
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

    // Mount expressive 3D Face (eyes, brows, mouth) + Nigerian Hair / Caps flush onto the Head bone!
    if (config) {
      root.updateMatrixWorld(true);
      let headBone: THREE.Object3D | null = null;
      model.traverse((obj) => {
        if (!headBone && (obj as THREE.Bone).isBone && /head$/i.test(obj.name)) {
          headBone = obj;
        }
      });

      const faceGroup = new THREE.Group();
      const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.15 });
      const pupilMat = new THREE.MeshStandardMaterial({ color: '#09090B', roughness: 0.1 });
      const browMat = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.85 });
      const mouthMat = new THREE.MeshStandardMaterial({ color: '#2B1610', roughness: 0.7 });
      const hairMat = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.88 });

      const expr = config.expression ?? 'smile';
      const eyeH = expr === 'sleepy' ? 0.015 : expr === 'surprised' ? 0.044 : 0.032;
      const browTilt =
        expr === 'stressed' ? -0.32 : expr === 'surprised' ? 0.2 : expr === 'serious' ? -0.18 : -0.05;

      // Eyes & Eyebrows placed cleanly proud of the front face surface (+Z = 0.125m)
      [-1, 1].forEach((side) => {
        const sclera = new THREE.Mesh(new THREE.BoxGeometry(0.055, eyeH, 0.022), eyeWhiteMat);
        sclera.position.set(side * 0.046, 0.026, 0.124);
        faceGroup.add(sclera);

        const pupil = new THREE.Mesh(
          new THREE.BoxGeometry(0.026, Math.min(0.028, eyeH), 0.026),
          pupilMat
        );
        pupil.position.set(side * 0.046, 0.026, 0.13);
        faceGroup.add(pupil);

        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.016, 0.022), browMat);
        brow.position.set(side * 0.046, expr === 'surprised' ? 0.068 : 0.056, 0.128);
        brow.rotation.z = side * browTilt;
        faceGroup.add(brow);
      });

      // Expression-driven Mouth
      if (expr === 'surprised') {
        const oMouth = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 8, 16), mouthMat);
        oMouth.position.set(0, -0.048, 0.128);
        faceGroup.add(oMouth);
      } else if (expr === 'smile') {
        const smileArc = new THREE.Mesh(
          new THREE.TorusGeometry(0.038, 0.009, 8, 16, Math.PI),
          mouthMat
        );
        smileArc.rotation.z = Math.PI;
        smileArc.position.set(0, -0.042, 0.128);
        faceGroup.add(smileArc);
      } else {
        const flatMouth = new THREE.Mesh(
          new THREE.BoxGeometry(expr === 'stressed' ? 0.072 : 0.054, 0.013, 0.018),
          mouthMat
        );
        flatMouth.position.set(0, -0.048, 0.126);
        faceGroup.add(flatMouth);
      }

      // Authentic Nigerian Hair & Traditional Caps (flush on the skull!)
      if (config.headwear === 'afro') {
        const afro = new THREE.Mesh(new THREE.SphereGeometry(0.175, 22, 18), hairMat);
        afro.scale.set(1.08, 0.96, 1.05);
        afro.position.set(0, 0.115, -0.02);
        faceGroup.add(afro);
      } else if (config.headwear === 'lowcut') {
        const fade = new THREE.Mesh(
          new THREE.SphereGeometry(0.138, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
          hairMat
        );
        fade.position.set(0, 0.045, -0.008);
        faceGroup.add(fade);
      } else if (config.headwear === 'fila') {
        const fila = new THREE.Mesh(
          new THREE.CylinderGeometry(0.115, 0.132, 0.15, 20),
          new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.55 })
        );
        fila.position.set(0.028, 0.165, -0.008);
        fila.rotation.z = -0.28;
        faceGroup.add(fila);
      } else if (config.headwear === 'zanna') {
        const zanna = new THREE.Mesh(
          new THREE.CylinderGeometry(0.122, 0.13, 0.13, 22),
          new THREE.MeshStandardMaterial({ color: '#10B981', roughness: 0.5 })
        );
        zanna.position.set(0, 0.16, -0.005);
        faceGroup.add(zanna);
        const band = new THREE.Mesh(
          new THREE.TorusGeometry(0.126, 0.014, 10, 24),
          new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.4 })
        );
        band.rotation.x = Math.PI / 2;
        band.position.set(0, 0.11, -0.005);
        faceGroup.add(band);
      } else if (config.headwear === 'redcap') {
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.112, 0.128, 0.125, 22),
          new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.5 })
        );
        cap.position.set(0, 0.16, -0.005);
        faceGroup.add(cap);
      } else if (config.headwear === 'bucket') {
        const bMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.65 });
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.13, 0.105, 20), bMat);
        crown.position.set(0, 0.155, -0.005);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.21, 0.025, 24), bMat);
        brim.position.set(0, 0.105, -0.005);
        faceGroup.add(crown, brim);
      }

      if (headBone) {
        const hb = headBone as THREE.Object3D;
        const worldScale = new THREE.Vector3();
        hb.getWorldScale(worldScale);
        const invScale = worldScale.y > 0.0001 ? 1 / worldScale.y : 1;
        faceGroup.scale.setScalar(invScale);
        faceGroup.position.set(0, 0.1 * invScale, 0);
        hb.add(faceGroup);
      } else {
        // Fallback: attach at exact top of normalized 2.05m head
        faceGroup.position.set(0, 1.84, 0);
        bodyGroup.add(faceGroup);
      }
    }

    // Apply bold 3-band Afro-Comic cel-shading to the rigged human, face & Nigerian headwear!
    applyAfroComicStyle(root, { addInkEdges: false });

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
