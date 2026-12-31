export interface BallotOptionConfig {
  id: 'd6p-c1' | 'd6p-c2' | 'd6p-c3' | 'd6p-c4';
  emoji: string;
  title: string;
  sub: string;
}

/**
 * Single clean file to configure Polling Unit 014 ballot choices.
 * Edit titles or subtitles here anytime without touching the 3D engine.
 */
export const BALLOT_OPTIONS: BallotOptionConfig[] = [
  {
    id: 'd6p-c1',
    emoji: '📐',
    title: 'Systems Technocrat',
    sub: 'Data, institutions & long-term economic math',
  },
  {
    id: 'd6p-c2',
    emoji: '🤲',
    title: 'Grassroots Relief',
    sub: 'Immediate subsidies, welfare & street cushion',
  },
  {
    id: 'd6p-c3',
    emoji: '⚡',
    title: 'Anti-System Disruptor',
    sub: 'Break old cartels & push a fresh movement',
  },
  {
    id: 'd6p-c4',
    emoji: '🛡️',
    title: 'Security Stronghand',
    sub: 'Order, discipline & tough national command',
  },
];
