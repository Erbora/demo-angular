# Guestbook — demo full-stack app

A minimal but working full-stack app for trying out **autodeploy**:

- **`client/`** — Angular 20 single-page app (a guestbook: list + add messages).
- **`server/`** — Node.js + Express 5 API backed by **PostgreSQL** (`pg`).

The Angular app calls the API under `/api`; in production nginx serves the
built client and proxies `/api` to the backend (autodeploy wires this up).

```
demo-project/
├── client/                 # Angular app  → builds to client/dist (flat)
│   └── src/app/app.ts      # guestbook component (HttpClient)
├── server/                 # Express API
│   └── src/index.js        # /api/health, GET/POST /api/messages
├── .env.example            # PORT + DATABASE_URL (autodeploy seeds these)
└── .gitignore
```

## API

| Method | Route            | Description                          |
| ------ | ---------------- | ------------------------------------ |
| GET    | `/api/health`    | `{ status, db }` liveness check      |
| GET    | `/api/messages`  | Latest 100 messages                  |
| POST   | `/api/messages`  | Add a message `{ author?, text }`    |

The server reads `PORT` (default `3000`) and `DATABASE_URL` from the
environment, listens on `0.0.0.0`, creates the `messages` table on startup, and
retries the DB connection until it's ready — so it tolerates the database
container starting after the API.

## Run locally (optional)

Two terminals (Node 20+):

```bash
# 1. Postgres (Docker example)
docker run --rm -e POSTGRES_PASSWORD=changeme -e POSTGRES_DB=appdb -p 5432:5432 postgres:16-alpine

# 2. API
cd server && npm install
DATABASE_URL=postgresql://postgres:changeme@localhost:5432/appdb npm start

# 3. Angular dev server (proxy /api to the API yourself, or just hit the API directly)
cd client && npm install && npm start
```

## Deploy with autodeploy

Push this folder to a GitHub repo, then from the autodeploy tool:

```bash
autodeploy deploy --repo https://github.com/<you>/<this-repo>.git --host <vps-ip>
```

autodeploy detects `client/` (Angular) and `server/` (Node + Postgres), builds
the images, and brings up frontend + backend + db with Docker Compose. Visit
`http://<vps-ip>/`.

> Demo only — plain HTTP, placeholder DB credentials (`changeme`). Replace the
> secrets in `deploy/.env.deploy` on the server before any real use.
