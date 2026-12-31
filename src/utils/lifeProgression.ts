import { LifeRole, OutfitStyle } from '../types/avatar';

export interface PersistentLifeState {
  month: number; // 1..12+ (Tracks real Nigerian career & life milestones!)
  graduatedPop: boolean;
  role: LifeRole;
  roleLabel: string;
}

const STORAGE_KEY = 'naija_mirror_life_v2';

export function getRoleLabel(role: LifeRole, graduatedPop: boolean): string {
  switch (role) {
    case 'nysc':
      return graduatedPop ? 'Ex-Corper (POP 🎓)' : 'NYSC Corper';
    case 'student':
      return graduatedPop ? 'Graduate 🎓' : 'Uni Student';
    case 'educator':
      return 'Lecturer / Medic';
    case 'business':
      return 'Business Owner';
    case 'tech':
      return 'Tech Builder';
    case 'worker':
    default:
      return graduatedPop ? 'Senior Pro 💼' : 'Working Pro';
  }
}

export function inferRoleFromOutfit(outfit: OutfitStyle, explicitRole?: LifeRole): LifeRole {
  if (explicitRole) return explicitRole;
  if (outfit === 'nysc') return 'nysc';
  if (outfit === 'tech') return 'tech';
  if (outfit === 'corporate') return 'worker';
  return 'business';
}

export function loadPersistentLife(
  outfit: OutfitStyle,
  explicitRole?: LifeRole
): PersistentLifeState {
  const activeRole = inferRoleFromOutfit(outfit, explicitRole);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistentLifeState>;
      const month = Math.max(1, Number(parsed.month) || 1);
      const graduatedPop = Boolean(parsed.graduatedPop);
      return {
        month,
        graduatedPop,
        role: activeRole,
        roleLabel: getRoleLabel(activeRole, graduatedPop),
      };
    }
  } catch {
    // Ignore storage error gracefully
  }
  return {
    month: 1,
    graduatedPop: false,
    role: activeRole,
    roleLabel: getRoleLabel(activeRole, false),
  };
}

export function savePersistentLife(state: PersistentLifeState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
