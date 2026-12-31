export interface VisibleStats {
  /** Mental Battery / Peace of Mind (0-100) */
  energy: number;
  /** Hustle / Financial Cushion (0-100) */
  naira: number;
  /** Social Clout / Community Standing (0-100) */
  clout: number;
}

export interface MentalAxes {
  /** Critical thinking & fact-checking vs. social media outrage/rumors (0-100) */
  signalClarity: number;
  /** Adaptive coping & stress bandwidth vs. burnout/hyper-vigilance (0-100) */
  mentalResilience: number;
  /** Internal locus of control vs. learned helplessness (0-100) */
  agency: number;
  /** Healthy emotional boundaries vs. guilt/tribal conformity (0-100) */
  boundaries: number;
}

export interface CivicAxes {
  /** Policy & track-record orientation vs. charisma/identity loyalty (0-100) */
  policyFocus: number;
  /** Patience for structural long-term reform vs. urgent short-term relief (0-100) */
  longTermism: number;
  /** Belief in institutions & due process vs. radical anti-establishment disruption (0-100) */
  institutionalTrust: number;
  /** Active civic participation vs. disillusioned apathy/exit (0-100) */
  civicGrit: number;
}

export interface ChoiceImpact {
  visible: Partial<VisibleStats>;
  mental: Partial<MentalAxes>;
  civic: Partial<CivicAxes>;
}

export type ChoiceTag =
  | 'noise-prone'
  | 'signal-seeker'
  | 'burnout-risk'
  | 'boundary-keeper'
  | 'populist-lean'
  | 'institutional-lean'
  | 'disruptor-lean'
  | 'apathetic-lean'
  | 'non-voter';

export interface Choice {
  id: string;
  emoji: string;
  label: string;
  sublabel?: string;
  consequence: string;
  impact: ChoiceImpact;
  tag?: ChoiceTag;
}

export type SceneFormat = 'street' | 'whatsapp' | 'timeline' | 'breaking' | 'polling';

export type SceneVisual =
  | 'danfo'
  | 'whatsapp'
  | 'timeline'
  | 'nepa'
  | 'japa'
  | 'breaking'
  | 'flood'
  | 'polling'
  | 'sunset';

export interface ChatMessage {
  sender: string;
  role?: string;
  text: string;
  time: string;
  isForwarded?: boolean;
  isVoiceNote?: boolean;
  voiceDuration?: string;
}

export interface TimelinePost {
  author: string;
  handle: string;
  verified?: boolean;
  content: string;
  likes: string;
  reposts: string;
  replies: string;
  timestamp: string;
}

export interface Scenario {
  id: string;
  day: number;
  dayLabel: string;
  time: string;
  location: string;
  format: SceneFormat;
  visual: SceneVisual;
  badge: string;
  title: string;
  narrative: string;
  chatGroupName?: string;
  chatMembers?: string;
  messages?: ChatMessage[];
  posts?: TimelinePost[];
  breakingHeadline?: string;
  breakingSubtext?: string;
  choices: Choice[];
}

export interface DecisionRecord {
  scenarioId: string;
  choiceId: string;
  choiceLabel: string;
  durationMs: number;
  tag?: ChoiceTag;
}

export interface ReceiptInsight {
  kicker: string;
  headline: string;
  detail: string;
  tone: 'contradiction' | 'exposed' | 'strength';
}

export interface ArchetypeProfile {
  id: string;
  emoji: string;
  title: string;
  tagline: string;
  accentColor: string;
  summary: string;
  hiddenStrength: string;
  blindSpot: string;
}

export interface VoterAlignment {
  id: string;
  candidateProfileTitle: string;
  subtitle: string;
  voteLikelihood: number;
  voterStatus: 'Locked-In Voter' | 'Reluctant Voter' | '50/50 Fence-Sitter' | 'Likely Non-Voter / Boycott';
  whatYouActuallyPrioritize: string[];
  socialMediaVsReality: string;
  ballotTendency: string;
}

export interface GrowthArea {
  axis: string;
  title: string;
  diagnosis: string;
  habit: string;
  score: number;
}

export type NigeriaZone =
  | 'sw'
  | 'nc'
  | 'nw'
  | 'se'
  | 'ss'
  | 'ne'
  | 'diaspora';

export type PlayerHustle = 'tech' | 'business' | 'student' | 'salary';

export interface ZoneProfile {
  id: NigeriaZone;
  label: string;
  shortLabel: string;
  commuteLocation: string;
  commuteContext: string;
  homeLocation: string;
  hangoutLocation: string;
  localIssueTitle: string;
  localIssueNarrative: string;
  pollingLocation: string;
  aftermathLocation: string;
  transitName: string;
}

export interface MirrorReport {
  archetype: ArchetypeProfile;
  voterAlignment: VoterAlignment;
  receipts: ReceiptInsight[];
  mental: MentalAxes;
  civic: CivicAxes;
  visible: VisibleStats;
  instinctStyle: {
    label: string;
    avgSeconds: number;
    insight: string;
  };
  mentalCapacityIndex: number;
  noiseImmunityScore: number;
  growthAreas: GrowthArea[];
}
