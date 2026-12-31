# 🚀 Launch NAIJA MIRROR Live on Cloudflare Workers (Before Tomorrow!)

This project is pre-configured as a **Cloudflare Worker** serving:
1. Your Vite React game (`dist/`) via **Workers Static Assets** (unlimited free static bandwidth across 300+ global edge nodes).
2. Your serverless cloud function (`worker/index.ts`) at **`/api/pulse`** for live nationwide player stats when the game goes viral.

---

## 3 Commands to Ship Live (PowerShell)

Open PowerShell in `C:\Users\USER\.gemini\antigravity\scratch\naija-mirror`:

### 1. Sign in to your free Cloudflare account (one-time)
```powershell
npx.cmd wrangler login
```

### 2. (Optional — for Live Nationwide "Nigeria Pulse" Stats) Create KV Storage
```powershell
npx.cmd wrangler kv namespace create PULSE_KV
```
Copy the `id` it prints, open `wrangler.jsonc`, uncomment the `kv_namespaces` block, and paste your `id`.
*(If you skip this step, the game still deploys and runs 100% smoothly without crashing!)*

### 3. Build & Deploy Live 24/7
```powershell
npm.cmd run build
npx.cmd wrangler deploy
```

Cloudflare will print your live 24/7 public URL:
`https://naija-mirror.<your-subdomain>.workers.dev`

Share that link on X, WhatsApp, and TikTok — it runs completely on its own even when your laptop is off!

---

## Swapping Your Own Candidate Artwork Later
If you commission or draw your own Nigerian presidential candidate illustrations/toons, simply drop them into `public/art/` (e.g., replace `public/art/ballot-mirror.jpg`) and run `npm.cmd run build` + `npx.cmd wrangler deploy` to update live in 10 seconds.
