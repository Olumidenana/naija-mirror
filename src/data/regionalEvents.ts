import { NigeriaZone } from '../types/game';

export interface RegionalLiveEvent {
  msg: string;
  effect: 'alert' | 'nepa-off' | 'nepa-on' | 'info';
}

/**
 * Real-life state & geopolitical-zone street happenings across Nigeria.
 * Drives the simultaneous open-world ticker & environmental wear-and-tear
 * so Lagos, Abuja, Kano, Enugu, Port Harcourt, Maiduguri & Diaspora each feel authentic!
 */
export const REGIONAL_LIVE_EVENTS: Record<NigeriaZone, RegionalLiveEvent[]> = {
  sw: [
    {
      msg: '🚨 LAGOS CHECKPOINT: Officers flagging Danfos & Okadas near Mile 2 / Ikeja ("Papers or settle!")',
      effect: 'alert',
    },
    {
      msg: '⚡ EKEDC / IKEDC JUST TOOK LIGHT! "I Better Pass My Neighbor" generators roaring across the street!',
      effect: 'nepa-off',
    },
    {
      msg: '🗣️ AGBERO JUNCTION TAX: Area boys shouting "Owo mi da?! Danfo & Keke pay your Oshodi ticket!"',
      effect: 'alert',
    },
    {
      msg: '💡 UP NEPA!! Streetlights & Ikeja plazas power back on!',
      effect: 'nepa-on',
    },
    {
      msg: '⛽ THIRD MAINLAND & FUEL QUEUE: Petrol hits ₦1,250/L — commercial buses double evening fare!',
      effect: 'info',
    },
    {
      msg: '📢 CAMPAIGN MEGAPHONE VAN: "Vote continuity! Ignore social media noise — Lagos is working!"',
      effect: 'info',
    },
  ],
  nc: [
    {
      msg: '🚨 ABUJA CONVOY SIREN: VIP motorcade blocks Airport Road & Wuse II junction for 15 minutes!',
      effect: 'alert',
    },
    {
      msg: '⚡ AEDC JUST TOOK LIGHT! Estate inverters & diesel generators kicking in across Wuse!',
      effect: 'nepa-off',
    },
    {
      msg: '⛽ NYANYA–MARARABA RUSH: Fuel queue stretches past the bridge — civil servants stranded!',
      effect: 'info',
    },
    {
      msg: '💡 UP NEPA!! AEDC restores power across the district!',
      effect: 'nepa-on',
    },
    {
      msg: '📢 FEDERAL RADIO RUMOR: "New subsidy/palliative list dropping tonight — check your ward!"',
      effect: 'info',
    },
    {
      msg: '🚨 STOP & SEARCH: Joint patrol checking vehicles along Kubwa Expressway!',
      effect: 'alert',
    },
  ],
  nw: [
    {
      msg: '🛺 KANO ADAIDAITA SAHU RUSH: Hundreds of yellow Kekes swarming Kantin Kwari & Sabon Gari!',
      effect: 'info',
    },
    {
      msg: '⚡ KEDCO JUST TOOK LIGHT! Market tailors & shops switching to small generators!',
      effect: 'nepa-off',
    },
    {
      msg: '📻 MAI SHAYI STREET PARLIAMENT: Heated radio political debate over grain & fertilizer prices!',
      effect: 'info',
    },
    {
      msg: '💡 UP NEPA!! Power restored across Nassarawa & Kano streets!',
      effect: 'nepa-on',
    },
    {
      msg: '🚨 HIGHWAY CHECKPOINT: Officers stopping commercial trucks & bikes on Zaria Road!',
      effect: 'alert',
    },
    {
      msg: '⛽ FUEL SCARCITY SURGE: Black-market jerrycans selling along the roadside!',
      effect: 'alert',
    },
  ],
  se: [
    {
      msg: '🛒 ENUGU / ONITSHA COMMERCE HUSTLE: Traders arguing over dollar rate & shop electricity bills!',
      effect: 'info',
    },
    {
      msg: '⚡ EEDC JUST TOOK LIGHT! Plazas & welding shops fire up diesel generators!',
      effect: 'nepa-off',
    },
    {
      msg: '🚨 SECURITY CHECKPOINT: Heavy stop-and-search along New Haven / Enugu–Onitsha Expressway!',
      effect: 'alert',
    },
    {
      msg: '💡 UP NEPA!! EEDC brings light back to the street!',
      effect: 'nepa-on',
    },
    {
      msg: '🗣️ MONDAY RESILIENCE: Traders & commuters weighing safety vs. daily bread — "Nwanne we move!"',
      effect: 'alert',
    },
    {
      msg: '📢 TOWNHALL BROADCAST: "Self-help community roads vs. federal promises — who gets your vote?"',
      effect: 'info',
    },
  ],
  ss: [
    {
      msg: '🌫️ PORT HARCOURT SOOT & HEAT: Oil-city irony — living beside refineries while queuing for fuel!',
      effect: 'alert',
    },
    {
      msg: '⚡ PHED JUST TOOK LIGHT! GRA & Mile 1 generators roaring across the avenue!',
      effect: 'nepa-off',
    },
    {
      msg: '🚨 RIVERS ROADBLOCK: Police patrol checking phones & papers near Aba Road flyover!',
      effect: 'alert',
    },
    {
      msg: '💡 UP NEPA!! PHED restores grid power across the street!',
      effect: 'nepa-on',
    },
    {
      msg: '🗣️ OIL-CITY GIST: "Dem promise refinery since 2015 — na who we go believe for ballot now?"',
      effect: 'info',
    },
    {
      msg: '📢 CAMPAIGN VAN PASSING: Loudspeakers blasting election promises down the boulevard!',
      effect: 'info',
    },
  ],
  ne: [
    {
      msg: '🚨 BORNO SECURITY CHECKPOINT: Calm military/police verification on the main boulevard!',
      effect: 'alert',
    },
    {
      msg: '⚡ YEDC JUST TOOK LIGHT! Solar boreholes & shop inverters keeping the street running!',
      effect: 'nepa-off',
    },
    {
      msg: '💧 SOLAR BOREHOLE QUEUE: Neighbors sharing water & discussing food prices with quiet solidarity.',
      effect: 'info',
    },
    {
      msg: '💡 UP NEPA!! Power returns across Maiduguri streets!',
      effect: 'nepa-on',
    },
    {
      msg: '📻 RADIO TOWNHALL: Citizens demanding real security & schools over empty campaign posters!',
      effect: 'info',
    },
    {
      msg: '⛽ TRANSPORT FARE JUMP: Fuel tanker delay pushes Keke fares up across town!',
      effect: 'alert',
    },
  ],
  diaspora: [
    {
      msg: '💸 REMITTANCE ALERT: Exchange rate swings again — family WhatsApp asking for "urgent ₦50k"!',
      effect: 'alert',
    },
    {
      msg: '⚡ HOMECOMING SHOCK: EKEDC takes light 10 minutes after you land in Lagos ("Welcome back IJGB!")',
      effect: 'nepa-off',
    },
    {
      msg: '📱 3 AM X SPACES: Heated diaspora election debate — "Will you actually fly home to vote?"',
      effect: 'info',
    },
    {
      msg: '💡 UP NEPA!! Estate inverter & grid power kick back in!',
      effect: 'nepa-on',
    },
    {
      msg: '🚨 AIRPORT ROAD CHECKPOINT: Officer spots your foreign accent — "Welcome home my oga, settle boys!"',
      effect: 'alert',
    },
    {
      msg: '📢 VIRAL TIKTOK CLIP: "Nigeria is either booming or collapsing depending on which account you follow!"',
      effect: 'info',
    },
  ],
};
