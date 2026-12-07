# Paddock & Pitch — Universal Live Anti-Doomscroll Sports Desk

A full-stack **Next.js (TypeScript, App Router, Vanilla CSS)** sports hub built for **any** Formula 1 and European football fan — replacing social media doomscrolling with a personalized, distraction-free sports desk.

## Key Features
- **Welcome Onboarding for Newcomers**: First-time visitors pick their supported **football clubs (max 5 across Europe's Top 5 leagues)**, **Formula 1 teams (max 3)**, and **Formula 1 drivers (max 2)** — and can customize them anytime via **⚙ Edit Teams**.
- **Google Sign-In with Saved Preferences**: Sign in with Google OAuth 2.0 (`/api/auth/google`, verified server-side with HMAC-signed `HttpOnly` cookies) and your clubs, F1 teams, drivers, mood, predictions, and read history are saved via `/api/preferences` so you never have to re-enter them on future visits.
- **Dynamic Live Auto-Refresh (`1m / 5m / 15m / 30m`)**:
  - **My Teams (`/api/my-teams?clubs=...`)**: Dynamically fetches live ESPN recent results & upcoming fixtures for whichever 1–5 clubs you follow.
  - **Daily Briefing (`/api/briefing`)**: Aggregates live BBC Sport, Sky Sports, and The Guardian RSS feeds, prioritizing your selected clubs, F1 teams, and F1 drivers.
  - **Formula 1 Pit Wall (`/api/f1`)**: Syncs live WDC/WCC standings, latest GP results, and next GP status from the Jolpica/Ergast F1 API, highlighting your chosen F1 teams & drivers.
  - **Stats Corner (`/api/leagues?league=...&clubs=...`)**: Live Top 5 European leagues + UEFA Champions League tables with dynamic club highlights, sortable PPG, Golden Boot bars, and Head-to-Head Versus Lab.
  - **Fabrizio Romano Transfer Wire (`/api/transfers?clubs=...`)**: Live Fabrizio Romano YouTube Atom + Sky/BBC transfer feeds dynamically tagged to your chosen clubs.
- **In-App Editorial Reader**: Read complete multi-paragraph reports and transfer dossiers right inside the app (`Esc`, `←`, `→`, Save, Mark Read & Next).

## Run Locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000` in your browser.

## Enable Real Google Sign-In
1. Go to [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials) and create an **OAuth 2.0 Client ID** (Application type: **Web application**).
2. Add `http://localhost:3000` (and your deployed Vercel URL) under **Authorized JavaScript origins**.
3. Put the Client ID in `.env.local`:
   ```bash
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   SESSION_SECRET=any-long-random-string
   ```
4. Restart `npm run dev`.

## Deploying to Vercel & Permanent Cloud Database Note
Push this folder to GitHub and import it at [vercel.com/new](https://vercel.com/new), setting `NEXT_PUBLIC_GOOGLE_CLIENT_ID` and `SESSION_SECRET` in Vercel Environment Variables.
- Locally (or on a persistent Node server / VPS / Railway / Render), `/api/preferences` persists user selections to `.data/user-preferences.json`.
- For multi-instance serverless deployments on Vercel (where `/tmp` is ephemeral across cold starts), you can swap the two functions in [`src/lib/preferencesStore.ts`](src/lib/preferencesStore.ts) (`getUserPreferences` / `saveUserPreferences`) to Upstash Redis / Vercel KV or Supabase Postgres in ~10 lines.
