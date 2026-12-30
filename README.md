# indrobeam5 — Full Stack App with Deployment

Same REST API + React frontend as indrobeam4, with Vercel deployment, Lighthouse checks, bundle splitting, and Vitest unit tests.

## Setup

```bash
npm install
cp .env.example .env
# edit .env with PostgreSQL/Supabase credentials and JWT_SECRET
npm run db:push
npm run dev
```

## Deploy to Vercel

```bash
npm run build
vercel --prod
```

Set these in Vercel dashboard (Project → Settings → Environment Variables):
- `NODE_ENV=production`
- `JWT_SECRET=...`
- `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`

Or connect GitHub repo in vercel.com/new for auto-deploy on push.

## Supabase (free PostgreSQL)

Create a project at supabase.com, go to Settings → Database → Connection string and copy the host, user, and password into the env vars.

## Run tests

```bash
npm test
```

Tests are in `src/shared/validation.test.js` and `src/shared/pagination.test.js`.

## Bundle size

Vite splits the bundle into chunks: vendor (React), lucide icons, and app code.

```bash
npm run build
npx vite-bundle-visualizer
```

## Lighthouse

```bash
npm run build && node server.js &
npx lighthouse http://localhost:3000 --output html --view
```

Web Vitals targets: LCP < 2.5s, INP < 100ms, CLS < 0.1

## API

Same as indrobeam4 — full CRUD for items and categories with JWT auth and Zod validation.

## Scripts

```bash
npm run dev          # dev server
npm run build        # production build
npm run start        # serve production
npm test             # run Vitest tests
npm run db:push      # push schema to PostgreSQL
```
