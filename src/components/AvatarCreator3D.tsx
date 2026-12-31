import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Dices, LocateFixed, Play, Undo2, Volume2, VolumeX, ZoomIn, ZoomOut } from 'lucide-react';
import {
  AvatarConfig,
  BODY_OPTIONS,
  DEFAULT_AVATAR,
  EXPRESSION_OPTIONS,
  HEADWEAR_OPTIONS,
  OUTFIT_COLORS,
  OUTFIT_OPTIONS,
  randomizeAvatar,
  SKIN_TONES,
} from '../types/avatar';
import { NIGERIA_ZONES } from '../data/zones';
import { NigeriaZone } from '../types/game';
import { animateAvatar, createAvatarMesh } from '../game3d/buildAvatar';
import { LoadedGLBAvatar, loadRiggedGLB } from '../game3d/loadRiggedAvatar';
import { detectPlayerLocation, RealLocationCoords } from '../game3d/osmTo3D';
import { sound } from '../utils/sound';

type CreatorTab = 'hair' | 'skin' | 'body' | 'outfit' | 'city';

interface AvatarCreator3DProps {
  initialAvatar?: AvatarConfig;
  initialName?: string;
  initialZone?: NigeriaZone;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onEnterWorld: (
    name: string,
    zone: NigeriaZone,
    avatar: AvatarConfig,
    gpsCoords?: RealLocationCoords
  ) => void;
}

export const AvatarCreator3D: React.FC<AvatarCreator3DProps> = ({
  initialAvatar = DEFAULT_AVATAR,
  initialName = '',
  initialZone = 'sw',
  soundEnabled,
  onToggleSound,
  onEnterWorld,
}) => {
  const [avatar, setAvatar] = useState<AvatarConfig>(initialAvatar);
  const [history, setHistory] = useState<AvatarConfig[]>([]);
  const [name, setName] = useState(initialName);
  const [zone, setZone] = useState<NigeriaZone>(initialZone);
  const [gpsCoords, setGpsCoords] = useState<RealLocationCoords | undefined>(undefined);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [tab, setTab] = useState<CreatorTab>('hair');
  const [bustCamera, setBustCamera] = useState(true);

  const handleRequestGps = async () => {
    sound.playTap();
    setGpsStatus('Detecting your real Nigerian location (GPS + Network)...');
    const detected = await detectPlayerLocation();
    if (detected) {
      sound.playReveal();
      setGpsCoords(detected.coords);
      setZone(detected.zone);
      setGpsStatus(
        detected.source === 'gps'
          ? `📍 GPS Locked: ${detected.coords.label}`
          : `📡 Network Located: ${detected.coords.label} (Refine exact street in Map anytime!)`
      );
    } else {
      setGpsStatus('Could not auto-detect — pick your state above or search your street in Map!');
    }
  };

  const canvasHostRef = useRef<HTMLDivElement | null>(null);

  const updateAvatar = (patch: Partial<AvatarConfig>) => {
    sound.playTap();
    setHistory((h) => [...h.slice(-10), avatar]);
    setAvatar((prev) => ({ ...prev, ...patch }));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    sound.playTap();
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setAvatar(prev);
  };

  const handleSurprise = () => {
    sound.playMessage();
    setHistory((h) => [...h.slice(-10), avatar]);
    setAvatar(randomizeAvatar());
  };

  // Live 3D Avatar Studio Stage (Vatar-inspired dark emerald-gold studio)
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const width = host.clientWidth || 400;
    const height = host.clientHeight || 260;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B1612');

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    if (bustCamera) {
      camera.position.set(0, 1.82, 2.15);
      camera.lookAt(0, 1.68, 0);
    } else {
      camera.position.set(0, 1.45, 4.2);
      camera.lookAt(0, 1.08, 0);
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight('#A7F3D0', '#18181B', 1.1));
    const keyLight = new THREE.DirectionalLight('#FEF3C7', 1.6);
    keyLight.position.set(2.5, 4.5, 4);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight('#10B981', 1.6, 12);
    rimLight.position.set(-2.5, 2.5, -2);
    scene.add(rimLight);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.15, 0.14, 28),
      new THREE.MeshStandardMaterial({ color: '#13241D', roughness: 0.45 })
    );
    pedestal.position.y = -0.07;
    scene.add(pedestal);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.06, 1.16, 32),
      new THREE.MeshBasicMaterial({ color: '#FACC15', side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    scene.add(ring);

    // Load cached real rigged 3D human figure directly (NO flashing/glitching old character in between!)
    let fallbackChar: ReturnType<typeof createAvatarMesh> | null = null;
    let riggedGlb: LoadedGLBAvatar | null = null;
    let glbCancelled = false;
    loadRiggedGLB('/models/player.glb', avatar).then((loaded) => {
      if (glbCancelled) return;
      if (loaded) {
        scene.add(loaded.root);
        riggedGlb = loaded;
      } else {
        fallbackChar = createAvatarMesh(avatar);
        scene.add(fallbackChar.root);
      }
    });

    let rafId = 0;
    const clock = new THREE.Clock();

    const loop = () => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      if (riggedGlb) {
        riggedGlb.root.rotation.y = Math.sin(elapsed * 0.7) * 0.55;
        riggedGlb.update(dt);
      } else if (fallbackChar) {
        fallbackChar.root.rotation.y = Math.sin(elapsed * 0.7) * 0.55;
        animateAvatar(fallbackChar, 0, elapsed);
      }
      renderer.render(scene, camera);
    };
    loop();

    const handleResize = () => {
      if (!host) return;
      const w = host.clientWidth;
      const h = host.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      glbCancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [avatar, bustCamera]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playReveal();
    onEnterWorld(name.trim() || 'Citizen', zone, avatar, gpsCoords);
  };

  return (
    <div className="min-h-[100dvh] bg-lagos-stage flex items-center justify-center sm:py-4 sm:px-4">
      <div className="w-full max-w-[440px] min-h-[100dvh] sm:min-h-[820px] sm:rounded-[34px] bg-[#0B100D] sm:border-[3px] sm:border-white/15 shadow-[0_25px_90px_rgba(0,0,0,0.92)] overflow-hidden flex flex-col">
        {/* Top Accent Strip */}
        <div className="h-2 w-full danfo-stripes shrink-0" />

        {/* Header */}
        <div className="px-4 py-3 flex items-center justify-between border-b border-white/10">
          <div>
            <p className="font-mono-hud text-[9px] font-extrabold tracking-widest uppercase text-[#FACC15]">
              🇳🇬 NIGERIA LIFE &amp; ELECTION SIM
            </p>
            <h1 className="font-display text-lg font-extrabold text-white leading-tight">
              Make Them Yours • <span className="text-emerald-400">NAIJA MIRROR</span>
            </h1>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 cursor-pointer"
            aria-label="Toggle sound"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#FACC15]" />
            ) : (
              <VolumeX className="w-4 h-4 text-zinc-500" />
            )}
          </button>
        </div>

        {/* Upper Half: Live 3D Avatar Studio with Undo, Surprise Me & Zoom */}
        <div className="relative h-56 sm:h-60 w-full bg-[#0B1612] border-b border-white/10 shrink-0">
          <div ref={canvasHostRef} className="w-full h-full" />

          {/* Left Floating Undo */}
          <button
            type="button"
            disabled={history.length === 0}
            onClick={handleUndo}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 hover:bg-black border border-white/15 disabled:opacity-30 flex items-center justify-center text-white cursor-pointer"
            title="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>

          {/* Right Floating Surprise Me + Zoom */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleSurprise}
              className="w-10 h-10 rounded-full bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 flex items-center justify-center shadow-lg cursor-pointer"
              title="Surprise Me!"
            >
              <Dices className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setBustCamera((b) => !b);
              }}
              className="w-10 h-10 rounded-full bg-black/70 hover:bg-black border border-white/15 text-emerald-300 flex items-center justify-center cursor-pointer"
              title={bustCamera ? 'Full Body' : 'Close-Up'}
            >
              {bustCamera ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
            </button>
          </div>

          {/* 5 Live Expression Pills (Vatar-style!) */}
          <div className="absolute bottom-2.5 inset-x-3 flex justify-center gap-1.5">
            {EXPRESSION_OPTIONS.map((exp) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => updateAvatar({ expression: exp.id })}
                className={`px-2 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                  (avatar.expression ?? 'smile') === exp.id
                    ? 'bg-emerald-500/30 border-emerald-400 text-white'
                    : 'bg-black/70 border-white/15 text-zinc-300 hover:text-white'
                }`}
              >
                {exp.emoji} {exp.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Customization Drawer */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between p-4 gap-3">
          <div className="space-y-3">
            {/* 5 Category Tabs */}
            <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-black/60 border border-white/10">
              {(
                [
                  { id: 'hair', label: 'Hair' },
                  { id: 'skin', label: 'Skin' },
                  { id: 'body', label: 'Body' },
                  { id: 'outfit', label: 'Outfit' },
                  { id: 'city', label: 'City' },
                ] as { id: CreatorTab; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setTab(t.id);
                  }}
                  className={`py-2 rounded-xl font-mono-hud text-[10px] font-extrabold uppercase transition cursor-pointer ${
                    tab === t.id
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Active Tab Panel */}
            <div className="min-h-[120px] rounded-2xl bg-white/[0.03] border border-white/10 p-3">
              {tab === 'hair' && (
                <div className="grid grid-cols-3 gap-2">
                  {HEADWEAR_OPTIONS.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => updateAvatar({ headwear: h.id })}
                      className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        avatar.headwear === h.id
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-black/40 border-white/10 text-zinc-300'
                      }`}
                    >
                      {h.emoji} {h.label}
                    </button>
                  ))}
                </div>
              )}

              {tab === 'skin' && (
                <div className="grid grid-cols-4 gap-2.5 py-2">
                  {SKIN_TONES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => updateAvatar({ skinTone: s.hex })}
                      className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition cursor-pointer ${
                        avatar.skinTone === s.hex
                          ? 'border-[#FACC15] bg-[#FACC15]/15'
                          : 'border-white/10 bg-black/40'
                      }`}
                    >
                      <span
                        style={{ backgroundColor: s.hex }}
                        className="w-9 h-9 rounded-full border-2 border-white/30"
                      />
                      <span className="text-[10px] font-bold text-zinc-200">{s.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {tab === 'body' && (
                <div className="grid grid-cols-3 gap-2 py-2">
                  {BODY_OPTIONS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => updateAvatar({ bodyBuild: b.id })}
                      className={`py-4 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                        (avatar.bodyBuild ?? 'athletic') === b.id
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-black/40 border-white/10 text-zinc-300'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              )}

              {tab === 'outfit' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    {OUTFIT_OPTIONS.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() =>
                          updateAvatar({ outfit: o.id, outfitColor: o.defaultColor })
                        }
                        className={`py-2 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          avatar.outfit === o.id
                            ? 'bg-amber-500/20 border-[#FACC15] text-[#FACC15]'
                            : 'bg-black/40 border-white/10 text-zinc-300'
                        }`}
                      >
                        {o.emoji} {o.label}
                      </button>
                    ))}
                  </div>
                  {avatar.outfit !== 'nysc' && (
                    <div className="flex items-center justify-center gap-2.5 pt-1">
                      {OUTFIT_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => updateAvatar({ outfitColor: c.hex })}
                          style={{ backgroundColor: c.hex }}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            avatar.outfitColor === c.hex ? 'border-white scale-110' : 'border-white/25'
                          }`}
                          title={c.label}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'city' && (
                <div className="flex flex-wrap gap-1.5">
                  {NIGERIA_ZONES.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setZone(z.id);
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                        zone === z.id
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {z.shortLabel}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <input
              type="text"
              maxLength={20}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Character Name (optional)..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-white text-xs font-medium placeholder:text-zinc-500 focus:outline-none focus:border-[#FACC15] text-center"
            />

            <button
              type="button"
              onClick={handleRequestGps}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 font-mono-hud text-[11px] font-bold cursor-pointer transition"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>
                {gpsCoords
                  ? `📍 Starting at: ${gpsCoords.label}`
                  : 'Grant Location Permission (Simulate My Real Street)'}
              </span>
            </button>
            {gpsStatus && !gpsCoords && (
              <p className="text-[10.5px] text-center text-[#FACC15] font-medium">{gpsStatus}</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-4 px-6 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-base uppercase tracking-wide shadow-[0_5px_0_#A16207] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer"
          >
            <Play className="w-5 h-5 fill-zinc-950" />
            <span>Start My Naija Life</span>
          </button>
        </form>
      </div>
    </div>
  );
};
