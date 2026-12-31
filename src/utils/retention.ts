const UNLOCKS_KEY = 'naija-mirror-unlocks-v1';

export interface PlayerUnlocks {
  archetypes: string[];
  runs: number;
}

export function getUnlocks(): PlayerUnlocks {
  if (typeof window === 'undefined') return { archetypes: [], runs: 0 };
  try {
    const raw = window.localStorage.getItem(UNLOCKS_KEY);
    if (!raw) return { archetypes: [], runs: 0 };
    const parsed = JSON.parse(raw) as Partial<PlayerUnlocks>;
    return {
      archetypes: Array.isArray(parsed.archetypes) ? parsed.archetypes : [],
      runs: typeof parsed.runs === 'number' ? parsed.runs : 0,
    };
  } catch {
    return { archetypes: [], runs: 0 };
  }
}

export function recordUnlock(archetypeId: string): PlayerUnlocks {
  const current = getUnlocks();
  const nextArchetypes = current.archetypes.includes(archetypeId)
    ? current.archetypes
    : [...current.archetypes, archetypeId];
  const updated: PlayerUnlocks = {
    archetypes: nextArchetypes,
    runs: current.runs + 1,
  };
  try {
    window.localStorage.setItem(UNLOCKS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export interface FriendChallenge {
  name: string;
  archetype: string;
  shield: number;
}

export function readFriendChallenge(): FriendChallenge | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const name = params.get('from');
  const archetype = params.get('arch');
  const shield = Number(params.get('shield'));
  if (!name || !archetype) return null;
  return {
    name: name.slice(0, 24),
    archetype: archetype.slice(0, 40),
    shield: Number.isFinite(shield) ? shield : 70,
  };
}

export function buildChallengeUrl(name: string, archetype: string, shield: number): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('from', name);
  url.searchParams.set('arch', archetype);
  url.searchParams.set('shield', String(shield));
  return url.toString();
}
