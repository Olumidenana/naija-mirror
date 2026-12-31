import {
  ArchetypeProfile,
  CivicAxes,
  DecisionRecord,
  GrowthArea,
  MentalAxes,
  MirrorReport,
  ReceiptInsight,
  VisibleStats,
  VoterAlignment,
} from '../types/game';

export const INITIAL_VISIBLE: VisibleStats = {
  energy: 72,
  naira: 65,
  clout: 50,
};

export const INITIAL_MENTAL: MentalAxes = {
  signalClarity: 50,
  mentalResilience: 50,
  agency: 50,
  boundaries: 50,
};

export const INITIAL_CIVIC: CivicAxes = {
  policyFocus: 50,
  longTermism: 50,
  institutionalTrust: 50,
  civicGrit: 50,
};

export const clamp = (val: number, min = 5, max = 98): number =>
  Math.max(min, Math.min(max, Math.round(val)));

const ARCHETYPES: Record<string, ArchetypeProfile> = {
  quietStrategist: {
    id: 'quiet-strategist',
    emoji: '♟️',
    title: 'The Quiet Strategist',
    tagline: 'High signal. Low drama. You read the chessboard while the timeline fights over noise.',
    accentColor: '#10B981',
    summary:
      'You belong to a rare minority who can live inside Nigeria’s high-pressure environment without letting WhatsApp panic or X outrage hijack your nervous system. You verify before reacting and separate real competence from viral theatre.',
    hiddenStrength:
      'Cognitive independence — you can disagree with your family group or your own timeline without losing your composure.',
    blindSpot:
      'Because you see through noise so quickly, you can retreat into quiet observation at moments when your voice is actually needed.',
  },
  civicArchitect: {
    id: 'civic-architect',
    emoji: '🏗️',
    title: 'The Institutional Reformer',
    tagline: 'You play the 10-year game — even when the crowd demands overnight magic.',
    accentColor: '#34D399',
    summary:
      'Your choices show strong agency and structural discipline. You don’t wait for a political messiah; you believe systems, local accountability, and compounding reform are the only way out of Nigeria’s recurring cycles.',
    hiddenStrength:
      'High internal locus of control — you refuse to outsource your future to either politicians or cynicism.',
    blindSpot:
      'Watch out for "savior fatigue": carrying both your personal hustle and national responsibility can quietly drain your battery.',
  },
  reluctantDisruptor: {
    id: 'reluctant-disruptor',
    emoji: '⚡',
    title: 'The Reluctant Disruptor',
    tagline: 'Sharp instincts, zero patience for recycled scripts.',
    accentColor: '#F59E0B',
    summary:
      'You care intensely about Nigeria’s future, and your frustration comes from seeing wasted potential up close. You distrust slow, compromised institutions and gravitate toward bold shakeups that break the old guard.',
    hiddenStrength:
      'Moral courage and high civic energy — you refuse to normalize dysfunction.',
    blindSpot:
      'Urgency can pull you toward high-octane outrage threads or "scatter everything" narratives that exhaust your nervous system.',
  },
  burnedOutRealist: {
    id: 'burned-out-realist',
    emoji: '🪫',
    title: 'The Burned-Out Realist',
    tagline: 'You are strong — maybe too strong for your own nervous system.',
    accentColor: '#FB7185',
    summary:
      'Like millions of high-performing Nigerians, you have mastered survival mode: pushing through NEPA, black tax, deadlines, and political stress on pure adrenaline. Beneath the grit, your mental battery is running hotter than you admit.',
    hiddenStrength:
      'Unmatched endurance and loyalty — people around you lean on you because you always show up.',
    blindSpot:
      'You confuse chronic stress with productivity and guilt with love. Rest and boundaries are not selfishness; they are survival infrastructure.',
  },
  echoChamberPatriot: {
    id: 'echo-chamber-patriot',
    emoji: '📡',
    title: 'The Echo-Chamber Patriot',
    tagline: 'Big heart for Nigeria — currently tuned too closely to the timeline.',
    accentColor: '#38BDF8',
    summary:
      'Your passion is real, but your choices expose how easily social proof, viral clips, and group-chat urgency steer your mood. You feel informed when you’re actually absorbing curated adrenaline.',
    hiddenStrength:
      'Deep emotional investment and community energy — when aimed at verified facts, you move people.',
    blindSpot:
      'Confirmation bias: mistaking loud online consensus for national reality (and letting strangers online run your blood pressure).',
  },
  guardedEscapist: {
    id: 'guarded-escapist',
    emoji: '🧳',
    title: 'The Guarded Detacher',
    tagline: 'You built emotional armor because caring used to hurt.',
    accentColor: '#A78BFA',
    summary:
      'You aren’t detached because you don’t care — you pulled back because disappointment kept collecting interest. Protecting your peace and planning your own lane feels smarter than getting wrecked by another election cycle.',
    hiddenStrength:
      'Strong self-preservation instincts — you rarely fall for loud manipulation or herd panic.',
    blindSpot:
      'Total detachment shields you from heartbreak, but it slowly hardens into helplessness and disconnects you from real local power.',
  },
};

function computeVoterStatus(
  civic: CivicAxes,
  records: DecisionRecord[]
): { voteLikelihood: number; voterStatus: VoterAlignment['voterStatus'] } {
  const picked = new Set(records.map((r) => r.choiceId));
  let likelihood = Math.round(civic.civicGrit * 0.85 + 10);

  if (picked.has('d6p-c5')) likelihood -= 45; // Explicitly sat out on Election Day
  if (picked.has('d5e-c2')) likelihood -= 22; // Stayed home on election-eve scare
  if (picked.has('d3j-c2')) likelihood -= 14; // Checked out mentally for Japa
  if (picked.has('d5e-c1')) likelihood += 14; // Planned 6:30 AM group vote
  if (picked.has('d6p-c1') || picked.has('d6p-c2') || picked.has('d6p-c3') || picked.has('d6p-c4')) {
    likelihood += 10;
  }

  const voteLikelihood = clamp(likelihood, 8, 96);

  if (voteLikelihood < 35) {
    return { voteLikelihood, voterStatus: 'Likely Non-Voter / Boycott' };
  }
  if (voteLikelihood < 55) {
    return { voteLikelihood, voterStatus: '50/50 Fence-Sitter' };
  }
  if (voteLikelihood < 75) {
    return { voteLikelihood, voterStatus: 'Reluctant Voter' };
  }
  return { voteLikelihood, voterStatus: 'Locked-In Voter' };
}

function selectArchetype(mental: MentalAxes, civic: CivicAxes, records: DecisionRecord[]): ArchetypeProfile {
  const picked = new Set(records.map((r) => r.choiceId));
  if (mental.mentalResilience < 44 || mental.boundaries < 44) {
    return ARCHETYPES.burnedOutRealist;
  }
  if (mental.signalClarity < 45) {
    return ARCHETYPES.echoChamberPatriot;
  }
  if (picked.has('d6p-c5') || civic.civicGrit < 40) {
    return ARCHETYPES.guardedEscapist;
  }
  if (civic.institutionalTrust < 46 && civic.civicGrit >= 50) {
    return ARCHETYPES.reluctantDisruptor;
  }
  if (civic.policyFocus >= 62 && civic.longTermism >= 58 && mental.agency >= 58) {
    return ARCHETYPES.civicArchitect;
  }
  return ARCHETYPES.quietStrategist;
}

function selectVoterAlignment(civic: CivicAxes, records: DecisionRecord[]): VoterAlignment {
  const pollingChoice = records.find((r) => r.scenarioId === 'day6-polling-unit')?.choiceId;
  const { voteLikelihood, voterStatus } = computeVoterStatus(civic, records);

  if (pollingChoice === 'd6p-c5' || voteLikelihood < 35) {
    return {
      id: 'silent-boycott',
      candidateProfileTitle: 'None of the Above (Silent Boycott)',
      subtitle: 'Zero trust in the current ballot — prioritizing personal survival & exit options',
      voteLikelihood,
      voterStatus,
      whatYouActuallyPrioritize: [
        'Insulating your peace, money, and future from state dysfunction',
        'Refusing to rubber-stamp a system you feel is already compromised',
        'Demanding verifiable proof of change before investing emotional hope again',
      ],
      socialMediaVsReality:
        'Social media makes it look like everyone is passionately waving a party flag. In reality, you represent the massive silent Nigerian bloc that has quietly walked away from the ballot box.',
      ballotTendency:
        'Very likely to stay home on Election Day or spoil/skip the ballot unless a truly unprecedented candidate earns rare personal trust.',
    };
  }

  if (pollingChoice === 'd6p-c4' || (civic.policyFocus < 46 && civic.institutionalTrust < 50)) {
    return {
      id: 'security-order-realist',
      candidateProfileTitle: 'The Security & Order Stronghand',
      subtitle: 'Firm authority, national security, and decisive enforcement first',
      voteLikelihood,
      voterStatus,
      whatYouActuallyPrioritize: [
        'Restoring basic order, safety, and decisive command over endless debates',
        'Visible, tough enforcement against insecurity and systemic chaos',
        'Stability and protection before idealistic institutional experiments',
      ],
      socialMediaVsReality:
        'Even while X debates sleek policy decks, your choices under pressure quietly signal that without firm security and discipline, every other promise collapses.',
      ballotTendency:
        'Likely to back a decisive, law-and-order candidate projected as strong enough to confront insecurity and impose structure.',
    };
  }

  if (pollingChoice === 'd6p-c2' || (civic.longTermism < 45 && civic.policyFocus < 64)) {
    return {
      id: 'grassroots-relief-populist',
      candidateProfileTitle: 'The Grassroots Relief Pragmatist',
      subtitle: 'Immediate cost-of-living relief, human cushion, and street-level empathy',
      voteLikelihood,
      voterStatus,
      whatYouActuallyPrioritize: [
        'Protecting household survival today (food, fuel, transport) before abstract 5-year theories',
        'Accessible, community-rooted leadership with practical everyday easing',
        'Tangible relief for ordinary families over elite macroeconomic debates',
      ],
      socialMediaVsReality:
        'Online commentators debate long-term macroeconomics from air-conditioned rooms, but your instincts stayed anchored in what regular households can survive this month.',
      ballotTendency:
        'Likely to vote for a populist or welfarist candidate promising immediate economic cushioning, subsidies, and grassroots intervention.',
    };
  }

  if (pollingChoice === 'd6p-c3' || civic.institutionalTrust < 46) {
    return {
      id: 'anti-establishment-disruptor',
      candidateProfileTitle: 'The Anti-Establishment Disruptor',
      subtitle: 'Outsider challenger promising a clean break from the old political order',
      voteLikelihood,
      voterStatus,
      whatYouActuallyPrioritize: [
        'Breaking entrenched political cartels and slashing elite waste',
        'High-energy civic mobilization and visible accountability',
        'A fresh, non-traditional mandate rather than "whose turn it is"',
      ],
      socialMediaVsReality:
        'You resonate with reform movements—not merely because of online trends, but because your lived reality has exhausted your patience with slow, recycled institutions.',
      ballotTendency:
        'Likely to vote for a third-force or anti-establishment challenger who represents a decisive rupture from traditional political machinery.',
    };
  }

  return {
    id: 'technocratic-institutionalist',
    candidateProfileTitle: 'The Technocratic Institutionalist',
    subtitle: 'Policy-first, long-horizon reformer over charisma or tribal loyalty',
    voteLikelihood,
    voterStatus,
    whatYouActuallyPrioritize: [
      'Verifiable economic & governance track records over rally charisma',
      'Willingness to absorb short-term reform pain for structural stability',
      'Strengthening institutions, rule of law, and fiscal transparency',
    ],
    socialMediaVsReality:
      'While social media rewards loud slogans and tribal clapbacks, your actual choices under pressure consistently favored boring competence and math over vibes.',
    ballotTendency:
      'Likely to vote for a data-driven, manifesto-heavy candidate with proven executive/economic management — regardless of whether they trend on TikTok.',
  };
}

function buildReceipts(
  records: DecisionRecord[],
  mental: MentalAxes,
  visible: VisibleStats
): ReceiptInsight[] {
  const picked = new Set(records.map((r) => r.choiceId));
  const receipts: ReceiptInsight[] = [];

  // 0C. Environmental Erosion & Empathy Receipt (How Nigeria's daily friction reshaped your empathy!)
  if (picked.has('emp-help')) {
    receipts.push({
      kicker: 'EMPATHY UNDER PRESSURE',
      headline: 'Hard times didn’t kill your humanity',
      detail:
        'Even while navigating fuel queues, NEPA outages, and daily stress, you still spared ₦1,500 for a stranded stranger. You refuse to let a harsh environment make you cold.',
      tone: 'strength',
    });
  } else if (picked.has('emp-scam') || picked.has('emp-numb')) {
    receipts.push({
      kicker: 'ENVIRONMENTAL EROSION',
      headline:
        picked.has('emp-scam')
          ? 'The street taught you to assume every plea is a scam'
          : 'Chronic stress quietly numbed your spare empathy',
      detail:
        'Living inside constant economic friction, propaganda, and broken promises slowly builds emotional armor. That skepticism isn’t cruelty—it’s how your mind defends itself from getting drained again.',
      tone: 'exposed',
    });
  }

  // 0B. Airport / Japa Gate & Plaza Elevator Receipts
  if (picked.has('air-japa')) {
    receipts.push({
      kicker: 'JAPA GATE RECEIPT',
      headline: 'You picked the one-way boarding pass over Election Day',
      detail:
        'When survival exhaustion peaked at the departure gate, self-preservation won. That quiet calculation is reshaping Nigeria’s entire generation.',
      tone: 'exposed',
    });
  } else if (picked.has('air-stay')) {
    receipts.push({
      kicker: 'ROOTS & RESILIENCE',
      headline: 'You turned back from the Departure Gate to stay and vote',
      detail:
        'Even with a flight option in your hands, you refused to let frustration write your exit story. Rare civic grit.',
      tone: 'strength',
    });
  } else if (picked.has('plz-f3')) {
    receipts.push({
      kicker: 'PRESSURE TEST RECEIPT',
      headline: 'When NEPA flickered in the elevator, you kept your head',
      detail:
        'Everyday Nigerian friction tests your nervous system before politics ever does. Staying composed under sudden infrastructure failure is real mental capacity.',
      tone: 'strength',
    });
  }

  // 0A. Police Checkpoint / Corruption Receipt
  if (picked.has('pol-c1')) {
    receipts.push({
      kicker: 'ANTI-CORRUPTION SPINE',
      headline: 'You stared down a Nigerian roadblock with zero bribe',
      detail:
        'You chose 12 minutes of heat over dropping ₦2,000. You refuse to feed the same broken system you complain about online.',
      tone: 'strength',
    });
  } else if (picked.has('pol-c2')) {
    receipts.push({
      kicker: 'CHECKPOINT RECEIPT',
      headline: 'You dropped ₦2,000 to buy peace at the Police Checkpoint',
      detail:
        'No judgment—millions of exhausted Nigerians pay "anything for the boys" just to keep moving. But notice how fast survival convenience beats systemic reform in real life.',
      tone: 'contradiction',
    });
  } else if (picked.has('pol-c3')) {
    receipts.push({
      kicker: 'CITIZEN ACCOUNTABILITY',
      headline: 'You pulled out your phone camera at the Police Checkpoint',
      detail:
        'High civic courage and zero tolerance for intimidation. You trust public sunlight far more than quiet backroom compliance.',
      tone: 'exposed',
    });
  }

  // 0. Palliative / Stomach Infrastructure Receipt
  if (picked.has('d6c-c1')) {
    receipts.push({
      kicker: 'STREET PRAGMATIST RECEIPT',
      headline: 'You collected the ₦10k palliative — and still voted your mind',
      detail:
        'Peak Nigerian street IQ: you refused to let hunger make you a pawn, taking the short-term cushion while keeping your actual ballot untouchable behind the screen.',
      tone: 'exposed',
    });
  } else if (picked.has('d6c-c3')) {
    receipts.push({
      kicker: 'SURVIVAL OVER THEORY',
      headline: 'Today’s pot of rice beat a 4-year manifesto',
      detail:
        'When real cash and food landed in your hand on Election morning, survival instinct won. That isn’t rare—it’s the exact economic pressure that shapes millions of real votes across Nigeria.',
      tone: 'contradiction',
    });
  } else if (picked.has('d6c-c2')) {
    receipts.push({
      kicker: 'UNBUYABLE RECEIPT',
      headline: 'You walked past free ₦10k & rice without blinking',
      detail:
        'Even after a tough week, you refused to trade 4 years of governance for one weekend’s palliative. Very few people actually hold that line when nobody is filming.',
      tone: 'strength',
    });
  }

  // 1. Contradiction: Consumed noise yet demanded competence
  if ((picked.has('d2t-c2') || picked.has('d1w-c2')) && (picked.has('d6p-c1') || picked.has('d4e-c1'))) {
    receipts.push({
      kicker: 'CONTRADICTION DETECTED',
      headline: 'You want a Technocrat — while feeding on viral drama',
      detail:
        'You jumped on the viral rally roast / unverified WhatsApp forward during the week, yet on policy and Election Day you asked for disciplined, data-driven competence. Your mind craves seriousness, but your thumb is still addicted to cruise.',
      tone: 'contradiction',
    });
  }

  // 2. Non-voter / Boycott exposure
  if (picked.has('d6p-c5') || picked.has('d5e-c2')) {
    receipts.push({
      kicker: 'THE SILENT EXIT',
      headline: 'You didn’t just skip a vote — you emotionally resigned',
      detail:
        picked.has('d1-c2') || picked.has('d4e-c3')
          ? 'Earlier in the week you were furious at the broken system, yet when Election Day arrived you stepped back from the ballot. That gap between loud frustration and quiet withdrawal is how Nigeria’s status quo wins by default.'
          : 'You chose personal safety and peace over showing up at Polling Unit 014. Your nervous system has calculated that hoping again costs too much.',
      tone: 'exposed',
    });
  }

  // 3. Burnout / Martyrdom exposure
  if (picked.has('d2n-c1') || picked.has('d3b-c2') || picked.has('d7a-c2')) {
    receipts.push({
      kicker: 'NERVOUS SYSTEM RECEIPT',
      headline: `You ended the week with ${visible.energy}% Mental Battery`,
      detail:
        picked.has('d3b-c2')
          ? 'You emptied ₦85k meant for your own care just to avoid looking stingy, and pushed through daily Nigerian pressure on fumes. You are quietly subsidizing everyone else’s comfort with your own mental health.'
          : 'Between 4 AM NEPA deadlines and late-night election spaces, your default coping mechanism is adrenaline. You call it "hustle," but your body calls it chronic exhaustion.',
      tone: 'exposed',
    });
  }

  // 4. DIY State Detachment
  if (picked.has('d5l-c2')) {
    receipts.push({
      kicker: 'CLASSIC NAIJA REFLEX',
      headline: 'You became your own Local Government',
      detail:
        'When the street gutter flooded, you paid ₦5,000 quietly and skipped signing the LGA letter. That reveals a deep Nigerian truth: you are resilient enough to survive anything, yet you expect almost nothing from public institutions.',
      tone: 'exposed',
    });
  }

  // 5. Echo-chamber reflex
  if (picked.has('d4x-c2')) {
    receipts.push({
      kicker: 'ECHO CHAMBER RECEIPT',
      headline: 'You rewarded tribal loyalty over nuance',
      detail:
        'When an influencer you liked called everyone outside your camp "enemies of Nigeria," you hit repost. Under election pressure, belonging to the tribe temporarily mattered more than understanding the country.',
      tone: 'contradiction',
    });
  }

  // 6. Rare Independent Spine
  if (picked.has('d1w-c1') || picked.has('d4x-c1')) {
    receipts.push({
      kicker: 'RARE SIGNAL DETECTED',
      headline: 'You broke ranks even when it cost you clout',
      detail:
        picked.has('d1w-c1')
          ? 'Fact-checking an elder in a Nigerian family WhatsApp group takes real psychological steel. Most people mute or clap along; you chose truth over comfort.'
          : 'Pushing back against an influencer on your own side proves you aren’t easily hypnotized by online mobs.',
      tone: 'strength',
    });
  }

  // 7. Boundary mastery
  if (picked.has('d2n-c2') && (picked.has('d3b-c1') || picked.has('d3b-c3'))) {
    receipts.push({
      kicker: 'MENTAL CAPACITY RECEIPT',
      headline: 'You refuse to let the system break your boundaries',
      detail:
        'You negotiated a humane client deadline instead of burning out at 4 AM, AND protected your health fund from guilt-driven black tax. That is elite emotional regulation.',
      tone: 'strength',
    });
  }

  // Ensure at least 3 receipts always show
  if (receipts.length < 3) {
    receipts.push({
      kicker: 'UNDER THE HOOD',
      headline:
        mental.signalClarity >= 60
          ? 'Your instincts are quieter — and smarter — than your feed'
          : 'Social pressure pulls harder on you than you realize',
      detail:
        mental.signalClarity >= 60
          ? 'Across 7 days of noise, rumors, and street pressure, you consistently filtered hype before acting. You think more independently than most people around you.'
          : 'When family, friends, or viral threads turned up the volume, your choices shifted noticeably toward keeping social approval over pausing to verify.',
      tone: mental.signalClarity >= 60 ? 'strength' : 'exposed',
    });
  }

  return receipts.slice(0, 3);
}

function buildGrowthAreas(mental: MentalAxes, civic: CivicAxes): GrowthArea[] {
  const pool: GrowthArea[] = [
    {
      axis: 'Signal Clarity',
      score: mental.signalClarity,
      title: 'Break the Outrage & Forward Loop',
      diagnosis:
        'Viral clips, heated threads, and urgent WhatsApp broadcasts quietly steer your emotions faster than facts can catch up.',
      habit:
        'Adopt a 24-hour rule: never repost, forward, or argue over a breaking Nigerian political claim until two independent primary sources confirm it.',
    },
    {
      axis: 'Mental Resilience',
      score: mental.mentalResilience,
      title: 'Exit Chronic Survival-Mode Adrenaline',
      diagnosis:
        'Living in Nigeria already taxes your nervous system (power, traffic, inflation). Adding late-night doomscrolling and non-stop hustle keeps you locked in fight-or-flight.',
      habit:
        'Set a hard 9:30 PM curfew on political X/news three nights a week, and treat sleep and decompression as non-negotiable infrastructure.',
    },
    {
      axis: 'Emotional Boundaries',
      score: mental.boundaries,
      title: 'Separate Love From Guilt & Conformity',
      diagnosis:
        'You absorb heavy emotional pressure from family expectations, black tax, or social-group loyalty — often saying "yes" when your battery is already red.',
      habit:
        'Pre-set a fixed monthly giving budget you can offer with zero resentment, and practice saying "I can’t do that right now" without over-explaining.',
    },
    {
      axis: 'Personal Agency',
      score: mental.agency,
      title: 'Reclaim Your Circle of Control',
      diagnosis:
        'Repeated national disappointment makes it dangerously easy to slip into learned helplessness — feeling like nothing you do matters.',
      habit:
        'Split your focus 80/20: 80% on skills, health, and local wins you directly control; 20% on national news so you stay sharp without feeling powerless.',
    },
    {
      axis: 'Civic Grit',
      score: civic.civicGrit,
      title: 'Move From Cynical Exit to Smart Leverage',
      diagnosis:
        'Checking out completely protects you from heartbreak, but it also hands the steering wheel to the loudest, least thoughtful voices in the room.',
      habit:
        'Pick just one local civic lever (your estate, LGA, or professional association) to engage calmly — steady citizenship beats election-week burnout.',
    },
  ];

  return pool.sort((a, b) => a.score - b.score).slice(0, 3);
}

export function generateMirrorReport(
  visible: VisibleStats,
  mental: MentalAxes,
  civic: CivicAxes,
  records: DecisionRecord[]
): MirrorReport {
  const avgMs =
    records.length > 0
      ? records.reduce((acc, r) => acc + r.durationMs, 0) / records.length
      : 6000;
  const avgSeconds = Math.round((avgMs / 1000) * 10) / 10;

  let instinctStyle: MirrorReport['instinctStyle'];
  if (avgSeconds < 5.0) {
    instinctStyle = {
      label: 'Fast Instinct Reactor',
      avgSeconds,
      insight:
        'You make snap calls under pressure. Great for Nigerian street smarts—just watch out for letting gut impulse beat fact-checking in heated moments.',
    };
  } else if (avgSeconds <= 11.5) {
    instinctStyle = {
      label: 'Balanced Processor',
      avgSeconds,
      insight:
        'You pause long enough to read the room without overthinking yourself into paralysis. You blend gut feel with practical judgment.',
    };
  } else {
    instinctStyle = {
      label: 'Deliberate Strategist',
      avgSeconds,
      insight:
        'You weigh consequences carefully before committing. You rarely get baited by hype—just guard against decision fatigue when life moves fast.',
    };
  }

  const mentalCapacityIndex = Math.round(
    (mental.signalClarity + mental.mentalResilience + mental.agency + mental.boundaries) / 4
  );

  const noiseProneCount = records.filter((r) => r.tag === 'noise-prone').length;
  const noiseImmunityScore = clamp(
    Math.round(mental.signalClarity * 0.65 + mental.boundaries * 0.35 - noiseProneCount * 6)
  );

  return {
    archetype: selectArchetype(mental, civic, records),
    voterAlignment: selectVoterAlignment(civic, records),
    receipts: buildReceipts(records, mental, visible),
    mental,
    civic,
    visible,
    instinctStyle,
    mentalCapacityIndex,
    noiseImmunityScore,
    growthAreas: buildGrowthAreas(mental, civic),
  };
}
