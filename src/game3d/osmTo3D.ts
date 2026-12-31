import * as THREE from 'three';
import { NigeriaZone } from '../types/game';
import { SolidCollider, WorldHotspot } from './buildWorld';
import { applyAfroComicStyle } from './toonStyle';

export interface RealLocationCoords {
  lat: number;
  lng: number;
  label: string;
}

export const ZONE_REAL_COORDS: Record<NigeriaZone, RealLocationCoords> = {
  sw: { lat: 6.6018, lng: 3.3515, label: 'Ikeja, Lagos' },
  nc: { lat: 9.0765, lng: 7.4793, label: 'Wuse II, Abuja' },
  nw: { lat: 12.0022, lng: 8.5417, label: 'Nassarawa, Kano' },
  se: { lat: 6.4584, lng: 7.515, label: 'New Haven, Enugu' },
  ss: { lat: 4.8242, lng: 7.0036, label: 'GRA, Port Harcourt' },
  ne: { lat: 11.8333, lng: 13.15, label: 'Maiduguri, Borno' },
  diaspora: { lat: 6.4549, lng: 3.3947, label: 'Lagos Island (Home)' },
};

/** Infers the matching Nigerian Geopolitical Zone from real GPS coordinates */
export function inferNigeriaZoneFromCoords(lat: number, lng: number): NigeriaZone {
  if (lat < 4.0 || lat > 14.2 || lng < 2.5 || lng > 15.0) return 'diaspora';
  if (lat >= 9.6) return lng >= 10.2 ? 'ne' : 'nw';
  if (lat >= 7.6) return 'nc';
  if (lng < 5.7) return 'sw';
  return lat < 5.8 ? 'ss' : 'se';
}

/** Reverse-geocodes real GPS coordinates into the player's exact street, town & state via free OSM Nominatim */
export async function reverseGeocodeNigeria(
  lat: number,
  lng: number
): Promise<{ coords: RealLocationCoords; zone: NigeriaZone }> {
  const zone = inferNigeriaZoneFromCoords(lat, lng);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1`,
      { headers: { Accept: 'application/json' } }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        display_name?: string;
        address?: {
          road?: string;
          suburb?: string;
          neighbourhood?: string;
          city?: string;
          town?: string;
          state?: string;
        };
      };
      const a = data.address;
      const parts = [a?.road, a?.suburb || a?.neighbourhood, a?.city || a?.town || a?.state].filter(
        Boolean
      );
      const label =
        parts.length > 0
          ? parts.slice(0, 3).join(', ')
          : data.display_name?.split(',').slice(0, 3).join(', ') ||
            `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      return { coords: { lat, lng, label }, zone };
    }
  } catch {
    // Fallback cleanly to coordinates
  }
  return {
    coords: { lat, lng, label: `Your Real GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})` },
    zone,
  };
}

/**
 * 2-Tier Real Location Detector:
 * 1) Tries Browser Geolocation API (precise street-level on phones & GPS-enabled laptops).
 * 2) If unavailable/timed-out on desktop (e.g. Windows Location Services off), automatically falls
 *    back to live IP Geolocation (ipapi.co / geojs.io) so every player still starts in their real city!
 */
export async function detectPlayerLocation(): Promise<{
  coords: RealLocationCoords;
  zone: NigeriaZone;
  source: 'gps' | 'ip';
} | null> {
  // Tier 1: Browser GPS / Wi-Fi Geolocation
  if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
    const gpsPos = await new Promise<GeolocationPosition | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(pos),
        () => resolve(null),
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 }
      );
    });
    if (gpsPos) {
      const resolved = await reverseGeocodeNigeria(
        gpsPos.coords.latitude,
        gpsPos.coords.longitude
      );
      return { ...resolved, source: 'gps' };
    }
  }

  // Tier 2: Live IP Geolocation fallback (works on Windows desktops without GPS chip!)
  try {
    const res = await fetch('https://get.geojs.io/v1/ip/geo.json');
    if (res.ok) {
      const data = (await res.json()) as {
        latitude?: string;
        longitude?: string;
        city?: string;
        region?: string;
        country?: string;
      };
      const lat = Number(data.latitude);
      const lng = Number(data.longitude);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        const zone = inferNigeriaZoneFromCoords(lat, lng);
        const labelParts = [data.city, data.region, data.country].filter(Boolean);
        return {
          coords: {
            lat,
            lng,
            label: labelParts.length > 0 ? labelParts.join(', ') : `Live IP (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
          },
          zone,
          source: 'ip',
        };
      }
    }
  } catch {
    // Ignore network error gracefully
  }

  return null;
}

interface OsmNode {
  type: 'node';
  id: number;
  lat: number;
  lon: number;
  tags?: Record<string, string>;
}

interface OsmWay {
  type: 'way';
  id: number;
  nodes: number[];
  tags?: Record<string, string>;
}

interface OsmResponse {
  elements: (OsmNode | OsmWay)[];
}

export interface RoadSegment {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  length: number;
  isMajor: boolean;
  name?: string;
}

export interface Osm3DResult {
  group: THREE.Group;
  buildingCount: number;
  roadCount: number;
  fuelCount: number;
  marketCount: number;
  colliders: SolidCollider[];
  hotspots: WorldHotspot[];
  majorRoads: RoadSegment[];
  residentialParking: { x: number; z: number; yaw: number }[];
  streetNames: string[];
}

/**
 * Search ANY State, LGA, Town, Market, or Street across Nigeria using OpenStreetMap Nominatim.
 */
export async function searchNigeriaPlaces(query: string): Promise<RealLocationCoords[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5500);

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=ng&limit=5&q=${encodeURIComponent(
      trimmed
    )}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return [];

    const rows = (await res.json()) as {
      lat: string;
      lon: string;
      display_name: string;
    }[];

    return rows.map((r) => {
      const shortParts = r.display_name.split(',').slice(0, 2).join(',').trim();
      return {
        lat: Number(r.lat),
        lng: Number(r.lon),
        label: shortParts || r.display_name,
      };
    });
  } catch {
    clearTimeout(timeout);
    return [];
  }
}

/** Procedural Nigerian multi-story building facade texture (windows, concrete bands, weathered plaster) */
function makeFacadeTexture(baseHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle concrete floor bands
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let y = 0; y < 256; y += 64) {
      ctx.fillRect(0, y, 256, 6);
    }

    // Framed Nigerian louver / glass windows
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const wx = 14 + col * 62;
        const wy = 16 + row * 64;
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(wx - 2, wy - 2, 38, 38);
        ctx.fillStyle = (row + col) % 3 === 0 ? '#FEF08A' : '#475569';
        ctx.fillRect(wx, wy, 34, 34);
        // Window mullions
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(wx + 16, wy, 2, 34);
        ctx.fillRect(wx, wy + 16, 34, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.35, 0.35);
  return tex;
}

/** Procedural corrugated zinc / rust-tin Nigerian roof texture */
function makeCorrugatedRoofTexture(baseHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 8) {
      ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, 0, 4, 128);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.6, 0.6);
  return tex;
}

/** Crisp 3D Floating Sprite Label for real Nigerian streets, fuel stations & markets */
function makeFloatingLabel(text: string, accent = '#FACC15'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 68;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(7, 12, 10, 0.85)';
    ctx.beginPath();
    ctx.roundRect(6, 6, 308, 56, 16);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 24), 160, 35);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.2, 0.9, 1);
  return sprite;
}

/** Compact 3D Fuel Canopy spawned at real OSM `amenity=fuel` coordinates */
function makeOsmFuelProp(x: number, z: number, name?: string): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.45, 3.2),
    new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.45 })
  );
  roof.position.y = 3.4;
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(4.5, 0.18, 3.3),
    new THREE.MeshStandardMaterial({ color: '#FACC15', emissive: '#FACC15', emissiveIntensity: 0.4 })
  );
  trim.position.y = 3.15;
  const pump = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 1.4, 0.55),
    new THREE.MeshStandardMaterial({ color: '#F8FAFC' })
  );
  pump.position.y = 0.7;
  g.add(roof, trim, pump);

  const label = makeFloatingLabel(`⛽ ${name || 'Filling Station'}`, '#FACC15');
  label.position.y = 4.6;
  g.add(label);
  return g;
}

/** Compact 3D Market Stall spawned at real OSM `amenity=marketplace` or `shop` coordinates */
function makeOsmMarketProp(x: number, z: number, color: string, name?: string): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8),
    new THREE.MeshStandardMaterial({ color: '#94A3B8' })
  );
  pole.position.y = 1.15;
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(1.5, 0.65, 8),
    new THREE.MeshStandardMaterial({ color, roughness: 0.6 })
  );
  shade.position.y = 2.4;
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.72, 0.8),
    new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.85 })
  );
  table.position.y = 0.36;
  g.add(pole, shade, table);

  if (name) {
    const label = makeFloatingLabel(`🛒 ${name}`, '#10B981');
    label.position.y = 3.5;
    g.add(label);
  }
  return g;
}

/**
 * Fetches real roads, building footprints, fuel stations, markets/shops, and 3x3 Esri satellite tiles
 * within ~320m of (lat, lng) and places them at (offsetX, offsetZ) in continuous 3D world space!
 */
export async function buildOsmNeighborhood3D(
  lat: number,
  lng: number,
  offsetX = 0,
  offsetZ = 0
): Promise<Osm3DResult | null> {
  const radiusMeters = 320;
  const query = `[out:json][timeout:8];(
    way["building"](around:${radiusMeters},${lat},${lng});
    way["highway"](around:${radiusMeters},${lat},${lng});
    node["amenity"~"fuel|marketplace|place_of_worship"](around:${radiusMeters},${lat},${lng});
    node["shop"](around:${radiusMeters},${lat},${lng});
  );(._;>;);out body;`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7500);

  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return null;

    const data = (await res.json()) as OsmResponse;
    const nodeMap = new Map<number, OsmNode>();
    const ways: OsmWay[] = [];
    const poiNodes: OsmNode[] = [];

    for (const el of data.elements) {
      if (el.type === 'node') {
        nodeMap.set(el.id, el);
        if (el.tags && (el.tags.amenity || el.tags.shop)) {
          poiNodes.push(el);
        }
      } else if (el.type === 'way') {
        ways.push(el);
      }
    }

    const metersPerLat = 111320;
    const metersPerLng = 111320 * Math.cos((lat * Math.PI) / 180);
    const scale = 0.28;

    const toLocal = (nLat: number, nLon: number) => ({
      x: (nLon - lng) * metersPerLng * scale,
      z: -(nLat - lat) * metersPerLat * scale,
    });

    const isClearOfCoreCorridor = (cx: number, cz: number): boolean => {
      // Only keep a small 5.5m doorstep clearing right at spawn (0, 0) so your REAL Nigerian city fills the entire world!
      if (Math.hypot(offsetX, offsetZ) <= 10 && Math.hypot(cx, cz) < 5.5) return false;
      return true;
    };

    const group = new THREE.Group();
    group.position.set(offsetX, 0, offsetZ);
    const colliders: SolidCollider[] = [];
    const hotspots: WorldHotspot[] = [];
    const majorRoads: RoadSegment[] = [];
    const residentialParking: { x: number; z: number; yaw: number }[] = [];
    const streetNamesSet = new Set<string>();
    let buildingCount = 0;
    let roadCount = 0;
    let fuelCount = 0;
    let marketCount = 0;

    const makePoiBeacon = (color: string, bx: number, bz: number) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.55, 24),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(bx, 0.06, bz);
      return ring;
    };

    // (Blurry low-res ground satellite tiles removed from 3D floor for crisp Lagos Life daylight clarity;
    //  sharp labeled Satellite View remains live inside the Map overlay!)

    const wallPalette = ['#E5D3B3', '#D4B996', '#C8A986', '#DDD0B8', '#BFA58A'];
    const roofPalette = ['#8C4A32', '#64748B', '#7C3A21', '#475569'];
    const wallMats = wallPalette.map(
      (hex) => new THREE.MeshStandardMaterial({ map: makeFacadeTexture(hex), roughness: 0.85 })
    );
    const roofMats = roofPalette.map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          map: makeCorrugatedRoofTexture(hex),
          roughness: 0.7,
          metalness: 0.2,
        })
    );
    const stallColors = ['#EF4444', '#10B981', '#F59E0B', '#3B82F6'];
    const roadMat = new THREE.MeshStandardMaterial({ color: '#57534E', roughness: 0.88 });

    // 1. REAL OSM BUILDINGS & ROADS
    for (const way of ways) {
      const pts = way.nodes
        .map((id) => nodeMap.get(id))
        .filter((n): n is OsmNode => Boolean(n))
        .map((n) => toLocal(n.lat, n.lon));

      if (pts.length < 2) continue;

      if (way.tags?.building && pts.length >= 3 && buildingCount < 190) {
        const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
        const cz = pts.reduce((s, p) => s + p.z, 0) / pts.length;
        if (!isClearOfCoreCorridor(cx, cz)) continue;

        // Compute footprint bounds and keep the main playable avenues 100% clear of blocking walls!
        const xs = pts.map((p) => p.x);
        const zs = pts.map((p) => p.z);
        const bMinX = Math.min(...xs);
        const bMaxX = Math.max(...xs);
        const bMinZ = Math.min(...zs);
        const bMaxZ = Math.max(...zs);
        const bW = bMaxX - bMinX;
        const bD = bMaxZ - bMinZ;
        const overlapsMainRoad =
          Math.hypot(offsetX, offsetZ) <= 10 &&
          ((bMinZ < 4.9 && bMaxZ > -4.9 && bMaxX > -85 && bMinX < 85) ||
            (bMinX < 4.4 && bMaxX > -4.4 && bMaxZ > -85 && bMinZ < 85));
        if (overlapsMainRoad) continue;

        const shape = new THREE.Shape();
        shape.moveTo(pts[0].x, -pts[0].z);
        for (let i = 1; i < pts.length; i++) {
          shape.lineTo(pts[i].x, -pts[i].z);
        }
        shape.closePath();

        const levels = Number(way.tags['building:levels'] ?? 0);
        const height = levels > 0 ? Math.min(9, levels * 2.2) : 2.2 + (buildingCount % 3) * 1.1;

        const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
        geo.rotateX(-Math.PI / 2);

        const mesh = new THREE.Mesh(geo, [
          roofMats[buildingCount % roofMats.length],
          wallMats[buildingCount % wallMats.length],
        ]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);

        // Solid colliders for ALL OSM buildings (compact & large inner core) so nobody walks/drives into buildings!
        if (bW > 1.6 && bD > 1.6) {
          const inset = bW >= 14 || bD >= 14 ? 1.4 : 0.55;
          if (bW > inset * 2 + 0.5 && bD > inset * 2 + 0.5) {
            colliders.push({
              minX: offsetX + bMinX + inset,
              maxX: offsetX + bMaxX - inset,
              minZ: offsetZ + bMinZ + inset,
              maxZ: offsetZ + bMaxZ - inset,
            });
          }
        }
        buildingCount++;
      }

      if (way.tags?.highway && roadCount < 85) {
        if (way.tags.name) streetNamesSet.add(way.tags.name);

        const hw = way.tags.highway;
        const isBridge = way.tags.bridge === 'yes';
        const isExpress = hw === 'motorway' || hw === 'trunk';
        const isMajor =
          isExpress || hw === 'primary' || hw === 'secondary' || hw === 'tertiary';
        const isResidential =
          hw === 'residential' || hw === 'unclassified' || hw === 'living_street' || hw === 'service';
        const roadWidth = isExpress ? 3.4 : hw === 'primary' ? 2.6 : hw === 'secondary' ? 2.0 : hw === 'tertiary' ? 1.8 : 1.4;
        const railMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.5 });

        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const segLen = Math.hypot(b.x - a.x, b.z - a.z);
          if (segLen < 0.4) continue;
          const angle = -Math.atan2(b.z - a.z, b.x - a.x);
          const midX = (a.x + b.x) / 2;
          const midZ = (a.z + b.z) / 2;

          // Record real OSM major road segments for AI traffic (cars ONLY drive on major roads!)
          if (isMajor && segLen >= 3.2) {
            majorRoads.push({
              ax: offsetX + a.x,
              az: offsetZ + a.z,
              bx: offsetX + b.x,
              bz: offsetZ + b.z,
              length: segLen,
              isMajor: true,
              name: way.tags.name,
            });
          } else if (isResidential && segLen >= 4.0 && residentialParking.length < 4 && i === 0) {
            // Save quiet residential curbside parking spot for an owner's car (never through-traffic!)
            residentialParking.push({
              x: offsetX + midX,
              z: offsetZ + midZ,
              yaw: angle,
            });
          }

          if (isBridge) {
            // Render real Nigerian Bridges / Flyovers (e.g. Mile 2 Bridge, Third Mainland, Ojota Flyover) with deck & yellow rails!
            const deck = new THREE.Mesh(
              new THREE.BoxGeometry(segLen, 0.35, roadWidth + 0.4),
              roadMat
            );
            deck.position.set(midX, 0.25, midZ);
            deck.rotation.y = angle;
            group.add(deck);

            [-roadWidth / 2 - 0.15, roadWidth / 2 + 0.15].forEach((rz) => {
              const rail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.45, 0.12), railMat);
              rail.position.set(
                midX - Math.sin(angle) * rz,
                0.6,
                midZ - Math.cos(angle) * rz
              );
              rail.rotation.y = angle;
              group.add(rail);
            });

            if (i === 0 && way.tags.name) {
              const sign = makeFloatingLabel(`🌉 ${way.tags.name}`, '#FACC15');
              sign.position.set(midX, 3.2, midZ);
              group.add(sign);
            }
          } else {
            const seg = new THREE.Mesh(new THREE.PlaneGeometry(segLen, roadWidth), roadMat);
            seg.rotation.x = -Math.PI / 2;
            seg.rotation.z = angle;
            seg.position.set(midX, isExpress ? 0.018 : 0.015, midZ);
            seg.receiveShadow = true;
            group.add(seg);

            if (i === 0 && isExpress && way.tags.name) {
              const sign = makeFloatingLabel(`🛣️ ${way.tags.name}`, '#38BDF8');
              sign.position.set(midX, 3.0, midZ);
              group.add(sign);
            }
          }
        }
        roadCount++;
      }
    }

    // 2. REAL OSM FUEL STATIONS & MARKETS / SHOPS WITH 3D LABELS!
    for (const poi of poiNodes) {
      const { x, z } = toLocal(poi.lat, poi.lon);
      if (Math.abs(x) > 85 || Math.abs(z) > 85) continue;
      if (!isClearOfCoreCorridor(x, z)) continue;

      if (poi.tags?.amenity === 'fuel' && fuelCount < 6) {
        const fuelName = poi.tags.name || poi.tags.brand || 'Filling Station';
        group.add(makeOsmFuelProp(x, z, fuelName));
        const beacon = makePoiBeacon('#EF4444', x, z + 2.6);
        group.add(beacon);
        hotspots.push({
          id: 'osm-fuel',
          label: `⛽ ${fuelName}`,
          emoji: '⛽',
          subtitle: 'Real neighborhood filling station — check fuel price & street mood',
          x: offsetX + x,
          z: offsetZ + z + 2.6,
          radius: 4.5,
          beacon,
        });
        colliders.push({
          minX: offsetX + x - 2.1,
          maxX: offsetX + x + 2.1,
          minZ: offsetZ + z - 1.5,
          maxZ: offsetZ + z + 1.5,
        });
        fuelCount++;
      } else if ((poi.tags?.amenity === 'marketplace' || poi.tags?.shop) && marketCount < 14) {
        const shopName = poi.tags?.name || (poi.tags?.amenity === 'marketplace' ? 'Local Market' : 'Neighborhood Shop');
        group.add(
          makeOsmMarketProp(
            x,
            z,
            stallColors[marketCount % stallColors.length],
            marketCount < 8 ? shopName : undefined
          )
        );
        if (marketCount < 8) {
          const beacon = makePoiBeacon('#10B981', x, z + 1.9);
          group.add(beacon);
          hotspots.push({
            id: 'osm-market',
            label: `🛒 ${shopName}`,
            emoji: '🛒',
            subtitle: 'Real local shop/market — buy food, hustle, or hear street gist',
            x: offsetX + x,
            z: offsetZ + z + 1.9,
            radius: 3.8,
            beacon,
          });
        }
        colliders.push({
          minX: offsetX + x - 0.85,
          maxX: offsetX + x + 0.85,
          minZ: offsetZ + z - 0.65,
          maxZ: offsetZ + z + 0.65,
        });
        marketCount++;
      }
    }

    // Clean sunlit Lagos Life material palette on streamed real Nigerian OSM buildings (no harsh black ink clutter!)
    applyAfroComicStyle(group, { addInkEdges: false });

    return {
      group,
      buildingCount,
      roadCount,
      fuelCount,
      marketCount,
      colliders,
      hotspots,
      majorRoads,
      residentialParking,
      streetNames: Array.from(streetNamesSet).slice(0, 4),
    };
  } catch {
    clearTimeout(timeout);
    return null;
  }
}
