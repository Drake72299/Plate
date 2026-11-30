# Plate

Track daily macros, apply meal plans, and log strength workouts.

## Local development

```bash
npm install
env -u DATABASE_URL npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Local runs use in-memory PGlite and a simulated signed-in viewer.

## Stack

- Next.js App Router
- Postgres in production (`DATABASE_URL`), PGlite locally
- Cursor app identity for per-viewer data
