# CricHeroes Clone — Backend API

A Node.js / Express / MongoDB backend implementing the CricHeroes Clone SRS: cricket
scoring, tournament management, statistics, and platform administration, built to serve
the accompanying `cricheroes-clone` React frontend.

> **Note on the frontend:** the uploaded frontend (`cricheroes-clone-frontend.zip`) is
> currently a UI-only prototype — every page reads from a static `src/data/mockData.js`
> file and there is no API/axios layer yet. This backend implements the full API surface
> described in the SRS so the frontend can be wired up to it; it does not modify the
> frontend itself. See **"Connecting the frontend"** below for what that wiring involves.

## Tech stack

- **Runtime:** Node.js (18+) / Express 4
- **Database:** MongoDB via Mongoose 8
- **Auth:** JWT access tokens (15 min) + httpOnly refresh-token cookies (7 days), bcrypt password hashing
- **Real-time:** Socket.IO (live ball-by-ball updates, points-table refresh, notifications)
- **Media:** Cloudinary (player photos, team logos, tournament banners) via Multer
- **Email:** Nodemailer (falls back to console logging in development if SMTP isn't configured)

## Project layout

```
src/
├── config/         # db, cloudinary, socket.io setup
├── models/         # Mongoose schemas (Section 9 of the SRS)
├── controllers/    # request handlers, one file per module
├── routes/         # Express routers, mounted under /api
├── middlewares/    # auth, RBAC, validation, error handling, uploads, rate limiting
├── services/       # scoringEngine, fixtureGenerator, statsAggregator, nrrCalculator, notificationService
├── sockets/         # Socket.IO room handlers
├── validators/     # express-validator chains per module
├── utils/          # tokens, email, csv, error/response helpers
├── seed/           # demo data seeder (simulates a real match through the scoring engine)
├── app.js          # Express app (middleware + routes)
└── server.js       # HTTP + Socket.IO bootstrap
tests/              # Jest unit tests for the pure business logic
```

## Getting started

```bash
cd cricheroes-clone-backend
cp .env.example .env      # then fill in MONGODB_URI at minimum
npm install
npm run dev                # nodemon, http://localhost:5000
```

Requires a MongoDB instance — either local (`mongodb://127.0.0.1:27017/cricheroes-clone`)
or a MongoDB Atlas connection string. Cloudinary and SMTP are optional in development:
photo/logo/banner uploads will return a clear error until Cloudinary is configured, and
emails are logged to the console instead of sent until SMTP is configured.

### Seed demo data

```bash
npm run seed            # wipes the DB and creates demo users, teams, a tournament,
                         # fixtures, and TWO fully-simulated matches (played ball-by-ball
                         # through the real scoring engine, not hand-typed fixtures)
npm run seed:destroy     # only wipes the DB
```

The seeder prints demo login credentials at the end (all accounts share one password).
It's a good way to sanity-check the whole scoring → stats → points-table → scorecard
pipeline end-to-end against a real database.

### Running tests

```bash
npm test
```

`tests/` covers the parts of the system that are pure functions and don't need a live
database: NRR calculation (including the "bowled out early" overs convention), all three
fixture-generation formats (round-robin, knockout with byes, group+knockout), and the
scoring engine's delivery normalization + innings-replay logic (strike rotation, over
completion, wickets, all-out detection). Full endpoint/integration tests need a MongoDB
instance and aren't included here — see **Verification performed** below for exactly
what was and wasn't possible to test in this environment.

## API overview

All routes are mounted under `/api`. See the SRS (Section 8) for the full endpoint list;
a few implementation notes worth calling out:

- **Auth** (`/api/auth`): register/login/logout/refresh, forgot/reset password, email
  verification, `GET /me`. Refresh tokens are rotated on every use and stored (hashed)
  per-session so logout/refresh-reuse can be detected and revoked individually.
- **Live scoring** (`/api/matches/:id/...`): `PUT /batsmen` and `PUT /bowler` set the
  current crease state; `POST /deliveries` records a ball *using that state* (the client
  doesn't resend striker/non-striker/bowler on every ball); `DELETE /deliveries/last`
  undoes the most recent ball within a 2-minute grace window. Every innings' live score
  is a replay of its `deliveries` log rather than an incrementally-updated counter, so
  undo is just "drop the last delivery and replay" — see `services/scoringEngine.js`.
- **Stats** are likewise derived, not incrementally counted: `services/statsAggregator.js`
  recomputes a player's/team's/tournament's stats from the underlying completed-match
  deliveries every time, which makes result corrections and re-aggregation idempotent.
- **Sockets**: `join:match` / `leave:match` rooms plus a personal `user:<id>` room for
  notifications. Emitted events: `ball:update`, `over:complete`, `innings:complete`,
  `match:complete`, `milestone:reached`, `notification:new` (see SRS 8.13).

## Connecting the frontend

The uploaded `cricheroes-clone` frontend has no API layer yet — `AuthContext` hardcodes
a logged-in mock user and every page imports directly from `src/data/mockData.js`. To
wire it up to this backend you'd add (mirroring the SRS's own suggested client folder
structure): an `src/api/axiosClient.js` (baseURL → this server, `Authorization: Bearer`
header interceptor, silent-refresh-on-401 interceptor calling `POST /auth/refresh`), one
API module per resource (`authApi.js`, `teamApi.js`, etc.), replace `AuthContext`'s mock
state with real login/me calls, and swap each page's `mockData` import for the
corresponding API call. Socket.IO client wiring (`socket.io-client`, connecting with the
access token in `auth`, joining `match:<id>` on the Live Match / Scorer Console pages) is
the other piece for real-time updates. None of this was requested for this task, so the
frontend files are untouched — happy to do this wiring as a follow-up if useful.

## Security notes (SRS Section 16)

- Passwords bcrypt-hashed (10 salt rounds); password/refresh-token hashes never
  serialize to JSON (`toSafeJSON()` / `select: false`).
- Account lockout after 5 failed logins (15 min), independent of the IP-based rate
  limiter on `/auth/login` and `/auth/forgot-password`.
- Helmet, CORS restricted to `CLIENT_URL`, `express-mongo-sanitize` against NoSQL
  operator injection, `express-validator` on every mutating route.
- RBAC enforced server-side (`requireRole`, plus per-resource ownership checks like
  "only the assigned scorer or an admin may score this match") — the frontend's own
  route guards are UX only, per the SRS's own framing.
- All admin mutations write an `AuditLog` entry (actor, action, target, metadata).
- One known advisory: `multer@1.x` (pulled in transitively by
  `multer-storage-cloudinary@4`) has published CVEs fixed in `multer@2.x`; a major-version
  bump wasn't made here since `multer-storage-cloudinary@4`'s compatibility with
  `multer@2` isn't verified upstream. Worth revisiting before a production deployment.

## Verification performed

This environment has no outbound network access to MongoDB's download servers (`mongodb-memory-server`
was attempted and confirmed blocked) or an installable local `mongod` package, so a live
database integration test wasn't possible here. What *was* verified:

1. **Syntax** — every source file passes `node --check`.
2. **Dependency install** — `npm install` resolves and installs cleanly from a clean lock file.
3. **Full require-graph smoke test** — `require('./src/app.js')` successfully loads every
   route, controller, model, service, and middleware file with no DB connection needed
   (this alone catches the large majority of typos/missing-export/circular-require bugs).
4. **47 Jest unit tests** against the trickiest pure logic: NRR calculation (including
   the early-all-out overs convention), round-robin/knockout/group+knockout fixture
   generation (including a real bug this caught and fixed — knockout byes for
   non-power-of-two team counts were mis-sliced), and the scoring engine's delivery
   normalization and innings-replay (strike rotation, over completion, wicket handling,
   all-out detection).
5. **Manual read-through** of every controller and route file for auth/RBAC correctness,
   request/response shape consistency with the validators, and cross-file consistency
   (e.g. the delivery request contract used by `matchValidators`, `scoringEngine`, and
   `scoringController` all agree).

What this does **not** replace: running the actual seed script against a real MongoDB
instance, hitting live endpoints with real HTTP requests, or exercising Socket.IO events
end-to-end. If you can run `npm run seed` locally, it's a strong end-to-end sanity check
since it plays two full matches through the real scoring engine (not fixtures) before
computing stats/points-table/scorecards from that data.
