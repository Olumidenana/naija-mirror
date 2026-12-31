export type HeadwearStyle =
  | 'afro'
  | 'braids'
  | 'gele'
  | 'lowcut'
  | 'fila'
  | 'zanna'
  | 'redcap'
  | 'bucket';
export type OutfitStyle = 'tech' | 'native' | 'corporate' | 'nysc';
export type BodyBuild = 'slim' | 'athletic' | 'broad';
export type AvatarExpression = 'smile' | 'serious' | 'stressed' | 'surprised' | 'sleepy';
export type LifeRole = 'worker' | 'business' | 'tech' | 'nysc' | 'student' | 'educator';

export interface AvatarConfig {
  skinTone: string;
  headwear: HeadwearStyle;
  outfit: OutfitStyle;
  outfitColor: string;
  bodyBuild?: BodyBuild;
  expression?: AvatarExpression;
  role?: LifeRole;
}

export const LIFE_ROLE_OPTIONS: { id: LifeRole; label: string; emoji: string; sub: string }[] = [
  { id: 'worker', label: 'Working Man/Woman', emoji: '💼', sub: '9–5 Salary & Rent' },
  { id: 'business', label: 'Trader / Founder', emoji: '🏪', sub: 'Market, FX & Diesel' },
  { id: 'tech', label: 'Tech / Creative', emoji: '💻', sub: 'Remote Hustle & Power' },
  { id: 'educator', label: 'Lecturer / Medic', emoji: '🩺', sub: 'Public Institutions' },
  { id: 'student', label: 'Uni Student', emoji: '📚', sub: 'Campus → Graduation' },
  { id: 'nysc', label: 'NYSC Corper', emoji: '🇳🇬', sub: '12 Months → POP' },
];

export const SKIN_TONES = [
  { id: 'deep', label: 'Deep', hex: '#3E2216' },
  { id: 'rich', label: 'Rich', hex: '#5C3422' },
  { id: 'warm', label: 'Warm', hex: '#7C4830' },
  { id: 'caramel', label: 'Caramel', hex: '#A46A49' },
];

export const HEADWEAR_OPTIONS: { id: HeadwearStyle; label: string; emoji: string }[] = [
  { id: 'afro', label: 'Afro', emoji: '🦱' },
  { id: 'braids', label: 'Braids', emoji: '👩🏾‍🦱' },
  { id: 'gele', label: 'Gele', emoji: '👑' },
  { id: 'lowcut', label: 'Lowcut', emoji: '💈' },
  { id: 'fila', label: 'Fila', emoji: '🎩' },
  { id: 'zanna', label: 'Zanna', emoji: '🟢' },
  { id: 'redcap', label: 'Red Cap', emoji: '🧢' },
  { id: 'bucket', label: 'Bucket', emoji: '👒' },
];

export const BODY_OPTIONS: { id: BodyBuild; label: string }[] = [
  { id: 'slim', label: 'Slim' },
  { id: 'athletic', label: 'Athletic' },
  { id: 'broad', label: 'Broad' },
];

export const EXPRESSION_OPTIONS: { id: AvatarExpression; label: string; emoji: string }[] = [
  { id: 'smile', label: 'Smile', emoji: '😊' },
  { id: 'serious', label: 'Serious', emoji: '😐' },
  { id: 'stressed', label: 'Stressed', emoji: '😤' },
  { id: 'surprised', label: 'Surprised', emoji: '😮' },
  { id: 'sleepy', label: 'Tired', emoji: '😴' },
];

export const OUTFIT_OPTIONS: { id: OutfitStyle; label: string; emoji: string; defaultColor: string }[] = [
  { id: 'tech', label: 'Tech Hoodie', emoji: '💻', defaultColor: '#10B981' },
  { id: 'native', label: 'Native/Agbada', emoji: '✨', defaultColor: '#FACC15' },
  { id: 'corporate', label: '9–5 Suit', emoji: '💼', defaultColor: '#1E293B' },
  { id: 'nysc', label: 'NYSC Khaki', emoji: '🇳🇬', defaultColor: '#4D7C0F' },
];

export const OUTFIT_COLORS = [
  { label: 'Naija Green', hex: '#10B981' },
  { label: 'Danfo Gold', hex: '#FACC15' },
  { label: 'Royal Blue', hex: '#2563EB' },
  { label: 'Crimson', hex: '#DC2626' },
  { label: 'Onyx', hex: '#1E293B' },
];

export const DEFAULT_AVATAR: AvatarConfig = {
  skinTone: '#5C3422',
  headwear: 'afro',
  outfit: 'tech',
  outfitColor: '#10B981',
  bodyBuild: 'athletic',
  expression: 'smile',
  role: 'worker',
};

export function randomizeAvatar(): AvatarConfig {
  const skin = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)].hex;
  const headwear = HEADWEAR_OPTIONS[Math.floor(Math.random() * HEADWEAR_OPTIONS.length)].id;
  const outfitObj = OUTFIT_OPTIONS[Math.floor(Math.random() * OUTFIT_OPTIONS.length)];
  const color = OUTFIT_COLORS[Math.floor(Math.random() * OUTFIT_COLORS.length)].hex;
  const bodyBuild = BODY_OPTIONS[Math.floor(Math.random() * BODY_OPTIONS.length)].id;
  return {
    skinTone: skin,
    headwear,
    outfit: outfitObj.id,
    outfitColor: outfitObj.id === 'nysc' ? outfitObj.defaultColor : color,
    bodyBuild,
    expression: 'smile',
  };
}
