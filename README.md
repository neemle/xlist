# XList — TODO List (Thick Client)

Monorepo with:
- `apps/backend`: NestJS 11 + TypeORM (SQLite) REST API
- `apps/frontend`: Angular 20 standalone + Angular Material

## Prerequisites

- Node.js `>= 24`
- npm `>= 10`

## Setup

```bash
npm install
```

Create an env file for the backend:

```bash
cp apps/backend/.env.example apps/backend/.env
```

## Run (dev)

```bash
npm run dev
```

- Backend: `http://localhost:3000`
- Frontend: `http://localhost:4200`

## Run (separately)

```bash
npm run dev:backend
npm run dev:frontend
```

## Tests

```bash
npm test
```

## Docker (single container: API + UI)

```bash
docker compose up --build
```

- App (UI + API): `http://localhost:3000`

Or without compose:

```bash
docker build -t xlist .
docker run --rm -p 3000:3000 \
  -e PORT=3000 \
  -e DB_PATH=/app/data/xlist.sqlite \
  -e JWT_SECRET=change-me \
  -e JWT_EXPIRES_IN=24h \
  -v xlist_sqlite_data:/app/data \
  xlist
```
