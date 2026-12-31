import { ChoiceImpact, ChoiceTag, SceneVisual } from '../types/game';

export interface SwipeOption {
  stamp: string;
  label: string;
  reaction: string;
  impact: ChoiceImpact;
  tag?: ChoiceTag;
}

export interface SwipeCardData {
  id: string;
  day: number;
  dayLabel: string;
  badge: string;
  visual: SceneVisual;
  speaker: string;
  prompt: string;
  left: SwipeOption;
  right: SwipeOption;
}

export const SWIPE_DECK: SwipeCardData[] = [
  {
    id: 'd1-commute',
    day: 1,
    dayLabel: 'Mon',
    badge: 'MORNING RUSH',
    visual: 'danfo',
    speaker: '🚌 Angry Passenger',
    prompt: '“Transport fare just doubled! Until we scatter everything, Naija can never work!”',
    left: {
      stamp: 'NOISE! 🎧',
      label: 'Plug in earphones & protect your peace',
      reaction: 'Afrobeats on. Blood pressure flat. Peace +10 🔋',
      impact: {
        visible: { energy: 10, clout: -4 },
        mental: { mentalResilience: 12, boundaries: 10 },
        civic: { civicGrit: -6 },
      },
      tag: 'boundary-keeper',
    },
    right: {
      stamp: 'SPEAK UP 🗣️',
      label: '“Citizens’ mindset matters too, abeg!”',
      reaction: 'Half the bus nods. Sharp mind, slight battery tax.',
      impact: {
        visible: { energy: -6, clout: 10 },
        mental: { agency: 14, signalClarity: 8 },
        civic: { policyFocus: 10, civicGrit: 12 },
      },
      tag: 'institutional-lean',
    },
  },
  {
    id: 'd1-uncle',
    day: 1,
    dayLabel: 'Mon',
    badge: 'FAMILY WHATSAPP',
    visual: 'whatsapp',
    speaker: '📲 Uncle Femi (Admin)',
    prompt: '“FORWARDED MANY TIMES: Secret Abuja deal leaked!! Share to 10 groups before they delete it!!”',
    left: {
      stamp: 'FACT-CHECK 🔎',
      label: 'Drop proof it’s fake news from 2019',
      reaction: 'Dead silence in the group. Two cousins DM “Thank you!!”',
      impact: {
        visible: { energy: -6, clout: -6 },
        mental: { signalClarity: 18, boundaries: 14 },
        civic: { policyFocus: 14, civicGrit: 8 },
      },
      tag: 'signal-seeker',
    },
    right: {
      stamp: 'FORWARD IT 🔥',
      label: 'Send to friends: “Abeg is this true?? 😳”',
      reaction: 'Group chat catches fire! High gist, zero facts.',
      impact: {
        visible: { energy: -4, clout: 10 },
        mental: { signalClarity: -16, mentalResilience: -6 },
        civic: { policyFocus: -12 },
      },
      tag: 'noise-prone',
    },
  },
  {
    id: 'd3-japa',
    day: 3,
    dayLabel: 'Wed',
    badge: 'JAPA TALK',
    visual: 'japa',
    speaker: '✈️ Tunde (Just Got UK Visa)',
    prompt: '“Guy, stop stressing over PVC and Naija elections. Build your exit and leave!”',
    left: {
      stamp: 'CHECK OUT 🧳',
      label: '“True talk. My passport comes first.”',
      reaction: 'Quiet relief. Protecting yourself feels safer than hoping.',
      impact: {
        visible: { energy: 6, naira: 4 },
        mental: { boundaries: 6 },
        civic: { civicGrit: -20, institutionalTrust: -12 },
      },
      tag: 'non-voter',
    },
    right: {
      stamp: 'STILL CARE 🇳🇬',
      label: '“Even if I travel, I’m still voting.”',
      reaction: 'Respect earned. Rooted without being naive.',
      impact: {
        visible: { energy: 4, clout: 8 },
        mental: { agency: 12, mentalResilience: 8 },
        civic: { civicGrit: 16, longTermism: 10 },
      },
      tag: 'institutional-lean',
    },
  },
  {
    id: 'd3-blacktax',
    day: 3,
    dayLabel: 'Wed',
    badge: 'BLACK TAX ALERT',
    visual: 'whatsapp',
    speaker: '💸 Cousin Chidi',
    prompt: '“My boss! Abeg send ₦85k tonight for one quick deal. Na only you fit help me 🙏”',
    left: {
      stamp: 'SET LIMITS 🛡️',
      label: 'Send ₦20k you can spare & hold your boundary',
      reaction: 'Your health fund stays intact. Sleep like a baby.',
      impact: {
        visible: { energy: 10, naira: -4, clout: 4 },
        mental: { boundaries: 18, mentalResilience: 10 },
        civic: { longTermism: 6 },
      },
      tag: 'boundary-keeper',
    },
    right: {
      stamp: 'SEND ₦85K 😭',
      label: 'Transfer everything so nobody calls you stingy',
      reaction: '“Odogwu!!” for 90 seconds. Bank balance weeping.',
      impact: {
        visible: { energy: -14, naira: -24, clout: 12 },
        mental: { boundaries: -18, mentalResilience: -12 },
        civic: {},
      },
      tag: 'burnout-risk',
    },
  },
  {
    id: 'd4-economy',
    day: 4,
    dayLabel: 'Thu',
    badge: 'ECONOMIC CLASH',
    visual: 'breaking',
    speaker: '📺 National Debate',
    prompt: 'Pick one: Painful structural reform now for a stable future, OR immediate subsidies & cash relief today?',
    left: {
      stamp: 'RELIEF NOW 🍲',
      label: 'People must survive today before 5-year plans!',
      reaction: 'Street reality first. Theory doesn’t buy garri.',
      impact: {
        visible: { energy: 4, clout: 6 },
        mental: { mentalResilience: 4 },
        civic: { longTermism: -18, policyFocus: 4 },
      },
      tag: 'populist-lean',
    },
    right: {
      stamp: 'HARD MATH 🏗️',
      label: 'Fix the foundation now — no more painkillers.',
      reaction: 'Unpopular on X, deeply disciplined under the hood.',
      impact: {
        visible: { energy: -2 },
        mental: { signalClarity: 10 },
        civic: { longTermism: 20, policyFocus: 16, institutionalTrust: 10 },
      },
      tag: 'institutional-lean',
    },
  },
  {
    id: 'd5-local',
    day: 5,
    dayLabel: 'Fri',
    badge: 'STREET REALITY',
    visual: 'flood',
    speaker: '🌧️ Street Chairman',
    prompt: 'Your area needs ₦5,000 each before heavy rain hits. Wait for LGA Chairman or fix it ourselves?',
    left: {
      stamp: 'DIY QUIETLY 🔧',
      label: 'Pay ₦5k & ignore govt — “Nobody listens.”',
      reaction: 'Classic Naija survival: you are your own government.',
      impact: {
        visible: { energy: 4, naira: -6, clout: 6 },
        mental: { agency: 10 },
        civic: { institutionalTrust: -12, civicGrit: -4 },
      },
      tag: 'populist-lean',
    },
    right: {
      stamp: 'FIX + DEMAND ✊',
      label: 'Pay ₦5k AND drag the Councillor with a petition',
      reaction: 'Street cleared AND leadership put on notice!',
      impact: {
        visible: { energy: -6, naira: -6, clout: 12 },
        mental: { agency: 18 },
        civic: { civicGrit: 16, institutionalTrust: 12 },
      },
      tag: 'institutional-lean',
    },
  },
  {
    id: 'd5-rumor',
    day: 5,
    dayLabel: 'Fri',
    badge: 'ELECTION EVE',
    visual: 'whatsapp',
    speaker: '🔥 Alumni Group',
    prompt: '“Stay indoors tomorrow o! Results are already written. Don’t waste your Saturday in the sun.”',
    left: {
      stamp: 'STAY HOME 🚪',
      label: 'Silence alarm — “My one vote won’t change it.”',
      reaction: 'Safe indoors… yet scrolling results feels hollow.',
      impact: {
        visible: { energy: 10, clout: -4 },
        mental: { agency: -12 },
        civic: { civicGrit: -22, institutionalTrust: -10 },
      },
      tag: 'non-voter',
    },
    right: {
      stamp: 'SHOW UP ⏰',
      label: 'Set 6:30 AM alarm & go with 3 neighbors!',
      reaction: 'Smart safety in numbers. Fear didn’t win tonight.',
      impact: {
        visible: { energy: 4, clout: 10 },
        mental: { signalClarity: 12, agency: 14 },
        civic: { civicGrit: 20, institutionalTrust: 8 },
      },
      tag: 'signal-seeker',
    },
  },
];
