# Getting started — from zero

Follow these steps on a clean machine to run **Maddesigner** (API + web client).

## 1. Requirements

| Tool | Notes |
|------|--------|
| **Node.js** | v20 or newer (`node -v`) |
| **npm** | Comes with Node |
| **PostgreSQL** | Any reachable instance; examples use port **5433** |
| **Redis** | Port **6379** (BullMQ alert scheduler + jobs) |
| **Google Gemini API key** | Optional until you use AI routes (`GEMINI_API_KEY`) |

## 2. Clone and install dependencies

```bash
cd /path/to/maddesigner
npm install --prefix server
npm install --prefix client
```

(There is no root `package.json`; install in each folder.)

## 3. Database setup (PostgreSQL + Prisma)

An **empty** database has **no tables**. This project uses **Prisma Migrate**: SQL migration files live in **`server/prisma/migrations/`**. Running **`prisma migrate deploy`** applies them and creates tables such as `campaigns`, `alert_rules`, `users`, etc.

There is no separate “adapter” — Prisma generates a client from **`server/prisma/schema.prisma`** and applies the migration SQL to your database.

### 3.1 Create the database (empty)

You **reuse the same Postgres server** (e.g. Docker container `floor_nexus_postgres` on port **5433**) and add a **new database** named `maddesigner`.

**Option A — helper script** (from repo root, Postgres container must be running):

```bash
chmod +x scripts/create-maddesigner-db.sh   # once
./scripts/create-maddesigner-db.sh          # default: floor_nexus_postgres / postgres
```

**Option B — manual SQL**:

```bash
docker exec -i floor_nexus_postgres psql -U postgres -d postgres -c "CREATE DATABASE maddesigner;"
```

### 3.2 Apply migrations (creates all tables) — local Node

From **`server/`**, with **`DATABASE_URL`** set (see section 4):

```bash
cd server
npx prisma migrate deploy
```

Verify (optional):

```bash
docker exec -i floor_nexus_postgres psql -U postgres -d maddesigner -c "\dt"
```

You should see tables including `campaigns`, `alert_rules`, `alerts`, `users`, etc.

### 3.3 Seed demo data — local Node

Creates the demo user, campaigns, daily stats, and alert rules:

```bash
cd server
npm run db:seed
```

Equivalent:

```bash
npx prisma db seed
```

**Demo login after seed:** `demo@maddesigner.dev` / `Demo123!`

### 3.4 Docker Compose: migrations + seed on startup

The **`maddesigner-api`** image runs **`docker-entrypoint.sh`** before Node:

1. **`npx prisma migrate deploy`** — always (creates/updates tables from `prisma/migrations`).
2. If **`RUN_DB_SEED=true`** (default in `docker-compose.yml`) — runs **`node dist/scripts/seed.js`**.  
   If campaigns already exist, seed **skips** (no wipe). To force a full re-seed: set **`FORCE_SEED=true`** on the API container.

**Order of operations for Docker:**

1. Create empty DB **`maddesigner`** (section 3.1).
2. Ensure **`DATABASE_URL`** in Compose matches your Postgres user/password and **`host.docker.internal:5433`** (or your host).
3. `docker compose up --build` — wait for log lines **`Applying Prisma migrations`** then **`Starting application`**.

## 4. Server environment

```bash
cd server
cp .env.example .env
```

Edit **`server/.env`**:

| Variable | Purpose |
|----------|---------|
| `PORT` | API port; **3001** matches the client’s Vite proxy defaults |
| `DATABASE_URL` | Prisma URL to the **`maddesigner`** database |
| `JWT_SECRET` | Long random string for signing tokens |
| `GEMINI_API_KEY` | From [Google AI Studio](https://aistudio.google.com/) (needed for brief + generate routes) |
| `GEMINI_MODEL` | e.g. `gemini-2.5-flash` |
| `REDIS_HOST` / `REDIS_PORT` | Redis for BullMQ (default `127.0.0.1:6379`) |
| `CLIENT_ORIGIN` | Vite dev URL, usually `http://localhost:5173` |

If you already ran section 3.2–3.3, start the API:

```bash
cd server
npm run dev
```

- Health: `http://localhost:3001/health`
- OpenAPI: `http://localhost:3001/openapi.yaml`

## 5. Client environment

```bash
cd client
cp .env.example .env
```

For local development, **`VITE_API_URL` can stay empty** (Vite proxies `/api`, `/health`, `/openapi.yaml`, `/socket.io`).

```bash
cd client
npm run dev
```

Open **http://localhost:5173**.

## 6. Postman collection

1. Open Postman → **Import** → **Upload Files**.
2. Choose **`postman/Maddesigner.postman_collection.json`**.
3. Set **`baseUrl`** = `http://localhost:3001` (or your port).
4. Run **Auth → Login** — the test script saves **`token`**.
5. Use **`campaignId`**, **`ruleId`**, **`notificationId`** from responses when testing updates.

## 7. Docker Compose (Redis + API) — checklist

**`docker-compose.yml`** starts **`redis`** (container name **`redis`**) and **`maddesigner-api`**.

| Step | Action |
|------|--------|
| 1 | Postgres running (e.g. `floor_nexus_postgres` on **5433**). |
| 2 | Create empty DB **`maddesigner`** (section 3.1). |
| 3 | Set **`DATABASE_URL`** if user/password differ from defaults in `docker-compose.yml`. |
| 4 | Free host port **6379** if needed (remove conflicting Redis containers). |
| 5 | `docker compose up --build` — migrations run automatically; seed runs if **`RUN_DB_SEED=true`**. |

```bash
docker compose up --build
```

Remove stale containers if needed:

```bash
docker rm -f maddesigner-api 2>/dev/null || true
```

## 8. Troubleshooting

| Issue | What to check |
|-------|----------------|
| **`The table public.alert_rules does not exist` (P2021)** | Migrations never applied — run **`npx prisma migrate deploy`** (local) or restart API container (Docker entrypoint runs migrate). |
| Empty DB / no tables | Same as above; confirm **`DATABASE_URL`** points at **`maddesigner`**, not another database. |
| `Invalid environment configuration` | `DATABASE_URL` and `JWT_SECRET` (min length) in `server/.env` |
| Prisma migrate fails | DB exists; user can `CREATE DATABASE` and `CONNECT`; URL is correct |
| Client cannot reach API | Server running; `curl http://localhost:3001/health` |
| AI routes return 503 | `GEMINI_API_KEY` set |
| BullMQ / alerts | Redis running; logs `[alerts]` |
| `Bind for 0.0.0.0:6379 failed` | Another container uses **6379** |
| Socket / notifications | Sign in on the client; valid JWT |

## 9. Production build (overview)

```bash
cd server && npm run build && npm start
cd client && npm run build
```

For Docker production, keep the entrypoint so **`prisma migrate deploy`** runs on each deploy before the app starts.

Serve `client/dist` behind your host; set **`VITE_API_URL`** at build time if the API is on another origin.
