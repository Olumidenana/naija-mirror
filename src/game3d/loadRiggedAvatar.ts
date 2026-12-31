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

    // Attach expressive 3D Face (eyes, brows, mouth) + customizable Nigerian Hair / Headwear to the Head bone!
    if (config) {
      model.updateMatrixWorld(true);
      let headBone: THREE.Object3D | null = null;
      model.traverse((obj) => {
        if (!headBone && obj.type === 'Bone' && /head$/i.test(obj.name)) {
          headBone = obj;
        }
      });

      if (headBone) {
        const hb = headBone as THREE.Object3D;
        const worldScale = new THREE.Vector3();
        hb.getWorldScale(worldScale);
        // Convert world meters back to bone-local units (Mixamo bones are often 100x cm scale)
        const invScale = worldScale.y > 0.0001 ? 1 / worldScale.y : 1;

        const faceGroup = new THREE.Group();
        faceGroup.scale.setScalar(invScale);
        // Center on the sculpted head volume (slightly above neck joint)
        faceGroup.position.set(0, 0.11 * invScale, 0);

        const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.15 });
        const pupilMat = new THREE.MeshStandardMaterial({ color: '#09090B', roughness: 0.1 });
        const browMat = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.85 });
        const mouthMat = new THREE.MeshStandardMaterial({ color: '#2B1610', roughness: 0.7 });
        const hairMat = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.88 });

        const expr = config.expression ?? 'smile';
        const eyeH = expr === 'sleepy' ? 0.012 : expr === 'surprised' ? 0.036 : 0.026;
        const browTilt =
          expr === 'stressed' ? -0.32 : expr === 'surprised' ? 0.2 : expr === 'serious' ? -0.18 : -0.05;

        // Expressive Eyes & Eyebrows placed cleanly on the front face plane (+Z)
        [-1, 1].forEach((side) => {
          const sclera = new THREE.Mesh(new THREE.BoxGeometry(0.048, eyeH, 0.018), eyeWhiteMat);
          sclera.position.set(side * 0.042, 0.022, 0.105);
          faceGroup.add(sclera);

          const pupil = new THREE.Mesh(
            new THREE.BoxGeometry(0.022, Math.min(0.024, eyeH), 0.022),
            pupilMat
          );
          pupil.position.set(side * 0.042, 0.022, 0.11);
          faceGroup.add(pupil);

          const brow = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.013, 0.018), browMat);
          brow.position.set(side * 0.042, expr === 'surprised' ? 0.058 : 0.048, 0.11);
          brow.rotation.z = side * browTilt;
          faceGroup.add(brow);
        });

        // Expression-driven Mouth
        if (expr === 'surprised') {
          const oMouth = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 8, 16), mouthMat);
          oMouth.position.set(0, -0.045, 0.112);
          faceGroup.add(oMouth);
        } else if (expr === 'smile') {
          const smileArc = new THREE.Mesh(
            new THREE.TorusGeometry(0.032, 0.007, 8, 16, Math.PI),
            mouthMat
          );
          smileArc.rotation.z = Math.PI;
          smileArc.position.set(0, -0.04, 0.112);
          faceGroup.add(smileArc);
        } else {
          const flatMouth = new THREE.Mesh(
            new THREE.BoxGeometry(expr === 'stressed' ? 0.065 : 0.048, 0.011, 0.014),
            mouthMat
          );
          flatMouth.position.set(0, -0.046, 0.11);
          faceGroup.add(flatMouth);
        }

        // Authentic Nigerian Hair & Traditional Headwear!
        if (config.headwear === 'afro') {
          const afro = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 18), hairMat);
          afro.scale.set(1.08, 0.96, 1.04);
          afro.position.set(0, 0.1, -0.025);
          faceGroup.add(afro);
        } else if (config.headwear === 'lowcut') {
          const fade = new THREE.Mesh(
            new THREE.SphereGeometry(0.125, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
            hairMat
          );
          fade.position.set(0, 0.04, -0.01);
          faceGroup.add(fade);
        } else if (config.headwear === 'fila') {
          const fila = new THREE.Mesh(
            new THREE.CylinderGeometry(0.105, 0.12, 0.13, 20),
            new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.55 })
          );
          fila.position.set(0.025, 0.15, -0.01);
          fila.rotation.z = -0.28;
          faceGroup.add(fila);
        } else if (config.headwear === 'zanna') {
          const zanna = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.118, 0.115, 22),
            new THREE.MeshStandardMaterial({ color: '#10B981', roughness: 0.5 })
          );
          zanna.position.set(0, 0.145, -0.005);
          faceGroup.add(zanna);
          const band = new THREE.Mesh(
            new THREE.TorusGeometry(0.115, 0.012, 10, 24),
            new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.4 })
          );
          band.rotation.x = Math.PI / 2;
          band.position.set(0, 0.1, -0.005);
          faceGroup.add(band);
        } else if (config.headwear === 'redcap') {
          const cap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.1, 0.115, 0.11, 22),
            new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.5 })
          );
          cap.position.set(0, 0.145, -0.005);
          faceGroup.add(cap);
        } else if (config.headwear === 'bucket') {
          const bMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.65 });
          const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.118, 0.095, 20), bMat);
          crown.position.set(0, 0.14, -0.005);
          const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.19, 0.022, 24), bMat);
          brim.position.set(0, 0.095, -0.005);
          faceGroup.add(crown, brim);
        }

        hb.add(faceGroup);
      }
    }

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
