import { NigeriaZone, PlayerHustle, ZoneProfile } from '../types/game';

export const PLAYER_HUSTLES: { id: PlayerHustle; label: string; emoji: string; deadlineContext: string }[] = [
  {
    id: 'tech',
    label: 'Tech / Remote',
    emoji: '💻',
    deadlineContext: 'your remote client messages: "Need this push live by 8 AM."',
  },
  {
    id: 'business',
    label: 'Business / Trade',
    emoji: '🏪',
    deadlineContext: 'your supplier texts that restock prices just jumped 25% before 8 AM.',
  },
  {
    id: 'student',
    label: 'Student / Corper',
    emoji: '🎓',
    deadlineContext: 'your 8 AM test & project submission are looming with zero light to read.',
  },
  {
    id: 'salary',
    label: '9–5 / Civil',
    emoji: '💼',
    deadlineContext: 'your boss drops an urgent 8 AM deck while fuel queues stretch 2km.',
  },
];

export const NIGERIA_ZONES: ZoneProfile[] = [
  {
    id: 'sw',
    label: 'South-West (Lagos / Ibadan / Abeokuta)',
    shortLabel: 'South-West',
    commuteLocation: 'Third Mainland / Lagos–Ibadan Express',
    commuteContext: 'Transport fare just jumped 40% overnight. Inside a packed yellow Danfo crawling in traffic,',
    homeLocation: 'Your Apartment • Yaba / Bodija',
    hangoutLocation: 'Spot • Ikeja / Ibadan',
    localIssueTitle: 'The Flooded Street Gutter',
    localIssueNarrative:
      'Heavy rain is coming tonight and the street drainage is choked with plastic. Residents split in two: wait for the Local Government Chairman, or contribute ₦5,000 each and clear it now.',
    pollingLocation: 'Polling Unit 014 • South-West',
    aftermathLocation: 'South-West • Election Aftermath',
    transitName: 'yellow Danfo',
  },
  {
    id: 'nc',
    label: 'North-Central (Abuja / Jos / Ilorin)',
    shortLabel: 'Abuja / NC',
    commuteLocation: 'Nyanya–AYA Express, Abuja',
    commuteContext: 'Fuel scarcity just doubled morning fares along the expressway. Inside a packed commuter bus,',
    homeLocation: 'Your Apartment • Wuse / Gwarinpa',
    hangoutLocation: 'Café • Maitama / Jos',
    localIssueTitle: 'The Estate Water & Road Levy',
    localIssueNarrative:
      'The access road to your district is washed out and water supply has stalled for 4 days. Neighbors argue: petition FCDA / the LGA Chairman, or contribute ₦5,000 each for an immediate patch-up.',
    pollingLocation: 'Polling Unit 014 • FCT / NC',
    aftermathLocation: 'Abuja / NC • Election Aftermath',
    transitName: 'commuter bus',
  },
  {
    id: 'nw',
    label: 'North-West (Kano / Kaduna / Sokoto)',
    shortLabel: 'North-West',
    commuteLocation: 'Kano Municipal / Kaduna Express',
    commuteContext: 'Food and transport costs just spiked at the morning market park. Inside a crowded Keke/bus,',
    homeLocation: 'Your Home • Nassarawa / Kaduna',
    hangoutLocation: 'Tea Spot • Kano / Kaduna',
    localIssueTitle: 'The Market & Transformer Breakdown',
    localIssueNarrative:
      'Your neighborhood transformer blew right before the weekend heat. Elders and youths are split: march to the distribution office & LGA Chairman, or contribute ₦5,000 each to fix it privately.',
    pollingLocation: 'Polling Unit 014 • North-West',
    aftermathLocation: 'North-West • Election Aftermath',
    transitName: 'Keke / commuter bus',
  },
  {
    id: 'se',
    label: 'South-East (Enugu / Owerri / Awka)',
    shortLabel: 'South-East',
    commuteLocation: 'New Haven–Okpara Ave, Enugu',
    commuteContext: 'Shops are rushing to beat Monday tension and transport fares just surged. Inside a shuttle bus,',
    homeLocation: 'Your Apartment • Enugu / Owerri',
    hangoutLocation: 'Lounge • Independence Layout',
    localIssueTitle: 'The Community Security & Road Fix',
    localIssueNarrative:
      'Your street’s main junction is dark and muddy after heavy rain. Residents are split: wait for the state/LGA authorities to intervene, or contribute ₦5,000 each for solar streetlights and drainage.',
    pollingLocation: 'Polling Unit 014 • South-East',
    aftermathLocation: 'South-East • Election Aftermath',
    transitName: 'shuttle bus',
  },
  {
    id: 'ss',
    label: 'South-South (PH / Benin / Uyo / Calabar)',
    shortLabel: 'South-South',
    commuteLocation: 'Aba Road • Port Harcourt',
    commuteContext: 'Oil-city inflation and black-soot haze hit hard as morning fares jump 40%. Inside a packed bus,',
    homeLocation: 'Your Apartment • GRA PH / Uyo',
    hangoutLocation: 'Spot • New GRA / Benin',
    localIssueTitle: 'The Flooded Junction & Soot',
    localIssueNarrative:
      'Stormwater has submerged your street junction before weekend rain. Neighbors argue: pressure the Local Government Chairman, or contribute ₦5,000 each to hire laborers and clear the channel today.',
    pollingLocation: 'Polling Unit 014 • South-South',
    aftermathLocation: 'South-South • Election Aftermath',
    transitName: 'commuter bus',
  },
  {
    id: 'ne',
    label: 'North-East (Maiduguri / Yola / Bauchi)',
    shortLabel: 'North-East',
    commuteLocation: 'Post Office Roundabout • Maiduguri / Yola',
    commuteContext: 'Highway checkpoints and fuel hikes just pushed morning fares up sharply. Inside a Keke/bus,',
    homeLocation: 'Your Home • Bauchi / Yola',
    hangoutLocation: 'Hangout • GRA Yola / Bauchi',
    localIssueTitle: 'The Community Borehole & Patrol',
    localIssueNarrative:
      'Your area’s main borehole pump failed right before the weekend. Residents debate: wait for the Local Government council to replace it, or contribute ₦5,000 each to repair it before dusk.',
    pollingLocation: 'Polling Unit 014 • North-East',
    aftermathLocation: 'North-East • Election Aftermath',
    transitName: 'Keke / bus',
  },
  {
    id: 'diaspora',
    label: 'Diaspora (UK / US / Canada / Abroad)',
    shortLabel: 'Diaspora',
    commuteLocation: 'Morning Train • Listening to Naija Spaces',
    commuteContext: 'FX rates just swung overnight while you listen to a live Nigerian morning show on the train:',
    homeLocation: 'Your Flat • Abroad (Calling Home)',
    hangoutLocation: 'Naija Spot • Diaspora Hangout',
    localIssueTitle: 'The Home-Town Association Levy',
    localIssueNarrative:
      'Your hometown alumni group back in Nigeria needs ₦5,000 equivalent per member to fix a flooded community road before Election Day. Members argue whether diaspora should keep subsidizing government failure.',
    pollingLocation: 'Live Election Feed • Watching Nigeria',
    aftermathLocation: 'Diaspora • Election Aftermath',
    transitName: 'commuter train',
  },
];

export function getZoneProfile(zoneId: NigeriaZone): ZoneProfile {
  return NIGERIA_ZONES.find((z) => z.id === zoneId) ?? NIGERIA_ZONES[0];
}

export function getHustleProfile(hustleId: PlayerHustle) {
  return PLAYER_HUSTLES.find((h) => h.id === hustleId) ?? PLAYER_HUSTLES[0];
}
