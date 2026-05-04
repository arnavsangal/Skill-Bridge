# SkillBridge Backend (Partial)

This is a partial Node.js backend for your half-year presentation.

## Implemented modules
- Health check
- Login/register and token-based auth
- Current user profile endpoint
- Skill list endpoint
- Browse users endpoint
- Create/view/update swap requests

## Tech
- Node.js
- Express
- Postgres (Supabase) for users, profiles, sessions
- In-memory swap store (demo only)

## Run
1. Create tables in Supabase using [`sql/schema.sql`](./sql/schema.sql)
2. (Optional) Load demo users with [`sql/seed.sql`](./sql/seed.sql)
3. (Optional) Load 20 additional demo users with [`sql/seed-more-users.sql`](./sql/seed-more-users.sql)
4. (Optional) Load demo activity with [`sql/seed-demo-activity.sql`](./sql/seed-demo-activity.sql)
5. Copy `.env.example` to `.env` and set `DATABASE_URL` from Supabase
6. `cd backend`
7. `npm install`
8. `npm run dev`

Server runs at `http://localhost:5000`.

## Demo credentials
- `aryan0606@skillswap.com` / `aryan123`
- `arnav1208@skillswap.com` / `arnav123`
- `shikhar1710@skillswap.com` / `shikhar123`

## Sample API
- `GET /api/health`
- `POST /api/auth/login`
- `POST /api/auth/register`
- `GET /api/auth/me` (Bearer token)
- `GET /api/skills`
- `GET /api/users?skill=React`
- `GET /api/profile` (Bearer token)
- `PUT /api/profile` (Bearer token)
- `POST /api/swaps` (Bearer token)
- `GET /api/swaps/mine` (Bearer token)
- `PATCH /api/swaps/:id` (Bearer token)
