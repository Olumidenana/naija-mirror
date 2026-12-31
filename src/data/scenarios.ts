import { Scenario } from '../types/game';

export const SCENARIOS: Scenario[] = [
  {
    id: 'day1-commute',
    day: 1,
    dayLabel: 'Monday',
    time: '06:48 AM',
    location: 'Third Mainland Approach, Lagos',
    format: 'street',
    visual: 'danfo',
    badge: 'MORNING RUSH',
    title: 'The Danfo Economics Debate',
    narrative:
      'Transport fare just jumped 40% overnight. Inside a packed yellow bus, one man shouts: "Until we scatter everything and bring a tough general, Nigeria can never work!" A woman fires back: "Even if an angel enters Aso Rock, our own mindset will still spoil it." Everyone turns to you.',
    choices: [
      {
        id: 'd1-c1',
        emoji: '🧠',
        label: 'Back the woman — citizen mindset & accountability matter too.',
        sublabel: 'Speak up calmly in a loud bus',
        consequence:
          'Half the bus nods quietly; the loud man hisses. You start Monday sharp, though arguing at 6:48 AM taxes your battery.',
        impact: {
          visible: { energy: -6, clout: 8 },
          mental: { agency: 14, signalClarity: 8, boundaries: 6 },
          civic: { policyFocus: 10, institutionalTrust: 10, civicGrit: 10 },
        },
        tag: 'institutional-lean',
      },
      {
        id: 'd1-c2',
        emoji: '🔥',
        label: 'Back the man — leadership broke it, people are just surviving.',
        sublabel: 'Call out the whole system loudly',
        consequence:
          'The bus erupts in "True talk!!" You ride the adrenaline wave, even if the traffic doesn’t move an inch.',
        impact: {
          visible: { energy: -4, clout: 10 },
          mental: { agency: -8, signalClarity: -4 },
          civic: { institutionalTrust: -12, longTermism: -8, policyFocus: -6 },
        },
        tag: 'disruptor-lean',
      },
      {
        id: 'd1-c3',
        emoji: '🎧',
        label: 'Slip your earphones back in and protect your peace.',
        sublabel: 'Noise is free; your sanity is not',
        consequence:
          'Afrobeats drowns out the shouting. Your blood pressure stays flat, though silence is becoming your favorite armor.',
        impact: {
          visible: { energy: 8, clout: -4 },
          mental: { mentalResilience: 12, boundaries: 10, agency: -4 },
          civic: { civicGrit: -8 },
        },
        tag: 'boundary-keeper',
      },
    ],
  },
  {
    id: 'day1-family-whatsapp',
    day: 1,
    dayLabel: 'Monday',
    time: '09:15 PM',
    location: 'WhatsApp • Family & Elders',
    format: 'whatsapp',
    visual: 'whatsapp',
    badge: 'GROUP CHAT',
    title: 'The "Forwarded Many Times" Bomb',
    narrative:
      'Your phone vibrates nonstop at night. Uncle Femi just dropped an unverified election-week rumor and a 4-minute voice note.',
    chatGroupName: 'FAMILY & ELDERS 🇳🇬',
    chatMembers: 'Uncle Femi, Mummy, Aunty Kemi, +18 others',
    messages: [
      {
        sender: 'Uncle Femi',
        role: 'Admin',
        text: 'BREAKING!! Abuja insider just confirmed Candidate X signed a secret deal to sell our ports. Share to 10 groups before they delete it!!',
        time: '9:12 PM',
        isForwarded: true,
      },
      {
        sender: 'Uncle Femi',
        role: 'Admin',
        text: '"As children of this house, we know our own. Don’t let Twitter boys deceive you on Saturday."',
        time: '9:13 PM',
        isVoiceNote: true,
        voiceDuration: '4:12',
      },
      {
        sender: 'Aunty Kemi',
        text: 'God forbid!! Thank you Brother Femi. Everybody please vote wisely o! 🙏🔥',
        time: '9:14 PM',
      },
    ],
    choices: [
      {
        id: 'd1w-c1',
        emoji: '🔎',
        label: 'Drop a polite fact-check showing the rumor is recycled from 2019.',
        sublabel: 'Risk being called "too know" by elders',
        consequence:
          '20 minutes of awkward silence. Uncle Femi replies "Hmm, okay." Two cousins secretly DM you: "Thank you!!"',
        impact: {
          visible: { energy: -8, clout: -6 },
          mental: { signalClarity: 16, boundaries: 14, agency: 8 },
          civic: { policyFocus: 14, civicGrit: 8 },
        },
        tag: 'signal-seeker',
      },
      {
        id: 'd1w-c2',
        emoji: '📲',
        label: 'Forward it to your friends’ group: "Abeg is this true?? 😳"',
        sublabel: 'Let the gist spread while you watch',
        consequence:
          'Your friends’ group catches fire for an hour. Half of them forward it further without checking. You got gist, not truth.',
        impact: {
          visible: { energy: -4, clout: 6 },
          mental: { signalClarity: -16, mentalResilience: -6 },
          civic: { policyFocus: -10 },
        },
        tag: 'noise-prone',
      },
      {
        id: 'd1w-c3',
        emoji: '🔕',
        label: 'Mute the group for 1 week and reply nothing.',
        sublabel: 'Avoid family wahala completely',
        consequence:
          'Instant quiet. You dodge the stress, while the fake broadcast keeps travelling unchecked through 18 phones.',
        impact: {
          visible: { energy: 10, clout: 0 },
          mental: { mentalResilience: 10, boundaries: 8, signalClarity: 4 },
          civic: { civicGrit: -4 },
        },
        tag: 'boundary-keeper',
      },
    ],
  },
  {
    id: 'day2-timeline',
    day: 2,
    dayLabel: 'Tuesday',
    time: '01:12 PM',
    location: 'X (Twitter) • For You Tab',
    format: 'timeline',
    visual: 'timeline',
    badge: 'SOCIAL NOISE',
    title: 'Viral Roast vs. Boring Numbers',
    narrative:
      'Lunch break. Two posts sit back-to-back on your timeline: a chaotic 15-second rally gaffe vs. a dry breakdown of actual economic policy.',
    posts: [
      {
        author: 'Naija Gist HQ',
        handle: '@NaijaGistHQ',
        verified: true,
        content:
          'LMFAOOO look at how he pronounced "infrastructure" at the rally 😭💀 Pack it up, this election is OVER! Quote with your funniest caption 👇🔥',
        likes: '24.8K',
        reposts: '9.1K',
        replies: '3.4K',
        timestamp: '22m',
      },
      {
        author: 'CivicData NG',
        handle: '@CivicDataNG',
        verified: true,
        content:
          'THREAD (1/14): We audited all major presidential manifestos on FX, power grid, & security. Here is what is actually funded vs. empty promises:',
        likes: '312',
        reposts: '118',
        replies: '29',
        timestamp: '2h',
      },
    ],
    choices: [
      {
        id: 'd2t-c1',
        emoji: '📊',
        label: 'Read the 14-part manifesto audit and bookmark the numbers.',
        sublabel: 'Boring now, clarity later',
        consequence:
          '8 quiet minutes later, you realize two viral talking points you believed yesterday were actually completely backwards.',
        impact: {
          visible: { energy: -3, clout: 0 },
          mental: { signalClarity: 16, mentalResilience: 6 },
          civic: { policyFocus: 18, longTermism: 12 },
        },
        tag: 'signal-seeker',
      },
      {
        id: 'd2t-c2',
        emoji: '😂',
        label: 'Quote-tweet the rally gaffe with a savage joke.',
        sublabel: 'Chase the banger & laugh off stress',
        consequence:
          '400 likes! Dopamine spikes for 15 minutes, then you lose an hour arguing with angry strangers in your mentions.',
        impact: {
          visible: { energy: -10, clout: 14 },
          mental: { signalClarity: -14, mentalResilience: -10 },
          civic: { policyFocus: -14 },
        },
        tag: 'noise-prone',
      },
      {
        id: 'd2t-c3',
        emoji: '📵',
        label: 'Close the app — Nigerian Twitter is a blood-pressure machine.',
        sublabel: 'Log off and eat in peace',
        consequence:
          'Your shoulders drop two inches. You feel calmer, though you still mostly rely on hearsay to judge candidates.',
        impact: {
          visible: { energy: 12, clout: -2 },
          mental: { mentalResilience: 14, boundaries: 8 },
          civic: { policyFocus: -4, civicGrit: -6 },
        },
        tag: 'boundary-keeper',
      },
    ],
  },
  {
    id: 'day2-nepa-burnout',
    day: 2,
    dayLabel: 'Tuesday',
    time: '10:42 PM',
    location: 'Your Apartment • Yaba',
    format: 'street',
    visual: 'nepa',
    badge: 'MENTAL CAPACITY',
    title: 'Inverter Beeping Red',
    narrative:
      '16 hours without NEPA. Your inverter starts its dying beep right as a client texts: "Need this revision by 8 AM." Fuel is scarce, your head is throbbing, and you haven’t slept properly since Sunday.',
    choices: [
      {
        id: 'd2n-c1',
        emoji: '⚡',
        label: 'Push through till 4 AM on pure adrenaline — "I’ll rest when I blow."',
        sublabel: 'Full Naija hustle-culture mode',
        consequence:
          'You secure the Naira, but your eyes burn and you snap at a friend the next morning over nothing.',
        impact: {
          visible: { energy: -18, naira: 14 },
          mental: { mentalResilience: -14, boundaries: -10, agency: 6 },
          civic: {},
        },
        tag: 'burnout-risk',
      },
      {
        id: 'd2n-c2',
        emoji: '🛌',
        label: 'Ask the client honestly for a 2 PM deadline, breathe, and sleep.',
        sublabel: 'Protect your nervous system',
        consequence:
          'Shockingly, the client replies "2 PM works!" You wake up clear-headed and realize half your panic was self-inflicted.',
        impact: {
          visible: { energy: 14, naira: 6 },
          mental: { mentalResilience: 16, boundaries: 14, agency: 8 },
          civic: { longTermism: 8 },
        },
        tag: 'boundary-keeper',
      },
      {
        id: 'd2n-c3',
        emoji: '📱',
        label: 'Ghost the laptop and doomscroll TikTok in the dark till 2 AM.',
        sublabel: 'Numb the overwhelm',
        consequence:
          'Two hours evaporate in 15 seconds. You wake up exhausted AND guilty, with the deadline still staring at you.',
        impact: {
          visible: { energy: -12, naira: -10 },
          mental: { mentalResilience: -12, agency: -12, signalClarity: -6 },
          civic: { civicGrit: -6 },
        },
        tag: 'apathetic-lean',
      },
    ],
  },
  {
    id: 'day3-japa-talk',
    day: 3,
    dayLabel: 'Wednesday',
    time: '11:30 AM',
    location: 'Coffee Spot • Ikeja GRA',
    format: 'street',
    visual: 'japa',
    badge: 'CROSSROADS',
    title: 'The Japa Ultimatum',
    narrative:
      'Your close friend Tunde just collected his UK visa. Across the table he says: "Guy, be honest. Why are you still stressing over PVC and Nigerian elections? Build your exit and leave this place."',
    choices: [
      {
        id: 'd3j-c1',
        emoji: '🌍',
        label: '"I respect your move — but even if I travel one day, I won’t stop caring or voting."',
        sublabel: 'Hold nuance without guilt',
        consequence:
          'Tunde nods slowly. "Fair enough." You leave grounded—neither blindly patriotic nor completely numb.',
        impact: {
          visible: { energy: 6, clout: 6 },
          mental: { mentalResilience: 10, boundaries: 10, agency: 10 },
          civic: { civicGrit: 14, longTermism: 10 },
        },
        tag: 'institutional-lean',
      },
      {
        id: 'd3j-c2',
        emoji: '✈️',
        label: '"Honestly, you’re right. I’m checking out mentally and focusing on my passport."',
        sublabel: 'Detach from the system completely',
        consequence:
          'A strange relief hits you, mixed with quiet grief. Detachment feels safer than hoping and getting burned again.',
        impact: {
          visible: { energy: 4, naira: 4 },
          mental: { agency: -4, mentalResilience: 4 },
          civic: { civicGrit: -18, institutionalTrust: -12 },
        },
        tag: 'non-voter',
      },
      {
        id: 'd3j-c3',
        emoji: '🇳🇬',
        label: '"If every sharp mind runs, who fixes home? We stay and force the change."',
        sublabel: 'All-in on Nigeria',
        consequence:
          'Fire surges in your chest. It feels heroic—though part of you wonders if you’re carrying 200 million people on your back.',
        impact: {
          visible: { energy: -6, clout: 10 },
          mental: { agency: 14, mentalResilience: -4 },
          civic: { civicGrit: 18, longTermism: 10 },
        },
        tag: 'disruptor-lean',
      },
    ],
  },
  {
    id: 'day3-black-tax',
    day: 3,
    dayLabel: 'Wednesday',
    time: '06:20 PM',
    location: 'WhatsApp • Direct Message',
    format: 'whatsapp',
    visual: 'whatsapp',
    badge: 'BOUNDARIES',
    title: 'The Urgent ₦85k Request',
    narrative:
      'You finally saved ₦120,000 for your own health checkup, therapy, and emergency cushion. Then your cousin messages.',
    chatGroupName: 'Cousin Chidi',
    chatMembers: 'online',
    messages: [
      {
        sender: 'Cousin Chidi',
        text: 'My boss! Abeg I need ₦85k urgently tonight to clear one quick deal. I go return am next week Friday, I swear.',
        time: '6:18 PM',
      },
      {
        sender: 'Cousin Chidi',
        text: 'You know say na only you fit help me for this family. Don’t fall my hand abeg 🙏',
        time: '6:19 PM',
      },
    ],
    choices: [
      {
        id: 'd3b-c1',
        emoji: '🛡️',
        label: 'Send ₦20k you can afford to lose and clearly say you can’t do ₦85k.',
        sublabel: 'Compassion with a firm ceiling',
        consequence:
          'Chidi sighs, then says "Thank you bro." You keep your health fund intact and sleep with zero resentment.',
        impact: {
          visible: { energy: 8, naira: -6, clout: 4 },
          mental: { boundaries: 18, mentalResilience: 10, agency: 8 },
          civic: { longTermism: 6 },
        },
        tag: 'boundary-keeper',
      },
      {
        id: 'd3b-c2',
        emoji: '💸',
        label: 'Transfer the full ₦85k so nobody calls you stingy.',
        sublabel: 'Keep the peace at your own expense',
        consequence:
          'Chidi calls you "Odogwu!" for 90 seconds. Then you stare at your bank balance with a knot in your chest.',
        impact: {
          visible: { energy: -14, naira: -22, clout: 10 },
          mental: { boundaries: -18, mentalResilience: -12 },
          civic: { policyFocus: -4 },
        },
        tag: 'burnout-risk',
      },
      {
        id: 'd3b-c3',
        emoji: '✋',
        label: 'Say no kindly — explain you’re on a strict personal budget right now.',
        sublabel: 'Zero guilt, full honesty',
        consequence:
          'Awkward for 10 minutes, then deeply liberating. Your nervous system thanks you for finally choosing yourself.',
        impact: {
          visible: { energy: 6, naira: 4, clout: -6 },
          mental: { boundaries: 16, agency: 10, mentalResilience: 8 },
          civic: {},
        },
        tag: 'boundary-keeper',
      },
    ],
  },
  {
    id: 'day4-economic-shock',
    day: 4,
    dayLabel: 'Thursday',
    time: '03:05 PM',
    location: 'Breaking Alert • National Desk',
    format: 'breaking',
    visual: 'breaking',
    badge: 'POLICY TRADE-OFF',
    title: 'Pain Today vs. Relief Today',
    narrative:
      'A televised economic forum asks Nigerians which presidential economic blueprint they would actually back if sworn in tomorrow.',
    breakingHeadline: 'THE ECONOMIC CROSSROADS: TWO BLUEPRINTS',
    breakingSubtext:
      'Plan A removes costly distortions immediately—causing 18 months of higher prices to stabilize currency, debt, and power long-term. Plan B keeps heavy price controls & cash/fuel relief to cushion households today, even if deficits grow.',
    choices: [
      {
        id: 'd4e-c1',
        emoji: '🏗️',
        label: 'Back Plan A — painful structural reform now so the foundation stops rotting.',
        sublabel: 'Endure heat today for long-term stability',
        consequence:
          'Unpopular in comment sections, yet your gut consistently votes for hard math over temporary painkillers.',
        impact: {
          visible: { energy: -2 },
          mental: { signalClarity: 8, mentalResilience: 6 },
          civic: { longTermism: 20, policyFocus: 14, institutionalTrust: 10 },
        },
        tag: 'institutional-lean',
      },
      {
        id: 'd4e-c2',
        emoji: '🍲',
        label: 'Back Plan B — people must survive today before any 5-year plan matters.',
        sublabel: 'Immediate household relief first',
        consequence:
          'You stay grounded in street reality: economic theory doesn’t buy garri when salaries haven’t moved.',
        impact: {
          visible: { energy: 2, clout: 6 },
          mental: { mentalResilience: 4 },
          civic: { longTermism: -18, policyFocus: 4 },
        },
        tag: 'populist-lean',
      },
      {
        id: 'd4e-c3',
        emoji: '🔨',
        label: 'Reject both — neither works until corruption & elite waste are smashed.',
        sublabel: 'Clean house before talking economics',
        consequence:
          'You don’t trust the math because you don’t trust the bucket. You want a radical break from business as usual.',
        impact: {
          visible: { energy: -4, clout: 8 },
          mental: { agency: 6 },
          civic: { institutionalTrust: -16, policyFocus: 6, civicGrit: 8 },
        },
        tag: 'disruptor-lean',
      },
    ],
  },
  {
    id: 'day4-echo-chamber',
    day: 4,
    dayLabel: 'Thursday',
    time: '08:45 PM',
    location: 'X (Twitter) • Trending in Nigeria',
    format: 'timeline',
    visual: 'timeline',
    badge: 'ECHO CHAMBER TEST',
    title: 'The Loyalty Ultimatum',
    narrative:
      'An influencer you actually like—someone whose views usually match yours—drops a fiery ultimatum right before the weekend.',
    posts: [
      {
        author: 'Naija Voice',
        handle: '@NaijaVoiceDaily',
        verified: true,
        content:
          'Let’s stop pretending: anyone who isn’t voting for our movement on Saturday is either bribed, tribalistic, or hates Nigeria. Unfollow them now. No middle ground! 🚫🇳🇬',
        likes: '16.4K',
        reposts: '6.2K',
        replies: '2.9K',
        timestamp: '14m',
      },
    ],
    choices: [
      {
        id: 'd4x-c1',
        emoji: '🧭',
        label: 'Push back: "Calling millions of Nigerians enemies is how echo chambers lose touch."',
        sublabel: 'Break ranks with your own crowd',
        consequence:
          'Die-hards call you a "fence-sitter," while dozens silently like your reply. Independent thinking costs clout—and builds steel.',
        impact: {
          visible: { energy: -6, clout: -8 },
          mental: { signalClarity: 16, boundaries: 16, mentalResilience: 8 },
          civic: { policyFocus: 14, institutionalTrust: 10 },
        },
        tag: 'signal-seeker',
      },
      {
        id: 'd4x-c2',
        emoji: '🔁',
        label: 'Repost it — "Honestly, he’s right. Enough of being polite."',
        sublabel: 'Ride with the tribe',
        consequence:
          'Instant validation from your timeline. Your feed grows louder and narrower; everyone outside starts looking like a villain.',
        impact: {
          visible: { energy: -4, clout: 12 },
          mental: { signalClarity: -16, boundaries: -12 },
          civic: { policyFocus: -14, institutionalTrust: -8 },
        },
        tag: 'noise-prone',
      },
      {
        id: 'd4x-c3',
        emoji: '👀',
        label: 'Mute the influencer and watch a calm interview from another perspective.',
        sublabel: 'Widen your lens quietly',
        consequence:
          'You don’t even agree with everything—yet you suddenly understand *why* ordinary people outside your bubble think differently.',
        impact: {
          visible: { energy: 10, clout: 0 },
          mental: { signalClarity: 14, mentalResilience: 12, boundaries: 8 },
          civic: { policyFocus: 12, longTermism: 8 },
        },
        tag: 'signal-seeker',
      },
    ],
  },
  {
    id: 'day5-local-drainage',
    day: 5,
    dayLabel: 'Friday',
    time: '12:15 PM',
    location: 'Your Street • Community Gate',
    format: 'street',
    visual: 'flood',
    badge: 'AGENCY CHECK',
    title: 'The Flooded Gutter',
    narrative:
      'Heavy rain is coming tonight and the street gutter is choked with plastic. Neighbors split in two: wait for the Local Government Chairman, or contribute ₦5,000 each and clear it now.',
    choices: [
      {
        id: 'd5l-c1',
        emoji: '🤝',
        label: 'Pay ₦5,000 AND help draft a signed letter to the LGA Councillor.',
        sublabel: 'Fix today, demand accountability tomorrow',
        consequence:
          'The gutter clears before dark, and six neighbors actually sign the letter. Pragmatism meets real civic muscle.',
        impact: {
          visible: { energy: -6, naira: -8, clout: 12 },
          mental: { agency: 18, mentalResilience: 6 },
          civic: { civicGrit: 16, institutionalTrust: 12, longTermism: 10 },
        },
        tag: 'institutional-lean',
      },
      {
        id: 'd5l-c2',
        emoji: '🔧',
        label: 'Pay ₦5,000 quietly and skip the government letter — "Nobody listens."',
        sublabel: 'Classic DIY Nigeria survival mode',
        consequence:
          'Your street stays dry tonight. You survive brilliantly on your own while expecting zero from the state.',
        impact: {
          visible: { energy: 2, naira: -8, clout: 6 },
          mental: { agency: 10, boundaries: 4 },
          civic: { institutionalTrust: -10, civicGrit: -4 },
        },
        tag: 'populist-lean',
      },
      {
        id: 'd5l-c3',
        emoji: '🚫',
        label: 'Refuse to pay — "Stop enabling failed government by doing their job!"',
        sublabel: 'Stand on principle',
        consequence:
          'You keep your ₦5,000, but when the storm hits at 9 PM, floodwater creeps right up to your gate.',
        impact: {
          visible: { energy: -10, naira: 4, clout: -10 },
          mental: { agency: -10, mentalResilience: -6 },
          civic: { institutionalTrust: -8, longTermism: -4 },
        },
        tag: 'disruptor-lean',
      },
    ],
  },
  {
    id: 'day5-eve-rumor',
    day: 5,
    dayLabel: 'Friday',
    time: '09:30 PM',
    location: 'WhatsApp • Election Eve',
    format: 'whatsapp',
    visual: 'whatsapp',
    badge: 'PRESSURE TEST',
    title: 'The "Already Rigged" Scare',
    narrative:
      'Election eve. Your alumni group explodes with panic messages telling everyone to stay indoors tomorrow.',
    chatGroupName: 'ALUMNI SQUAD 🔥',
    chatMembers: 'Tobi, Seyi, Amaka, +42 others',
    messages: [
      {
        sender: 'Tobi',
        text: 'Guys abeg stay indoors tomorrow o. My guy’s brother said results are already written. Don’t waste your Saturday in the sun.',
        time: '9:27 PM',
        isForwarded: true,
      },
      {
        sender: 'Amaka',
        text: 'I checked Polling Unit 014 — security and observers are confirmed. Fear is literally how voter suppression works.',
        time: '9:29 PM',
      },
    ],
    choices: [
      {
        id: 'd5e-c1',
        emoji: '⏰',
        label: 'Set a 6:30 AM alarm and go with Amaka & two neighbors.',
        sublabel: 'Safety in numbers, zero panic',
        consequence:
          'Calm, prepared, clear-headed. Courage isn’t recklessness—it’s verifying facts and showing up smart.',
        impact: {
          visible: { energy: 4, clout: 8 },
          mental: { signalClarity: 12, agency: 14, mentalResilience: 10 },
          civic: { civicGrit: 18, institutionalTrust: 8 },
        },
        tag: 'signal-seeker',
      },
      {
        id: 'd5e-c2',
        emoji: '🚪',
        label: 'Stay home tomorrow — "My one vote won’t change Nigeria anyway."',
        sublabel: 'Protect yourself and sit this one out',
        consequence:
          'You silence your alarm. Staying safe feels logical—yet a quiet voice wonders what happens when everyone thinks like this.',
        impact: {
          visible: { energy: 10, clout: -4 },
          mental: { agency: -14, boundaries: 4 },
          civic: { civicGrit: -22, institutionalTrust: -12 },
        },
        tag: 'non-voter',
      },
      {
        id: 'd5e-c3',
        emoji: '🎥',
        label: 'Go out fired up to film any drama live for social media.',
        sublabel: 'High adrenaline, high stakes',
        consequence:
          'Your pulse is already racing before midnight. You care deeply—though civic duty and adrenaline addiction are blurring.',
        impact: {
          visible: { energy: -10, clout: 8 },
          mental: { mentalResilience: -10, signalClarity: -4 },
          civic: { civicGrit: 12, institutionalTrust: -8 },
        },
        tag: 'burnout-risk',
      },
    ],
  },
  {
    id: 'day6-palliative-cash',
    day: 6,
    dayLabel: 'Saturday',
    time: '08:15 AM',
    location: 'Polling Unit Approach • Side Street',
    format: 'street',
    visual: 'polling',
    badge: 'STOMACH INFRASTRUCTURE',
    title: 'The ₦10k Alert & 5kg Rice Bag',
    narrative:
      'Fifty meters before the polling unit, a smiling ward coordinator waves you over. "My brother/sister, we know the country is hard—take this 5kg palliative rice and ₦10,000 transport money. Just snap your thumbprint for us inside." Your wallet is light after a brutal week.',
    choices: [
      {
        id: 'd6c-c1',
        emoji: '😏',
        label: 'Collect the ₦10k & rice — then still vote your conscience privately.',
        sublabel: '“Chop their money, use your head”',
        consequence:
          'You pocket the cash, dodge the phone-camera check, and walk into the booth with a grin. Peak Nigerian survival pragmatism.',
        impact: {
          visible: { naira: 18, energy: 4, clout: 6 },
          mental: { agency: 6, boundaries: 4 },
          civic: { institutionalTrust: -6, policyFocus: 4 },
        },
        tag: 'populist-lean',
      },
      {
        id: 'd6c-c2',
        emoji: '✋',
        label: 'Turn it down flat — "Keep your ₦10k, my next 4 years cost more."',
        sublabel: 'Zero compromise, even if pockets are tight',
        consequence:
          'The coordinator laughs: "You go still buy rice at market price tomorrow o!" Your wallet stays light, but your spine feels made of iron.',
        impact: {
          visible: { energy: 6, naira: -4, clout: -4 },
          mental: { boundaries: 16, agency: 14, signalClarity: 8 },
          civic: { policyFocus: 14, institutionalTrust: 12, longTermism: 14 },
        },
        tag: 'signal-seeker',
      },
      {
        id: 'd6c-c3',
        emoji: '🍚',
        label: 'Take the palliative and vote how they asked — "Belle first, abeg."',
        sublabel: 'Immediate relief beats abstract promises',
        consequence:
          'Tonight’s pot of stew is guaranteed. You tell yourself everyone else is taking theirs anyway—why be the only hero?',
        impact: {
          visible: { naira: 20, energy: -4, clout: 4 },
          mental: { agency: -12, boundaries: -10 },
          civic: { policyFocus: -16, longTermism: -16, institutionalTrust: -10 },
        },
        tag: 'noise-prone',
      },
    ],
  },
  {
    id: 'day6-polling-unit',
    day: 6,
    dayLabel: 'Saturday',
    time: '09:40 AM',
    location: 'Polling Unit 014 • Election Day',
    format: 'polling',
    visual: 'polling',
    badge: 'ELECTION DAY',
    title: 'The Moment of Truth',
    narrative:
      'No cameras. No family group chat. No Twitter crowd watching. Stripping away party colors and online hype, what do you actually do with your vote today?',
    choices: [
      {
        id: 'd6p-c1',
        emoji: '📐',
        label: 'Vote: The Systems Technocrat',
        sublabel: 'Data-driven reformer, slower visible results, strong economic track record',
        consequence:
          'Your thumb presses firmly. You are betting on competence, institutions, and compounding structure over spectacle.',
        impact: {
          visible: { energy: 6 },
          mental: { signalClarity: 10 },
          civic: { policyFocus: 18, longTermism: 18, institutionalTrust: 16, civicGrit: 14 },
        },
        tag: 'institutional-lean',
      },
      {
        id: 'd6p-c2',
        emoji: '🤲',
        label: 'Vote: The Grassroots Relief Leader',
        sublabel: 'Deep street network, immediate welfare, subsidies & everyday easing',
        consequence:
          'Your thumb presses firmly. You are voting for someone who prioritizes breathing room for ordinary households today.',
        impact: {
          visible: { energy: 6 },
          mental: {},
          civic: { policyFocus: 6, longTermism: -16, institutionalTrust: 6, civicGrit: 12 },
        },
        tag: 'populist-lean',
      },
      {
        id: 'd6p-c3',
        emoji: '⚡',
        label: 'Vote: The Anti-Establishment Disruptor',
        sublabel: 'Outsider promising to break old political cartels and shake up everything',
        consequence:
          'Your thumb presses firmly. You are done with recycled scripts—even if disruption carries risk, stagnation feels worse.',
        impact: {
          visible: { energy: 4 },
          mental: { agency: 8 },
          civic: { policyFocus: 8, longTermism: 6, institutionalTrust: -18, civicGrit: 16 },
        },
        tag: 'disruptor-lean',
      },
      {
        id: 'd6p-c4',
        emoji: '🛡️',
        label: 'Vote: The Security & Order Stronghand',
        sublabel: 'Decisive, tough authority focused first on security and enforcing discipline',
        consequence:
          'Your thumb presses firmly. Without safety and firm enforcement, no economic theory can survive.',
        impact: {
          visible: { energy: 4 },
          mental: {},
          civic: { policyFocus: -8, longTermism: -6, institutionalTrust: -6, civicGrit: 12 },
        },
        tag: 'populist-lean',
      },
      {
        id: 'd6p-c5',
        emoji: '🚷',
        label: 'Don’t Vote At All — Sit Out / Boycott the Ballot',
        sublabel: 'Stay home or leave it blank: none of them deserve your thumbprint',
        consequence:
          'You keep your thumb clean and walk away from the booth. Whether it’s protest or exhaustion, you refuse to endorse a system you don’t trust.',
        impact: {
          visible: { energy: 8, clout: -4 },
          mental: { boundaries: 6, agency: -8 },
          civic: { civicGrit: -28, institutionalTrust: -16 },
        },
        tag: 'non-voter',
      },
    ],
  },
  {
    id: 'day7-aftermath',
    day: 7,
    dayLabel: 'Sunday',
    time: '04:15 PM',
    location: 'Lagos • Election Aftermath',
    format: 'street',
    visual: 'sunset',
    badge: 'THE RESET',
    title: 'Monday Still Comes Tomorrow',
    narrative:
      'Results are trickling in across the 36 states and FCT. Social media is split between wild celebration, heartbreak, and conspiracy theories. Tomorrow is Monday. What is your actual next move?',
    choices: [
      {
        id: 'd7a-c1',
        emoji: '📓',
        label: 'Log off, journal your thoughts, and map your personal 90-day plan.',
        sublabel: 'Stay aware, refuse to lose yourself',
        consequence:
          'Quiet power. Whoever sits in Aso Rock, you still hold the steering wheel of your own mind.',
        impact: {
          visible: { energy: 14, naira: 4 },
          mental: { mentalResilience: 16, agency: 16, boundaries: 12, signalClarity: 8 },
          civic: { longTermism: 12, civicGrit: 10 },
        },
        tag: 'signal-seeker',
      },
      {
        id: 'd7a-c2',
        emoji: '🌪️',
        label: 'Stay glued to live result spaces and Twitter arguments until 3 AM.',
        sublabel: 'Can’t look away from the storm',
        consequence:
          'Your heart rate stays spiked all night. You know every ward tally—and wake up Monday completely drained.',
        impact: {
          visible: { energy: -16, clout: 6 },
          mental: { mentalResilience: -16, signalClarity: -8, boundaries: -8 },
          civic: { civicGrit: 4 },
        },
        tag: 'burnout-risk',
      },
      {
        id: 'd7a-c3',
        emoji: '🍢',
        label: 'Call a friend for suya and laughs — "We move, no matter what."',
        sublabel: 'Community warmth as medicine',
        consequence:
          'Laughter breaks the week’s tension. You remember why Nigerians survive almost anything: warmth, humor, and connection.',
        impact: {
          visible: { energy: 12, naira: -4, clout: 8 },
          mental: { mentalResilience: 14, boundaries: 6, agency: 6 },
          civic: { civicGrit: 4 },
        },
        tag: 'boundary-keeper',
      },
    ],
  },
];
