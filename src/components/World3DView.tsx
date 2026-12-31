import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Zap, Hand, Heart, Activity, RotateCcw, Eye, Home, Compass, Smartphone, Bus, Users, Send, Mic, MicOff } from 'lucide-react';
import { AvatarConfig } from '../types/avatar';
import { CivicAxes, DecisionRecord, MentalAxes, NigeriaZone } from '../types/game';
import { getZoneProfile } from '../data/zones';
import { REGIONAL_LIVE_EVENTS } from '../data/regionalEvents';
import { animateAvatar, AnimatedAvatar, createAvatarMesh } from '../game3d/buildAvatar';
import { loadRiggedGLB, LoadedGLBAvatar } from '../game3d/loadRiggedAvatar';
import { buildNigerianWorld, WorldController, WorldHotspot } from '../game3d/buildWorld';
import { buildOsmNeighborhood3D, RealLocationCoords, ZONE_REAL_COORDS } from '../game3d/osmTo3D';
import { RealtimeWorldClient, RemotePlayerState } from '../multiplayer/realtimeWorld';
import { MapWaypoint } from './NigeriaMapOverlay';
import { EncounterOutcome, WorldEncounterModal } from './WorldEncounterModal';
import { sound } from '../utils/sound';

interface World3DViewProps {
  playerName: string;
  zone: NigeriaZone;
  realCoords: RealLocationCoords | null;
  avatarConfig: AvatarConfig;
  glbUrl: string | null;
  naira: number;
  peace: number;
  mental: MentalAxes;
  civic: CivicAxes;
  completedIds: string[];
  unreadCount: number;
  customWaypoint?: MapWaypoint | null;
  onClearWaypoint?: () => void;
  onApplyAction: (
    deltas: { naira?: number; peace?: number; hunger?: number },
    m: Partial<MentalAxes>,
    c: Partial<CivicAxes>,
    rec?: DecisionRecord,
    spotId?: string
  ) => void;
  onOpenPhone: (tab: 'home' | 'chat' | 'ballot') => void;
  onOpenMap: () => void;
  onBackToAvatar: () => void;
  onCommitBallot: (choiceId: 'd6p-c1' | 'd6p-c2' | 'd6p-c3' | 'd6p-c4' | 'd6p-c5') => void;
}

export const World3DView: React.FC<World3DViewProps> = ({
  playerName,
  zone,
  realCoords,
  avatarConfig,
  glbUrl,
  naira,
  peace,
  mental,
  civic,
  completedIds,
  unreadCount,
  customWaypoint = null,
  onClearWaypoint,
  onApplyAction,
  onOpenPhone,
  onOpenMap,
  onBackToAvatar,
  onCommitBallot,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<WorldController | null>(null);

  const keysRef = useRef<Record<string, boolean>>({});
  const joyRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const modalOpenRef = useRef(false);
  const completedIdsRef = useRef<string[]>([]);
  const knockbackRef = useRef<{ vx: number; vz: number; cooldown: number; knockedDown: number }>({
    vx: 0,
    vz: 0,
    cooldown: 0,
    knockedDown: 0,
  });

  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [playerMapPos, setPlayerMapPos] = useState({ x: 0, z: 6.2 });
  const [hitFlash, setHitFlash] = useState(false);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [osmBadge, setOsmBadge] = useState<string>('Loading OpenStreetMap neighborhood...');
  const [onlinePeers, setOnlinePeers] = useState<RemotePlayerState[]>([]);
  const [peersPanelOpen, setPeersPanelOpen] = useState(false);
  const [feedOpen, setFeedOpen] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<{ label: string; x: number; z: number } | null>(null);
  const selectedTargetRef = useRef<{ label: string; x: number; z: number } | null>(null);
  const [voiceOn, setVoiceOn] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const realtimeRef = useRef<RealtimeWorldClient | null>(null);
  const peersRef = useRef<RemotePlayerState[]>([]);
  const playerPosRef = useRef<THREE.Vector3 | null>(null);
  const [camMode, setCamMode] = useState<'behind' | 'above' | 'eyes'>('behind');
  const camModeRef = useRef<'behind' | 'above' | 'eyes'>('behind');
  const camZoomRef = useRef(1.0); // 0.55 (close-up) .. 2.1 (wide city view) via Mouse Wheel or +/- buttons!
  const [sprintToggle, setSprintToggle] = useState(false);
  const sprintToggleRef = useRef(false);
  const [crouchToggle, setCrouchToggle] = useState(false);
  const crouchToggleRef = useRef(false);
  const jumpVelRef = useRef(0);
  const jumpYRef = useRef(0);
  const [behaviorLog, setBehaviorLog] = useState<string[]>([
    '👀 Tracking movement & choices...',
  ]);
  const [nepaBlackout, setNepaBlackout] = useState(false);
  const [isNight, setIsNight] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<WorldHotspot | null>(null);
  const [nearbyBusIndex, setNearbyBusIndex] = useState<number | null>(null);
  const [ridingBusIndex, setRidingBusIndex] = useState<number | null>(null);
  const ridingBusRef = useRef<number | null>(null);
  const [openEncounter, setOpenEncounter] = useState<WorldHotspot | null>(null);
  const gameOverRef = useRef(false);

  const pushBehavior = (entry: string) => {
    setBehaviorLog((prev) => [entry, ...prev].slice(0, 4));
  };

  const [toast, setToast] = useState<string | null>(
    'Walk to glowing landmarks with WASD / Thumbstick — hit ENTER or E!'
  );

  const zoneProfile = getZoneProfile(zone);

  useEffect(() => {
    modalOpenRef.current = Boolean(openEncounter) || gameOver;
    gameOverRef.current = gameOver;
  }, [openEncounter, gameOver]);

  useEffect(() => {
    completedIdsRef.current = completedIds;
  }, [completedIds]);

  useEffect(() => {
    camModeRef.current = camMode;
  }, [camMode]);

  useEffect(() => {
    sprintToggleRef.current = sprintToggle;
  }, [sprintToggle]);

  useEffect(() => {
    crouchToggleRef.current = crouchToggle;
  }, [crouchToggle]);

  useEffect(() => {
    if (customWaypoint) {
      const t = { label: customWaypoint.label, x: customWaypoint.x, z: customWaypoint.z };
      setSelectedTarget(t);
      selectedTargetRef.current = t;
    }
  }, [customWaypoint]);

  useEffect(() => {
    selectedTargetRef.current = selectedTarget;
  }, [selectedTarget]);

  // C key toggles Crouch/Squat; Space jumps when not at a landmark!
  useEffect(() => {
    const onActionKey = (e: KeyboardEvent) => {
      if (modalOpenRef.current) return;
      if (e.code === 'KeyC') {
        setCrouchToggle((c) => !c);
        sound.playTap();
      }
      if (e.code === 'Space' && !activeHotspot && jumpYRef.current <= 0.01) {
        e.preventDefault();
        jumpVelRef.current = 7.4;
        sound.playTap();
      }
    };
    window.addEventListener('keydown', onActionKey);
    return () => window.removeEventListener('keydown', onActionKey);
  }, [activeHotspot]);

  useEffect(() => {
    ridingBusRef.current = ridingBusIndex;
  }, [ridingBusIndex]);

  useEffect(() => {
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, []);

  // Simultaneous Live Real-Life Nigeria Event Engine — Adapts authentically to YOUR chosen Nigerian Zone/State!
  useEffect(() => {
    const liveEvents = REGIONAL_LIVE_EVENTS[zone] ?? REGIONAL_LIVE_EVENTS.sw;
    let idx = 0;
    const interval = setInterval(() => {
      if (modalOpenRef.current) return;
      const ev = liveEvents[idx % liveEvents.length];
      idx++;
      setToast(ev.msg);
      if (ev.effect === 'nepa-off') {
        setNepaBlackout(true);
        worldRef.current?.setNepaMode(true);
        // Environmental Erosion: Sudden NEPA blackouts gradually drain mental peace & wear down patience!
        onApplyAction({ peace: -3 }, { mentalResilience: -2 }, {});
        pushBehavior('⚡ Environmental wear: NEPA outage (-3 Peace)');
        sound.playAlert();
      } else if (ev.effect === 'nepa-on') {
        setNepaBlackout(false);
        worldRef.current?.setNepaMode(false);
        onApplyAction({ peace: 2 }, {}, {});
        sound.playMessage();
      } else if (ev.effect === 'alert') {
        // Daily systemic friction slowly builds skepticism & drains calm
        onApplyAction({ peace: -2 }, {}, { institutionalTrust: -2 });
        sound.playAlert();
      }
      setTimeout(() => setToast(null), 4400);
    }, 17000);
    return () => clearInterval(interval);
  }, [zone]);

  // Open encounter with E or Space key on desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === 'KeyE' || e.code === 'Space') && activeHotspot && !openEncounter) {
        e.preventDefault();
        triggerEnterHotspot(activeHotspot);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeHotspot, openEncounter]);

  // Main 60fps Three.js 3D World Engine
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 260);
    camera.position.set(0, 10, 15);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Generate real IBL Environment Reflection Map so cars, windshields, glass towers & characters catch golden sky reflections!
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#FDE68A');
    const envLight1 = new THREE.HemisphereLight('#FFFBEB', '#1E293B', 2.0);
    envScene.add(envLight1);
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const world = buildNigerianWorld(scene, zone);
    worldRef.current = world;

    // Fetch & extrude REAL OpenStreetMap buildings, roads, markets, fuel stations & satellite tiles continuously as you travel Nigeria!
    const activeCoords = realCoords ?? ZONE_REAL_COORDS[zone];
    let osmCancelled = false;
    let streamingInProgress = false;
    const lastChunkCenter = { x: 0, z: 0 };
    const streamedChunks: { cx: number; cz: number; group: THREE.Group }[] = [];

    const streamChunkAt = (cx: number, cz: number) => {
      if (streamingInProgress || osmCancelled) return;
      streamingInProgress = true;
      lastChunkCenter.x = cx;
      lastChunkCenter.z = cz;

      const scale = 0.28;
      const chunkLat = activeCoords.lat - cz / (111320 * scale);
      const chunkLng =
        activeCoords.lng + cx / (111320 * Math.cos((activeCoords.lat * Math.PI) / 180) * scale);

      setOsmBadge(
        `📡 Streaming Nigeria (${chunkLat.toFixed(4)}°N, ${chunkLng.toFixed(4)}°E)...`
      );

      buildOsmNeighborhood3D(chunkLat, chunkLng, cx, cz).then((osm) => {
        streamingInProgress = false;
        if (osmCancelled) return;
        if (osm) {
          scene.add(osm.group);
          world.colliders.push(...osm.colliders);
          // Route moving traffic ONLY onto real OSM major roads; quiet residential streets get parked resident cars only!
          if (osm.majorRoads.length > 0) {
            world.majorRoads.push(...osm.majorRoads);
          }
          if (osm.residentialParking.length > 0) {
            world.parkResidentCars(osm.residentialParking);
          }
          // Make REAL streamed OpenStreetMap fuel stations & markets interactive in your city!
          world.hotspots.push(...osm.hotspots);
          streamedChunks.push({ cx, cz, group: osm.group });
          // Keep up to 3 active chunks (~2.5km corridor) for smooth 60 FPS on phones!
          if (streamedChunks.length > 3) {
            const oldest = streamedChunks.shift();
            if (oldest) scene.remove(oldest.group);
          }
          const streetHint = osm.streetNames[0] ? ` • ${osm.streetNames[0]}` : '';
          const poiParts = [
            `${osm.buildingCount} buildings`,
            osm.fuelCount > 0 ? `${osm.fuelCount} fuel` : null,
            osm.marketCount > 0 ? `${osm.marketCount} markets` : null,
          ]
            .filter(Boolean)
            .join(' • ');
          setOsmBadge(
            `📍 ${activeCoords.label}${streetHint} (${chunkLat.toFixed(4)}°N, ${chunkLng.toFixed(4)}°E • ${poiParts})`
          );
        } else {
          setOsmBadge(
            `📍 ${activeCoords.label} (${chunkLat.toFixed(4)}°N, ${chunkLng.toFixed(4)}°E • Live Open World)`
          );
        }
      });
    };

    // Load initial real-world neighborhood at origin
    streamChunkAt(0, 0);

    const player = createAvatarMesh(avatarConfig);
    // Spawn cleanly on the North sidewalk outside your Apartment facing the bustling Nigerian avenue & live traffic!
    player.root.position.set(-12, 0.085, -5.0);
    player.root.rotation.y = 0;
    scene.add(player.root);
    playerPosRef.current = player.root.position;

    // REAL-TIME SUPABASE MULTIPLAYER PRESENCE & 3D PEER AVATARS!
    const peerMeshes = new Map<string, { avatar: AnimatedAvatar; label: THREE.Sprite }>();
    const makePeerLabel = (text: string): THREE.Sprite => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 56;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = 'rgba(15,23,42,0.88)';
      ctx.beginPath();
      ctx.roundRect(8, 8, 240, 40, 18);
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.font = 'bold 20px sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text.slice(0, 18), 128, 29);
      const tex = new THREE.CanvasTexture(c);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
      spr.scale.set(2.4, 0.52, 1);
      spr.position.y = 2.55;
      return spr;
    };

    const rtClient = new RealtimeWorldClient((peers) => {
      peersRef.current = peers;
      setOnlinePeers(peers);
      const newestChat = peers.find((p) => p.chat && p.chatAt && Date.now() - p.chatAt < 1800);
      if (newestChat && newestChat.chat) {
        sound.playMessage();
        setToast(`💬 ${newestChat.name}: “${newestChat.chat}”`);
        setTimeout(() => setToast(null), 3200);
      }
    });
    rtClient.connect({
      name: playerName,
      zone,
      avatar: avatarConfig,
      x: player.root.position.x,
      z: player.root.position.z,
      rotY: 0,
      moving: false,
    });
    realtimeRef.current = rtClient;

    // Only swap to custom GLB if a custom glbUrl is explicitly provided (keeps your Afro-Comic Nigerian avatar 100% visible!)
    let riggedGlb: LoadedGLBAvatar | null = null;
    let glbCancelled = false;
    if (glbUrl) {
      loadRiggedGLB(glbUrl, avatarConfig).then((loaded) => {
        if (glbCancelled || !loaded) return;
        loaded.root.position.copy(player.root.position);
        loaded.root.rotation.copy(player.root.rotation);
        scene.remove(player.root);
        scene.add(loaded.root);
        riggedGlb = loaded;
      });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camZoomRef.current = THREE.MathUtils.clamp(
        camZoomRef.current + e.deltaY * 0.0012,
        0.55,
        2.15
      );
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!mount) return;
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();
    let lastHotspotId: string | null = null;

    const loop = () => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      let moveX = modalOpenRef.current ? 0 : joyRef.current.x;
      let moveZ = modalOpenRef.current ? 0 : joyRef.current.y;

      if (!modalOpenRef.current) {
        if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) moveX -= 1;
        if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) moveX += 1;
        if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) moveZ -= 1;
        if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) moveZ += 1;
      }

      const len = Math.hypot(moveX, moveZ);
      const isCrouching = crouchToggleRef.current;
      const sprinting = !isCrouching && (sprintToggleRef.current || keysRef.current['ShiftLeft'] || keysRef.current['ShiftRight']);
      const speed = isCrouching ? 3.2 : sprinting ? 10.4 : 6.4;
      const posture: 'walk' | 'sprint' | 'crouch' = isCrouching ? 'crouch' : sprinting ? 'sprint' : 'walk';

      // Vertical Jump + Gravity Physics (Real video-game jump!)
      if (jumpYRef.current > 0 || jumpVelRef.current > 0) {
        jumpYRef.current += jumpVelRef.current * dt;
        jumpVelRef.current -= 22 * dt;
        if (jumpYRef.current <= 0) {
          jumpYRef.current = 0;
          jumpVelRef.current = 0;
        }
      }

      const activeRoot = riggedGlb ? riggedGlb.root : player.root;
      const activeBody = riggedGlb ? riggedGlb.bodyGroup : player.bodyGroup;

      // IF RIDING / DRIVING A 3D VEHICLE (GTA-Style Steerable Okada / Rental Car OR Passenger Danfo/Keke!)
      if (ridingBusRef.current !== null && world.vehicles[ridingBusRef.current]) {
        const bus = world.vehicles[ridingBusRef.current];
        if (bus.kind === 'okada' || bus.kind === 'car') {
          // GTA-STYLE FREE-STEERING OKADA MOTORBIKE OR RENTAL SEDAN — WITH YOUR AVATAR VISIBLY SEATED INSIDE!
          bus.isPlayerControlled = true;
          activeRoot.visible = true;
          if (len > 0.05) {
            const nx = moveX / Math.max(1, len);
            const nz = moveZ / Math.max(1, len);
            const driveSpeed = bus.kind === 'car' ? 16.5 : 13.8;
            bus.mesh.position.x = THREE.MathUtils.clamp(
              bus.mesh.position.x + nx * driveSpeed * dt,
              world.worldBounds.minX,
              world.worldBounds.maxX
            );
            bus.mesh.position.z = THREE.MathUtils.clamp(
              bus.mesh.position.z + nz * driveSpeed * dt,
              world.worldBounds.minZ,
              world.worldBounds.maxZ
            );
            // Vehicle local forward is +X, so atan2(-nz, nx) aligns nose to travel direction
            const targetAngle = Math.atan2(-nz, nx);
            let diff = targetAngle - bus.mesh.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            bus.mesh.rotation.y += diff * Math.min(1, dt * 11);
          }

          // Keep vehicle outside solid building colliders
          const bikeRad = bus.kind === 'car' ? 1.1 : 0.65;
          for (const box of world.colliders) {
            const minX = box.minX - bikeRad;
            const maxX = box.maxX + bikeRad;
            const minZ = box.minZ - bikeRad;
            const maxZ = box.maxZ + bikeRad;
            const bx = bus.mesh.position.x;
            const bz = bus.mesh.position.z;
            if (bx > minX && bx < maxX && bz > minZ && bz < maxZ) {
              const pL = bx - minX;
              const pR = maxX - bx;
              const pT = bz - minZ;
              const pB = maxZ - bz;
              const m = Math.min(pL, pR, pT, pB);
              if (m === pL) bus.mesh.position.x = minX;
              else if (m === pR) bus.mesh.position.x = maxX;
              else if (m === pT) bus.mesh.position.z = minZ;
              else bus.mesh.position.z = maxZ;
            }
          }
          // Prevent player-steered vehicle from clipping into Danfos, Kekes, or Propaganda Van!
          for (let j = 0; j < world.vehicles.length; j++) {
            if (j === ridingBusRef.current) continue;
            const other = world.vehicles[j];
            const minSepX = bus.halfLen + other.halfLen + 0.35;
            const minSepZ = bus.halfWid + other.halfWid + 0.35;
            const dx = bus.mesh.position.x - other.mesh.position.x;
            const dz = bus.mesh.position.z - other.mesh.position.z;
            if (Math.abs(dx) < minSepX && Math.abs(dz) < minSepZ) {
              const overlapX = minSepX - Math.abs(dx);
              const overlapZ = minSepZ - Math.abs(dz);
              if (overlapX < overlapZ) {
                bus.mesh.position.x += dx >= 0 ? overlapX : -overlapX;
              } else {
                bus.mesh.position.z += dz >= 0 ? overlapZ : -overlapZ;
              }
            }
          }

          // Seat your 3D Avatar VISIBLY inside the Rental Car driver seat OR on the Okada seat (feet NEVER poke below ground!)
          const headingY = bus.mesh.rotation.y;
          const backOffset = bus.kind === 'okada' ? -0.42 : -0.12;
          const seatY = bus.kind === 'okada' ? 0.42 : 0.24;
          activeRoot.position.set(
            bus.mesh.position.x + Math.cos(headingY) * backOffset,
            seatY,
            bus.mesh.position.z - Math.sin(headingY) * backOffset
          );
          activeRoot.rotation.y = headingY + Math.PI / 2;
          animateAvatar(player, 0, elapsed, 'crouch');
        } else {
          // Riding inside Danfo / Keke: keep avatar visible seated cleanly above chassis floor!
          activeRoot.visible = true;
          activeRoot.position.set(bus.mesh.position.x, 0.34, bus.mesh.position.z);
          activeRoot.rotation.y = bus.direction === 1 ? Math.PI / 2 : -Math.PI / 2;
          animateAvatar(player, 0, elapsed, 'crouch');
        }
        world.update(dt, elapsed, activeRoot.position.x, activeRoot.position.z);
        if (riggedGlb) player.root.position.copy(activeRoot.position);
      } else {
        activeRoot.visible = true;

        // Apply real accident knockdown & knockback physics!
        if (knockbackRef.current.cooldown > 0) {
          knockbackRef.current.cooldown = Math.max(0, knockbackRef.current.cooldown - dt);
        }
        if (knockbackRef.current.knockedDown > 0) {
          knockbackRef.current.knockedDown = Math.max(0, knockbackRef.current.knockedDown - dt);
          activeBody.rotation.x = THREE.MathUtils.lerp(
            activeBody.rotation.x,
            Math.PI / 2,
            Math.min(1, dt * 12)
          );
          activeRoot.position.x = THREE.MathUtils.clamp(
            activeRoot.position.x + knockbackRef.current.vx * dt,
            world.worldBounds.minX,
            world.worldBounds.maxX
          );
          activeRoot.position.z = THREE.MathUtils.clamp(
            activeRoot.position.z + knockbackRef.current.vz * dt,
            world.worldBounds.minZ,
            world.worldBounds.maxZ
          );
          knockbackRef.current.vx *= 0.88;
          knockbackRef.current.vz *= 0.88;
        } else {
          activeBody.rotation.x = THREE.MathUtils.lerp(
            activeBody.rotation.x,
            0,
            Math.min(1, dt * 10)
          );
          if (Math.hypot(knockbackRef.current.vx, knockbackRef.current.vz) > 0.2) {
            activeRoot.position.x = THREE.MathUtils.clamp(
              activeRoot.position.x + knockbackRef.current.vx * dt,
              world.worldBounds.minX,
              world.worldBounds.maxX
            );
            activeRoot.position.z = THREE.MathUtils.clamp(
              activeRoot.position.z + knockbackRef.current.vz * dt,
              world.worldBounds.minZ,
              world.worldBounds.maxZ
            );
            knockbackRef.current.vx *= 0.86;
            knockbackRef.current.vz *= 0.86;
          } else if (len > 0.05) {
            const nx = moveX / Math.max(1, len);
            const nz = moveZ / Math.max(1, len);
            activeRoot.position.x = THREE.MathUtils.clamp(
              activeRoot.position.x + nx * speed * dt,
              world.worldBounds.minX,
              world.worldBounds.maxX
            );
            activeRoot.position.z = THREE.MathUtils.clamp(
              activeRoot.position.z + nz * speed * dt,
              world.worldBounds.minZ,
              world.worldBounds.maxZ
            );

            const targetAngle = Math.atan2(nx, nz);
            let diff = targetAngle - activeRoot.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            activeRoot.rotation.y += diff * Math.min(1, dt * 12);
          }
        }

        // Resolve solid city collisions
        const playerRadius = 0.42;
        for (const box of world.colliders) {
          const minX = box.minX - playerRadius;
          const maxX = box.maxX + playerRadius;
          const minZ = box.minZ - playerRadius;
          const maxZ = box.maxZ + playerRadius;
          const px = activeRoot.position.x;
          const pz = activeRoot.position.z;
          if (px > minX && px < maxX && pz > minZ && pz < maxZ) {
            const penLeft = px - minX;
            const penRight = maxX - px;
            const penTop = pz - minZ;
            const penBottom = maxZ - pz;
            const minPen = Math.min(penLeft, penRight, penTop, penBottom);
            if (minPen === penLeft) activeRoot.position.x = minX;
            else if (minPen === penRight) activeRoot.position.x = maxX;
            else if (minPen === penTop) activeRoot.position.z = minZ;
            else activeRoot.position.z = maxZ;
          }
        }

        const isMovingNow = knockbackRef.current.knockedDown <= 0 && len > 0.05;
        // Solid ground contact: lift boots cleanly onto sidewalk curb (0.085) or road/ground (0.03) + jump height!
        const absZ = Math.abs(activeRoot.position.z);
        const surfaceY = absZ >= 3.85 && absZ <= 5.75 ? 0.085 : 0.03;
        activeRoot.position.y = surfaceY + jumpYRef.current;
        if (riggedGlb) {
          riggedGlb.setMoving(isMovingNow, posture);
          riggedGlb.update(dt);
        } else {
          animateAvatar(player, isMovingNow ? 1 : 0, elapsed, posture);
        }
        world.update(dt, elapsed, activeRoot.position.x, activeRoot.position.z);

        if (riggedGlb) {
          player.root.position.copy(activeRoot.position);
        }

        // Broadcast our live 3D coordinates to real multiplayer peers in the same Nigerian city!
        rtClient.broadcastMove({
          name: playerName,
          zone,
          avatar: avatarConfig,
          x: activeRoot.position.x,
          z: activeRoot.position.z,
          rotY: activeRoot.rotation.y,
          moving: isMovingNow,
        });

        // Sync & smoothly animate all real online players on the 3D Nigerian street!
        const liveIds = new Set(peersRef.current.map((p) => p.id));
        for (const [pid, entry] of peerMeshes.entries()) {
          if (!liveIds.has(pid)) {
            scene.remove(entry.avatar.root);
            peerMeshes.delete(pid);
          }
        }
        for (const peer of peersRef.current) {
          let entry = peerMeshes.get(peer.id);
          if (!entry) {
            const av = createAvatarMesh(peer.avatar);
            const lbl = makePeerLabel(`🟢 ${peer.name}`);
            av.root.add(lbl);
            av.root.position.set(peer.x, 0.05, peer.z);
            scene.add(av.root);
            entry = { avatar: av, label: lbl };
            peerMeshes.set(peer.id, entry);
          }
          entry.avatar.root.position.x = THREE.MathUtils.lerp(
            entry.avatar.root.position.x,
            peer.x,
            Math.min(1, dt * 8)
          );
          entry.avatar.root.position.z = THREE.MathUtils.lerp(
            entry.avatar.root.position.z,
            peer.z,
            Math.min(1, dt * 8)
          );
          const pAbsZ = Math.abs(entry.avatar.root.position.z);
          entry.avatar.root.position.y = pAbsZ >= 3.85 && pAbsZ <= 5.75 ? 0.085 : 0.03;
          entry.avatar.root.rotation.y = peer.rotY;
          animateAvatar(entry.avatar, peer.moving ? 1 : 0, elapsed);
        }

        // Continuously stream next real Nigerian neighborhood (satellite + 3D buildings + roads) whenever you travel >78 units!
        if (
          !streamingInProgress &&
          Math.hypot(
            activeRoot.position.x - lastChunkCenter.x,
            activeRoot.position.z - lastChunkCenter.z
          ) > 78
        ) {
          streamChunkAt(activeRoot.position.x, activeRoot.position.z);
        }

        // Detect nearby Danfo/Keke you can BOARD from the sidewalk!
        let boardableIdx: number | null = null;
        for (let vi = 0; vi < world.vehicles.length; vi++) {
          const v = world.vehicles[vi];
          const d = Math.hypot(
            player.root.position.x - v.mesh.position.x,
            player.root.position.z - v.mesh.position.z
          );
          if (d < 5.2) {
            boardableIdx = vi;
            break;
          }
        }
        if (Math.floor(elapsed * 8) !== Math.floor((elapsed - dt) * 8)) {
          setNearbyBusIndex(boardableIdx);
        }
      }

      // REAL ROAD ACCIDENT PHYSICS (Skipped while safely riding inside a bus!)
      if (ridingBusRef.current === null && !modalOpenRef.current && knockbackRef.current.cooldown <= 0) {
        for (const v of world.vehicles) {
          const dx = Math.abs(player.root.position.x - v.mesh.position.x);
          const dz = Math.abs(player.root.position.z - v.mesh.position.z);
          if (dx < v.halfLen + 0.45 && dz < v.halfWid + 0.45) {
            sound.playHorn();
            v.stoppedTimer = 1.9; // Vehicle screeches to a halt!
            const pushZ = player.root.position.z >= v.mesh.position.z ? 15 : -15;
            knockbackRef.current = {
              vx: v.direction * 11,
              vz: pushZ,
              cooldown: 2.2,
              knockedDown: 1.35,
            };
            setHitFlash(true);
            setTimeout(() => setHitFlash(false), 480);
            onApplyAction(
              { peace: -14, naira: -5000 },
              { mentalResilience: -6 },
              {}
            );
            pushBehavior('🚨 Hit in traffic (-1 ❤️ • Rushed crossing)');
            setLives((prevLives) => {
              const nextLives = Math.max(0, prevLives - 1);
              if (nextLives === 0) {
                setGameOver(true);
              }
              return nextLives;
            });
            setToast(`💥 ACCIDENT! "E DON JAM PERSON!!" (-1 ❤️) • ${v.shout}`);
            setTimeout(() => setToast(null), 3200);
            break;
          }
        }
      }

      // CITIZEN BUMP-INS (people scrambling for palliative, rushing buses & walking!)
      if (!modalOpenRef.current && knockbackRef.current.cooldown <= 0) {
        for (const p of world.pedestrians) {
          const dist = Math.hypot(
            player.root.position.x - p.avatar.root.position.x,
            player.root.position.z - p.avatar.root.position.z
          );
          if (dist < 0.9) {
            sound.playTap();
            const angle = Math.atan2(
              player.root.position.x - p.avatar.root.position.x,
              player.root.position.z - p.avatar.root.position.z
            );
            knockbackRef.current = {
              vx: Math.sin(angle) * 5.5,
              vz: Math.cos(angle) * 5.5,
              cooldown: 1.0,
              knockedDown: 0,
            };
            setToast(p.bumpLine);
            pushBehavior('🚶 Bumped crowd (High-energy movement)');
            setTimeout(() => setToast(null), 2000);
            break;
          }
        }
      }

      // Continuously stream next real Nigerian neighborhood while riding an Okada or Danfo too!
      if (
        !streamingInProgress &&
        Math.hypot(
          player.root.position.x - lastChunkCenter.x,
          player.root.position.z - lastChunkCenter.z
        ) > 78
      ) {
        streamChunkAt(player.root.position.x, player.root.position.z);
      }

      // Free-Roam Navigation Target: Uses your Tap-to-Pin Map Waypoint OR chosen "Happening Now" city event!
      const chosenNav = selectedTargetRef.current;
      const defaultTarget =
        world.hotspots.find((h) => !completedIdsRef.current.includes(h.id)) ??
        world.hotspots[0];
      const navX = chosenNav ? chosenNav.x : defaultTarget.x;
      const navZ = chosenNav ? chosenNav.z : defaultTarget.z;

      // Point 3D Golden Guide Arrow + Update Glowing GPS Route Line on the Street!
      world.guideArrow.position.set(player.root.position.x, 0.15, player.root.position.z);
      world.guideArrow.rotation.y = Math.atan2(
        navX - player.root.position.x,
        navZ - player.root.position.z
      );
      const gpsAttr = world.gpsRouteLine.geometry.attributes.position as THREE.BufferAttribute;
      gpsAttr.setXYZ(0, player.root.position.x, 0.16, player.root.position.z);
      gpsAttr.setXYZ(1, navX, 0.16, navZ);
      gpsAttr.needsUpdate = true;

      // Throttle minimap state update slightly
      if (Math.floor(elapsed * 12) !== Math.floor((elapsed - dt) * 12)) {
        setPlayerMapPos({ x: player.root.position.x, z: player.root.position.z });
      }

      // 3-Mode Camera Switcher + Smooth Zoom In / Zoom Out + Cinematic Close-Up during Live Conversations!
      const mode = camModeRef.current;
      const zMul = modalOpenRef.current ? 0.58 : camZoomRef.current;
      if (mode === 'above') {
        camera.position.x += (player.root.position.x - camera.position.x) * Math.min(1, dt * 6);
        camera.position.y += (18.5 * zMul - camera.position.y) * Math.min(1, dt * 6);
        camera.position.z += (player.root.position.z + 9.5 * zMul - camera.position.z) * Math.min(1, dt * 6);
        camera.lookAt(player.root.position.x, 0.5, player.root.position.z - 1.0);
      } else if (mode === 'eyes') {
        const heading = activeRoot.rotation.y;
        camera.position.set(
          player.root.position.x + Math.sin(heading) * 0.35,
          2.05,
          player.root.position.z + Math.cos(heading) * 0.35
        );
        camera.lookAt(
          player.root.position.x + Math.sin(heading) * 8,
          1.7,
          player.root.position.z + Math.cos(heading) * 8
        );
      } else {
        const desiredCamX = player.root.position.x;
        const desiredCamZ = player.root.position.z + 11.2 * zMul;
        camera.position.x += (desiredCamX - camera.position.x) * Math.min(1, dt * 6);
        camera.position.y += (8.4 * zMul - camera.position.y) * Math.min(1, dt * 6);
        camera.position.z += (desiredCamZ - camera.position.z) * Math.min(1, dt * 6);
        camera.lookAt(player.root.position.x, 1.35, player.root.position.z - 1.5);
      }

      let found: WorldHotspot | null = null;
      for (const h of world.hotspots) {
        const dist = Math.hypot(player.root.position.x - h.x, player.root.position.z - h.z);
        if (dist <= h.radius) {
          found = h;
          break;
        }
      }
      if ((found?.id ?? null) !== lastHotspotId) {
        lastHotspotId = found?.id ?? null;
        setActiveHotspot(found);
        if (found) sound.playMessage();
      }

      renderer.render(scene, camera);
    };
    loop();

    return () => {
      glbCancelled = true;
      osmCancelled = true;
      rtClient.disconnect();
      realtimeRef.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [avatarConfig, zone, glbUrl, realCoords]);

  const triggerEnterHotspot = (spot: WorldHotspot) => {
    sound.playTap();
    if (spot.id === 'apartment' && !nepaBlackout) {
      setNepaBlackout(true);
      worldRef.current?.setNepaMode(true);
      sound.playAlert();
    }
    setOpenEncounter(spot);
  };

  const handleEncounterComplete = (outcome: EncounterOutcome) => {
    onApplyAction(
      {
        peace: outcome.impact.visible.energy ?? 0,
        naira: (outcome.impact.visible.naira ?? 0) * 500,
      },
      outcome.impact.mental,
      outcome.impact.civic,
      {
        scenarioId: outcome.scenarioId,
        choiceId: outcome.choiceId,
        choiceLabel: outcome.choiceLabel,
        durationMs: 4200,
        tag: outcome.tag,
      },
      outcome.hotspotId
    );
    pushBehavior(`✅ ${outcome.hotspotId.toUpperCase()}: ${outcome.tag ?? 'recorded'}`);
    setOpenEncounter(null);
    setToast(outcome.toast);
    setTimeout(() => setToast(null), 2800);

    if (outcome.finishGame) {
      setTimeout(() => {
        onCommitBallot(
          outcome.choiceId as 'd6p-c1' | 'd6p-c2' | 'd6p-c3' | 'd6p-c4' | 'd6p-c5'
        );
      }, 450);
    }
  };

  const toggleNepa = () => {
    const next = !nepaBlackout;
    setNepaBlackout(next);
    worldRef.current?.setNepaMode(next);
    if (next) {
      sound.playAlert();
      setToast(
        isNight
          ? '⚡ NEPA TOOK LIGHT AT NIGHT! Streetlamps out — generators roaring!'
          : '⚡ DAYTIME NEPA OFF! Sun is still out, but shops & generators just kicked on!'
      );
    } else {
      sound.playMessage();
      setToast('💡 UP NEPA!! Grid power restored across the street!');
    }
    setTimeout(() => setToast(null), 2400);
  };

  const toggleDayNight = () => {
    const next = !isNight;
    setIsNight(next);
    worldRef.current?.setNightMode(next);
    sound.playTap();
    setToast(next ? '🌙 Nightfall in Nigeria — streetlamps & headlights active!' : '☀️ Morning sunlight across Nigeria!');
    setTimeout(() => setToast(null), 2200);
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = 38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    joyRef.current = { x: dx / maxR, y: dy / maxR };
  };

  const resetJoystick = () => {
    setJoyKnob({ x: 0, y: 0 });
    joyRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      className={`relative w-screen h-[100dvh] overflow-hidden bg-[#050807] select-none ${
        hitFlash ? 'animate-shake' : ''
      }`}
    >
      <div ref={mountRef} className="w-full h-full" />

      {/* Red Impact Flash when hit by a Danfo / Keke */}
      {hitFlash && (
        <div className="pointer-events-none fixed inset-0 z-40 bg-rose-500/30 border-4 border-rose-500" />
      )}

      {/* Live Player-Centered Open-World Radar Mini-Map (Clean soft-glass pill tucked below Naira pill) */}
      <div className="absolute top-[66px] right-3 z-20 w-24 h-20 rounded-2xl bg-white/80 backdrop-blur-md border border-slate-200/90 shadow-lg overflow-hidden pointer-events-none">
        {/* 8 Landmarks plotted relative to live player position */}
        {[
          { id: 'apartment', x: -12, z: -9.2, color: '#0284C7' },
          { id: 'gist-square', x: 0, z: -7.6, color: '#7C3AED' },
          { id: 'palliative', x: 13, z: -9.0, color: '#D97706' },
          { id: 'bus-park', x: -12, z: 9.2, color: '#EA580C' },
          { id: 'polling-unit', x: 13, z: 9.0, color: '#059669' },
          { id: 'police-checkpoint', x: 24, z: 0, color: '#DC2626' },
          { id: 'plaza-tower', x: 24, z: -10.4, color: '#0284C7' },
          { id: 'airport-terminal', x: -28, z: 12.6, color: '#0891B2' },
        ].map((pt) => {
          const leftPct = Math.max(8, Math.min(92, 50 + (pt.x - playerMapPos.x) * 1.4));
          const topPct = Math.max(10, Math.min(90, 50 + (pt.z - playerMapPos.z) * 1.4));
          const done = completedIds.includes(pt.id);
          return (
            <span
              key={pt.id}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                backgroundColor: done ? '#10B981' : pt.color,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border border-white shadow-sm ${
                done ? 'opacity-45' : 'animate-pulse'
              }`}
            />
          );
        })}
        {/* Centered Player Dot */}
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-slate-900 border-2 border-[#FACC15] shadow" />
        <span className="absolute bottom-1 left-1.5 font-mono-hud text-[7.5px] font-bold text-slate-500">
          MAP
        </span>
      </div>

      {/* CLEAN LAGOS LIFE MINIMAL TOP BAR — Only 3 Soft-White Pills (Apple-clean breathing room!) */}
      <header className="absolute top-3 inset-x-3 z-30 flex items-center justify-between gap-2 pointer-events-none">
        {/* Left Pill: Day/Night + Peace Battery */}
        <button
          type="button"
          onClick={toggleDayNight}
          className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/92 hover:bg-white text-slate-900 shadow-[0_4px_20px_rgba(15,23,42,0.12)] border border-white font-display text-xs font-extrabold cursor-pointer transition"
          title={`${playerName} (${zoneProfile.shortLabel}) — Tap to switch Day / Night`}
        >
          <span>{isNight ? '🌙 Night' : '☀️ Day'}</span>
          <span className="text-emerald-600 font-mono-hud text-[10.5px]">🔋 {peace}%</span>
        </button>

        {/* Center Pill: Free-Roam "Happening Now" City Feed / Active Waypoint Distance */}
        {(() => {
          const activeNav = selectedTarget ?? { label: 'Happening Now', x: 13, z: -10.8 };
          const distM = Math.max(
            1,
            Math.round(Math.hypot(activeNav.x - playerMapPos.x, activeNav.z - playerMapPos.z) / 0.28)
          );
          return (
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setFeedOpen((o) => !o);
              }}
              className="pointer-events-auto flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/94 hover:bg-white text-slate-900 shadow-[0_4px_20px_rgba(15,23,42,0.12)] border border-white cursor-pointer transition"
              title="See what is happening around your Nigerian city"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-display text-xs font-extrabold truncate max-w-[130px] sm:max-w-[190px]">
                {selectedTarget ? `🧭 ${selectedTarget.label}` : '📢 Happening Now'}
              </span>
              {selectedTarget && (
                <span className="font-mono-hud text-[10px] font-bold text-emerald-700">{distM}m</span>
              )}
            </button>
          );
        })()}

        {/* Right Pill: Naira Balance + Lifelines */}
        <div className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/92 text-slate-900 shadow-[0_4px_20px_rgba(15,23,42,0.12)] border border-white">
          <span className="font-display text-xs font-extrabold text-slate-900">
            ₦{naira.toLocaleString()}
          </span>
          <span className="flex items-center gap-0.5">
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`w-3 h-3 ${
                  i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-300'
                }`}
              />
            ))}
          </span>
        </div>
      </header>

      {/* Secondary Compact Camera / Zoom / NEPA Mini-Pills (Left side under Day pill — zero clutter!) */}
      <div className="absolute top-[66px] left-3 z-20 flex items-center gap-1 pointer-events-auto">
        <button
          type="button"
          onClick={() => {
            sound.playTap();
            setPeersPanelOpen((o) => !o);
          }}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 border border-white text-[10px] font-extrabold shadow-md cursor-pointer"
          title="See Live Multiplayer Citizens & Meet Them"
        >
          <Users className="w-3 h-3" />
          <span>Live ({onlinePeers.length + 1})</span>
        </button>
        <button
          type="button"
          onClick={async () => {
            sound.playTap();
            const ok = await realtimeRef.current?.toggleVoice();
            setVoiceOn(Boolean(ok));
            setToast(
              ok
                ? '🎙️ Live WebRTC Voice ON — talk clearly with citizens in your city!'
                : '🔇 Voice chat muted.'
            );
            setTimeout(() => setToast(null), 2600);
          }}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[10px] font-extrabold shadow-md cursor-pointer transition ${
            voiceOn
              ? 'bg-rose-500 text-white border-white animate-pulse'
              : 'bg-white/88 hover:bg-white text-slate-800 border-white'
          }`}
          title="Toggle Live WebRTC Voice Chat"
        >
          {voiceOn ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
          <span>{voiceOn ? 'Voice ON' : 'Voice'}</span>
        </button>
        <button
          type="button"
          onClick={toggleNepa}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[10px] font-extrabold shadow-md border cursor-pointer transition ${
            nepaBlackout
              ? 'bg-[#FACC15] text-slate-950 border-amber-400'
              : 'bg-white/88 text-slate-800 border-white hover:bg-white'
          }`}
        >
          <Zap className="w-3 h-3" />
          <span>{nepaBlackout ? 'UP NEPA' : 'NEPA'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playTap();
            setCamMode((m) => (m === 'behind' ? 'above' : m === 'above' ? 'eyes' : 'behind'));
          }}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/88 hover:bg-white text-slate-800 border border-white text-[10px] font-bold shadow-md cursor-pointer"
        >
          <Eye className="w-3 h-3 text-sky-600" />
          <span className="capitalize">{camMode}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playTap();
            camZoomRef.current = THREE.MathUtils.clamp(camZoomRef.current - 0.22, 0.55, 2.15);
          }}
          className="w-7 h-7 rounded-full bg-white/88 hover:bg-white text-slate-900 border border-white text-xs font-extrabold shadow-md cursor-pointer"
          title="Zoom In"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playTap();
            camZoomRef.current = THREE.MathUtils.clamp(camZoomRef.current + 0.22, 0.55, 2.15);
          }}
          className="w-7 h-7 rounded-full bg-white/88 hover:bg-white text-slate-900 border border-white text-xs font-extrabold shadow-md cursor-pointer"
          title="Zoom Out"
        >
          −
        </button>
      </div>

      {/* FREE-ROAM "HAPPENING NOW IN YOUR CITY" LIVE FEED DRAWER (Zero Tunnel Vision!) */}
      {feedOpen && (
        <div className="absolute top-[64px] left-1/2 -translate-x-1/2 z-40 w-72 sm:w-80 rounded-3xl bg-white/95 backdrop-blur-md border border-white shadow-2xl p-3.5 space-y-2 text-slate-900 animate-pop-in">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-extrabold">
              📢 Happening Now in {zoneProfile.shortLabel}
            </span>
            <button
              type="button"
              onClick={() => setFeedOpen(false)}
              className="text-xs font-bold text-slate-400 hover:text-slate-800 cursor-pointer"
            >
              ✕
            </button>
          </div>
          <p className="text-[10.5px] text-slate-500">
            Tap any live happening to point your GPS route there — or explore freely at your own pace:
          </p>
          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {(worldRef.current?.hotspots ?? []).slice(0, 10).map((spot, idx) => {
              const distM = Math.max(
                1,
                Math.round(Math.hypot(spot.x - playerMapPos.x, spot.z - playerMapPos.z) / 0.28)
              );
              return (
                <button
                  key={`${spot.id}_${idx}`}
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setSelectedTarget({ label: spot.label, x: spot.x, z: spot.z });
                    setFeedOpen(false);
                    setToast(`🧭 GPS set to ${spot.label} (${distM}m away)`);
                    setTimeout(() => setToast(null), 2400);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-slate-100 hover:bg-emerald-50 text-left transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 truncate">
                      {spot.emoji} {spot.label}
                    </p>
                    <p className="text-[9.5px] text-slate-500 truncate">{spot.subtitle}</p>
                  </div>
                  <span className="font-mono-hud text-[10px] font-extrabold text-emerald-700 shrink-0">
                    {distM}m
                  </span>
                </button>
              );
            })}
          </div>
          {selectedTarget && (
            <button
              type="button"
              onClick={() => {
                setSelectedTarget(null);
                onClearWaypoint?.();
                setFeedOpen(false);
              }}
              className="w-full py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-[10.5px] font-bold text-slate-700 cursor-pointer"
            >
              Clear GPS Route
            </button>
          )}
        </div>
      )}

      {/* LIVE MULTIPLAYER MEET-UP & STREET CHAT DRAWER */}
      {peersPanelOpen && (
        <div className="absolute top-[106px] left-3 z-40 w-64 rounded-3xl bg-white/95 backdrop-blur-md border border-white shadow-2xl p-3 space-y-2.5 text-slate-900 animate-pop-in">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-extrabold flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-600" />
              <span>Citizens in {zoneProfile.shortLabel} ({onlinePeers.length + 1})</span>
            </span>
            <button
              type="button"
              onClick={() => setPeersPanelOpen(false)}
              className="text-xs font-bold text-slate-400 hover:text-slate-800 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-bold">
              <span>🟢 {playerName} (You)</span>
              <span className="text-[9.5px] text-emerald-700 font-mono-hud">ONLINE</span>
            </div>

            {onlinePeers.length === 0 ? (
              <p className="text-[10.5px] text-slate-500 leading-snug px-1">
                Open a 2nd tab or share your live link — friends in {zoneProfile.shortLabel} appear
                here so you can tap <strong>Meet</strong>!
              </p>
            ) : (
              onlinePeers.map((peer) => (
                <div
                  key={peer.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-100 text-[11px] font-bold"
                >
                  <span className="truncate">🟢 {peer.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playReveal();
                      if (playerPosRef.current) {
                        playerPosRef.current.set(peer.x + 1.6, 0.05, peer.z);
                      }
                      setPeersPanelOpen(false);
                      setToast(`🤝 Met up with ${peer.name} on the street!`);
                      setTimeout(() => setToast(null), 2600);
                    }}
                    className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-emerald-600 text-white text-[9.5px] font-extrabold uppercase cursor-pointer shrink-0"
                  >
                    Meet
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Live Street Chat Broadcast */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              sound.playMessage();
              realtimeRef.current?.broadcastChat(chatInput);
              setToast(`💬 You: “${chatInput.trim()}”`);
              setTimeout(() => setToast(null), 2800);
              setChatInput('');
            }}
            className="flex items-center gap-1.5 pt-1 border-t border-slate-200"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Say something to citizens..."
              className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-[11px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
            <button
              type="submit"
              className="p-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
              title="Send"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Live Behavioral Analysis Sidebar (Desktop wide screens only so viewport stays super clean!) */}
      <aside className="hidden xl:block absolute left-3 top-[116px] z-20 w-52 rounded-2xl bg-white/85 backdrop-blur-md border border-white shadow-lg p-2.5 space-y-1.5 pointer-events-none text-slate-800">
        <div className="flex items-center justify-between">
          <span className="font-mono-hud text-[9px] font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
            <Activity className="w-3 h-3 animate-pulse" /> LIVE MIRROR LOG
          </span>
          <span className="font-mono-hud text-[8.5px] text-zinc-400">
            SIG {mental.signalClarity}%
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1 font-mono-hud text-[8.5px]">
          <div className="bg-white/5 rounded px-1.5 py-0.5 text-zinc-300">
            Calm: <strong className="text-emerald-300">{mental.mentalResilience}</strong>
          </div>
          <div className="bg-white/5 rounded px-1.5 py-0.5 text-zinc-300">
            Civic: <strong className="text-[#FACC15]">{civic.civicGrit}</strong>
          </div>
        </div>
        <div className="space-y-1 border-t border-white/10 pt-1">
          {behaviorLog.slice(0, 2).map((line, i) => (
            <p
              key={i}
              className={`text-[9.5px] leading-snug truncate ${
                i === 0 ? 'text-white font-semibold' : 'text-zinc-400'
              }`}
            >
              {line}
            </p>
          ))}
        </div>
      </aside>

      {/* Center Toast */}
      {toast && (
        <div className="absolute top-[118px] inset-x-4 z-30 flex justify-center pointer-events-none">
          <div className="animate-pop-in px-4 py-2 rounded-2xl bg-black/85 border border-[#FACC15]/60 text-xs font-bold text-[#FACC15] shadow-2xl text-center">
            {toast}
          </div>
        </div>
      )}

      {/* Proximity Landmark Card (Positioned cleanly above action buttons with ZERO overlap!) */}
      {activeHotspot && !openEncounter && (
        <div className="absolute bottom-[176px] inset-x-4 z-30 flex justify-center pointer-events-none">
          <div className="animate-pop-in max-w-xs w-full rounded-2xl bg-black/85 backdrop-blur-md border-2 border-emerald-400/70 px-3 py-2 text-center shadow-2xl">
            <p className="font-mono-hud text-[9.5px] font-extrabold uppercase tracking-widest text-[#FACC15]">
              {activeHotspot.emoji}{' '}
              {completedIds.includes(activeHotspot.id) ? 'VISITED • REPLAY?' : 'TAP ENTER (OR PRESS E)'}
            </p>
            <h3 className="font-display text-sm font-extrabold text-white">
              {activeHotspot.label}
            </h3>
          </div>
        </div>
      )}

      {/* OpenStreetMap Live Real-Neighborhood Attribution Pill */}
      <div className="absolute bottom-1.5 inset-x-0 z-20 flex justify-center pointer-events-none">
        <span className="px-2.5 py-0.5 rounded-full bg-black/70 border border-white/10 font-mono-hud text-[8.5px] text-zinc-300">
          {osmBadge}
        </span>
      </div>

      {/* Low-Naira Hustle Reminder (So you're NEVER stuck when broke!) */}
      {naira < 1500 && !openEncounter && !gameOver && (
        <div className="absolute bottom-[154px] left-3 z-30">
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onOpenPhone('home');
            }}
            className="animate-pop-in px-3 py-2 rounded-2xl bg-rose-500/90 hover:bg-rose-400 text-white font-mono-hud text-[10px] font-extrabold uppercase border border-white/60 shadow-xl cursor-pointer"
          >
            💸 Low Naira! Tap 📱 Phone → Hustles to Earn
          </button>
        </div>
      )}

      {/* BOARD OKADA / DANFO / KEKE OR DROP-OFF ACTION PILL */}
      {(ridingBusIndex !== null || nearbyBusIndex !== null) && !openEncounter && (() => {
        const activeVehicle =
          ridingBusIndex !== null
            ? worldRef.current?.vehicles[ridingBusIndex]
            : nearbyBusIndex !== null
            ? worldRef.current?.vehicles[nearbyBusIndex]
            : null;
        const isOkada = activeVehicle?.kind === 'okada';
        const isKeke = activeVehicle?.kind === 'keke';
        const isCar = activeVehicle?.kind === 'car';
        const fare = isCar ? 8000 : isOkada || isKeke ? 300 : 500;

        return (
          <div className="absolute bottom-36 right-4 z-30">
            {ridingBusIndex !== null ? (
              <button
                type="button"
                onClick={() => {
                  sound.playHorn();
                  const bus = worldRef.current?.vehicles[ridingBusIndex];
                  if (bus) {
                    bus.isPlayerControlled = false;
                    // Return Okada gently to road direction when hopping off
                    if (bus.kind === 'okada') {
                      bus.mesh.rotation.y = bus.direction === 1 ? 0 : Math.PI;
                    }
                    const safeZ = bus.mesh.position.z >= 0 ? 5.3 : -5.3;
                    knockbackRef.current = { vx: 0, vz: safeZ > 0 ? 6 : -6, cooldown: 1.4, knockedDown: 0 };
                  }
                  setRidingBusIndex(null);
                  setToast(
                    isCar
                      ? '🚗 Parked your Rental Car cleanly!'
                      : isOkada
                      ? '🏍️ Hopped off the Okada! Watch out for oncoming traffic!'
                      : '🚪 "O WA O!!" You hopped off onto the sidewalk!'
                  );
                  pushBehavior(
                    isCar
                      ? '🚗 Parked Rental Car'
                      : isOkada
                      ? '🏍️ Rode Okada across town'
                      : '🚌 Rode Danfo & dropped off cleanly'
                  );
                  setTimeout(() => setToast(null), 2400);
                }}
                className="animate-pop-in flex items-center gap-2 px-4 py-3 rounded-2xl bg-rose-500 hover:bg-rose-400 text-white font-display font-extrabold text-xs uppercase shadow-2xl border-2 border-white cursor-pointer"
              >
                <Bus className="w-4 h-4" />
                <span>{isCar ? 'Park & Exit Car' : isOkada ? 'Hop Off Okada' : '“O WA O!!” Drop Off'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  sound.playHorn();
                  onApplyAction({ naira: -fare, peace: isCar ? 8 : 0 }, {}, {});
                  setRidingBusIndex(nearbyBusIndex);
                  setToast(
                    isCar
                      ? '🚗 Rented Silver Sedan (-₦8,000)! AC on (+8 Peace) — drive anywhere across Nigeria!'
                      : isOkada
                      ? '🏍️ On Okada (-₦300)! Use WASD / Joystick to steer anywhere (GTA mode)!'
                      : isKeke
                      ? '🛺 Boarded Keke Napep (-₦300)!'
                      : '🚌 Boarded Danfo (-₦500)! Conductor: "Hold your change o!!"'
                  );
                  pushBehavior(
                    isCar
                      ? '🚗 Rented AC Sedan (-₦8,000 • Peace +8)'
                      : isOkada
                      ? '🏍️ Boarded steerable Okada (-₦300)'
                      : isKeke
                      ? '🛺 Boarded Keke Napep (-₦300)'
                      : '🚌 Boarded moving Danfo (-₦500)'
                  );
                  setTimeout(() => setToast(null), 2800);
                }}
                className="animate-pop-in flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-xs uppercase shadow-2xl border-2 border-white cursor-pointer"
              >
                <Bus className="w-4 h-4" />
                <span>
                  {isCar
                    ? '🚗 Rent Car (-₦8,000)'
                    : isOkada
                    ? '🏍️ Ride Okada (-₦300)'
                    : isKeke
                    ? '🛺 Board Keke (-₦300)'
                    : '🚌 Board Danfo (-₦500)'}
                </span>
              </button>
            )}
          </div>
        );
      })()}

      {/* LAGOS LIFE SIGNATURE CLEAN WHITE BOTTOM DOCK (Home · Map · Phone) */}
      <div className="absolute bottom-7 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-1.5 px-2 py-1.5 rounded-full bg-white/95 backdrop-blur-md shadow-[0_8px_30px_rgba(15,23,42,0.2)] border border-white">
        <button
          type="button"
          onClick={() => {
            sound.playTap();
            onBackToAvatar();
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-full hover:bg-slate-100 text-slate-800 font-display text-xs font-extrabold cursor-pointer transition"
        >
          <Home className="w-4 h-4 text-emerald-600" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playTap();
            onOpenMap();
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-full hover:bg-slate-100 text-slate-800 font-display text-xs font-extrabold cursor-pointer transition"
        >
          <Compass className="w-4 h-4 text-sky-600" />
          <span>Map</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playTap();
            onOpenPhone('home');
          }}
          className="relative flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-display text-xs font-extrabold cursor-pointer transition"
        >
          <Smartphone className="w-4 h-4 text-[#FACC15]" />
          <span>Phone</span>
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center font-bold">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-6 inset-x-5 z-30 flex items-end justify-between pointer-events-none">
        <div
          ref={joyBaseRef}
          onPointerDown={(e) => {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pressure > 0) updateJoystick(e.clientX, e.clientY);
          }}
          onPointerUp={resetJoystick}
          onPointerCancel={resetJoystick}
          className="pointer-events-auto relative w-28 h-28 rounded-full bg-black/55 backdrop-blur-md border-2 border-white/25 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
        >
          <div
            style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            className="w-12 h-12 rounded-full bg-[#FACC15] border-2 border-white shadow-[0_0_20px_rgba(250,204,21,0.5)]"
          />
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {/* GTA Video-Game Posture & Action Buttons: RUN / CROUCH / JUMP */}
          {ridingBusIndex === null && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setCrouchToggle(false);
                  setSprintToggle((s) => !s);
                }}
                className={`px-2.5 py-1.5 rounded-full font-mono-hud text-[9.5px] font-extrabold uppercase border cursor-pointer transition ${
                  sprintToggle
                    ? 'bg-[#FACC15] text-zinc-950 border-white shadow-lg'
                    : 'bg-black/70 text-zinc-200 border-white/25'
                }`}
              >
                {sprintToggle ? '🏃 RUN' : '🚶 WALK'}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setSprintToggle(false);
                  setCrouchToggle((c) => !c);
                }}
                className={`px-2.5 py-1.5 rounded-full font-mono-hud text-[9.5px] font-extrabold uppercase border cursor-pointer transition ${
                  crouchToggle
                    ? 'bg-sky-400 text-zinc-950 border-white shadow-lg'
                    : 'bg-black/70 text-zinc-200 border-white/25'
                }`}
              >
                🧎 SQUAT
              </button>
              <button
                type="button"
                onClick={() => {
                  if (jumpYRef.current <= 0.01) {
                    jumpVelRef.current = 7.4;
                    sound.playTap();
                  }
                }}
                className="px-2.5 py-1.5 rounded-full bg-black/70 hover:bg-emerald-500/30 text-emerald-300 font-mono-hud text-[9.5px] font-extrabold uppercase border border-emerald-400/40 cursor-pointer"
              >
                ⬆️ JUMP
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={!activeHotspot}
            onClick={() => {
              if (activeHotspot) triggerEnterHotspot(activeHotspot);
            }}
            className={`w-24 h-24 rounded-full font-display font-extrabold text-xs uppercase flex flex-col items-center justify-center gap-1 border-2 transition-all cursor-pointer ${
              activeHotspot
                ? 'bg-emerald-400 text-zinc-950 border-white shadow-[0_0_30px_rgba(16,185,129,0.75)] scale-105 active:scale-95'
                : 'bg-black/55 text-zinc-500 border-white/15 cursor-not-allowed'
            }`}
          >
            <Hand className="w-6 h-6" />
            <span>{activeHotspot ? 'ENTER' : 'WALK'}</span>
          </button>
        </div>
      </div>

      {/* Game Over Screen (Lost all 3 Lifelines in Traffic!) */}
      {gameOver && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-5 animate-pop-in">
          <div className="max-w-sm w-full rounded-3xl bg-[#140D0E] border-2 border-rose-500/70 p-6 text-center space-y-4 shadow-2xl">
            <span className="text-5xl block">🚑</span>
            <p className="font-mono-hud text-[10px] font-extrabold uppercase tracking-widest text-rose-400">
              0/3 LIFELINES LEFT • ROAD ACCIDENT
            </p>
            <h2 className="font-display text-2xl font-extrabold text-white">
              E Choke! Rushed to General Hospital
            </h2>
            <p className="text-xs text-zinc-300 leading-relaxed">
              You took 3 direct hits from Lagos/Naija traffic. Look left &amp; right before crossing
              the expressway—your Mirror run resets!
            </p>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onBackToAvatar();
              }}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-sm uppercase tracking-wider shadow-[0_4px_0_#A16207] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart Run</span>
            </button>
          </div>
        </div>
      )}

      {/* Interactive 3D Landmark Encounter Overlay */}
      {openEncounter && (
        <WorldEncounterModal
          hotspot={openEncounter}
          zoneLabel={zoneProfile.shortLabel}
          arrivalVehicle={
            ridingBusIndex !== null
              ? worldRef.current?.vehicles[ridingBusIndex]?.kind ?? null
              : null
          }
          onComplete={handleEncounterComplete}
          onClose={() => setOpenEncounter(null)}
          onInterstateTravel={() => {
            if (naira >= 12000) {
              onApplyAction({ naira: -12000 }, { agency: 4 }, { civicGrit: 3 });
              pushBehavior('🚌 Boarded Interstate Bus (-₦12,000)');
              setToast('🚌 Interstate Bus ready! Pick your destination state on the map.');
            } else {
              pushBehavior('🚌 Checking Interstate Bus routes');
              setToast('🚌 Pick any Nigerian state or city on the map to travel!');
            }
            setTimeout(() => setToast(null), 2600);
            setOpenEncounter(null);
            onOpenMap();
          }}
          onFlightTravel={() => {
            pushBehavior('✈️ Boarding Domestic Flight across Nigeria');
            setToast('✈️ Pick any Nigerian Airport on the map to fly there!');
            setTimeout(() => setToast(null), 2600);
            setOpenEncounter(null);
            onOpenMap();
          }}
          onStepInsideApartment={() => {
            setOpenEncounter(null);
            onBackToAvatar();
          }}
        />
      )}
    </div>
  );
};
