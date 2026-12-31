/// <reference types="@cloudflare/workers-types" />

export interface Env {
  ASSETS: Fetcher;
  PULSE_KV?: KVNamespace;
}

interface PulsePayload {
  archetypeId: string;
  voterId: string;
  zone: string;
  hustle: string;
  voteLikelihood: number;
  mentalCapacityIndex: number;
}

interface PulseStats {
  totalRuns: number;
  archetypes: Record<string, number>;
  voters: Record<string, number>;
  zones: Record<string, number>;
  totalMentalIndex: number;
  totalVoteLikelihood: number;
}

const PULSE_KEY = 'naija-mirror-pulse-v1';

const EMPTY_STATS: PulseStats = {
  totalRuns: 0,
  archetypes: {},
  voters: {},
  zones: {},
  totalMentalIndex: 0,
  totalVoteLikelihood: 0,
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function summarize(stats: PulseStats) {
  const total = Math.max(1, stats.totalRuns);
  return {
    totalRuns: stats.totalRuns,
    avgMentalIndex: Math.round(stats.totalMentalIndex / total),
    avgVoteLikelihood: Math.round(stats.totalVoteLikelihood / total),
    archetypes: stats.archetypes,
    voters: stats.voters,
    zones: stats.zones,
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Serverless Cloud Function: GET /api/pulse
    if (url.pathname === '/api/pulse' && request.method === 'GET') {
      if (!env.PULSE_KV) {
        return jsonResponse({ live: false, ...summarize(EMPTY_STATS) });
      }
      const raw = await env.PULSE_KV.get(PULSE_KEY);
      const stats: PulseStats = raw ? (JSON.parse(raw) as PulseStats) : { ...EMPTY_STATS };
      return jsonResponse({ live: true, ...summarize(stats) });
    }

    // Serverless Cloud Function: POST /api/pulse
    if (url.pathname === '/api/pulse' && request.method === 'POST') {
      try {
        const body = (await request.json()) as Partial<PulsePayload>;
        if (!body.archetypeId || !body.voterId || !body.zone) {
          return jsonResponse({ error: 'Invalid pulse payload' }, 400);
        }

        if (!env.PULSE_KV) {
          return jsonResponse({ live: false, saved: false, ...summarize(EMPTY_STATS) });
        }

        const raw = await env.PULSE_KV.get(PULSE_KEY);
        const stats: PulseStats = raw
          ? (JSON.parse(raw) as PulseStats)
          : {
              totalRuns: 0,
              archetypes: {},
              voters: {},
              zones: {},
              totalMentalIndex: 0,
              totalVoteLikelihood: 0,
            };

        stats.totalRuns += 1;
        stats.archetypes[body.archetypeId] = (stats.archetypes[body.archetypeId] ?? 0) + 1;
        stats.voters[body.voterId] = (stats.voters[body.voterId] ?? 0) + 1;
        stats.zones[body.zone] = (stats.zones[body.zone] ?? 0) + 1;
        stats.totalMentalIndex += Number(body.mentalCapacityIndex ?? 50);
        stats.totalVoteLikelihood += Number(body.voteLikelihood ?? 50);

        await env.PULSE_KV.put(PULSE_KEY, JSON.stringify(stats));
        return jsonResponse({ live: true, saved: true, ...summarize(stats) });
      } catch {
        return jsonResponse({ error: 'Malformed JSON body' }, 400);
      }
    }

    // Serve Vite React SPA via Cloudflare Workers Static Assets
    return env.ASSETS.fetch(request);
  },
};
