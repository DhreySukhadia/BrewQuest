# BrewQuest

**Inclusive coffee discovery, tasting journal, and Coffee DNA personalization.**

BrewQuest helps coffee drinkers understand what they enjoy — without gatekeeping. Whether you stir an everyday instant coffee before work or dial in a single-origin pour-over on weekends, instant, ground, and whole-bean coffees are treated as first-class equals. Log your cups, collect roaster stamps and milestone badges in your Coffee Passport, and watch your 8-dimension Coffee DNA adapt into plain-English, explainable recommendations.

---

## V1 Feature Highlights

- **Verified Coffee Catalogue & `pg_trgm` Search (`/coffees`):** Browse verified specialty roasters and approachable instant coffee brands with PostgreSQL trigram (`pg_trgm`) prefix and accent-insensitive matching, multi-facet format/roaster/flavour filtering, and clean pagination.
- **Private Custom Coffees (`/coffees/custom/[id]`):** Add your own beans, blends, or instant jars (`USER_CUSTOM`, owner-only) so every cup you drink can be logged without leaking private entries into the public catalog.
- **Brew Log & Tasting Journal (`/brew-log`, `/brew-log/[id]`):** Log any coffee across 10 brew methods — including **Instant**, **South Indian Filter**, **Café Order**, **Espresso**, **Pour-Over**, **French Press**, **Moka Pot**, **AeroPress**, **Cold Brew**, and **Other** — with a 1–5 rating and optional recipe/tasting notes.
- **Coffee Passport (`/passport`):** Automatically earn collectible coffee cards progressing through `DISCOVERED` (1 brew), `FAMILIAR` (5 brews), and `SIGNATURE` (20 brews), tactile roaster completion stamps, and 10 reversible milestone badges backed by real Postgres transactions.
- **Per-User Coffee DNA (`/profile`, `/onboarding`):** An 8-dimension deterministic taste engine (`BODY`, `ACIDITY`, `SWEETNESS`, `BITTERNESS`, `FLAVOR`, `AROMA`, `FINISH`, `OTHER`) combining onboarding priors with recency weighting, repeat dampening, and habitual method tracking.
- **Persona-Aware Explainable Recommendations (`/dashboard`):** Tailored suggestions across four personas (`BEGINNER`, `INSTANT_LOVER`, `EXPLORER`, `ENTHUSIAST`) paired with human-readable `reasons[]` (*"Why this?"*) and an optional stretch pick introducing unfamiliar flavour notes.

---

## Architecture & Tech Stack

BrewQuest is organized as a `pnpm` workspace monorepo (`pnpm@9.12.3`, Node.js `>=20`):

| Workspace | Stack | Responsibility |
|---|---|---|
| `apps/web` | Next.js `14.2`, React `18`, Tailwind CSS `3.4`, TypeScript `5.6` | Editorial App Router UI, Better Auth `/api/auth/*` proxy, typed API client |
| `apps/api` | NestJS `10.4`, Better Auth `1.x`, `class-validator`, TypeScript `5.6` | REST API, session/role guards, Coffee DNA scoring, search, recommendations |
| `packages/db` | Prisma `5.22`, PostgreSQL `18` (`pg_trgm`) | Shared Prisma schema, migrations, compiled CJS runtime client, idempotent seed |
| `packages/config-typescript` & `packages/eslint-config` | Shared tooling | Unified strict `tsconfig` presets and ESLint rules |

```text
BrewQuest/
├── apps/
│   ├── api/                 # NestJS REST API & Better Auth server (port 4000)
│   └── web/                 # Next.js App Router frontend (port 3000)
├── packages/
│   ├── db/                  # Prisma schema, migrations, compiled client, seed
│   ├── config-typescript/   # Shared TypeScript configs
│   └── eslint-config/       # Shared ESLint preset
├── docker-compose.yml       # Local PostgreSQL 18 container (127.0.0.1:5434)
└── package.json             # Monorepo scripts & pnpm@9.12.3 config
```

---

## Local Setup

### 1. Prerequisites
- **Node.js** `20+` (with Corepack enabled: `corepack enable`)
- **pnpm** `9.12.3` (via `corepack pnpm`)
- **Docker Desktop** (for local PostgreSQL 18)

### 2. Start PostgreSQL 18
```bash
docker compose up -d
docker compose ps   # Wait until brewquest-postgres reports healthy on 127.0.0.1:5434
```

### 3. Configure Environment Variables
Copy each template file and fill in local values (never commit `.env` or `.env.local`):

- **Database (`packages/db/.env`):** Copy `.env.example` to `packages/db/.env` (`DATABASE_URL="postgresql://brewquest:brewquest_dev_password@127.0.0.1:5434/brewquest?schema=public"`).
- **Backend (`apps/api/.env`):** Copy `apps/api/.env.example` to `apps/api/.env` and generate a unique 32+ character `BETTER_AUTH_SECRET` (e.g., `openssl rand -base64 32`).
- **Frontend (`apps/web/.env.local`):** Copy `apps/web/.env.example` to `apps/web/.env.local`.

### 4. Install, Migrate, Build `@brewquest/db`, and Seed
```bash
corepack pnpm install
corepack pnpm --filter @brewquest/db exec prisma migrate deploy
corepack pnpm --filter @brewquest/db run build
corepack pnpm --filter @brewquest/db run seed
```
The seed script is idempotent and populates starter specialty roasters, instant coffee brands, 26 sensory attributes across 8 categories, and 14 verified coffees.

### 5. Run the Applications
Run both services in development mode from the repo root:
```bash
corepack pnpm dev
```
Or start them individually:
```bash
# Terminal 1 — NestJS API (http://localhost:4000)
corepack pnpm --filter @brewquest/api run start:dev

# Terminal 2 — Next.js Web (http://localhost:3000)
corepack pnpm --filter @brewquest/web run dev
```

---

## Testing & Quality Verification

```bash
# Typecheck across all packages
corepack pnpm --filter @brewquest/db exec tsc --noEmit
corepack pnpm --filter @brewquest/api exec tsc --noEmit
corepack pnpm --filter @brewquest/web exec tsc --noEmit

# Lint & full monorepo build
corepack pnpm lint
corepack pnpm build

# Backend unit tests (224 unit tests)
corepack pnpm --filter @brewquest/api test

# Live PostgreSQL integration tests (62 integration tests; requires Docker Postgres on 127.0.0.1:5434)
corepack pnpm --filter @brewquest/api run test:integration
```

---

## Roadmap (Post-V1)

- **Beanii AI Chat:** Conversational tasting companion grounded in each user's Coffee DNA and brew journal.
- **Analytics Pipeline:** Aggregate tasting trends and cohort insights beyond raw event collection.
- **Admin Moderation UI:** Visual review workflow backing `PATCH /coffees/:id/review` for community coffee submissions.
- **Email & OAuth Activation:** Transactional email verification/password reset delivery and live Google OAuth credentials.
