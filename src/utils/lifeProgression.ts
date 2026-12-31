import { OutfitStyle } from '../types/avatar';

export interface PersistentLifeState {
  month: number; // 1..12+ (Month 12 triggers NYSC POP if Corper!)
  graduatedPop: boolean;
  roleLabel: string;
}

const STORAGE_KEY = 'naija_mirror_life_v1';

export function getRoleLabel(outfit: OutfitStyle, graduatedPop: boolean): string {
  if (outfit === 'nysc') return graduatedPop ? 'Ex-Corper (POP 🎓)' : 'NYSC Corper';
  if (outfit === 'tech') return 'Tech Builder';
  if (outfit === 'corporate') return 'Corporate Pro';
  return 'Entrepreneur';
}

export function loadPersistentLife(outfit: OutfitStyle): PersistentLifeState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistentLifeState>;
      const month = Math.max(1, Number(parsed.month) || 1);
      const graduatedPop = Boolean(parsed.graduatedPop);
      return {
        month,
        graduatedPop,
        roleLabel: getRoleLabel(outfit, graduatedPop),
      };
    }
  } catch {
    // Ignore storage error gracefully
  }
  return {
    month: 1,
    graduatedPop: false,
    roleLabel: getRoleLabel(outfit, false),
  };
}

export function savePersistentLife(state: PersistentLifeState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
