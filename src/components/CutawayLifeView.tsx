import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Bell,
  Compass,
  Home,
  MapPin,
  Palette,
  RotateCw,
  Smartphone,
  Vote,
  X,
  Zap,
} from 'lucide-react';
import { AvatarConfig } from '../types/avatar';
import { CivicAxes, DecisionRecord, MentalAxes, NigeriaZone } from '../types/game';
import { getZoneProfile } from '../data/zones';
import { animateAvatar, createAvatarMesh } from '../game3d/buildAvatar';
import { LoadedGLBAvatar, loadRiggedGLB } from '../game3d/loadRiggedAvatar';
import { buildCutawayApartment, CutawayRoomController, RoomObjectId } from '../game3d/buildCutawayRoom';
import { sound } from '../utils/sound';

interface CutawayLifeViewProps {
  playerName: string;
  zone: NigeriaZone;
  avatarConfig: AvatarConfig;
  naira: number;
  peace: number;
  hunger: number;
  unreadCount: number;
  onApplyAction: (
    deltas: { naira?: number; peace?: number; hunger?: number },
    m: Partial<MentalAxes>,
    c: Partial<CivicAxes>,
    rec?: DecisionRecord,
    spotId?: string
  ) => void;
  onOpenPhone: (tab: 'home' | 'chat' | 'ballot') => void;
  onOpenMap: () => void;
  onEditAvatar: () => void;
  onGoOutside: () => void;
}

export const CutawayLifeView: React.FC<CutawayLifeViewProps> = ({
  playerName,
  zone,
  avatarConfig,
  naira,
  peace,
  hunger,
  unreadCount,
  onApplyAction,
  onOpenPhone,
  onOpenMap,
  onEditAvatar,
  onGoOutside,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const roomRef = useRef<CutawayRoomController | null>(null);
  const targetOrbitRef = useRef(Math.PI / 4);
  const walkTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0.5));
  const pendingDoorExitRef = useRef(false);
  const hasExitedRef = useRef(false);
  const keysRef = useRef<Record<string, boolean>>({});
  const joyRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [steppingOut, setSteppingOut] = useState(false);

  const zoneProfile = getZoneProfile(zone);

  const [nepaOff, setNepaOff] = useState(false);
  const [hour, setHour] = useState(12);
  const [toast, setToast] = useState<string | null>(
    'Tap anywhere on the floor or furniture—or step Outside to your real 3D street!'
  );
  const [activeSheet, setActiveSheet] = useState<RoomObjectId | null>(null);
  const [goalsDone, setGoalsDone] = useState<string[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const triggerDoorExit = () => {
    if (hasExitedRef.current) return;
    hasExitedRef.current = true;
    sound.playReveal();
    setSteppingOut(true);
    setTimeout(() => {
      onGoOutside();
    }, 360);
  };

  const handleRoomInteraction = (objId: RoomObjectId) => {
    sound.playTap();
    if (objId === 'door') {
      // Walk your avatar physically to the front door first before stepping out!
      pendingDoorExitRef.current = true;
      walkTargetRef.current.set(0, 0, 3.15);
      showToast('🚪 Walking to front door...');
      return;
    }
    pendingDoorExitRef.current = false;
    if (objId === 'inverter') {
      const next = !nepaOff;
      setNepaOff(next);
      roomRef.current?.setNepaMode(next);
      if (next) {
        sound.playAlert();
        showToast('⚡ NEPA JUST TOOK LIGHT! Warm lamp & laptop glow active.');
      } else {
        sound.playMessage();
        showToast('💡 UP NEPA!! Power restored.');
      }
      return;
    }
    setActiveSheet(objId);
  };

  // Main 60fps Three.js Isometric Cutaway Apartment + Raycasting Tap-to-Walk!
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const w = mount.clientWidth || window.innerWidth;
    const h = mount.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 80);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const room = buildCutawayApartment(scene);
    roomRef.current = room;

    const player = createAvatarMesh(avatarConfig);
    player.root.position.set(0, 0, 0.9);
    player.root.visible = false; // Hide procedural fallback while cached GLB mounts so zero glitch/flash!
    scene.add(player.root);

    // Upgrade apartment avatar to real sculpted rigged 3D human figure (.glb)!
    let riggedGlb: LoadedGLBAvatar | null = null;
    let glbCancelled = false;
    loadRiggedGLB('/models/player.glb', avatarConfig).then((loaded) => {
      if (glbCancelled) return;
      if (loaded) {
        loaded.root.position.copy(player.root.position);
        loaded.root.rotation.copy(player.root.rotation);
        scene.remove(player.root);
        scene.add(loaded.root);
        riggedGlb = loaded;
      } else {
        player.root.visible = true;
      }
    });

    // 3D Raycaster: Tap ANY furniture OR tap anywhere on the wooden floor to walk there!
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const isObjectVisible = (obj: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      // CRITICAL FIX: Ignore hidden cutaway walls so clicks actually reach the floor & furniture!
      const hits = raycaster
        .intersectObjects(scene.children, true)
        .filter((hit) => isObjectVisible(hit.object));

      for (const hit of hits) {
        const objId = hit.object.userData?.roomObjectId as RoomObjectId | undefined;
        if (objId) {
          const item = room.items.find((it) => it.id === objId);
          if (item) {
            walkTargetRef.current.copy(item.standPos);
            handleRoomInteraction(objId);
          }
          return;
        }
        if (hit.object.userData?.isWalkableFloor) {
          pendingDoorExitRef.current = false;
          const tx = THREE.MathUtils.clamp(hit.point.x, -3.4, 3.4);
          const tz = THREE.MathUtils.clamp(hit.point.z, -3.4, 3.4);
          walkTargetRef.current.set(tx, 0, tz);
          room.moveMarker.position.set(tx, 0.05, tz);
          (room.moveMarker.material as THREE.MeshBasicMaterial).opacity = 0.9;
          sound.playTap();
          return;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      if (!mount) return;
      const nw = mount.clientWidth;
      const nh = mount.clientHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    let currentOrbit = Math.PI / 4;
    let rafId = 0;
    const clock = new THREE.Clock();

    const loop = () => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Smooth damped camera orbit ("Turn Room"!)
      currentOrbit += (targetOrbitRef.current - currentOrbit) * Math.min(1, dt * 6);
      const radius = 12.2;
      camera.position.set(
        Math.sin(currentOrbit) * radius,
        8.8,
        Math.cos(currentOrbit) * radius
      );
      camera.lookAt(0, 1.1, 0);

      // Camera-relative WASD / Arrow + Virtual Thumbstick movement inside the room!
      let inX = joyRef.current.x;
      let inZ = joyRef.current.y;
      if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) inX -= 1;
      if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) inX += 1;
      if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) inZ -= 1;
      if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) inZ += 1;

      const activeRoot = riggedGlb ? riggedGlb.root : player.root;

      if (Math.hypot(inX, inZ) > 0.08) {
        pendingDoorExitRef.current = false;
        const forwardX = -Math.sin(currentOrbit);
        const forwardZ = -Math.cos(currentOrbit);
        const rightX = Math.cos(currentOrbit);
        const rightZ = -Math.sin(currentOrbit);
        const moveX = rightX * inX - forwardX * inZ;
        const moveZ = rightZ * inX - forwardZ * inZ;
        const mLen = Math.hypot(moveX, moveZ) || 1;
        const nx = moveX / mLen;
        const nz = moveZ / mLen;
        activeRoot.position.x = THREE.MathUtils.clamp(activeRoot.position.x + nx * 4.8 * dt, -3.4, 3.4);
        activeRoot.position.z = THREE.MathUtils.clamp(activeRoot.position.z + nz * 4.8 * dt, -3.4, 3.4);
        walkTargetRef.current.copy(activeRoot.position);
        activeRoot.rotation.y = Math.atan2(nx, nz);
        if (riggedGlb) {
          riggedGlb.setMoving(true, 'walk');
          riggedGlb.update(dt);
        } else {
          animateAvatar(player, 1, elapsed);
        }

        // Seamless GTA / Lagos Life doorway exit: walk onto the front doormat (x near 0, z >= 3.0) to step straight outside!
        if (Math.abs(activeRoot.position.x) < 1.15 && activeRoot.position.z >= 3.0) {
          triggerDoorExit();
        }
      } else {
        // Smoothly walk avatar to clicked floor/furniture target!
        const toTarget = new THREE.Vector3().subVectors(walkTargetRef.current, activeRoot.position);
        toTarget.y = 0;
        const dist = toTarget.length();
        if (dist > 0.14) {
          const step = Math.min(dist, 4.6 * dt);
          toTarget.normalize();
          activeRoot.position.addScaledVector(toTarget, step);
          activeRoot.rotation.y = Math.atan2(toTarget.x, toTarget.z);
          if (riggedGlb) {
            riggedGlb.setMoving(true, 'walk');
            riggedGlb.update(dt);
          } else {
            animateAvatar(player, 1, elapsed);
          }
        } else {
          if (riggedGlb) {
            riggedGlb.setMoving(false, 'walk');
            riggedGlb.update(dt);
          } else {
            animateAvatar(player, 0, elapsed);
          }
          if (pendingDoorExitRef.current) {
            pendingDoorExitRef.current = false;
            triggerDoorExit();
          }
        }
      }

      // Fade floor tap marker
      const markerMat = room.moveMarker.material as THREE.MeshBasicMaterial;
      if (markerMat.opacity > 0) markerMat.opacity = Math.max(0, markerMat.opacity - dt * 1.4);

      room.update(elapsed, currentOrbit);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      glbCancelled = true;
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [avatarConfig]);

  const updateJoy = (cx: number, cy: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const maxR = 30;
    let dx = cx - (rect.left + rect.width / 2);
    let dy = cy - (rect.top + rect.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    joyRef.current = { x: dx / maxR, y: dy / maxR };
  };

  const resetJoy = () => {
    setJoyKnob({ x: 0, y: 0 });
    joyRef.current = { x: 0, y: 0 };
  };

  const timeStr = `${hour % 12 || 12}:15 ${hour >= 12 ? 'PM' : 'AM'}`;

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#131A20] select-none">
      {/* Full-Screen 3D Isometric Cutaway Apartment */}
      <div ref={mountRef} className="w-full h-full cursor-pointer" />

      {/* Smooth Doorstep Fade Transition when Stepping Out to the Street */}
      {steppingOut && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center animate-fade-up pointer-events-none">
          <div className="px-5 py-3 rounded-2xl bg-[#0D1511] border border-[#FACC15]/50 text-[#FACC15] font-display text-sm font-extrabold">
            🚪 Stepping out onto your Nigerian street...
          </div>
        </div>
      )}

      {/* Clear Morning Mission Directive inside Apartment (So you ALWAYS know where you're heading!) */}
      <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-20 max-w-[92vw]">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-black/75 backdrop-blur-md border border-[#FACC15]/45 shadow-lg">
          <span className="font-mono-hud text-[9px] font-extrabold text-[#FACC15] uppercase whitespace-nowrap">
            🎯 7:30 AM MISSION
          </span>
          <span className="text-[10.5px] font-bold text-white truncate max-w-[230px] sm:max-w-none">
            {naira < 2000
              ? 'Wallet Low! Tap Laptop Desk (+₦8k) or Phone → Hustles'
              : unreadCount > 0
              ? `Check 📱 Phone (${unreadCount} new) → Walk out Front Door to Street`
              : 'Walk onto the Front Doormat to start Mission 1 on your Nigerian street!'}
          </span>
        </div>
      </div>

      {/* Minimal Vatar-Style Top Floating Bar */}
      <header className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/65 backdrop-blur-md border border-white/15">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-display text-xs font-bold text-white">{timeStr}</span>
          <span className="text-zinc-500">•</span>
          <span className="font-mono-hud text-[10px] text-emerald-300">{zoneProfile.shortLabel}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playTap();
            onOpenPhone('chat');
          }}
          className="pointer-events-auto relative p-2 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/15 text-white cursor-pointer"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4 text-[#FACC15]" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white font-mono-hud text-[9px] font-extrabold flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>

        <div className="pointer-events-auto px-3.5 py-2 rounded-full bg-black/65 backdrop-blur-md border border-[#FACC15]/40 font-mono-hud text-xs font-extrabold text-[#FACC15]">
          ₦{naira.toLocaleString()}
        </div>
      </header>

      {/* Center Action Toast */}
      {toast && (
        <div className="absolute top-[64px] inset-x-4 z-30 flex justify-center pointer-events-none">
          <div className="animate-pop-in px-4 py-2 rounded-2xl bg-black/80 backdrop-blur-md border border-white/15 text-xs font-semibold text-white shadow-xl text-center">
            {toast}
          </div>
        </div>
      )}

      {/* Lower-Left: Compact Room Move Stick + Wants Pills */}
      <div className="absolute bottom-24 left-3 z-20 flex flex-col gap-2">
        <div className="flex flex-col gap-1 max-w-[195px]">
          <button
            type="button"
            onClick={() => handleRoomInteraction('bed')}
            className={`text-left px-2.5 py-1 rounded-full backdrop-blur-md border text-[10.5px] font-semibold transition cursor-pointer ${
              goalsDone.includes('rest')
                ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200 line-through'
                : 'bg-black/65 border-white/15 text-white hover:border-[#FACC15]'
            }`}
          >
            🛏️ Rest or 💻 Hustle
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playReveal();
              onGoOutside();
            }}
            className="text-left px-2.5 py-1 rounded-full bg-emerald-500/25 hover:bg-emerald-500/40 backdrop-blur-md border border-emerald-400/60 text-[10.5px] font-bold text-emerald-100 cursor-pointer"
          >
            🚶 Step Outside →
          </button>
        </div>

        {/* Tactile Room Thumbstick */}
        <div
          ref={joyBaseRef}
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            updateJoy(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pressure > 0) updateJoy(e.clientX, e.clientY);
          }}
          onPointerUp={resetJoy}
          onPointerCancel={resetJoy}
          className="relative w-20 h-20 rounded-full bg-black/55 backdrop-blur-md border-2 border-white/25 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
        >
          <div
            style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            className="w-9 h-9 rounded-full bg-[#FACC15] border-2 border-white shadow-lg"
          />
        </div>
      </div>

      {/* Lower-Right: Vatar-Style Scene Controls (Turn Room, Outside, NEPA) */}
      <div className="absolute bottom-24 right-3 z-20 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => {
            sound.playTap();
            targetOrbitRef.current += Math.PI / 2;
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-black/70 hover:bg-black/90 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5 text-emerald-400" />
          <span>Turn room</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playReveal();
            onGoOutside();
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 text-[11px] font-extrabold shadow-lg cursor-pointer"
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>Outside</span>
        </button>

        <button
          type="button"
          onClick={() => handleRoomInteraction('inverter')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-full backdrop-blur-md border text-[11px] font-bold cursor-pointer ${
            nepaOff
              ? 'bg-rose-500 text-white border-white'
              : 'bg-black/70 text-[#FACC15] border-[#FACC15]/40'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>{nepaOff ? 'UP NEPA' : 'NEPA'}</span>
        </button>
      </div>

      {/* Bottom Floating Navigation Bar (Vatar-inspired!) */}
      <nav className="absolute bottom-4 inset-x-3 z-20 flex items-center justify-between gap-2">
        {/* Left: Avatar Mood + Edit */}
        <button
          type="button"
          onClick={() => {
            sound.playTap();
            onEditAvatar();
          }}
          className="flex items-center gap-2 px-3 py-2 rounded-full bg-black/75 hover:bg-black backdrop-blur-md border-2 border-emerald-400/60 cursor-pointer"
        >
          <Palette className="w-4 h-4 text-emerald-400" />
          <div className="text-left">
            <p className="font-display text-[11px] font-bold text-white leading-none">
              {playerName}
            </p>
            <p className="font-mono-hud text-[9px] text-emerald-300 mt-0.5">
              🔋{peace}% • 🍲{hunger}%
            </p>
          </div>
        </button>

        {/* Center Mode Pill: Home | Map | Street | Vote */}
        <div className="flex items-center gap-1 p-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15">
          <button
            type="button"
            className="px-2.5 py-1.5 rounded-full bg-emerald-500 text-zinc-950 font-display text-xs font-bold flex items-center gap-1"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onOpenMap();
            }}
            className="px-2.5 py-1.5 rounded-full text-zinc-300 hover:text-white font-display text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-emerald-400" />
            <span>Map</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playReveal();
              onGoOutside();
            }}
            className="px-2.5 py-1.5 rounded-full text-zinc-300 hover:text-white font-display text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Street</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onOpenPhone('ballot');
            }}
            className="px-2.5 py-1.5 rounded-full text-[#FACC15] hover:bg-white/10 font-display text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Vote className="w-3.5 h-3.5" />
            <span>Vote</span>
          </button>
        </div>

        {/* Right: Phone Button */}
        <button
          type="button"
          onClick={() => {
            sound.playTap();
            onOpenPhone('home');
          }}
          className="relative p-3 rounded-full bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 shadow-lg cursor-pointer"
          aria-label="Open Phone"
        >
          <Smartphone className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white font-mono-hud text-[9px] font-extrabold flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>
      </nav>

      {/* Vatar-Style Object Bottom Action Sheet */}
      {activeSheet && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3 flex justify-center animate-fade-up">
          <div className="w-full max-w-[420px] rounded-3xl bg-[#0E1814]/95 backdrop-blur-xl border-2 border-emerald-400/45 p-4 space-y-3 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  {activeSheet === 'bed'
                    ? '🛏️ Cozy Bed'
                    : activeSheet === 'desk'
                    ? '💻 Hustle Desk & Laptop'
                    : activeSheet === 'radio'
                    ? '📻 Bedside Radio'
                    : activeSheet === 'sofa'
                    ? '🛋️ Sofa & Rechargeable Fan'
                    : '🍳 Kitchenette & Fridge'}
                </h3>
                <p className="text-[11px] text-zinc-400">
                  {activeSheet === 'bed'
                    ? 'Your nervous system has been running on Nigerian adrenaline all week.'
                    : activeSheet === 'desk'
                    ? 'Clients never sleep—even when NEPA takes light.'
                    : activeSheet === 'radio'
                    ? 'Half the country is arguing on X; the actual numbers are on the air.'
                    : activeSheet === 'sofa'
                    ? 'Rechargeable fan on level 3. Pure survival luxury.'
                    : 'Indomie + 2 eggs has saved more Nigerian nights than any policy.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                className="p-1.5 rounded-full bg-white/10 text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              {activeSheet === 'bed' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playMessage();
                      setHour((h) => (h + 3) % 24);
                      setGoalsDone((g) => (g.includes('rest') ? g : [...g, 'rest']));
                      showToast('🛏️ Deep sleep! Peace +22%. Nervous system reset.');
                      onApplyAction(
                        { peace: 22, hunger: -6 },
                        { mentalResilience: 14, boundaries: 10 },
                        {},
                        {
                          scenarioId: 'day2-nepa-burnout',
                          choiceId: 'd2n-c2',
                          choiceLabel: 'Slept & protected peace',
                          durationMs: 3000,
                          tag: 'boundary-keeper',
                        }
                      );
                      setActiveSheet(null);
                    }}
                    className="w-full p-3 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-left text-xs font-bold text-white flex justify-between cursor-pointer"
                  >
                    <span>😴 Sleep &amp; Protect Your Peace</span>
                    <span className="text-emerald-300 font-mono-hud">+22% Peace</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playAlert();
                      setHour((h) => (h + 2) % 24);
                      showToast('📱 Doomscrolled TikTok & X in the dark! Peace -12%.');
                      onApplyAction({ peace: -12 }, { mentalResilience: -10, signalClarity: -6 }, {});
                      setActiveSheet(null);
                    }}
                    className="w-full p-3 rounded-2xl bg-white/5 hover:bg-rose-500/20 border border-white/10 text-left text-xs font-bold text-zinc-200 flex justify-between cursor-pointer"
                  >
                    <span>📱 Doomscroll X in the Dark</span>
                    <span className="text-rose-300 font-mono-hud">-12% Peace</span>
                  </button>
                </>
              )}

              {activeSheet === 'desk' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playMessage();
                      setHour((h) => (h + 3) % 24);
                      setGoalsDone((g) => (g.includes('rest') ? g : [...g, 'rest']));
                      showToast('💻 Client sprint shipped! +₦15,000, Peace -14%.');
                      onApplyAction(
                        { naira: 15000, peace: -14, hunger: -10 },
                        { mentalResilience: -10, agency: 10 },
                        {},
                        {
                          scenarioId: 'day2-nepa-burnout',
                          choiceId: 'd2n-c1',
                          choiceLabel: '4AM Hustle Sprint',
                          durationMs: 3000,
                          tag: 'burnout-risk',
                        }
                      );
                      setActiveSheet(null);
                    }}
                    className="w-full p-3 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-[#FACC15]/40 text-left text-xs font-bold text-white flex justify-between cursor-pointer"
                  >
                    <span>⚡ Grind Client Revision</span>
                    <span className="text-[#FACC15] font-mono-hud">+₦15,000</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      showToast('📊 Audited all presidential manifestos calmly! Signal +14.');
                      onApplyAction({ peace: 8 }, { signalClarity: 14 }, { policyFocus: 16, longTermism: 12 });
                      setActiveSheet(null);
                    }}
                    className="w-full p-3 rounded-2xl bg-white/5 hover:bg-emerald-500/20 border border-white/10 text-left text-xs font-bold text-zinc-200 flex justify-between cursor-pointer"
                  >
                    <span>📊 Read Economic Manifesto Audit</span>
                    <span className="text-emerald-300 font-mono-hud">+Signal</span>
                  </button>
                </>
              )}

              {activeSheet === 'radio' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playMessage();
                      setGoalsDone((g) => (g.includes('radio') ? g : [...g, 'radio']));
                      showToast('📻 Tuned into the Policy Debate! Signal Clarity +14.');
                      onApplyAction(
                        {},
                        { signalClarity: 14 },
                        { policyFocus: 16, longTermism: 12 },
                        {
                          scenarioId: 'day2-timeline',
                          choiceId: 'd2t-c1',
                          choiceLabel: 'Listened to policy debate on radio',
                          durationMs: 3000,
                          tag: 'signal-seeker',
                        }
                      );
                      setActiveSheet(null);
                    }}
                    className="w-full p-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-left text-xs font-bold text-white flex justify-between cursor-pointer"
                  >
                    <span>📻 Listen to Election Policy Breakdown</span>
                    <span className="text-emerald-300 font-mono-hud">+Signal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      showToast('🎶 Put on Afrobeats! Peace +12%.');
                      onApplyAction({ peace: 12 }, { mentalResilience: 10 }, {});
                      setActiveSheet(null);
                    }}
                    className="w-full p-3 rounded-2xl bg-white/5 border border-white/10 text-left text-xs font-bold text-zinc-200 flex justify-between cursor-pointer"
                  >
                    <span>🎶 Play Afrobeats &amp; Tune Out Noise</span>
                    <span className="text-[#FACC15] font-mono-hud">+12% Peace</span>
                  </button>
                </>
              )}

              {activeSheet === 'sofa' && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playMessage();
                    showToast('🛋️ Chilling under the rechargeable fan! Peace +14%.');
                    onApplyAction({ peace: 14 }, { mentalResilience: 10 }, {});
                    setActiveSheet(null);
                  }}
                  className="w-full p-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-left text-xs font-bold text-white flex justify-between cursor-pointer"
                >
                  <span>🛋️ Sit &amp; Decompress Under Fan</span>
                  <span className="text-emerald-300 font-mono-hud">+14% Peace</span>
                </button>
              )}

              {activeSheet === 'kitchen' && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playMessage();
                    showToast('🍳 Cooked Indomie & 2 eggs! Hunger +30%, -₦1,500.');
                    onApplyAction({ hunger: 30, naira: -1500 }, {}, {});
                    setActiveSheet(null);
                  }}
                  className="w-full p-3 rounded-2xl bg-amber-500/20 border border-[#FACC15]/40 text-left text-xs font-bold text-white flex justify-between cursor-pointer"
                >
                  <span>🍳 Cook Indomie &amp; Eggs (-₦1,500)</span>
                  <span className="text-[#FACC15] font-mono-hud">+30% Hunger</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
