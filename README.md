# Maddesigner

Full-stack implementation: **Section 1** (React dashboard, AI brief builder, notification UI) and **Section 2** (Express API, Prisma/PostgreSQL, Gemini, JWT, rate limiting, OpenAPI, Socket.IO, BullMQ + Redis).

## Quick links

- **Step-by-step setup (from scratch):** [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md)
- **Postman collection:** [postman/Maddesigner.postman_collection.json](postman/Maddesigner.postman_collection.json)
- **OpenAPI (YAML):** `server/openapi.yaml` (also served at `/openapi.yaml` when the API runs)

## Environment files

| Location | Purpose |
|----------|---------|
| `server/.env.example` | Template for the API — copy to `server/.env` |
| `client/.env.example` | Template for the web app — copy to `client/.env` |

Local `.env` files are listed in `.gitignore`; use `.env.example` as the source of truth and document real secrets outside the repo.

## Defaults

- **API:** `http://localhost:3001` (see `PORT` in `server/.env`)
- **Client (dev):** `http://localhost:5173`
- **Demo user (after `npm run db:seed` in `server`):** `demo@maddesigner.dev` / `Demo123!`

## UI palette

Background `#DDDBD6`, foreground `#10100F`, primary `#FF1A00`, lighter accent `#FF5C4D` — same brand in light and dark (inverted bg/text); toggle persisted in `localStorage`.

**Database:** Prisma migrations live in **`server/prisma/migrations/`**. Apply with **`npx prisma migrate deploy`** (local) or automatically on **Docker** startup via **`server/docker-entrypoint.sh`**.

**Docker:** `docker-compose.yml` runs **API + Redis** (container name `redis`). Create empty DB **`maddesigner`** with **`scripts/create-maddesigner-db.sh`**, then `docker compose up --build`. Full order of steps: **[docs/GETTING_STARTED.md](docs/GETTING_STARTED.md)**.
