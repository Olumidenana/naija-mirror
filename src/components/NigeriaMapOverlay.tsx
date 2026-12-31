import React, { useState } from 'react';
import { Compass, Globe, LocateFixed, MapPin, Satellite, Search, X } from 'lucide-react';
import { NIGERIA_ZONES } from '../data/zones';
import {
  detectPlayerLocation,
  RealLocationCoords,
  searchNigeriaPlaces,
  ZONE_REAL_COORDS,
} from '../game3d/osmTo3D';
import { NigeriaZone } from '../types/game';
import { sound } from '../utils/sound';

function latLngToTile(lat: number, lng: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y };
}

interface NigeriaMapOverlayProps {
  currentZone: NigeriaZone;
  realCoords: RealLocationCoords | null;
  onSelectZone: (zone: NigeriaZone, coords: RealLocationCoords) => void;
  onUseGpsCoords: (coords: RealLocationCoords) => void;
  onGoToStreet: () => void;
  onGoHome: () => void;
  onClose: () => void;
}

const NIGERIA_AIRPORTS: {
  code: string;
  city: string;
  zone: NigeriaZone;
  lat: number;
  lng: number;
}[] = [
  { code: 'LOS', city: 'Murtala Muhammed (Lagos)', zone: 'sw', lat: 6.5774, lng: 3.3212 },
  { code: 'ABV', city: 'Nnamdi Azikiwe (Abuja)', zone: 'nc', lat: 9.0068, lng: 7.2632 },
  { code: 'KAN', city: 'Aminu Kano (Kano)', zone: 'nw', lat: 12.0476, lng: 8.5246 },
  { code: 'PHC', city: 'Port Harcourt Intl', zone: 'ss', lat: 5.0155, lng: 6.9496 },
  { code: 'ENU', city: 'Akanu Ibiam (Enugu)', zone: 'se', lat: 6.4743, lng: 7.562 },
  { code: 'MIU', city: 'Maiduguri Intl', zone: 'ne', lat: 11.8553, lng: 13.0809 },
];

const CITY_PINS: {
  zone: NigeriaZone;
  city: string;
  landmark: string;
  x: number;
  y: number;
  players: number;
}[] = [
  { zone: 'nw', city: 'Kano / Kaduna', landmark: 'Market & Fuel Hub', x: 36, y: 20, players: 19 },
  { zone: 'ne', city: 'Maiduguri / Yola', landmark: 'Borehole & Patrol', x: 76, y: 26, players: 11 },
  { zone: 'nc', city: 'Abuja (FCT)', landmark: 'Aso Rock & Polling', x: 46, y: 45, players: 34 },
  { zone: 'sw', city: 'Lagos / Ibadan', landmark: 'Third Mainland & Danfo', x: 20, y: 66, players: 48 },
  { zone: 'se', city: 'Enugu / Owerri', landmark: 'New Haven Plaza', x: 58, y: 72, players: 23 },
  { zone: 'ss', city: 'Port Harcourt / Uyo', landmark: 'Oil City & Soot', x: 42, y: 84, players: 27 },
  { zone: 'diaspora', city: 'Diaspora', landmark: 'London / Toronto Feed', x: 82, y: 78, players: 16 },
];

export const NigeriaMapOverlay: React.FC<NigeriaMapOverlayProps> = ({
  currentZone,
  realCoords,
  onSelectZone,
  onUseGpsCoords,
  onGoToStreet,
  onGoHome,
  onClose,
}) => {
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [mapMode, setMapMode] = useState<'satellite' | 'nigeria'>('satellite');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<RealLocationCoords[]>([]);

  const activeCoords = realCoords ?? ZONE_REAL_COORDS[currentZone];
  const satTile = latLngToTile(activeCoords.lat, activeCoords.lng, 16);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length < 2) return;
    sound.playTap();
    setSearching(true);
    setGpsStatus(null);
    const hits = await searchNigeriaPlaces(searchQuery);
    setSearching(false);
    setSearchResults(hits);
    if (hits.length === 0) {
      setGpsStatus('No Nigerian place matched — try a state, town, or market (e.g. Oshodi, Bodija, Wuse).');
    }
  };

  const handleUseMyLocation = async () => {
    sound.playTap();
    setGpsStatus('Detecting your real Nigerian location (GPS + Network)...');
    const detected = await detectPlayerLocation();
    if (detected) {
      sound.playReveal();
      setGpsStatus(
        detected.source === 'gps'
          ? `📍 GPS Locked: ${detected.coords.label}! Tap "Drop Into 3D Street"`
          : `📡 Network Located: ${detected.coords.label}! Tap "Drop Into 3D Street" (or search your exact street above)`
      );
      onSelectZone(detected.zone, detected.coords);
    } else {
      setGpsStatus('Location blocked — search your exact street above or tap a city pin!');
    }
  };
  return (
    <div className="fixed inset-0 z-50 bg-[#050C09]/95 backdrop-blur-md flex flex-col p-4 animate-fade-up">
      {/* Top Bar */}
      <div className="max-w-xl w-full mx-auto flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-[#FACC15]" />
          <div>
            <p className="font-mono-hud text-[9.5px] font-extrabold text-emerald-400 uppercase tracking-widest">
              AERIAL 3D NIGERIA MAP • 36 STATES + FCT
            </p>
            <h2 className="font-display text-lg font-bold text-white leading-tight">
              Where To Next?
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex p-1 rounded-full bg-white/10 border border-white/15">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setMapMode('satellite');
              }}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                mapMode === 'satellite' ? 'bg-[#FACC15] text-zinc-950' : 'text-zinc-300'
              }`}
            >
              <Satellite className="w-3 h-3" />
              <span>Satellite</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setMapMode('nigeria');
              }}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                mapMode === 'nigeria' ? 'bg-emerald-400 text-zinc-950' : 'text-zinc-300'
              }`}
            >
              <Globe className="w-3 h-3" />
              <span>36 States</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search ANY Nigerian State, LGA, Market, or Community */}
      <div className="max-w-xl w-full mx-auto pt-3 space-y-2">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ANY Nigerian state, town, or market (e.g. Oshodi, Ile-Ife, Wuse)..."
              className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-black/65 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FACC15]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-display font-bold text-xs uppercase cursor-pointer disabled:opacity-50"
          >
            {searching ? '...' : 'Find'}
          </button>
        </form>

        {/* Quick Domestic Flight Strip — 6 Real Nigerian Airports! */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="font-mono-hud text-[9px] font-extrabold text-sky-300 uppercase shrink-0">
            ✈️ Airports:
          </span>
          {NIGERIA_AIRPORTS.map((ap) => (
            <button
              key={ap.code}
              type="button"
              onClick={() => {
                sound.playReveal();
                onSelectZone(ap.zone, {
                  lat: ap.lat,
                  lng: ap.lng,
                  label: `✈️ ${ap.code} — ${ap.city}`,
                });
                setGpsStatus(`✈️ Ready to land at ${ap.code} (${ap.city})! Tap "Drop Into 3D Street" below.`);
              }}
              className="px-2.5 py-1 rounded-full bg-sky-500/15 hover:bg-sky-400/30 border border-sky-400/35 text-sky-200 font-mono-hud text-[10px] font-bold shrink-0 cursor-pointer transition"
            >
              {ap.code}
            </button>
          ))}
        </div>

        {searchResults.length > 0 && (
          <div className="rounded-2xl bg-black/85 border border-emerald-400/40 p-2 space-y-1 max-h-36 overflow-y-auto">
            {searchResults.map((res, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  sound.playReveal();
                  onUseGpsCoords(res);
                  setSearchResults([]);
                  setGpsStatus(`📍 Selected ${res.label}! Tap "Drop Into 3D Street" below.`);
                }}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-500/20 text-xs text-white flex items-center gap-2 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                <span className="truncate">{res.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* LIVE SATELLITE IMAGERY VIEW (Esri World Imagery) OR NIGERIA 36-STATE OVERVIEW */}
      {mapMode === 'satellite' ? (
        <div className="max-w-xl w-full mx-auto flex-1 my-3 relative rounded-[30px] bg-black border-2 border-[#FACC15]/45 overflow-hidden shadow-2xl min-h-[300px]">
          {/* 3x3 Live Satellite Tile Grid centered on your exact Nigerian coordinates! */}
          <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
            {[-1, 0, 1].map((dy) =>
              [-1, 0, 1].map((dx) => (
                <img
                  key={`${dx}_${dy}`}
                  src={`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/16/${satTile.y + dy}/${satTile.x + dx}`}
                  alt="Satellite tile"
                  className="w-full h-full object-cover"
                />
              ))
            )}
          </div>
          {/* Live Player Location Marker */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
            <span className="px-2.5 py-0.5 rounded-full bg-black/85 border border-[#FACC15] font-mono-hud text-[10px] font-extrabold text-[#FACC15] mb-1">
              📍 {activeCoords.label}
            </span>
            <span className="w-5 h-5 rounded-full bg-emerald-400 border-2 border-white shadow-[0_0_20px_#10B981] animate-pulse" />
          </div>
          <span className="absolute bottom-2 right-3 px-2 py-0.5 rounded bg-black/75 font-mono-hud text-[8.5px] text-zinc-300">
            🛰️ Real Satellite View • Esri World Imagery
          </span>
        </div>
      ) : (
        <div className="max-w-xl w-full mx-auto flex-1 my-3 relative rounded-[30px] bg-gradient-to-br from-[#0F281E] via-[#0B1C16] to-[#07110D] border-2 border-emerald-400/35 overflow-hidden shadow-2xl min-h-[300px]">
        {/* Stylized Nigeria Silhouette + Niger-Benue River Y-Confluence */}
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full opacity-35 pointer-events-none"
          preserveAspectRatio="none"
        >
          <path
            d="M14,22 Q35,8 65,12 Q88,16 90,34 Q82,58 70,76 Q52,92 34,88 Q14,80 12,56 Z"
            fill="#10B981"
          />
          {/* River Niger & Benue */}
          <path d="M16,38 Q42,48 48,54 L46,88" stroke="#38BDF8" strokeWidth="1.6" fill="none" />
          <path d="M84,42 Q64,48 48,54" stroke="#38BDF8" strokeWidth="1.6" fill="none" />
        </svg>

        {/* Interactive Pulsing City Pins */}
        {CITY_PINS.map((pin) => {
          const active = pin.zone === currentZone;
          return (
            <button
              key={pin.zone}
              type="button"
              onClick={() => {
                sound.playMessage();
                onSelectZone(pin.zone, ZONE_REAL_COORDS[pin.zone]);
              }}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center cursor-pointer z-20"
            >
              <span
                className={`px-2 py-0.5 rounded-full font-mono-hud text-[8.5px] font-extrabold mb-1 border whitespace-nowrap transition ${
                  active
                    ? 'bg-[#FACC15] text-zinc-950 border-white scale-105'
                    : 'bg-black/80 text-white border-white/20 group-hover:border-[#FACC15]'
                }`}
              >
                {pin.city}
              </span>
              <span className="relative flex h-4 w-4">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    active ? 'bg-[#FACC15]' : 'bg-emerald-400'
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-4 w-4 border-2 border-black ${
                    active ? 'bg-[#FACC15]' : 'bg-emerald-400'
                  }`}
                />
              </span>
              <span className="font-mono-hud text-[8px] text-emerald-200/85 bg-black/65 px-1.5 py-0.5 rounded mt-0.5 whitespace-nowrap">
                {pin.players} active
              </span>
            </button>
          );
        })}
        </div>
      )}

      {/* Quick Travel Action Bar + Live GPS Real-Street Button */}
      <div className="max-w-xl w-full mx-auto space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-zinc-300 truncate">
            Active Map:{' '}
            <strong className="text-[#FACC15]">
              {realCoords?.label ?? NIGERIA_ZONES.find((z) => z.id === currentZone)?.label}
            </strong>
          </p>
          <button
            type="button"
            onClick={handleUseMyLocation}
            className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[10.5px] font-bold text-emerald-200 cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>Use My Real GPS</span>
          </button>
        </div>

        {gpsStatus && (
          <p className="text-center font-mono-hud text-[10px] text-emerald-300">{gpsStatus}</p>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onGoHome();
            }}
            className="py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-display font-bold text-xs uppercase cursor-pointer"
          >
            🏠 Go To Apartment
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playReveal();
              onGoToStreet();
            }}
            className="py-3.5 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-xs uppercase shadow-[0_4px_0_#A16207] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <MapPin className="w-4 h-4" />
            <span>Drop Into 3D Street</span>
          </button>
        </div>
      </div>
    </div>
  );
};
