import * as THREE from 'three';
import { animateAvatar, createAvatarMesh, AnimatedAvatar } from './buildAvatar';
import { applyAfroComicStyle } from './toonStyle';
import { upgradeGroupWithGLB } from './assetLoader';
import { NigeriaZone } from '../types/game';
import type { RoadSegment } from './osmTo3D';

export interface WorldHotspot {
  id:
    | 'bus-park'
    | 'apartment'
    | 'gist-square'
    | 'palliative'
    | 'polling-unit'
    | 'police-checkpoint'
    | 'plaza-tower'
    | 'airport-terminal'
    | 'osm-fuel'
    | 'osm-market';
  label: string;
  emoji: string;
  subtitle: string;
  x: number;
  z: number;
  radius: number;
  beacon: THREE.Mesh;
}

export interface MovingVehicle {
  mesh: THREE.Group;
  kind: 'danfo' | 'keke' | 'okada' | 'propaganda' | 'car';
  speed: number;
  direction: 1 | -1;
  halfLen: number;
  halfWid: number;
  shout: string;
  stoppedTimer: number;
  isPlayerControlled?: boolean;
  /** Optional real OSM major road segment this vehicle is currently following */
  osmSegIndex?: number;
  osmProgress?: number;
  /** True when this is a resident's car parked/parking quietly off a major road */
  isResidentParked?: boolean;
}

export interface WalkingPedestrian {
  avatar: AnimatedAvatar;
  speed: number;
  direction: 1 | -1;
  minX: number;
  maxX: number;
  isBusRusher?: boolean;
  palliativeRunner?: {
    phase: 'approaching' | 'collecting' | 'carrying';
    waitTimer: number;
    homeX: number;
    homeZ: number;
    targetX: number;
    targetZ: number;
    riceBag: THREE.Mesh;
  };
  buildingExiter?: {
    doorX: number;
    doorZ: number;
    streetX: number;
    streetZ: number;
    walkDir: 1 | -1;
    phase: 'exiting' | 'strolling';
    timer: number;
  };
  bumpLine: string;
}

export interface SolidCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface WorldController {
  hotspots: WorldHotspot[];
  vehicles: MovingVehicle[];
  npcs: AnimatedAvatar[];
  pedestrians: WalkingPedestrian[];
  colliders: SolidCollider[];
  majorRoads: RoadSegment[];
  parkResidentCars: (spots: { x: number; z: number; yaw: number }[]) => void;
  guideArrow: THREE.Group;
  gpsRouteLine: THREE.Line;
  setNepaMode: (isBlackout: boolean) => void;
  setNightMode: (isNight: boolean) => void;
  update: (dt: number, elapsed: number, playerX?: number, playerZ?: number) => void;
  worldBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

/** Sculpted 3D Nigerian Danfo Minibus (sloped nose, roof rack, side windows, bumpers, hubcaps) */
function makeDanfo(): THREE.Group {
  const g = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.42, metalness: 0.1 });
  const black = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.55 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.25, metalness: 0.7 });
  const glass = new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.15, metalness: 0.55 });
  const headlight = new THREE.MeshStandardMaterial({ color: '#FEF08A', emissive: '#FACC15', emissiveIntensity: 1.8 });
  const taillight = new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#DC2626', emissiveIntensity: 1.4 });

  // Lower chassis
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.88, 1.9), yellow);
  lowerBody.position.set(-0.05, 0.86, 0);
  lowerBody.castShadow = true;
  g.add(lowerBody);

  // Sloped front cab & cabin upper body
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.85, 1.8), yellow);
  cabin.position.set(-0.22, 1.62, 0);
  cabin.castShadow = true;
  g.add(cabin);

  // Rounded Roof Crown
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.9, 3.3, 12), yellow);
  roof.rotation.z = Math.PI / 2;
  roof.scale.set(0.28, 1, 1);
  roof.position.set(-0.22, 2.06, 0);
  g.add(roof);

  // Sloped Front Windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.76, 1.58), glass);
  windshield.position.set(1.58, 1.6, 0);
  windshield.rotation.z = -0.34;
  g.add(windshield);

  // Iconic Double Black Danfo Stripes
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.94, 0.24, 1.94), black);
  stripe.position.set(-0.05, 0.92, 0);
  g.add(stripe);

  // Framed Side Passenger Windows (3 per side)
  [-0.92, 0.92].forEach((sideZ) => {
    [-1.15, -0.25, 0.65].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.06), glass);
      win.position.set(wx, 1.64, sideZ);
      g.add(win);
    });
  });

  // Roof Luggage Rack
  const rack = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 1.45), chrome);
  rack.position.set(-0.35, 2.26, 0);
  g.add(rack);

  // Front & Rear Bumpers
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 1.98), black);
  frontBumper.position.set(1.94, 0.52, 0);
  g.add(frontBumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 1.96), black);
  rearBumper.position.set(-2.02, 0.52, 0);
  g.add(rearBumper);

  // Headlights & Taillights
  [-0.6, 0.6].forEach((lz) => {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 12), headlight);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(1.92, 0.85, lz);
    g.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.22), taillight);
    tl.position.set(-2.01, 0.86, lz);
    g.add(tl);
  });

  // Sculpted Wheels + Silver Hubcaps
  const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16);
  tireGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12);
  hubGeo.rotateX(Math.PI / 2);

  [
    [-1.2, 0.42, 0.94],
    [1.15, 0.42, 0.94],
    [-1.2, 0.42, -0.94],
    [1.15, 0.42, -0.94],
  ].forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(tireGeo, black);
    tire.position.set(wx, wy, wz);
    const hub = new THREE.Mesh(hubGeo, chrome);
    hub.position.set(wx, wy, wz);
    g.add(tire, hub);
  });

  return g;
}

/** Sculpted 3D Nigerian Keke Napep (3-wheeled tricycle with rounded nose & curved canopy) */
function makeKeke(): THREE.Group {
  const g = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.38 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.75 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.65, roughness: 0.25 });
  const light = new THREE.MeshStandardMaterial({ color: '#FEF08A', emissive: '#FACC15', emissiveIntensity: 1.8 });

  // Lower body tub
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.56, 1.28), yellow);
  tub.position.set(-0.15, 0.58, 0);
  tub.castShadow = true;
  g.add(tub);

  // Rounded front fairing nose
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.85, 14), yellow);
  nose.position.set(0.82, 0.72, 0);
  nose.rotation.z = -0.18;
  g.add(nose);

  // Single center round headlight
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), light);
  hl.position.set(1.22, 0.74, 0);
  g.add(hl);

  // Curved Soft-Top Canopy
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.68, 1.75, 14, 1, false, 0, Math.PI), canopyMat);
  top.rotation.z = Math.PI / 2;
  top.rotation.y = Math.PI / 2;
  top.position.set(-0.12, 1.32, 0);
  g.add(top);

  // Support poles
  [
    [-0.95, 0.58], [-0.95, -0.58], [0.52, 0.54], [0.52, -0.54],
  ].forEach(([px, pz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.78, 8), chrome);
    pole.position.set(px, 1.05, pz);
    g.add(pole);
  });

  // 3 Wheels (1 front, 2 rear)
  const wGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.2, 14);
  wGeo.rotateX(Math.PI / 2);
  [
    [0.98, 0.26, 0],
    [-0.82, 0.26, 0.66],
    [-0.82, 0.26, -0.66],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wGeo, canopyMat);
    w.position.set(wx, wy, wz);
    g.add(w);
  });

  return g;
}

/** Sculpted 3D Nigerian Okada Commercial Motorbike + Rider (Bajaj Boxer style — GTA steerable!) */
function makeOkada(): THREE.Group {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.35, metalness: 0.2 });
  const black = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.65 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.75, roughness: 0.2 });
  const headlight = new THREE.MeshStandardMaterial({ color: '#FEF08A', emissive: '#FACC15', emissiveIntensity: 2.0 });

  // Frame & Engine Block
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.32, 0.26), black);
  frame.position.set(0, 0.56, 0);
  frame.castShadow = true;
  g.add(frame);

  // Red Fuel Tank
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.32), red);
  tank.position.set(0.26, 0.82, 0);
  tank.castShadow = true;
  g.add(tank);

  // Long Padded Okada Seat (fits rider + passenger)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.3), black);
  seat.position.set(-0.34, 0.78, 0);
  g.add(seat);

  // Front Fork & Handlebars
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), chrome);
  fork.position.set(0.62, 0.68, 0);
  fork.rotation.z = 0.28;
  g.add(fork);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), chrome);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0.52, 0.98, 0);
  g.add(bar);

  // Glowing Round Headlight
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), headlight);
  hl.position.set(0.74, 0.86, 0);
  g.add(hl);

  // Chrome Exhaust Pipe
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 8), chrome);
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(-0.35, 0.36, 0.2);
  g.add(pipe);

  // 2 Wheels
  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.12, 16);
  wGeo.rotateX(Math.PI / 2);
  [
    [0.72, 0.32, 0],
    [-0.68, 0.32, 0],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wGeo, black);
    w.position.set(wx, wy, wz);
    g.add(w);
  });

  // Okada Rider torso & helmet/cap (bright reflective vest!)
  const vest = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.52, 0.36),
    new THREE.MeshStandardMaterial({ color: '#84CC16', roughness: 0.55 })
  );
  vest.position.set(-0.08, 1.12, 0);
  vest.rotation.z = -0.15;
  vest.castShadow = true;
  g.add(vest);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#4A2818', roughness: 0.65 })
  );
  head.position.set(0.02, 1.5, 0);
  g.add(head);

  return g;
}

/** Cruising Election Campaign Propaganda Van with Twin Roof Megaphones */
function makePropagandaVan(): THREE.Group {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.42 });
  const green = new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.45 });
  const gold = new THREE.MeshStandardMaterial({ color: '#FACC15', emissive: '#FACC15', emissiveIntensity: 0.45 });
  const black = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.65, 1.92), white);
  body.position.set(0, 1.24, 0);
  body.castShadow = true;
  g.add(body);

  // Green-White-Green Campaign Banner Sides
  const banner = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.72, 1.96), green);
  banner.position.set(-0.05, 1.28, 0);
  g.add(banner);
  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.16, 1.98), gold);
  goldTrim.position.set(-0.05, 1.72, 0);
  g.add(goldTrim);

  // Twin Roof Loudspeakers / Megaphones
  [-0.45, 0.45].forEach((sz) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.65, 12), black);
    horn.rotation.z = -Math.PI / 2;
    horn.position.set(0.5, 2.35, sz);
    g.add(horn);
  });

  // 4 Wheels
  const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14);
  tireGeo.rotateX(Math.PI / 2);
  [
    [-1.25, 0.42, 0.94], [1.2, 0.42, 0.94],
    [-1.25, 0.42, -0.94], [1.2, 0.42, -0.94],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(tireGeo, black);
    w.position.set(wx, wy, wz);
    g.add(w);
  });

  return g;
}

/** 3D Nigerian Police Patrol Van & Roadblock Checkpoint (Flashing Red/Blue Siren!) */
function makePoliceCheckpoint(): {
  group: THREE.Group;
  redSiren: THREE.MeshStandardMaterial;
  blueSiren: THREE.MeshStandardMaterial;
} {
  const g = new THREE.Group();
  const navy = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.45 });
  const white = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5 });
  const yellow = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.4 });
  const orange = new THREE.MeshStandardMaterial({ color: '#F97316', roughness: 0.5 });
  const black = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.7 });
  const redSiren = new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#EF4444', emissiveIntensity: 2.2 });
  const blueSiren = new THREE.MeshStandardMaterial({ color: '#3B82F6', emissive: '#3B82F6', emissiveIntensity: 2.2 });

  // Patrol Pickup Truck parked on the shoulder
  const truck = new THREE.Group();
  truck.position.set(0, 0, -4.2);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 1.85), navy);
  cab.position.set(0.85, 1.05, 0);
  cab.castShadow = true;
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 1.82), navy);
  bed.position.set(-1.15, 0.84, 0);
  bed.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 1.88), yellow);
  stripe.position.set(-0.1, 0.92, 0);
  const redLight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.55), redSiren);
  redLight.position.set(0.85, 1.72, -0.35);
  redLight.userData.skipToon = true;
  const blueLight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.55), blueSiren);
  blueLight.position.set(0.85, 1.72, 0.35);
  blueLight.userData.skipToon = true;
  truck.add(cab, bed, stripe, redLight, blueLight);

  const wGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 14);
  wGeo.rotateX(Math.PI / 2);
  [
    [-1.4, 0.42, 0.92], [1.25, 0.42, 0.92],
    [-1.4, 0.42, -0.92], [1.25, 0.42, -0.92],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wGeo, black);
    w.position.set(wx, wy, wz);
    truck.add(w);
  });
  g.add(truck);

  // Roadblock Wooden Barrier & Orange Traffic Cones
  const barrier = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.0, 2.5), white);
  barrier.position.set(-1.6, 0.5, -2.1);
  g.add(barrier);
  const barStripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 2.52), orange);
  barStripe.position.set(-1.6, 0.72, -2.1);
  g.add(barStripe);

  [
    [-3.2, -3.2], [-3.2, 3.2], [2.8, -3.2], [2.8, 3.2],
  ].forEach(([cx, cz]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 10), orange);
    cone.position.set(cx, 0.36, cz);
    g.add(cone);
  });

  return { group: g, redSiren, blueSiren };
}

/** Sculpted Shapely 3D Sedan (Sloped hood, angled front/rear windshields, curved roof, grille, bumpers & alloy wheels!) */
function makeRentalCar(bodyHex = '#E2E8F0'): THREE.Group {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.26, metalness: 0.55 });
  const glass = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.38,
  });
  const black = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.2, metalness: 0.8 });
  const hlMat = new THREE.MeshStandardMaterial({ color: '#FEF08A', emissive: '#FACC15', emissiveIntensity: 1.7 });
  const tlMat = new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#DC2626', emissiveIntensity: 1.4 });

  // Lower Aerodynamic Chassis Skirt
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.44, 1.66), paint);
  chassis.position.set(0, 0.48, 0);
  chassis.castShadow = true;
  g.add(chassis);

  // Sloped Sculpted Front Hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 1.56), paint);
  hood.position.set(1.18, 0.76, 0);
  hood.rotation.z = -0.14;
  hood.castShadow = true;
  g.add(hood);

  // Sculpted Rear Trunk Deck
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 1.56), paint);
  trunk.position.set(-1.26, 0.78, 0);
  trunk.rotation.z = 0.08;
  trunk.castShadow = true;
  g.add(trunk);

  // Hollow Open-Interior Cabin Pillars & Curved Roof Crown (so you ACTUALLY SEE yourself driving inside!)
  const pillarCoords: [number, number][] = [
    [0.58, 0.68], [0.58, -0.68], [-0.78, 0.68], [-0.78, -0.68],
  ];
  pillarCoords.forEach(([px, pz]) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.1), paint);
    pillar.position.set(px, 1.04, pz);
    g.add(pillar);
  });

  const roofCrown = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 1.46), paint);
  roofCrown.position.set(-0.1, 1.38, 0);
  g.add(roofCrown);

  // Angled Front Windshield & Rear Window
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 1.36), glass);
  frontGlass.position.set(0.74, 1.06, 0);
  frontGlass.rotation.z = -0.56;
  g.add(frontGlass);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 1.34), glass);
  rearGlass.position.set(-0.92, 1.06, 0);
  rearGlass.rotation.z = 0.52;
  g.add(rearGlass);

  // Framed Side Windows & Side Mirrors
  [-0.74, 0.74].forEach((sz) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.36, 0.05), glass);
    sw.position.set(-0.1, 1.08, sz);
    g.add(sw);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.18), paint);
    mirror.position.set(0.55, 0.92, sz > 0 ? sz + 0.1 : sz - 0.1);
    g.add(mirror);
  });

  // Black Front Grille + Front/Rear Bumpers
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.86), black);
  grille.position.set(1.81, 0.54, 0);
  g.add(grille);

  const fBumper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 1.72), black);
  fBumper.position.set(1.82, 0.36, 0);
  const rBumper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 1.72), black);
  rBumper.position.set(-1.82, 0.36, 0);
  g.add(fBumper, rBumper);

  // Headlights & Taillights
  [-0.56, 0.56].forEach((lz) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.32), hlMat);
    hl.position.set(1.8, 0.64, lz);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.34), tlMat);
    tl.position.set(-1.8, 0.64, lz);
    g.add(hl, tl);
  });

  // 4 Sculpted Tires + Silver Alloy Rims
  const tireGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 16);
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 12);
  rimGeo.rotateX(Math.PI / 2);
  [
    [-1.12, 0.35, 0.84], [1.14, 0.35, 0.84],
    [-1.12, 0.35, -0.84], [1.14, 0.35, -0.84],
  ].forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(tireGeo, black);
    tire.position.set(wx, wy, wz);
    const rim = new THREE.Mesh(rimGeo, chrome);
    rim.position.set(wx, wy, wz);
    g.add(tire, rim);
  });

  return g;
}

/** 3D Nigerian Pedestrian Overpass Bridge (Ojota / Ikeja style concrete & steel bridge spanning the avenue!) */
function makePedestrianBridge(): THREE.Group {
  const g = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.85 });
  const rail = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45, metalness: 0.3 });

  // Elevated span over the main East-West road (z = -5.5..5.5)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 12.2), concrete);
  deck.position.set(0, 4.4, 0);
  deck.castShadow = true;
  g.add(deck);

  // Yellow Steel Guardrails
  [-1.25, 1.25].forEach((rx) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 12.2), rail);
    r.position.set(rx, 5.0, 0);
    g.add(r);
  });

  // Support Pillars & Sloped Stair Ramps on North & South Sidewalks
  [-5.8, 5.8].forEach((sz) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.4, 0.8), concrete);
    pillar.position.set(0, 2.2, sz);
    pillar.castShadow = true;
    g.add(pillar);

    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 6.2), concrete);
    ramp.position.set(0, 2.2, sz + (sz > 0 ? 2.6 : -2.6));
    ramp.rotation.x = sz > 0 ? 0.72 : -0.72;
    g.add(ramp);
  });

  return g;
}

/** 3D Multi-Story Naija Commercial Plaza & Elevator Tower */
function makePlazaTower(): THREE.Group {
  const g = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.65 });
  const glass = new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.2, metalness: 0.6 });
  const accent = new THREE.MeshStandardMaterial({ color: '#10B981', emissive: '#10B981', emissiveIntensity: 0.35 });

  const core = new THREE.Mesh(new THREE.BoxGeometry(7.2, 12.5, 6.2), concrete);
  core.position.y = 6.25;
  core.castShadow = true;
  g.add(core);

  // Glass Curtain Wall & Elevator Shaft on front facade
  const facade = new THREE.Mesh(new THREE.BoxGeometry(5.6, 10.8, 0.22), glass);
  facade.position.set(0, 6.3, 3.12);
  g.add(facade);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.9, 0.3), accent);
  sign.position.set(0, 11.8, 3.15);
  g.add(sign);

  // Entrance Glass Doors
  const doors = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.5, 0.26),
    new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0EA5E9', emissiveIntensity: 0.5 })
  );
  doors.position.set(0, 1.25, 3.15);
  g.add(doors);

  return g;
}

/** 3D Nigerian Airport Terminal + Control Tower + Parked Commercial Airplane */
function makeAirportTerminal(): THREE.Group {
  const g = new THREE.Group();
  const wall = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.5 });
  const roof = new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.45 });
  const glass = new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.15, metalness: 0.65 });
  const asphalt = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.9 });

  // Terminal Building
  const terminal = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.4, 5.4), wall);
  terminal.position.set(0, 2.2, 0);
  terminal.castShadow = true;
  g.add(terminal);
  const tRoof = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.45, 6.0), roof);
  tRoof.position.set(0, 4.6, 0);
  g.add(tRoof);
  const tGlass = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.4, 0.18), glass);
  tGlass.position.set(0, 2.1, -2.72);
  g.add(tGlass);

  // Air Traffic Control Tower
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 8.8, 10), wall);
  tower.position.set(6.4, 4.4, 0.6);
  g.add(tower);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.2, 1.5, 10), glass);
  cab.position.set(6.4, 9.2, 0.6);
  g.add(cab);

  // Tarmac & Parked Nigerian Commercial Jet!
  const tarmac = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), asphalt);
  tarmac.rotation.x = -Math.PI / 2;
  tarmac.position.set(0, 0.04, 7.6);
  g.add(tarmac);

  const jet = new THREE.Group();
  jet.position.set(-1.5, 1.35, 8.2);
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 8.2, 14), wall);
  fuselage.rotation.z = Math.PI / 2;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.7, 14), wall);
  nose.rotation.z = -Math.PI / 2;
  nose.position.x = 4.95;
  const wings = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 7.8), wall);
  wings.position.set(0.3, -0.1, 0);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.8, 0.16), roof);
  tailFin.position.set(-3.6, 0.95, 0);
  jet.add(fuselage, nose, wings, tailFin);
  g.add(jet);

  return g;
}

function makeStreetlamp(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.5 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 8), poleMat);
  pole.position.y = 2.6;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.1), poleMat);
  arm.position.set(0, 5.1, z > 0 ? -0.5 : 0.5);
  g.add(arm);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#FEF08A', emissive: '#FACC15', emissiveIntensity: 1.5 })
  );
  bulb.position.set(0, 5.0, z > 0 ? -0.95 : 0.95);
  g.add(bulb);
  return g;
}

function makePalmTree(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.72 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 4.6, 8), trunkMat);
  trunk.position.y = 2.3;
  trunk.rotation.z = 0.06;
  trunk.castShadow = true;
  g.add(trunk);

  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.2, 5), leafMat);
    const angle = (i / 7) * Math.PI * 2;
    leaf.position.set(Math.cos(angle) * 0.95, 4.45, Math.sin(angle) * 0.95);
    leaf.rotation.y = -angle;
    leaf.rotation.z = -1.15;
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}

function makeBeacon(color: string, x: number, z: number): THREE.Mesh {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 1.9, 32),
    new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.06, z);
  return ring;
}

/** Procedural high-detail Nigerian asphalt texture (aggregate grit + tire tracks) */
function makeAsphaltTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4A4641';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle dark tire wear bands
  ctx.fillStyle = 'rgba(20,18,16,0.22)';
  ctx.fillRect(0, 44, 256, 38);
  ctx.fillRect(0, 174, 256, 38);

  // Fine asphalt stone grit & sunlit dust speckles
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139 + Math.floor(i / 256) * 29) % 256;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(235,215,185,0.12)' : 'rgba(15,15,15,0.18)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(32, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural Golden-Hour & Starry-Night Sky Dome textures for GTA-style atmospheric depth */
function makeSkyDomeTexture(isNight: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (isNight) {
    grad.addColorStop(0.0, '#040712');
    grad.addColorStop(0.45, '#0B132B');
    grad.addColorStop(0.78, '#1C2541');
    grad.addColorStop(1.0, '#0F172A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    // Subtle stars
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 140; i++) {
      ctx.fillRect((i * 83) % 512, (i * 41) % 135, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
    }
  } else {
    // Clean, bright Lagos Life daylight sky gradient (soft azure -> warm cream horizon!)
    grad.addColorStop(0.0, '#7DD3FC');
    grad.addColorStop(0.45, '#BAE6FD');
    grad.addColorStop(0.82, '#E0F2FE');
    grad.addColorStop(1.0, '#FEF3C7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    const sunG = ctx.createRadialGradient(360, 145, 8, 360, 145, 58);
    sunG.addColorStop(0, 'rgba(255,255,240,1)');
    sunG.addColorStop(0.4, 'rgba(254,240,138,0.6)');
    sunG.addColorStop(1, 'rgba(254,240,138,0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(298, 84, 124, 124);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildNigerianWorld(scene: THREE.Scene, zone: NigeriaZone = 'sw'): WorldController {
  // LOCATION-ADAPTIVE NIGERIAN ENVIRONMENT PALETTE (Every region looks & feels distinct!)
  const zonePalette: Record<NigeriaZone, { ground: string; sky: string }> = {
    sw: { ground: '#9EC58A', sky: '#CBE8FF' }, // Lagos / Ibadan lush coastal green
    nc: { ground: '#B9AE84', sky: '#D6ECFF' }, // Abuja savanna & ochre plateau
    nw: { ground: '#D7B98A', sky: '#FDE9C8' }, // Kano / Kaduna warm Sahel sand
    ne: { ground: '#DFC295', sky: '#FEEBC8' }, // Maiduguri / Borno bright Sahel
    se: { ground: '#B5896B', sky: '#D4F0E0' }, // Enugu / Anambra red-clay & emerald hills
    ss: { ground: '#87B584', sky: '#C2E3E8' }, // Port Harcourt / Niger Delta rich green
    diaspora: { ground: '#A3C98D', sky: '#CBE8FF' },
  };
  const pal = zonePalette[zone] ?? zonePalette.sw;
  const dayBg = new THREE.Color(pal.sky);
  const nepaBg = new THREE.Color('#090C12');
  scene.background = dayBg;
  scene.fog = new THREE.Fog(dayBg, 58, 175);

  const daySkyTex = makeSkyDomeTexture(false);
  const nightSkyTex = makeSkyDomeTexture(true);
  const skyDomeMat = new THREE.MeshBasicMaterial({ map: daySkyTex, side: THREE.BackSide, fog: false });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(210, 24, 16), skyDomeMat);
  scene.add(skyDome);

  const hemi = new THREE.HemisphereLight('#FFFBEB', '#785A3C', 1.15);
  scene.add(hemi);

  // Low golden-hour Nigerian sun casting dramatic long warm shadows across the street!
  const sun = new THREE.DirectionalLight('#FFE4B5', 2.05);
  sun.position.set(26, 22, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.camera.left = -42;
  sun.shadow.camera.right = 42;
  sun.shadow.camera.top = 42;
  sun.shadow.camera.bottom = -42;
  scene.add(sun);

  // Subtle cool-sky cinematic rim light so avatars & sculpted cars pop off the street!
  const rimLight = new THREE.DirectionalLight('#93C5FD', 0.55);
  rimLight.position.set(-22, 14, -20);
  scene.add(rimLight);

  const warmLights: THREE.PointLight[] = [];
  [
    [-12, 3.8, -10],
    [0, 5.5, -2],
    [13, 3.8, -10],
    [13, 4.0, 10],
    [-12, 3.8, 10],
  ].forEach(([lx, ly, lz]) => {
    const p = new THREE.PointLight('#FACC15', 0.45, 18);
    p.position.set(lx, ly, lz);
    scene.add(p);
    warmLights.push(p);
  });

  // Ground Plane (Adapts authentically to your Nigerian region's soil/landscape!)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 340),
    new THREE.MeshStandardMaterial({ color: pal.ground, roughness: 0.94 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Central East-West Sunlit Gritty Nigerian Asphalt Road (Procedural aggregate & tire wear!)
  const asphaltTex = makeAsphaltTexture();
  const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.86, metalness: 0.04 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(340, 8.2), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.02;
  road.receiveShadow = true;
  scene.add(road);

  // Intersecting North-South City Avenue
  const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 340), roadMat);
  crossRoad.rotation.x = -Math.PI / 2;
  crossRoad.position.set(0, 0.018, 0);
  crossRoad.receiveShadow = true;
  scene.add(crossRoad);

  // Dashed Road Lines & Zebra Crosswalk
  const dashMat = new THREE.MeshBasicMaterial({ color: '#FACC15' });
  const whiteMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC' });
  for (let x = -115; x <= 115; x += 5) {
    if (Math.abs(x) < 4) continue;
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.22), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.03, 0);
    scene.add(dash);
  }
  for (let z = -115; z <= 115; z += 5) {
    if (Math.abs(z) < 5) continue;
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 2.4), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.03, z);
    scene.add(dash);
  }
  for (let z = -3.2; z <= 3.2; z += 1.25) {
    const zebra = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.55), whiteMat);
    zebra.rotation.x = -Math.PI / 2;
    zebra.position.set(0, 0.035, z);
    scene.add(zebra);
  }

  // Yellow-and-White Nigerian Speed Bumps across the avenue!
  [-8, 8].forEach((bx) => {
    for (let z = -3.6; z <= 3.6; z += 1.2) {
      const bump = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.1, 0.9),
        z % 2.4 === 0 ? dashMat : whiteMat
      );
      bump.position.set(bx, 0.05, z);
      scene.add(bump);
    }
  });

  // Concrete Nigerian Compound Perimeter Walls & Metal Gates along the far back edge
  const compWallMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 });
  const gateMat = new THREE.MeshStandardMaterial({ color: '#0F172A', metalness: 0.6, roughness: 0.4 });
  [-18, 18].forEach((gx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(10, 2.4, 0.4), compWallMat);
    wall.position.set(gx, 1.2, 16.2);
    scene.add(wall);
    const gate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.3, 0.46), gateMat);
    gate.position.set(gx, 1.15, 16.2);
    scene.add(gate);
  });

  // Sidewalks & Streetlamps + Overhead Criss-Crossing Nigerian Power Cables!
  const curbMat = new THREE.MeshStandardMaterial({ color: '#B4A28A', roughness: 0.9 });
  [-4.8, 4.8].forEach((sz) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(340, 0.08, 1.8), curbMat);
    curb.position.set(0, 0.04, sz);
    curb.receiveShadow = true;
    scene.add(curb);
  });
  [-24, -15, -6, 6, 15, 24].forEach((lx) => {
    scene.add(makeStreetlamp(lx, -5.6));
    scene.add(makeStreetlamp(lx, 5.6));
  });

  // Overhead Power Cables crisscrossing between streetlamp poles (signature Lagos skyline detail!)
  const wireMat = new THREE.MeshBasicMaterial({ color: '#1C1917' });
  [-15, -6, 6, 15].forEach((wx) => {
    const crossWire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 11.4, 4), wireMat);
    crossWire.rotation.x = Math.PI / 2;
    crossWire.position.set(wx, 5.05, 0);
    scene.add(crossWire);
  });

  // (Hardcoded fake starter shopfronts removed so your REAL city's OpenStreetMap buildings define the street!)
  const shopCoords: [number, number, number][] = [];

  // (Static parked curb cars removed — replaced below with live moving oncoming sedans & taxis streaming wherever you are!)

  // Horizon Landmark (adapts to the player's chosen Nigerian Zone!)
  if (zone === 'nc') {
    // Zuma Rock for Abuja / North-Central
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(15, 1),
      new THREE.MeshStandardMaterial({ color: '#1B2E26', roughness: 0.95 })
    );
    rock.scale.set(1.55, 0.95, 0.72);
    rock.position.set(0, 5.5, -44);
    scene.add(rock);
  } else {
    // Iconic Nigerian City Skyline + Bridge Towers (Lagos / PH / Kano / Enugu)
    const towerMat = new THREE.MeshStandardMaterial({ color: '#182A22', roughness: 0.9 });
    [-22, -13, -4, 6, 15, 24].forEach((tx, idx) => {
      const h = 10 + (idx % 3) * 5;
      const b = new THREE.Mesh(new THREE.BoxGeometry(5.5, h, 4.5), towerMat);
      b.position.set(tx, h / 2, -40);
      scene.add(b);
    });
  }

  // --- REAL 3D NIGERIAN FUEL STATION (Far West Side: x=-21, z=-11) ---
  const fuelGroup = new THREE.Group();
  fuelGroup.position.set(-20.5, 0, -11.5);
  const fuelRoof = new THREE.Mesh(
    new THREE.BoxGeometry(7.5, 0.65, 5.2),
    new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.45 })
  );
  fuelRoof.position.y = 4.2;
  fuelGroup.add(fuelRoof);
  const fuelTrim = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.25, 5.3),
    new THREE.MeshStandardMaterial({ color: '#FACC15', emissive: '#FACC15', emissiveIntensity: 0.4 })
  );
  fuelTrim.position.y = 3.85;
  fuelGroup.add(fuelTrim);
  [-3.1, 3.1].forEach((px) => {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.2, 4.0, 10),
      new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.4 })
    );
    col.position.set(px, 2.0, 1.8);
    fuelGroup.add(col);
  });
  // Fuel Pumps
  [-1.2, 1.2].forEach((px) => {
    const pump = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 1.5, 0.55),
      new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.4 })
    );
    pump.position.set(px, 0.75, 0.2);
    fuelGroup.add(pump);
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.35, 0.58),
      new THREE.MeshStandardMaterial({ color: '#10B981', emissive: '#10B981', emissiveIntensity: 0.8 })
    );
    screen.position.set(px, 1.15, 0.2);
    fuelGroup.add(screen);
  });
  // Price Tower Sign
  const priceTower = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 4.6, 0.45),
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.5 })
  );
  priceTower.position.set(4.4, 2.3, 2.6);
  fuelGroup.add(priceTower);
  const priceGlow = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.2, 0.5),
    new THREE.MeshStandardMaterial({ color: '#FACC15', emissive: '#FACC15', emissiveIntensity: 1.0 })
  );
  priceGlow.position.set(4.4, 3.6, 2.6);
  fuelGroup.add(priceGlow);
  // 2 Kekes queued at the fuel station!
  const qKeke1 = makeKeke();
  qKeke1.position.set(-1.0, 0, 2.8);
  const qKeke2 = makeKeke();
  qKeke2.position.set(2.0, 0, 2.8);
  fuelGroup.add(qKeke1, qKeke2);
  scene.add(fuelGroup);

  // --- ROADSIDE MARKET UMBRELLAS & STALLS (Bustling Street Life!) ---
  const umbrellaColors = ['#EF4444', '#10B981', '#F59E0B', '#3B82F6'];
  [
    [-5.5, 8.2], [-2.5, 8.5], [4.5, 8.3], [7.5, -7.8], [-5.8, -7.8],
  ].forEach(([mx, mz], i) => {
    const stall = new THREE.Group();
    stall.position.set(mx, 0, mz);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8),
      new THREE.MeshStandardMaterial({ color: '#94A3B8' })
    );
    pole.position.y = 1.2;
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(1.45, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: umbrellaColors[i % umbrellaColors.length], roughness: 0.6 })
    );
    shade.position.y = 2.45;
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.75, 0.8),
      new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.85 })
    );
    table.position.y = 0.38;
    stall.add(pole, shade, table);
    scene.add(stall);
  });

  // Palm Trees
  [
    [-21, -14], [-19, 14], [21, -14], [19, 15], [-6, -16], [7, 15],
  ].forEach(([tx, tz]) => scene.add(makePalmTree(tx, tz)));

  // 1. MULTI-STORY NIGERIAN APARTMENT + BALCONY + WINDOWS + GENERATOR (NW)
  const aptGroup = new THREE.Group();
  aptGroup.position.set(-12, 0, -13.5);
  const aptWall = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 6.2, 5.4),
    new THREE.MeshStandardMaterial({ color: '#263B32', roughness: 0.78 })
  );
  aptWall.position.y = 3.1;
  aptWall.castShadow = true;
  aptGroup.add(aptWall);
  const aptRoof = new THREE.Mesh(
    new THREE.ConeGeometry(5.8, 1.5, 4),
    new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.55 })
  );
  aptRoof.position.y = 6.95;
  aptRoof.rotation.y = Math.PI / 4;
  aptGroup.add(aptRoof);
  // Glowing Apartment Windows + Balcony
  const winGlow = new THREE.MeshStandardMaterial({ color: '#FEF08A', emissive: '#FACC15', emissiveIntensity: 0.85 });
  [-2.1, 0, 2.1].forEach((wx) => {
    [2.1, 4.4].forEach((wy) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.12), winGlow);
      w.position.set(wx, wy, 2.72);
      w.userData.skipToon = true;
      aptGroup.add(w);
    });
  });
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.25, 1.1), curbMat);
  balcony.position.set(0, 3.2, 3.2);
  aptGroup.add(balcony);
  const gen = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.85, 0.85),
    new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.45 })
  );
  gen.position.set(4.5, 0.42, 1.4);
  aptGroup.add(gen);
  scene.add(aptGroup);

  // 2. GIST SQUARE 3D BILLBOARD (Center North)
  const bbGroup = new THREE.Group();
  bbGroup.position.set(0, 0, -10.8);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#4B5563', metalness: 0.55 });
  [-2.2, 2.2].forEach((px) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 4.8, 10), poleMat);
    pole.position.set(px, 2.4, 0);
    bbGroup.add(pole);
  });
  const bbTexture = new THREE.TextureLoader().load('/art/ballot-mirror.jpg');
  const bbScreen = new THREE.Mesh(
    new THREE.BoxGeometry(7.0, 3.8, 0.36),
    [
      new THREE.MeshStandardMaterial({ color: '#111827' }),
      new THREE.MeshStandardMaterial({ color: '#111827' }),
      new THREE.MeshStandardMaterial({ color: '#111827' }),
      new THREE.MeshStandardMaterial({ color: '#111827' }),
      new THREE.MeshBasicMaterial({ map: bbTexture }),
      new THREE.MeshStandardMaterial({ color: '#111827' }),
    ]
  );
  bbScreen.position.y = 5.3;
  bbGroup.add(bbScreen);
  scene.add(bbGroup);

  // 3. PALLIATIVE CANOPY + STACKED RICE SACKS (NE)
  const palGroup = new THREE.Group();
  palGroup.position.set(13, 0, -12.5);
  const canopyTop = new THREE.Mesh(
    new THREE.ConeGeometry(4.4, 1.9, 4),
    new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.55 })
  );
  canopyTop.position.y = 3.9;
  canopyTop.rotation.y = Math.PI / 4;
  palGroup.add(canopyTop);
  [
    [-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5],
  ].forEach(([cx, cz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.1, 8), poleMat);
    p.position.set(cx, 1.55, cz);
    palGroup.add(p);
  });
  const riceMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.85 });
  for (let i = 0; i < 6; i++) {
    const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.45, 6, 10), riceMat);
    bag.rotation.z = Math.PI / 2;
    bag.position.set(-0.9 + (i % 3) * 0.9, 0.28 + Math.floor(i / 3) * 0.48, 0);
    palGroup.add(bag);
  }
  scene.add(palGroup);

  // 4. BUS PARK SHELTER + KIOSK (SW)
  const busShelter = new THREE.Group();
  busShelter.position.set(-12, 0, 12.5);
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.35, 3.4),
    new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.45 })
  );
  roof.position.y = 3.2;
  busShelter.add(roof);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.45, 0.85), curbMat);
  bench.position.set(0, 0.5, 0.4);
  busShelter.add(bench);
  scene.add(busShelter);

  // 5. POLLING UNIT 014 PAVILION (SE)
  const pollGroup = new THREE.Group();
  pollGroup.position.set(13, 0, 12.5);
  const gMat = new THREE.MeshStandardMaterial({ color: '#10B981', roughness: 0.5 });
  const wMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5 });
  [-2.2, 2.2].forEach((bx) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 4.0), gMat);
    stripe.position.set(bx, 3.4, 0);
    pollGroup.add(stripe);
  });
  const midStripe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 4.0), wMat);
  midStripe.position.set(0, 3.4, 0);
  pollGroup.add(midStripe);
  const ballotBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.35, 1.15),
    new THREE.MeshStandardMaterial({ color: '#A7F3D0', transparent: true, opacity: 0.8 })
  );
  ballotBox.position.set(0, 0.68, 0);
  pollGroup.add(ballotBox);
  scene.add(pollGroup);

  // 6. 3D NIGERIAN POLICE CHECKPOINT (East Road x=24, z=0)
  const police = makePoliceCheckpoint();
  // SPREAD OUT REAL-WORLD CITY DISTRICTS (No longer crammed 12m from your doorstep!)
  police.group.position.set(58, 0, 0);
  scene.add(police.group);

  // 7. 3D NIGERIAN PEDESTRIAN OVERPASS BRIDGE (West Expressway x=-48, z=0)
  const bridge = makePedestrianBridge();
  bridge.position.set(-48, 0, 0);
  scene.add(bridge);

  // 8. 3D MULTI-STORY COMMERCIAL PLAZA & ELEVATOR TOWER (NE District x=44, z=-34)
  const plaza = makePlazaTower();
  plaza.position.set(44, 0, -34);
  scene.add(plaza);

  // 9. 3D NIGERIAN AIRPORT TERMINAL + RUNWAY + COMMERCIAL JET (SW Airport Zone x=-64, z=48)
  const airport = makeAirportTerminal();
  airport.position.set(-64, 0, 48);
  scene.add(airport);

  const hotspots: WorldHotspot[] = [
    {
      id: 'bus-park',
      label: 'Bus Park & Interstate',
      emoji: '🚌',
      subtitle: 'Morning street argument & interstate buses',
      x: -12,
      z: 10.6,
      radius: 4.8,
      beacon: makeBeacon('#F59E0B', -12, 9.2),
    },
    {
      id: 'apartment',
      label: 'Your Apartment',
      emoji: '🏠',
      subtitle: 'Step inside or survive NEPA blackout',
      x: -12,
      z: -11.2,
      radius: 5.2,
      beacon: makeBeacon('#38BDF8', -12, -9.2),
    },
    {
      id: 'gist-square',
      label: 'Gist Square Billboard',
      emoji: '📺',
      subtitle: 'Viral X outrage vs. real manifesto numbers',
      x: 0,
      z: -8.6,
      radius: 4.6,
      beacon: makeBeacon('#A78BFA', 0, -7.6),
    },
    {
      id: 'palliative',
      label: 'Palliative Canopy',
      emoji: '🍚',
      subtitle: 'Crowd scrambling for ₦10k + 5kg rice bags',
      x: 13,
      z: -10.8,
      radius: 5.0,
      beacon: makeBeacon('#FACC15', 13, -9.0),
    },
    {
      id: 'polling-unit',
      label: 'Polling Unit 014',
      emoji: '🗳️',
      subtitle: 'Citizens queuing — stamp ballot or walk out',
      x: 13,
      z: 10.8,
      radius: 5.0,
      beacon: makeBeacon('#10B981', 13, 9.0),
    },
    {
      id: 'police-checkpoint',
      label: 'Police Checkpoint',
      emoji: '🚨',
      subtitle: '“Oga park well! Papers or anything for the boys?”',
      x: 58,
      z: 0,
      radius: 5.4,
      beacon: makeBeacon('#EF4444', 58, 0),
    },
    {
      id: 'plaza-tower',
      label: 'Naija Plaza & Elevator',
      emoji: '🏢',
      subtitle: 'Enter multi-story tower — Bank, Tech Hub & NEPA Elevator',
      x: 44,
      z: -29.4,
      radius: 5.2,
      beacon: makeBeacon('#0EA5E9', 44, -29.4),
    },
    {
      id: 'airport-terminal',
      label: 'Nigerian Airport Terminal',
      emoji: '✈️',
      subtitle: 'Book domestic flights across Nigeria or face the Japa Gate',
      x: -64,
      z: 43.6,
      radius: 5.8,
      beacon: makeBeacon('#22D3EE', -64, 43.6),
    },
  ];
  hotspots.forEach((h) => scene.add(h.beacon));

  // Polling Unit Queue + Ward Agent + Bus Park Crowd + Police Officers + Junction Agberos
  const npcConfigs: { x: number; z: number; rotY: number; headwear: 'afro' | 'lowcut' | 'fila' | 'zanna' | 'redcap' | 'bucket'; outfit: 'native' | 'tech' | 'corporate' | 'nysc'; color: string }[] = [
    { x: -10.2, z: 11.2, rotY: -0.6, headwear: 'fila', outfit: 'native', color: '#FACC15' },
    { x: 13.0, z: -11.4, rotY: 0.0, headwear: 'zanna', outfit: 'native', color: '#10B981' },
    // Polling Unit Queue (3 citizens lining up!)
    { x: 11.2, z: 11.8, rotY: 0.6, headwear: 'afro', outfit: 'nysc', color: '#4D7C0F' },
    { x: 10.2, z: 11.2, rotY: 0.7, headwear: 'redcap', outfit: 'corporate', color: '#1E293B' },
    { x: 9.2, z: 10.6, rotY: 0.8, headwear: 'fila', outfit: 'tech', color: '#2563EB' },
    // 2 Uniformed Police Officers at the Roadblock Checkpoint (x=24)
    { x: 22.8, z: -1.8, rotY: -1.2, headwear: 'lowcut', outfit: 'corporate', color: '#0F172A' },
    { x: 25.2, z: 2.2, rotY: -2.4, headwear: 'lowcut', outfit: 'corporate', color: '#0F172A' },
    // 2 Junction Agberos / Area Boys shouting for Danfo & Okada tickets!
    { x: -6.2, z: 5.6, rotY: 3.14, headwear: 'bucket', outfit: 'tech', color: '#DC2626' },
    { x: -4.8, z: 5.8, rotY: 2.8, headwear: 'lowcut', outfit: 'tech', color: '#FACC15' },
  ];
  const npcs: AnimatedAvatar[] = npcConfigs.map((cfg) => {
    const npc = createAvatarMesh({
      skinTone: '#5C3422',
      headwear: cfg.headwear,
      outfit: cfg.outfit,
      outfitColor: cfg.color,
    });
    npc.root.position.set(cfg.x, 0, cfg.z);
    npc.root.rotation.y = cfg.rotY;
    scene.add(npc.root);
    return npc;
  });

  const regionalShouts: Record<NigeriaZone, [string, string]> = {
    sw: [
      '🗣️ DANFO CONDUCTOR: "Oga, you blind?! Enter sidewalk jor!!"',
      '🗣️ KEKE RIDER: "E choke! You want make I jam you for express?!"',
    ],
    nc: [
      '🗣️ BUS DRIVER: "Bros! Look road before crossing expressway abeg!!"',
      '🗣️ KEKE RIDER: "Oga easy o! Abuja road no be playground!"',
    ],
    nw: [
      '🗣️ KEKE RIDER: "Kai! Mallam, watch road abeg!!"',
      '🗣️ BUS CONDUCTOR: "Haba! You no hear horn?!"',
    ],
    se: [
      '🗣️ SHUTTLE DRIVER: "Nwanne, comot for road biko!!"',
      '🗣️ KEKE RIDER: "Chai! You want spoil my bumper today?!"',
    ],
    ss: [
      '🗣️ CONDUCTOR: "My guy, you dey craze?! Clear road!!"',
      '🗣️ DRIVER: "Oboy watch where you dey waka o!"',
    ],
    ne: [
      '🗣️ KEKE RIDER: "Haba! Watch where you dey cross!!"',
      '🗣️ DRIVER: "Kai! Stay on the sidewalk abeg!"',
    ],
    diaspora: [
      '🗣️ CONDUCTOR: "Welcome back to Naija!! Look left AND right!!"',
      '🗣️ KEKE RIDER: "IJGB! Dis road no be London zebra crossing o!!"',
    ],
  };

  const [shoutA, shoutB] = regionalShouts[zone] ?? regionalShouts.sw;

  const d1 = makeDanfo();
  d1.position.set(-22, 0, 2.0);
  scene.add(d1);

  const d2 = makeDanfo();
  d2.position.set(20, 0, -2.0);
  d2.rotation.y = Math.PI;
  scene.add(d2);

  const k1 = makeKeke();
  k1.position.set(4, 0, 2.0);
  scene.add(k1);

  const k2 = makeKeke();
  k2.position.set(-10, 0, -2.0);
  k2.rotation.y = Math.PI;
  scene.add(k2);

  // 2 Roaming Nigerian Okada Bikes (Boardable & GTA-Steerable!)
  const ok1 = makeOkada();
  ok1.position.set(-4, 0, 3.3);
  scene.add(ok1);

  const ok2 = makeOkada();
  ok2.position.set(16, 0, -3.3);
  ok2.rotation.y = Math.PI;
  scene.add(ok2);

  // Cruising Election Campaign Propaganda Van!
  const propVan = makePropagandaVan();
  propVan.position.set(-42, 0, 2.0);
  scene.add(propVan);

  // 2 Live Moving Oncoming Sculpted Sedans (Silver Bolt Sedan & Yellow Lagos Taxi — auto-upgraded to real .glb models!)
  const rentalCar = makeRentalCar('#E2E8F0');
  rentalCar.position.set(14, 0.035, 2.0);
  scene.add(rentalCar);

  const taxiCar = makeRentalCar('#FACC15');
  taxiCar.position.set(-28, 0.035, -2.0);
  taxiCar.rotation.y = Math.PI;
  scene.add(taxiCar);

  // Upgrade Danfos & Sedans cleanly to real sculpted .glb 3D assets from public/models/vehicles/!
  void upgradeGroupWithGLB(d1, '/models/vehicles/danfo.glb', {
    targetLength: 4.1,
    rotateY: Math.PI / 2,
    tintHex: '#FACC15',
  });
  void upgradeGroupWithGLB(d2, '/models/vehicles/danfo.glb', {
    targetLength: 4.1,
    rotateY: Math.PI / 2,
    tintHex: '#FACC15',
  });
  void upgradeGroupWithGLB(rentalCar, '/models/vehicles/sedan.glb', {
    targetLength: 3.7,
    rotateY: Math.PI / 2,
    tintHex: '#E2E8F0',
  });
  void upgradeGroupWithGLB(taxiCar, '/models/vehicles/sedan.glb', {
    targetLength: 3.7,
    rotateY: Math.PI / 2,
    tintHex: '#FACC15',
  });

  const vehicles: MovingVehicle[] = [
    { mesh: d1, kind: 'danfo', speed: 7.8, direction: 1, halfLen: 2.05, halfWid: 1.05, shout: shoutA, stoppedTimer: 0 },
    { mesh: d2, kind: 'danfo', speed: 8.6, direction: -1, halfLen: 2.05, halfWid: 1.05, shout: shoutA, stoppedTimer: 0 },
    { mesh: k1, kind: 'keke', speed: 6.0, direction: 1, halfLen: 1.15, halfWid: 0.78, shout: shoutB, stoppedTimer: 0 },
    { mesh: k2, kind: 'keke', speed: 6.4, direction: -1, halfLen: 1.15, halfWid: 0.78, shout: shoutB, stoppedTimer: 0 },
    { mesh: ok1, kind: 'okada', speed: 9.2, direction: 1, halfLen: 0.95, halfWid: 0.48, shout: '🏍️ OKADA: "Oga enter bike! Fast fast!"', stoppedTimer: 0 },
    { mesh: ok2, kind: 'okada', speed: 9.6, direction: -1, halfLen: 0.95, halfWid: 0.48, shout: '🏍️ OKADA: "Where you dey go? Climb!"', stoppedTimer: 0 },
    { mesh: propVan, kind: 'propaganda', speed: 5.2, direction: 1, halfLen: 2.1, halfWid: 1.05, shout: '📢 CAMPAIGN VAN: "VOTE FOR PROGRESS!! EVERYTHING IS FINE!!"', stoppedTimer: 0 },
    { mesh: rentalCar, kind: 'car', speed: 8.4, direction: 1, halfLen: 1.85, halfWid: 0.92, shout: '🚗 BOLT SEDAN: "AC chilling! Tap to hire & drive!"', stoppedTimer: 0 },
    { mesh: taxiCar, kind: 'car', speed: 8.8, direction: -1, halfLen: 1.85, halfWid: 0.92, shout: '🚕 TAXI: "Oga enter drop! Where you dey go?"', stoppedTimer: 0 },
  ];

  // Living Citizens (12+ active people: Sidewalk Walkers, Fuel Queue, Bus Rushers, Palliative Scramblers!)
  const pedestrians: WalkingPedestrian[] = [
    {
      avatar: createAvatarMesh({ skinTone: '#5C3422', headwear: 'afro', outfit: 'tech', outfitColor: '#2563EB' }),
      speed: 2.3,
      direction: 1,
      minX: -20,
      maxX: 20,
      bumpLine: '🗣️ CITIZEN: "Sorry o! Everybody dey rush today!"',
    },
    {
      avatar: createAvatarMesh({ skinTone: '#7C4830', headwear: 'bucket', outfit: 'native', outfitColor: '#DC2626' }),
      speed: 2.7,
      direction: -1,
      minX: -20,
      maxX: 20,
      bumpLine: '🗣️ CITIZEN: "Easy my guy! No gree for anybody!"',
    },
    {
      avatar: createAvatarMesh({ skinTone: '#3E2216', headwear: 'fila', outfit: 'nysc', outfitColor: '#4D7C0F' }),
      speed: 2.1,
      direction: 1,
      minX: -18,
      maxX: 18,
      bumpLine: '🗣️ CORPER: "Abeg watch road, PPA still dey wait me!"',
    },
    {
      avatar: createAvatarMesh({ skinTone: '#A46A49', headwear: 'redcap', outfit: 'native', outfitColor: '#10B981' }),
      speed: 2.4,
      direction: -1,
      minX: -18,
      maxX: 18,
      bumpLine: '🗣️ TRADER: "Fuel price don scatter market today o!"',
    },
    // Bus Park Rushers struggling to board
    {
      avatar: createAvatarMesh({ skinTone: '#3E2216', headwear: 'lowcut', outfit: 'corporate', outfitColor: '#1E293B' }),
      speed: 3.7,
      direction: 1,
      minX: -15.5,
      maxX: -8.5,
      isBusRusher: true,
      bumpLine: '🗣️ COMMUTER: "Abeg shift! I must catch this bus!"',
    },
    {
      avatar: createAvatarMesh({ skinTone: '#A46A49', headwear: 'zanna', outfit: 'native', outfitColor: '#FACC15' }),
      speed: 3.3,
      direction: -1,
      minX: -15.0,
      maxX: -9.0,
      isBusRusher: true,
      bumpLine: '🗣️ COMMUTER: "Hold your change o! Conductor no get!"',
    },
    // Citizens walking UP to the Palliative Canopy, collecting a visible 5kg Rice Bag, and CARRYING IT AWAY!
    ...([
      { skin: '#5C3422', headwear: 'fila' as const, outfit: 'tech' as const, color: '#10B981', homeX: 4.5, homeZ: -6.2, targetX: 12.2, targetZ: -10.8, speed: 2.6, bump: '🗣️ CROWD: "Abeg shift! I just collect my 5kg rice bag!"' },
      { skin: '#7C4830', headwear: 'afro' as const, outfit: 'native' as const, color: '#F59E0B', homeX: 19.5, homeZ: -6.4, targetX: 13.8, targetZ: -10.8, speed: 2.9, bump: '🗣️ CROWD: "Collect your own ₦10k & rice fast before e finish!"' },
      { skin: '#3E2216', headwear: 'bucket' as const, outfit: 'corporate' as const, color: '#2563EB', homeX: 8.5, homeZ: -5.8, targetX: 13.0, targetZ: -10.2, speed: 2.3, bump: '🗣️ CROWD: "Na election week, carry your own go house!"' },
    ].map((cfg) => {
      const av = createAvatarMesh({
        skinTone: cfg.skin,
        headwear: cfg.headwear,
        outfit: cfg.outfit,
        outfitColor: cfg.color,
      });
      // Visible 5kg white rice sack carried on their shoulder/arms when leaving!
      const carriedBag = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.24, 0.42, 6, 10),
        new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.8 })
      );
      carriedBag.rotation.z = Math.PI / 2;
      carriedBag.position.set(0.32, 1.52, 0.14);
      carriedBag.visible = false;
      av.bodyGroup.add(carriedBag);
      av.root.position.set(cfg.homeX, 0, cfg.homeZ);

      return {
        avatar: av,
        speed: cfg.speed,
        direction: 1 as const,
        minX: 4,
        maxX: 20,
        palliativeRunner: {
          phase: 'approaching' as const,
          waitTimer: 0,
          homeX: cfg.homeX,
          homeZ: cfg.homeZ,
          targetX: cfg.targetX,
          targetZ: cfg.targetZ,
          riceBag: carriedBag,
        },
        bumpLine: cfg.bump,
      };
    })),
    // Fuel Station Queue Citizens pacing in frustration!
    {
      avatar: createAvatarMesh({ skinTone: '#7C4830', headwear: 'lowcut', outfit: 'tech', outfitColor: '#DC2626' }),
      speed: 1.8,
      direction: 1,
      minX: -22,
      maxX: -17,
      bumpLine: '🗣️ FUEL QUEUE: "3 hours for fuel station, still no pump!"',
    },
    // BUSTLING ISLAND CROWD: Citizens physically walking OUT of Naija Plaza, Apartment, and Shopfronts!
    ...([
      { doorX: 24.0, doorZ: -11.4, streetX: 24.0, streetZ: -5.4, dir: -1 as const, skin: '#5C3422', headwear: 'lowcut' as const, outfit: 'corporate' as const, color: '#0EA5E9', bump: '🗣️ OFFICE WORKER: "Just left Naija Plaza! Bank queue nearly finish me!"' },
      { doorX: -12.0, doorZ: -10.5, streetX: -12.0, streetZ: -5.2, dir: 1 as const, skin: '#7C4830', headwear: 'afro' as const, outfit: 'tech' as const, color: '#10B981', bump: '🗣️ NEIGHBOUR: "Morning! NEPA took light again, I dey head out!"' },
      { doorX: -22.0, doorZ: 7.4, streetX: -22.0, streetZ: 5.2, dir: 1 as const, skin: '#3E2216', headwear: 'fila' as const, outfit: 'native' as const, color: '#FACC15', bump: '🗣️ SHOPPER: "Prices inside this plaza don double since last week o!"' },
      { doorX: 5.8, doorZ: 10.1, streetX: 5.8, streetZ: 5.4, dir: -1 as const, skin: '#A46A49', headwear: 'redcap' as const, outfit: 'corporate' as const, color: '#7C3AED', bump: '🗣️ TRADER: "Island busy today! Everybody dey hustle!"' },
      { doorX: 22.0, doorZ: 7.6, streetX: 22.0, streetZ: 5.3, dir: -1 as const, skin: '#5C3422', headwear: 'bucket' as const, outfit: 'nysc' as const, color: '#4D7C0F', bump: '🗣️ CORPER: "Just stepped out of the shop — abeg which way to Bus Park?"' },
    ].map((cfg, bIdx) => {
      const av = createAvatarMesh({
        skinTone: cfg.skin,
        headwear: cfg.headwear,
        outfit: cfg.outfit,
        outfitColor: cfg.color,
      });
      av.root.position.set(cfg.doorX, 0, cfg.doorZ);
      return {
        avatar: av,
        speed: 2.3 + (bIdx % 3) * 0.35,
        direction: cfg.dir,
        minX: -32,
        maxX: 32,
        buildingExiter: {
          doorX: cfg.doorX,
          doorZ: cfg.doorZ,
          streetX: cfg.streetX,
          streetZ: cfg.streetZ,
          walkDir: cfg.dir,
          phase: 'exiting' as const,
          timer: bIdx * 1.4,
        },
        bumpLine: cfg.bump,
      };
    })),
  ];
  pedestrians[0].avatar.root.position.set(-14, 0, -5.0);
  pedestrians[1].avatar.root.position.set(12, 0, 5.0);
  pedestrians[2].avatar.root.position.set(-3, 0, 5.5);
  pedestrians[3].avatar.root.position.set(6, 0, -5.4);
  pedestrians[4].avatar.root.position.set(-14, 0, 6.2);
  pedestrians[5].avatar.root.position.set(-10, 0, 6.8);
  pedestrians[9].avatar.root.position.set(-19, 0, -7.2);
  pedestrians.forEach((p) => scene.add(p.avatar.root));

  // Floating 3D Golden Navigation Guide Arrow
  const guideArrow = new THREE.Group();
  const arrowCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.72, 10),
    new THREE.MeshBasicMaterial({ color: '#FACC15' })
  );
  arrowCone.rotation.x = Math.PI / 2;
  arrowCone.position.set(0, 0.25, 1.45);
  guideArrow.add(arrowCone);
  scene.add(guideArrow);

  // GTA-Style Glowing Yellow 3D GPS Route Line drawn right on the Nigerian street to your current Mission!
  const gpsGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.14, 0),
    new THREE.Vector3(0, 0.14, 1),
  ]);
  const gpsRouteLine = new THREE.Line(
    gpsGeo,
    new THREE.LineBasicMaterial({ color: '#FACC15', linewidth: 3 })
  );
  scene.add(gpsRouteLine);

  let currentIsNight = false;
  let currentIsNepaOff = false;

  const applyEnvironment = () => {
    // 1. SKY DOME & SUN depend ONLY on Day vs Night (NEPA cannot switch off the sun!)
    if (currentIsNight) {
      skyDomeMat.map = nightSkyTex;
      skyDomeMat.needsUpdate = true;
      scene.background = nepaBg;
      scene.fog = new THREE.Fog(nepaBg, 22, 85);
      hemi.intensity = 0.3;
      sun.intensity = 0.28;
      rimLight.intensity = 0.22;
    } else {
      skyDomeMat.map = daySkyTex;
      skyDomeMat.needsUpdate = true;
      scene.background = dayBg;
      scene.fog = new THREE.Fog(dayBg, 46, 155);
      hemi.intensity = 1.15;
      sun.intensity = 2.05;
      rimLight.intensity = 0.55;
    }

    // 2. ELECTRIC GRID (NEPA) controls building windows, streetlamps & generators!
    if (currentIsNepaOff) {
      winGlow.emissiveIntensity = 0.04; // Building lights out!
      warmLights.forEach((l) => {
        l.intensity = currentIsNight ? 0.35 : 0.0; // Streetlamps off; faint generator glow at night
      });
    } else {
      winGlow.emissiveIntensity = currentIsNight ? 1.1 : 0.25;
      warmLights.forEach((l) => {
        l.intensity = currentIsNight ? 2.8 : 0.3;
      });
    }
  };

  const setNepaMode = (isBlackout: boolean) => {
    currentIsNepaOff = isBlackout;
    applyEnvironment();
  };

  const setNightMode = (isNight: boolean) => {
    currentIsNight = isNight;
    applyEnvironment();
  };

  const majorRoads: RoadSegment[] = [];
  let residentCarsSpawned = 0;

  const hitsAnyBuilding = (x: number, z: number, pad: number): boolean => {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) {
        return true;
      }
    }
    return false;
  };

  const parkResidentCars = (spots: { x: number; z: number; yaw: number }[]) => {
    for (const spot of spots) {
      if (residentCarsSpawned >= 2) break;
      if (hitsAnyBuilding(spot.x, spot.z, 1.35)) continue;
      const car = makeRentalCar(residentCarsSpawned === 0 ? '#CBD5E1' : '#94A3B8');
      car.position.set(spot.x, 0.035, spot.z);
      car.rotation.y = spot.yaw;
      scene.add(car);
      vehicles.push({
        mesh: car,
        kind: 'car',
        speed: 0,
        direction: 1,
        halfLen: 1.85,
        halfWid: 0.92,
        shout: '🚗 RESIDENT CAR: "Parked neatly by the compound — no major road here."',
        stoppedTimer: 0,
        isResidentParked: true,
      });
      colliders.push({
        minX: spot.x - 1.5,
        maxX: spot.x + 1.5,
        minZ: spot.z - 1.2,
        maxZ: spot.z + 1.2,
      });
      residentCarsSpawned++;
    }
  };

  const update = (dt: number, elapsed: number, playerX = 0, playerZ = 0) => {
    // Keep the Sky Dome centered on the player so the golden horizon always surrounds you!
    skyDome.position.set(playerX, 0, playerZ);
    // When NEPA is off, the red Nigerian generator visibly vibrates ("I Better Pass My Neighbor"!)
    if (currentIsNepaOff) {
      gen.position.x = 4.5 + Math.sin(elapsed * 55) * 0.03;
      gen.position.y = 0.42 + Math.abs(Math.sin(elapsed * 48)) * 0.02;
    } else {
      gen.position.set(4.5, 0.42, 1.4);
    }
    // Keep the base ground plane centered beneath the player so you NEVER fall off the edge of Nigeria!
    ground.position.set(playerX, 0, playerZ);
    // Keep the main East-West & North-South road markings smoothly extended under the player
    road.position.x = playerX;
    crossRoad.position.z = playerZ;

    // Flash Nigerian Police Checkpoint Siren alternating Red & Blue!
    const flashOn = Math.floor(elapsed * 5) % 2 === 0;
    police.redSiren.emissiveIntensity = flashOn ? 2.6 : 0.25;
    police.blueSiren.emissiveIntensity = flashOn ? 0.25 : 2.6;

    // ROAD-AWARE TRAFFIC PHYSICS:
    // 1) When real OSM major roads exist, AI traffic drives STRICTLY along real OSM major road vectors.
    // 2) When no major road exists on the map, traffic stays ONLY on the paved main avenue (never cutting between buildings!),
    //    while quiet residential streets only have parked resident-owned cars.
    vehicles.forEach((v, idx) => {
      if (v.isPlayerControlled || v.isResidentParked) return;
      if (v.stoppedTimer > 0) {
        v.stoppedTimer = Math.max(0, v.stoppedTimer - dt);
        return;
      }

      if (majorRoads.length > 0) {
        // Assign vehicle to a real OSM major road segment if not yet on one
        if (v.osmSegIndex === undefined || v.osmSegIndex >= majorRoads.length) {
          v.osmSegIndex = idx % majorRoads.length;
          v.osmProgress = ((idx * 0.29) % 0.85) + 0.05;
        }
        const seg = majorRoads[v.osmSegIndex];
        const dx = seg.bx - seg.ax;
        const dz = seg.bz - seg.az;
        const len = Math.max(seg.length, 1);
        const dirX = (dx / len) * v.direction;
        const dirZ = (dz / len) * v.direction;
        // Slight right-hand lane offset perpendicular to road direction
        const perpX = -dirZ * 0.75;
        const perpZ = dirX * 0.75;

        // Slow down cleanly if player is standing ahead on this road
        const toPX = playerX - v.mesh.position.x;
        const toPZ = playerZ - v.mesh.position.z;
        const pAhead = toPX * dirX + toPZ * dirZ;
        const pLat = Math.abs(-toPX * dirZ + toPZ * dirX);
        const speedMul =
          pAhead > v.halfLen + 0.8 && pAhead < v.halfLen + 6.5 && pLat < v.halfWid + 0.8
            ? 0.22
            : 1.0;

        const nextProg = (v.osmProgress ?? 0) + ((v.speed * speedMul * dt) / len) * v.direction;
        const clamped = Math.max(0, Math.min(1, nextProg));
        const nextX = seg.ax + dx * clamped + perpX;
        const nextZ = seg.az + dz * clamped + perpZ;

        // Never collide with another vehicle or clip through any building!
        let blocked = hitsAnyBuilding(nextX, nextZ, Math.max(v.halfWid, 0.85));
        if (!blocked) {
          for (let j = 0; j < vehicles.length; j++) {
            if (j === idx) continue;
            const other = vehicles[j];
            const dist = Math.hypot(other.mesh.position.x - nextX, other.mesh.position.z - nextZ);
            if (dist < v.halfLen + other.halfLen + 1.4) {
              // Check if other is ahead in our travel direction
              const ahead = (other.mesh.position.x - v.mesh.position.x) * dirX + (other.mesh.position.z - v.mesh.position.z) * dirZ;
              if (ahead > 0) {
                blocked = true;
                break;
              }
            }
          }
        }

        if (!blocked) {
          v.osmProgress = nextProg;
          v.mesh.position.x = nextX;
          v.mesh.position.z = nextZ;
          v.mesh.position.y = 0.035 + Math.abs(Math.sin(elapsed * 14 + idx * 1.7)) * 0.03;
          v.mesh.rotation.y = Math.atan2(-dirZ, dirX);

          // Reached end of this major road segment -> hop smoothly to a connected or next major road!
          if (v.osmProgress >= 1 || v.osmProgress <= 0) {
            const endX = v.direction === 1 ? seg.bx : seg.ax;
            const endZ = v.direction === 1 ? seg.bz : seg.az;
            let bestIdx = -1;
            let bestStart = 0;
            let bestDir: 1 | -1 = v.direction;
            let bestDist = 7.5;

            for (let s = 0; s < majorRoads.length; s++) {
              if (s === v.osmSegIndex) continue;
              const cand = majorRoads[s];
              const dA = Math.hypot(cand.ax - endX, cand.az - endZ);
              const dB = Math.hypot(cand.bx - endX, cand.bz - endZ);
              if (dA < bestDist) {
                bestDist = dA;
                bestIdx = s;
                bestStart = 0.02;
                bestDir = 1;
              }
              if (dB < bestDist) {
                bestDist = dB;
                bestIdx = s;
                bestStart = 0.98;
                bestDir = -1;
              }
            }

            if (bestIdx >= 0) {
              v.osmSegIndex = bestIdx;
              v.osmProgress = bestStart;
              v.direction = bestDir;
            } else {
              // Turn smoothly around at the end of the corridor
              v.direction = v.direction === 1 ? -1 : 1;
              v.osmProgress = v.direction === 1 ? 0.02 : 0.98;
            }
          }
        }
        return;
      }

      // Fallback when OSM map has NO major road in this area:
      // Keep traffic STRICTLY on the paved main avenue (z = ±2.0 / ±3.2) — NEVER teleport between buildings!
      let blocked = false;
      for (let j = 0; j < vehicles.length; j++) {
        if (j === idx) continue;
        const other = vehicles[j];
        const dz = Math.abs(other.mesh.position.z - v.mesh.position.z);
        if (dz > v.halfWid + other.halfWid + 0.45) continue;

        const ahead = (other.mesh.position.x - v.mesh.position.x) * v.direction;
        const minGap = v.halfLen + other.halfLen + 2.8;
        if (ahead > -0.5 && ahead < minGap) {
          blocked = true;
          break;
        }
      }

      if (!blocked) {
        const pAhead = (playerX - v.mesh.position.x) * v.direction;
        const pLat = Math.abs(playerZ - v.mesh.position.z);
        const speedMul =
          pAhead > v.halfLen + 0.8 && pAhead < v.halfLen + 6.5 && pLat < v.halfWid + 0.65
            ? 0.25
            : 1.0;

        const nextX = v.mesh.position.x + v.speed * speedMul * v.direction * dt;
        const laneZ = v.direction === 1 ? (v.kind === 'okada' ? 3.2 : 2.0) : (v.kind === 'okada' ? -3.2 : -2.0);
        if (!hitsAnyBuilding(nextX, laneZ, v.halfWid)) {
          v.mesh.position.x = nextX;
          v.mesh.position.z = laneZ;
          v.mesh.position.y = 0.035 + Math.abs(Math.sin(elapsed * 14 + idx * 1.7)) * 0.035;
          v.mesh.rotation.y = v.direction === 1 ? 0 : Math.PI;
        }
        // Loop cleanly along the paved main avenue only (never warp into residential blocks!)
        if (v.direction === 1 && v.mesh.position.x > 85) {
          v.mesh.position.x = -82;
        } else if (v.direction === -1 && v.mesh.position.x < -85) {
          v.mesh.position.x = 82;
        }
      }
    });

    hotspots.forEach((h, i) => {
      const s = 1 + Math.sin(elapsed * 3.2 + i) * 0.12;
      h.beacon.scale.set(s, s, 1);
    });

    npcs.forEach((npc, i) => {
      npc.bodyGroup.position.y = Math.sin(elapsed * 2.8 + i * 1.4) * 0.04;
    });

    pedestrians.forEach((p, idx) => {
      if (p.palliativeRunner) {
        const pr = p.palliativeRunner;
        if (pr.phase === 'collecting') {
          pr.waitTimer -= dt;
          animateAvatar(p.avatar, 0, elapsed + idx);
          if (pr.waitTimer <= 0) {
            pr.riceBag.visible = true; // Picked up the 5kg rice bag!
            pr.phase = 'carrying';
          }
          return;
        }

        const destX = pr.phase === 'approaching' ? pr.targetX : pr.homeX;
        const destZ = pr.phase === 'approaching' ? pr.targetZ : pr.homeZ;
        const dx = destX - p.avatar.root.position.x;
        const dz = destZ - p.avatar.root.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.45) {
          if (pr.phase === 'approaching') {
            pr.phase = 'collecting';
            pr.waitTimer = 1.0; // Pause 1s to collect rice & ₦10k
          } else {
            pr.riceBag.visible = false; // Dropped off at home, next citizen heads in!
            pr.phase = 'approaching';
          }
        } else {
          const step = p.speed * dt;
          p.avatar.root.position.x += (dx / dist) * step;
          p.avatar.root.position.z += (dz / dist) * step;
          p.avatar.root.rotation.y = Math.atan2(dx, dz);
          animateAvatar(p.avatar, 1.0, elapsed + idx);
        }
      } else if (p.buildingExiter) {
        // Citizens physically walking OUT of buildings (Plaza, Apartment, Shops) onto the busy sidewalk!
        const be = p.buildingExiter;
        if (be.phase === 'exiting') {
          const dx = be.streetX - p.avatar.root.position.x;
          const dz = be.streetZ - p.avatar.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.35) {
            be.phase = 'strolling';
            be.timer = 9 + (idx % 4) * 2.5;
          } else {
            p.avatar.root.position.x += (dx / dist) * p.speed * dt;
            p.avatar.root.position.z += (dz / dist) * p.speed * dt;
            p.avatar.root.rotation.y = Math.atan2(dx, dz);
            animateAvatar(p.avatar, 0.85, elapsed + idx);
          }
        } else {
          p.avatar.root.position.x += p.speed * be.walkDir * dt;
          p.avatar.root.rotation.y = be.walkDir === 1 ? Math.PI / 2 : -Math.PI / 2;
          animateAvatar(p.avatar, 0.85, elapsed + idx);
          be.timer -= dt;
          if (be.timer <= 0) {
            // Fresh citizen steps out of the building doorway next!
            p.avatar.root.position.set(be.doorX, 0, be.doorZ);
            be.phase = 'exiting';
          }
        }
      } else {
        // GTA-Style Living Citizen Crowd Bubble: keep sidewalks bustling everywhere you travel in Nigeria!
        const distFromPlayer = Math.hypot(
          p.avatar.root.position.x - playerX,
          p.avatar.root.position.z - playerZ
        );
        if (!p.isBusRusher && distFromPlayer > 52) {
          const angle = (idx * 1.7 + elapsed * 0.2) % (Math.PI * 2);
          p.avatar.root.position.x = playerX + Math.cos(angle) * 26;
          p.avatar.root.position.z = playerZ + Math.sin(angle) * 26;
          p.minX = p.avatar.root.position.x - 18;
          p.maxX = p.avatar.root.position.x + 18;
        }

        // Smart Pedestrian Steering Avoidance: smoothly sidestep around the player instead of walking straight into them!
        const dxToPlayer = p.avatar.root.position.x - playerX;
        const dzToPlayer = p.avatar.root.position.z - playerZ;
        const distToPlayer = Math.hypot(dxToPlayer, dzToPlayer);
        let steerZ = 0;
        if (distToPlayer > 0.1 && distToPlayer < 2.6) {
          // Curve gently to whichever side of the player is clearer
          const side = dzToPlayer >= 0 ? 1 : -1;
          steerZ = side * 2.1 * dt;
        }

        p.avatar.root.position.x += p.speed * p.direction * dt;
        p.avatar.root.position.z += steerZ;
        if (p.avatar.root.position.x > p.maxX) p.direction = -1;
        if (p.avatar.root.position.x < p.minX) p.direction = 1;
        p.avatar.root.rotation.y = Math.atan2(p.speed * p.direction, steerZ * 8);
        animateAvatar(p.avatar, p.isBusRusher ? 1.2 : 0.75, elapsed + idx);
      }
    });

    // Keep every pedestrian's boots cleanly on top of the sidewalk (y=0.085) or road/ground (y=0.03)!
    pedestrians.forEach((p) => {
      const pz = Math.abs(p.avatar.root.position.z);
      p.avatar.root.position.y = pz >= 3.85 && pz <= 5.75 ? 0.085 : 0.03;
    });

    // Anti-ghosting NPC-to-NPC separation AND solid building avoidance so pedestrians NEVER walk into walls!
    for (let i = 0; i < pedestrians.length; i++) {
      const a = pedestrians[i].avatar.root.position;
      for (const box of colliders) {
        const minX = box.minX - 0.45;
        const maxX = box.maxX + 0.45;
        const minZ = box.minZ - 0.45;
        const maxZ = box.maxZ + 0.45;
        if (a.x > minX && a.x < maxX && a.z > minZ && a.z < maxZ) {
          const pL = a.x - minX;
          const pR = maxX - a.x;
          const pT = a.z - minZ;
          const pB = maxZ - a.z;
          const m = Math.min(pL, pR, pT, pB);
          if (m === pL) a.x = minX;
          else if (m === pR) a.x = maxX;
          else if (m === pT) a.z = minZ;
          else a.z = maxZ;
        }
      }

      for (let j = i + 1; j < pedestrians.length; j++) {
        const b = pedestrians[j].avatar.root.position;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.001 && dist < 0.95) {
          const push = (0.95 - dist) * 0.5;
          const nx = dx / dist;
          const nz = dz / dist;
          a.x -= nx * push;
          a.z -= nz * push;
          b.x += nx * push;
          b.z += nz * push;
        }
      }
    }
  };

  // Solid City Colliders (buildings, fuel station, market stalls, palm trees, poles — no walking through walls!)
  const colliders: SolidCollider[] = [
    // Apartment building + generator
    { minX: -16.1, maxX: -7.9, minZ: -16.5, maxZ: -10.4 },
    { minX: -8.2, maxX: -6.7, minZ: -12.7, maxZ: -11.4 },
    // Fuel Station pumps, price tower & queued Kekes
    { minX: -24.4, maxX: -15.6, minZ: -14.2, maxZ: -8.2 },
    // Gist Square Billboard poles
    { minX: -2.6, maxX: -1.8, minZ: -11.2, maxZ: -10.4 },
    { minX: 1.8, maxX: 2.6, minZ: -11.2, maxZ: -10.4 },
    // Palliative rice stack
    { minX: 11.7, maxX: 14.3, minZ: -13.3, maxZ: -11.7 },
    // Bus Park bench & rear shelter
    { minX: -15.4, maxX: -8.6, minZ: 12.1, maxZ: 14.3 },
    // Polling Unit ballot box
    { minX: 12.1, maxX: 13.9, minZ: 11.7, maxZ: 13.3 },
    // Police Patrol Truck on the road shoulder
    { minX: 21.8, maxX: 26.2, minZ: -5.3, maxZ: -3.1 },
    // Naija Plaza Commercial Tower
    { minX: 20.2, maxX: 27.8, minZ: -18.3, maxZ: -11.7 },
    // Airport Terminal Building
    { minX: -33.5, maxX: -22.5, minZ: 14.1, maxZ: 20.0 },
    // 5 Roadside Market Stalls
    ...[
      [-5.5, 8.2], [-2.5, 8.5], [4.5, 8.3], [7.5, -7.8], [-5.8, -7.8],
    ].map(([mx, mz]) => ({
      minX: mx - 0.95,
      maxX: mx + 0.95,
      minZ: mz - 0.65,
      maxZ: mz + 0.65,
    })),
    // 6 Palm Tree Trunks
    ...[
      [-21, -14], [-19, 14], [21, -14], [19, 15], [-6, -16], [7, 15],
    ].map(([tx, tz]) => ({
      minX: tx - 0.45,
      maxX: tx + 0.45,
      minZ: tz - 0.45,
      maxZ: tz + 0.45,
    })),
    // ALL 10 Commercial Shopfront Buildings (Zero clipping into shops!)
    ...shopCoords.map(([sx, sz]) => ({
      minX: sx - 2.65,
      maxX: sx + 2.65,
      minZ: sz - 2.25,
      maxZ: sz + 2.25,
    })),
    // Pedestrian Overpass Bridge Support Pillars
    { minX: -26.2, maxX: -23.8, minZ: -6.3, maxZ: -5.3 },
    { minX: -26.2, maxX: -23.8, minZ: 5.3, maxZ: 6.3 },
  ];

  // Clean, bright Lagos Life stylized shading without harsh black outline clutter!
  applyAfroComicStyle(scene, { addInkEdges: false });

  return {
    hotspots,
    vehicles,
    npcs,
    pedestrians,
    colliders,
    majorRoads,
    parkResidentCars,
    guideArrow,
    gpsRouteLine,
    setNepaMode,
    setNightMode,
    update,
    // Open-world Nigeria bounds (virtually infinite — streams real satellite & OSM chunks as you move!)
    worldBounds: { minX: -50000, maxX: 50000, minZ: -50000, maxZ: 50000 },
  };
}
