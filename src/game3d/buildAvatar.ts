import * as THREE from 'three';
import { AvatarConfig } from '../types/avatar';
import { applyAfroComicStyle } from './toonStyle';

export interface AnimatedAvatar {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  head: THREE.Group;
}

/**
 * Stylized Dragon-Ball-inspired athletic 3D anatomy:
 * - Broad V-tapered chest & deltoid shoulders, narrow athletic waist
 * - Sculpted biceps, elbows, forearms, and fists
 * - Sculpted quads, knees, calves, and anime-style boots/sneakers
 * - Defined jawline, chin, ears, nose, fierce brows, and authentic Nigerian headwear
 */
export function createAvatarMesh(config: AvatarConfig): AnimatedAvatar {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({
    color: config.skinTone,
    roughness: 0.52,
    metalness: 0.05,
  });

  const isNysc = config.outfit === 'nysc';
  const mainColor = isNysc ? '#658354' : config.outfitColor;
  const outfitMat = new THREE.MeshStandardMaterial({
    color: mainColor,
    roughness: 0.48,
  });

  const pantsColor = isNysc ? '#365314' : config.outfit === 'native' ? mainColor : '#111827';
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsColor,
    roughness: 0.62,
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: isNysc ? '#F8FAFC' : '#0F172A',
    roughness: 0.38,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    roughness: 0.3,
    metalness: 0.3,
  });

  // --- ATHLETIC LEGS (Quads, knees, sculpted calves, anime boots/sneakers) ---
  const makeLeg = (x: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.88, 0);

    // Muscular Quad
    const quad = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.092, 0.42, 16), pantsMat);
    quad.scale.set(1.0, 1, 1.08);
    quad.position.y = -0.21;
    quad.castShadow = true;
    pivot.add(quad);

    // Knee
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), pantsMat);
    knee.position.y = -0.42;
    pivot.add(knee);

    // Sculpted Calf
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.068, 0.34, 16), pantsMat);
    calf.position.y = -0.59;
    calf.castShadow = true;
    pivot.add(calf);

    // Anime Boot / High-Top Sneaker Collar
    const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.078, 0.14, 14), accentMat);
    bootCuff.position.y = -0.72;
    pivot.add(bootCuff);

    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.16, 8, 14), bootMat);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(0, -0.8, 0.06);
    foot.castShadow = true;
    pivot.add(foot);

    return pivot;
  };

  const leftLeg = makeLeg(-0.145);
  const rightLeg = makeLeg(0.145);
  bodyGroup.add(leftLeg, rightLeg);

  // --- ATHLETIC PELVIS & BELT ---
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.18, 18), pantsMat);
  pelvis.scale.set(1.08, 1, 0.72);
  pelvis.position.y = 0.9;
  bodyGroup.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.07, 18), accentMat);
  belt.scale.set(1.08, 1, 0.74);
  belt.position.y = 1.0;
  bodyGroup.add(belt);

  const buildWidth = config.bodyBuild === 'slim' ? 0.86 : config.bodyBuild === 'broad' ? 1.18 : 1.0;

  // --- V-TAPERED HEROIC TORSO (Broad chest -> tight waist, scaled by BodyBuild) ---
  const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 0.56, 20), outfitMat);
  upperTorso.scale.set(1.12 * buildWidth, 1, 0.68 * buildWidth);
  upperTorso.position.y = 1.3;
  upperTorso.castShadow = true;
  bodyGroup.add(upperTorso);

  // Defined Pectoral / Chest Plate Contour
  const chestPlate = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), outfitMat);
  chestPlate.scale.set(1.18, 0.55, 0.68);
  chestPlate.position.set(0, 1.44, 0.04);
  bodyGroup.add(chestPlate);

  // Outfit-specific heroic details
  if (config.outfit === 'native') {
    const agbadaDrape = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.44, 20), outfitMat);
    agbadaDrape.scale.set(1.1, 1, 0.72);
    agbadaDrape.position.y = 0.78;
    agbadaDrape.castShadow = true;
    bodyGroup.add(agbadaDrape);

    const placket = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.34, 8, 12), accentMat);
    placket.scale.set(1.3, 1, 0.3);
    placket.position.set(0, 1.32, 0.19);
    bodyGroup.add(placket);
  } else if (config.outfit === 'corporate') {
    const shirtV = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.3, 12),
      new THREE.MeshStandardMaterial({ color: '#F8FAFC' })
    );
    shirtV.rotation.x = Math.PI;
    shirtV.position.set(0, 1.44, 0.175);
    bodyGroup.add(shirtV);

    const tie = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.045, 0.36, 10),
      new THREE.MeshStandardMaterial({ color: '#10B981' })
    );
    tie.position.set(0, 1.33, 0.2);
    bodyGroup.add(tie);
  } else if (config.outfit === 'nysc') {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.036, 10, 20),
      new THREE.MeshStandardMaterial({ color: '#FFFFFF' })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.59, 0);
    bodyGroup.add(collar);
  } else {
    // Athletic Tech Hoodie collar & sleek chest accent
    const hoodRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 10, 20), outfitMat);
    hoodRing.rotation.x = Math.PI / 2;
    hoodRing.position.set(0, 1.59, -0.02);
    bodyGroup.add(hoodRing);
  }

  // --- ATHLETIC ARMS (Sculpted deltoids, biceps, elbows, forearms, fists) ---
  const makeArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.4, 1.52, 0);

    // Rounded Deltoid Shoulder
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), outfitMat);
    deltoid.castShadow = true;
    pivot.add(deltoid);

    // Bicep
    const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.078, 0.28, 14), outfitMat);
    bicep.position.y = -0.15;
    bicep.castShadow = true;
    pivot.add(bicep);

    // Elbow
    const elbow = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 12, 10),
      config.outfit === 'nysc' ? skinMat : outfitMat
    );
    elbow.position.y = -0.29;
    pivot.add(elbow);

    // Forearm
    const forearmMat = config.outfit === 'nysc' ? skinMat : outfitMat;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.056, 0.26, 14), forearmMat);
    forearm.position.y = -0.42;
    forearm.castShadow = true;
    pivot.add(forearm);

    // Clenched Fist / Hand
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.076, 14, 12), skinMat);
    fist.scale.set(0.95, 1.1, 0.9);
    fist.position.y = -0.58;
    fist.castShadow = true;
    pivot.add(fist);

    return pivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  leftArm.position.x = -0.4 * buildWidth;
  rightArm.position.x = 0.4 * buildWidth;
  bodyGroup.add(leftArm, rightArm);

  // --- NECK (Strong anime trapezius + neck) ---
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.115, 0.16, 16), skinMat);
  neck.position.y = 1.65;
  bodyGroup.add(neck);

  // --- ANIME-PROPORTIONED HEAD (Cranium + defined jawline/chin + ears + fierce eyes) ---
  const head = new THREE.Group();
  head.position.set(0, 1.92, 0);
  bodyGroup.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.23, 24, 20), skinMat);
  cranium.scale.set(0.92, 1.0, 0.96);
  cranium.position.y = 0.03;
  cranium.castShadow = true;
  head.add(cranium);

  // Defined Angular Chin / Jawline
  const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.165, 0.22, 14), skinMat);
  jaw.rotation.x = Math.PI;
  jaw.scale.set(0.95, 1, 0.85);
  jaw.position.set(0, -0.1, 0.03);
  head.add(jaw);

  // Ears
  [-0.215, 0.215].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), skinMat);
    ear.scale.set(0.45, 1.1, 0.7);
    ear.position.set(ex, 0.0, -0.01);
    head.add(ear);
  });

  // Sharp Nose Bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 8), skinMat);
  nose.rotation.x = Math.PI / 2.2;
  nose.position.set(0, -0.02, 0.22);
  head.add(nose);

  // Sharp Expressive Eyes & Brows reacting to live AvatarExpression!
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.15 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#09090B', roughness: 0.1 });
  const browMat = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.85 });

  const eyeHeight =
    config.expression === 'sleepy' ? 0.018 : config.expression === 'surprised' ? 0.062 : 0.045;
  const browTilt =
    config.expression === 'stressed'
      ? -0.32
      : config.expression === 'surprised'
      ? 0.22
      : config.expression === 'serious'
      ? -0.18
      : -0.06;

  [-1, 1].forEach((side) => {
    const sclera = new THREE.Mesh(new THREE.BoxGeometry(0.085, eyeHeight, 0.03), eyeWhiteMat);
    sclera.position.set(side * 0.082, 0.03, 0.2);
    head.add(sclera);

    const pupil = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, Math.min(0.046, eyeHeight), 0.036),
      pupilMat
    );
    pupil.position.set(side * 0.082, 0.03, 0.206);
    head.add(pupil);

    // Spider-Verse cartoon eye catchlight sparkle!
    const sparkle = new THREE.Mesh(
      new THREE.BoxGeometry(0.015, 0.015, 0.01),
      eyeWhiteMat
    );
    sparkle.position.set(side * 0.074, 0.04, 0.222);
    head.add(sparkle);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.022, 0.03), browMat);
    brow.position.set(
      side * 0.082,
      config.expression === 'surprised' ? 0.09 : 0.075,
      0.205
    );
    brow.rotation.z = side * browTilt;
    head.add(brow);
  });

  // Expression-driven Mouth
  if (config.expression === 'surprised') {
    const oMouth = new THREE.Mesh(
      new THREE.TorusGeometry(0.032, 0.01, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#2B1610' })
    );
    oMouth.position.set(0, -0.095, 0.205);
    head.add(oMouth);
  } else if (config.expression === 'smile') {
    const smileArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.012, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#2B1610' })
    );
    smileArc.rotation.z = Math.PI;
    smileArc.position.set(0, -0.085, 0.205);
    head.add(smileArc);
  } else {
    const flatMouth = new THREE.Mesh(
      new THREE.BoxGeometry(config.expression === 'stressed' ? 0.11 : 0.08, 0.018, 0.02),
      new THREE.MeshStandardMaterial({ color: '#2B1610' })
    );
    flatMouth.position.set(0, -0.095, 0.198);
    head.add(flatMouth);
  }

  // --- AUTHENTIC NIGERIAN HEADWEAR / HAIR (Spider-Verse Sculpted Afro Curls!) ---
  const hairMat = new THREE.MeshStandardMaterial({ color: '#101010', roughness: 0.9 });
  if (config.headwear === 'afro') {
    // Iconic Miles Morales / Spider-Verse sculpted multi-puff Afro crown!
    const afroMain = new THREE.Mesh(new THREE.SphereGeometry(0.275, 22, 18), hairMat);
    afroMain.scale.set(1.08, 0.96, 1.04);
    afroMain.position.set(0, 0.17, -0.04);
    afroMain.castShadow = true;
    head.add(afroMain);
    const puffOffsets: [number, number, number, number][] = [
      [-0.17, 0.26, -0.02, 0.13],
      [0.17, 0.26, -0.02, 0.13],
      [0, 0.34, -0.04, 0.14],
      [-0.12, 0.31, 0.08, 0.11],
      [0.12, 0.31, 0.08, 0.11],
      [0, 0.24, -0.2, 0.14],
      [-0.18, 0.16, -0.14, 0.12],
      [0.18, 0.16, -0.14, 0.12],
    ];
    puffOffsets.forEach(([px, py, pz, pr]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), hairMat);
      puff.position.set(px, py, pz);
      head.add(puff);
    });
  } else if (config.headwear === 'lowcut') {
    const fade = new THREE.Mesh(
      new THREE.SphereGeometry(0.238, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hairMat
    );
    fade.scale.set(0.94, 1.02, 0.98);
    fade.position.set(0, 0.05, -0.01);
    head.add(fade);
  } else if (config.headwear === 'fila') {
    const fila = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.225, 0.22, 20),
      new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.55 })
    );
    fila.position.set(0.04, 0.25, -0.01);
    fila.rotation.z = -0.28;
    fila.castShadow = true;
    head.add(fila);
  } else if (config.headwear === 'zanna') {
    const zanna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.22, 0.2, 22),
      new THREE.MeshStandardMaterial({ color: '#10B981', roughness: 0.5 })
    );
    zanna.position.set(0, 0.25, 0);
    zanna.castShadow = true;
    head.add(zanna);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.022, 10, 24), accentMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.17, 0);
    head.add(band);
  } else if (config.headwear === 'redcap') {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.215, 0.19, 22),
      new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.5 })
    );
    cap.position.set(0, 0.25, 0);
    cap.castShadow = true;
    head.add(cap);
  } else if (config.headwear === 'bucket') {
    const bucketMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.65 });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.215, 0.16, 20), bucketMat);
    crown.position.set(0, 0.25, 0);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.34, 0.04, 24), bucketMat);
    brim.position.set(0, 0.17, 0);
    head.add(crown, brim);
  }

  // Apply crisp 3-band Afro-Comic cel-shading + bold Spider-Verse Inverted-Hull Black Ink Outlines!
  applyAfroComicStyle(root, { addInkEdges: false });

  const outlineMat = new THREE.MeshBasicMaterial({
    color: '#0D0908',
    side: THREE.BackSide,
  });
  const outlineTargets: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      // Outline major body parts, head, Afro, limbs & outfit (skip tiny eye/brow/mouth details)
      const g = m.geometry;
      if (
        g.type === 'SphereGeometry' ||
        g.type === 'CylinderGeometry' ||
        g.type === 'CapsuleGeometry'
      ) {
        outlineTargets.push(m);
      }
    }
  });
  for (const m of outlineTargets) {
    const hull = new THREE.Mesh(m.geometry, outlineMat);
    hull.scale.setScalar(1.065);
    hull.userData.isInkLine = true;
    hull.raycast = () => {};
    m.add(hull);
  }

  return { root, bodyGroup, leftArm, rightArm, leftLeg, rightLeg, head };
}

export function animateAvatar(
  avatar: AnimatedAvatar,
  moveSpeed: number,
  elapsed: number,
  posture: 'walk' | 'sprint' | 'crouch' = 'walk'
): void {
  const isCrouch = posture === 'crouch';
  const isSprint = posture === 'sprint';
  const crouchDrop = isCrouch ? -0.32 : 0;
  avatar.bodyGroup.scale.y = THREE.MathUtils.lerp(avatar.bodyGroup.scale.y, isCrouch ? 0.8 : 1.0, 0.25);

  if (moveSpeed > 0.02) {
    const cycle = elapsed * (isSprint ? 16.5 : isCrouch ? 7.5 : 11);
    const swing = Math.min(1, moveSpeed * (isSprint ? 1.75 : isCrouch ? 0.9 : 1.45)) * (isSprint ? 0.95 : 0.72);
    avatar.leftLeg.rotation.x = Math.sin(cycle) * swing;
    avatar.rightLeg.rotation.x = -Math.sin(cycle) * swing;
    avatar.leftArm.rotation.x = -Math.sin(cycle) * swing * 0.9;
    avatar.rightArm.rotation.x = Math.sin(cycle) * swing * 0.9;
    avatar.bodyGroup.position.y = crouchDrop + Math.abs(Math.sin(cycle)) * (isSprint ? 0.12 : 0.07);
    avatar.bodyGroup.rotation.x = isCrouch ? 0.26 : isSprint ? 0.14 : 0.03;
    avatar.head.rotation.y = Math.sin(cycle * 0.5) * 0.06;
  } else {
    avatar.leftLeg.rotation.x *= 0.82;
    avatar.rightLeg.rotation.x *= 0.82;
    avatar.leftArm.rotation.x *= 0.82;
    avatar.rightArm.rotation.x *= 0.82;
    avatar.bodyGroup.position.y = crouchDrop + Math.sin(elapsed * 2.8) * 0.02;
    avatar.bodyGroup.rotation.x = isCrouch ? 0.22 : 0;
    avatar.head.rotation.y = Math.sin(elapsed * 1.2) * 0.08;
  }
}
