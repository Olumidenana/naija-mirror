import * as THREE from 'three';
import { applyAfroComicStyle } from './toonStyle';

export type RoomObjectId = 'bed' | 'desk' | 'radio' | 'door' | 'inverter' | 'sofa' | 'kitchen';

export interface InteractiveRoomItem {
  id: RoomObjectId;
  label: string;
  meshGroup: THREE.Group;
  standPos: THREE.Vector3;
}

export interface CutawayRoomController {
  items: InteractiveRoomItem[];
  floorMesh: THREE.Mesh;
  moveMarker: THREE.Mesh;
  setNepaMode: (isBlackout: boolean) => void;
  update: (elapsed: number, cameraOrbitAngle: number) => void;
}

/**
 * Full 360° Isometric Cutaway Nigerian Apartment:
 * - Dynamic 4-Wall Smart Cutaway (whichever 2 walls face the camera drop down automatically!)
 * - Furnished on ALL 4 corners: Bed + Nightstand/Radio, Hustle Laptop Desk + Bookshelf,
 *   Sofa + Coffee Table + Standing Fan, Kitchenette + Mini-Fridge + Door, plus 360° yard!
 * - Entire wooden floor is tappable/clickable to walk anywhere!
 */
export function buildCutawayApartment(scene: THREE.Scene): CutawayRoomController {
  const dayBg = new THREE.Color('#131A20');
  const nepaBg = new THREE.Color('#070A0F');
  scene.background = dayBg;

  const hemi = new THREE.HemisphereLight('#FEF3C7', '#1E293B', 0.98);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#FFF7ED', 1.55);
  keyLight.position.set(8, 15, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -10;
  keyLight.shadow.camera.right = 10;
  keyLight.shadow.camera.top = 10;
  keyLight.shadow.camera.bottom = -10;
  scene.add(keyLight);

  const lampLight = new THREE.PointLight('#FDBA74', 0.7, 12);
  lampLight.position.set(-2.2, 2.2, -2.1);
  scene.add(lampLight);

  const laptopLight = new THREE.PointLight('#38BDF8', 0.5, 8);
  laptopLight.position.set(2.2, 1.8, -2.2);
  scene.add(laptopLight);

  const diorama = new THREE.Group();
  scene.add(diorama);

  // --- 360° EXTERIOR VERANDA / LAWN SLAB + PERIMETER HEDGES & PALMS ---
  const lawn = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.45, 12.2),
    new THREE.MeshStandardMaterial({ color: '#1B382C', roughness: 0.92 })
  );
  lawn.position.set(0, -0.35, 0);
  lawn.receiveShadow = true;
  diorama.add(lawn);

  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#14532D', roughness: 0.9 });
  [
    [-5.6, -5.6], [5.6, -5.6], [-5.6, 5.6], [5.6, 5.6],
  ].forEach(([hx, hz]) => {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), hedgeMat);
    bush.position.set(hx, 0.35, hz);
    bush.castShadow = true;
    diorama.add(bush);
  });

  // Stone walkway leading out the South-East front door
  const walkway = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.08, 2.4),
    new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.85 })
  );
  walkway.position.set(1.6, -0.1, 4.9);
  walkway.receiveShadow = true;
  diorama.add(walkway);

  // --- WARM WOODEN FLOOR SLAB (Clickable/Tappable to Walk Anywhere!) ---
  const floorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 0.28, 7.8),
    new THREE.MeshStandardMaterial({ color: '#8B5A3C', roughness: 0.72 })
  );
  floorMesh.position.set(0, -0.14, 0);
  floorMesh.receiveShadow = true;
  floorMesh.userData.isWalkableFloor = true;
  diorama.add(floorMesh);

  const plankMat = new THREE.MeshStandardMaterial({ color: '#6F452C', roughness: 0.8 });
  for (let z = -3.2; z <= 3.2; z += 0.92) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.015, 0.04), plankMat);
    line.position.set(0, 0.005, z);
    diorama.add(line);
  }

  // Center Emerald & Gold Rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.03, 2.4),
    new THREE.MeshStandardMaterial({ color: '#0F766E', roughness: 0.95 })
  );
  rug.position.set(0, 0.015, 0.2);
  rug.receiveShadow = true;
  rug.userData.isWalkableFloor = true;
  diorama.add(rug);

  const rugTrim = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.035, 2.05),
    new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.85 })
  );
  rugTrim.position.set(0, 0.017, 0.2);
  rugTrim.userData.isWalkableFloor = true;
  diorama.add(rugTrim);

  const rugInner = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.04, 1.8),
    new THREE.MeshStandardMaterial({ color: '#115E59', roughness: 0.95 })
  );
  rugInner.position.set(0, 0.019, 0.2);
  rugInner.userData.isWalkableFloor = true;
  diorama.add(rugInner);

  // Subtle floor tap destination ring
  const moveMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.34, 24),
    new THREE.MeshBasicMaterial({
      color: '#FACC15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
    })
  );
  moveMarker.rotation.x = -Math.PI / 2;
  moveMarker.position.set(0, 0.05, 0.5);
  diorama.add(moveMarker);

  // --- ALL 4 SMART CUTAWAY WALLS (Drop down cleanly when facing camera!) ---
  const wallMat = new THREE.MeshStandardMaterial({ color: '#E7E5E4', roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#44403C', roughness: 0.7 });
  const winGlassMat = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: '#0EA5E9',
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });

  // NORTH WALL (z = -3.85)
  const northWall = new THREE.Group();
  const nMesh = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.9, 0.26), wallMat);
  nMesh.position.set(0, 1.95, -3.85);
  nMesh.receiveShadow = true;
  northWall.add(nMesh);
  const nWinFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.45, 0.32), trimMat);
  nWinFrame.position.set(0.1, 2.35, -3.84);
  const nWinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.24, 0.34), winGlassMat);
  nWinGlass.position.set(0.1, 2.35, -3.84);
  northWall.add(nWinFrame, nWinGlass);
  diorama.add(northWall);

  // WEST WALL (x = -3.85)
  const westWall = new THREE.Group();
  const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.9, 7.8), wallMat);
  wMesh.position.set(-3.85, 1.95, 0);
  wMesh.receiveShadow = true;
  westWall.add(wMesh);
  // Green-White-Green Wall Art
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 1.6), trimMat);
  artFrame.position.set(-3.68, 2.35, 0.8);
  westWall.add(artFrame);
  [
    { z: 0.35, c: '#10B981' },
    { z: 0.8, c: '#F8FAFC' },
    { z: 1.25, c: '#10B981' },
  ].forEach((s) => {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.9, 0.44),
      new THREE.MeshStandardMaterial({ color: s.c })
    );
    strip.position.set(-3.67, 2.35, s.z);
    westWall.add(strip);
  });
  diorama.add(westWall);

  // SOUTH WALL (z = +3.85)
  const southWall = new THREE.Group();
  const sMesh = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.9, 0.26), wallMat);
  sMesh.position.set(0, 1.95, 3.85);
  sMesh.receiveShadow = true;
  southWall.add(sMesh);
  const sFrame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 0.32), trimMat);
  sFrame.position.set(1.6, 1.2, 3.84);
  southWall.add(sFrame);
  diorama.add(southWall);

  // EAST WALL (x = +3.85)
  const eastWall = new THREE.Group();
  const eMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.9, 7.8), wallMat);
  eMesh.position.set(3.85, 1.95, 0);
  eMesh.receiveShadow = true;
  eastWall.add(eMesh);
  const eWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.4, 1.8), trimMat);
  eWinFrame.position.set(3.84, 2.35, 0.2);
  const eWinGlass = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.2, 1.6), winGlassMat);
  eWinGlass.position.set(3.84, 2.35, 0.2);
  eastWall.add(eWinFrame, eWinGlass);
  diorama.add(eastWall);

  // === 1. COZY BED (North-West) ===
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-2.35, 0, -1.9);
  const bedFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.42, 2.7),
    new THREE.MeshStandardMaterial({ color: '#573624', roughness: 0.7 })
  );
  bedFrame.position.y = 0.24;
  bedFrame.castShadow = true;
  const headboard = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 1.1, 0.16),
    new THREE.MeshStandardMaterial({ color: '#432818', roughness: 0.65 })
  );
  headboard.position.set(0, 0.65, -1.3);
  const duvet = new THREE.Mesh(
    new THREE.BoxGeometry(2.02, 0.36, 1.85),
    new THREE.MeshStandardMaterial({ color: '#10B981', roughness: 0.85 })
  );
  duvet.position.set(0, 0.56, 0.36);
  duvet.castShadow = true;
  const pillow = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.2, 0.9, 8, 12),
    new THREE.MeshStandardMaterial({ color: '#FEF3C7', roughness: 0.88 })
  );
  pillow.rotation.z = Math.PI / 2;
  pillow.position.set(0, 0.8, -0.88);
  bedGroup.add(bedFrame, headboard, duvet, pillow);
  diorama.add(bedGroup);

  // === 2. HUSTLE DESK & GLOWING LAPTOP (North-East) ===
  const deskGroup = new THREE.Group();
  deskGroup.position.set(2.1, 0, -2.6);
  const deskMat = new THREE.MeshStandardMaterial({ color: '#44403C', roughness: 0.6 });
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.1), deskMat);
  deskTop.position.y = 0.92;
  deskTop.castShadow = true;
  deskGroup.add(deskTop);
  [
    [-0.95, -0.42], [0.95, -0.42], [-0.95, 0.42], [0.95, 0.42],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.92, 8), deskMat);
    leg.position.set(lx, 0.46, lz);
    deskGroup.add(leg);
  });
  const lapBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.04, 0.46),
    new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.6 })
  );
  lapBase.position.set(0, 1.0, 0.05);
  const lapScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.44, 0.04),
    new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0EA5E9', emissiveIntensity: 1.1 })
  );
  lapScreen.position.set(0, 1.22, -0.18);
  lapScreen.rotation.x = -0.18;
  const chairSeat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.1, 16),
    new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.6 })
  );
  chairSeat.position.set(0, 0.56, 0.82);
  deskGroup.add(lapBase, lapScreen, chairSeat);
  diorama.add(deskGroup);

  // === 3. BEDSIDE RADIO & LAMP (North Center) ===
  const radioGroup = new THREE.Group();
  radioGroup.position.set(-0.35, 0, -3.0);
  const nightstand = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.72, 0.72),
    new THREE.MeshStandardMaterial({ color: '#573624', roughness: 0.7 })
  );
  nightstand.position.y = 0.36;
  const radioBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.3, 0.24),
    new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.4 })
  );
  radioBody.position.set(-0.12, 0.88, 0.04);
  const radioDial = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.1, 0.26),
    new THREE.MeshStandardMaterial({ color: '#FACC15', emissive: '#FACC15', emissiveIntensity: 0.9 })
  );
  radioDial.position.set(-0.12, 0.92, 0.04);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.32, 16, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#FDE68A',
      emissive: '#F59E0B',
      emissiveIntensity: 0.75,
      side: THREE.DoubleSide,
    })
  );
  lampShade.position.set(0.28, 1.15, -0.1);
  radioGroup.add(nightstand, radioBody, radioDial, lampShade);
  diorama.add(radioGroup);

  // === 4. SOFA LOUNGE & STANDING FAN (South-West — Fills the Back Camera Angles!) ===
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(-2.2, 0, 2.35);
  const sofaMat = new THREE.MeshStandardMaterial({ color: '#0F766E', roughness: 0.8 });
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.52, 0.95), sofaMat);
  sofaBase.position.y = 0.3;
  sofaBase.castShadow = true;
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.65, 0.24), sofaMat);
  sofaBack.position.set(0, 0.72, 0.38);
  const coffeeTbl = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.36, 0.6),
    new THREE.MeshStandardMaterial({ color: '#573624', roughness: 0.7 })
  );
  coffeeTbl.position.set(0, 0.2, -0.95);
  // Classic Nigerian Rechargeable Standing Fan!
  const fanPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.05, 1.25, 8),
    new THREE.MeshStandardMaterial({ color: '#E2E8F0' })
  );
  fanPole.position.set(1.45, 0.62, 0.2);
  const fanHead = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.4 })
  );
  fanHead.rotation.x = Math.PI / 2;
  fanHead.position.set(1.45, 1.28, 0.2);
  sofaGroup.add(sofaBase, sofaBack, coffeeTbl, fanPole, fanHead);
  diorama.add(sofaGroup);

  // === 5. KITCHENETTE & MINI-FRIDGE (East Wall — Fills East/South Angles!) ===
  const kitchenGroup = new THREE.Group();
  kitchenGroup.position.set(2.9, 0, 0.9);
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.92, 1.9),
    new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5 })
  );
  counter.position.y = 0.46;
  counter.castShadow = true;
  const fridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.65, 0.85),
    new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.35, roughness: 0.4 })
  );
  fridge.position.set(0, 0.82, -1.45);
  fridge.castShadow = true;
  kitchenGroup.add(counter, fridge);
  diorama.add(kitchenGroup);

  // === 6. INVERTER / GENERATOR BOX (Outside Veranda) ===
  const invGroup = new THREE.Group();
  invGroup.position.set(-4.6, -0.1, 1.6);
  const invBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.75, 0.85),
    new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.45 })
  );
  invBox.position.y = 0.38;
  const invLedMat = new THREE.MeshStandardMaterial({
    color: '#10B981',
    emissive: '#10B981',
    emissiveIntensity: 1.5,
  });
  const invLed = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), invLedMat);
  invLed.position.set(0.42, 0.55, 0);
  invLed.userData.skipToon = true;
  invGroup.add(invBox, invLed);
  diorama.add(invGroup);

  // === 7. FRONT DOOR MAT (South-East Exit) ===
  const doorGroup = new THREE.Group();
  doorGroup.position.set(1.6, 0, 3.15);
  const doorMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.06, 0.8),
    new THREE.MeshStandardMaterial({
      color: '#10B981',
      emissive: '#10B981',
      emissiveIntensity: 0.5,
    })
  );
  doorMat.position.y = 0.03;
  doorGroup.add(doorMat);
  diorama.add(doorGroup);

  const tagChildren = (grp: THREE.Group, id: RoomObjectId) => {
    grp.traverse((child) => {
      child.userData.roomObjectId = id;
    });
  };
  tagChildren(bedGroup, 'bed');
  tagChildren(deskGroup, 'desk');
  tagChildren(radioGroup, 'radio');
  tagChildren(sofaGroup, 'sofa');
  tagChildren(kitchenGroup, 'kitchen');
  tagChildren(invGroup, 'inverter');
  tagChildren(doorGroup, 'door');

  const items: InteractiveRoomItem[] = [
    { id: 'bed', label: 'Rest on Bed', meshGroup: bedGroup, standPos: new THREE.Vector3(-0.6, 0, -1.2) },
    { id: 'desk', label: 'Hustle at Laptop', meshGroup: deskGroup, standPos: new THREE.Vector3(1.8, 0, -1.1) },
    { id: 'radio', label: 'Election Radio', meshGroup: radioGroup, standPos: new THREE.Vector3(-0.3, 0, -1.7) },
    { id: 'sofa', label: 'Chill on Sofa', meshGroup: sofaGroup, standPos: new THREE.Vector3(-1.4, 0, 1.1) },
    { id: 'kitchen', label: 'Grab Quick Food', meshGroup: kitchenGroup, standPos: new THREE.Vector3(1.7, 0, 0.9) },
    { id: 'inverter', label: 'Check Generator', meshGroup: invGroup, standPos: new THREE.Vector3(-2.6, 0, 1.5) },
    { id: 'door', label: 'Step Outside', meshGroup: doorGroup, standPos: new THREE.Vector3(1.6, 0, 2.3) },
  ];

  const setNepaMode = (isBlackout: boolean) => {
    if (isBlackout) {
      scene.background = nepaBg;
      hemi.intensity = 0.22;
      keyLight.intensity = 0.2;
      lampLight.intensity = 2.6;
      laptopLight.intensity = 1.6;
      winGlassMat.emissiveIntensity = 0.08;
      invLedMat.color.set('#EF4444');
      invLedMat.emissive.set('#EF4444');
    } else {
      scene.background = dayBg;
      hemi.intensity = 0.98;
      keyLight.intensity = 1.55;
      lampLight.intensity = 0.7;
      laptopLight.intensity = 0.5;
      winGlassMat.emissiveIntensity = 0.35;
      invLedMat.color.set('#10B981');
      invLedMat.emissive.set('#10B981');
    }
  };

  const update = (elapsed: number, cameraOrbitAngle: number) => {
    doorMat.scale.setScalar(1 + Math.sin(elapsed * 3) * 0.03);
    invLed.scale.setScalar(1 + Math.sin(elapsed * 6) * 0.18);
    fanHead.rotation.y = Math.sin(elapsed * 1.8) * 0.7;

    // SMART 4-WALL CUTAWAY: Automatically hide whichever 2 walls are closest to the camera!
    const camX = Math.sin(cameraOrbitAngle);
    const camZ = Math.cos(cameraOrbitAngle);
    northWall.visible = camZ > -0.15;
    southWall.visible = camZ < 0.15;
    westWall.visible = camX > -0.15;
    eastWall.visible = camX < 0.15;
  };

  // Apply warm Afro-Comic Cel-Shading & subtle ink lines to your Cutaway Apartment!
  applyAfroComicStyle(diorama, { addInkEdges: true, inkColor: 0x241914, edgeThreshold: 32 });

  return { items, floorMesh, moveMarker, setNepaMode, update };
}
