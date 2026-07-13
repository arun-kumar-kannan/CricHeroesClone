# CricHeroes Clone — Frontend

A React frontend for the CricHeroes-style cricket scoring & tournament
management platform described in the SRS. Plain CSS (no Tailwind), React
Router, and mock in-memory data so the whole thing runs without a backend.

## Stack
- React 19 + Vite
- React Router (client-side routing)
- Recharts (run-rate / analytics charts)
- Hand-written CSS design system (`src/index.css` for tokens/reset, `src/App.css` for components) — **no Tailwind**

## Getting started
```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build to /dist
npm run preview   # preview the production build
```

## What's included
- **Public pages**: home (with a live-score ticker and hero scoreboard), tournament listing, tournament details (overview / fixtures / points table / leaderboard tabs), match details, scorecards, player & team profiles, global search.
- **Auth flow**: login, register (with role picker), forgot/reset password, verify email — all mocked client-side.
- **Role-aware dashboard**: one `/dashboard` route that renders different widgets for Player, Team Manager, Organizer, Scorer, Umpire, and Admin. A "View as…" switcher in the header lets you preview every role without logging in separately (demo affordance only — remove before wiring to a real backend).
- **Live match experience**: `/matches/:id/live` simulates incoming Socket.IO-style ball updates every few seconds; `/matches/:id/score` is a touch-friendly scorer console (run pad, extras, wicket, undo) matching the SRS's mobile scoring requirements.
- **Admin panel**: users, tournament oversight, moderation queue, analytics with a participation chart.
- Responsive down to mobile (see the breakpoints at the bottom of `App.css`), large tap targets on the scorer console, keyboard focus states, and `prefers-reduced-motion` support on the ticker.

## Design notes
- Palette: turf green (`--pitch-green`), leather-ball red (`--ball-red`), scoreboard gold (`--accent-gold`), on a cream pitch base (`--cream`), with an ink navy (`--ink`) for dark surfaces like the ticker and live scoreboard.
- Type: **Teko** (condensed, scoreboard-style) for headings, **Inter** for body text, **Space Mono** for all numeric/stat displays — runs, overs, points tables, timers — so scores read like a real digital scoreboard.
- Signature element: the scrolling LED-style score ticker at the very top of the site.

## Connecting a real backend
Every page reads from `src/data/mockData.js`. To wire up the real Node/Express + MongoDB API from the SRS:
1. Replace the imports in each page with calls to your API client (axios/fetch).
2. Swap `AuthContext` (`src/context/AuthContext.jsx`) for real JWT-based login/refresh calls.
3. Replace the `setInterval` simulation in `LiveMatch.jsx` with a Socket.IO client subscribed to the `match:<id>` room.
4. `ScorerConsole.jsx` already mirrors the required actions (run, extra, wicket, undo) — point its handlers at `POST /api/matches/:id/deliveries` etc.

## Project structure
```
src/
  components/   common (Button, Badge, Avatar…), layout (Navbar, Sidebar, Ticker…), cards, scoring (ScoringPad, OverTimeline, RunRateChart)
  pages/        auth, dashboard, players, teams, tournaments, matches, admin, misc
  context/      AuthContext (mock)
  data/         mockData.js — the whole in-memory "database"
  routes/       ProtectedRoute, RoleRoute guards
```
