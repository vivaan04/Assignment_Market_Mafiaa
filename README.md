# Mini-Compete (Simplified Monorepo)

This zip contains a minimal end-to-end implementation of the **Mini Compete** assignment:

- Backend: Nest-like app (Nest core) + Prisma + PostgreSQL
- Frontend: Next.js (minimal UI)
- DB: Postgres (via docker-compose)
- Auth: JWT (email/password)
- Features:
  - Signup / Login
  - Create competitions (organizer)
  - Register to competitions (participant)
  - Simple capacity + deadline checks
  - "Mailbox" simulated via DB table

> NOTE: For simplicity, worker queue + cron are simulated as **synchronous mailbox writes** on registration.  
> You can extend this with BullMQ + @nestjs/schedule if needed.

---

## 1. Prerequisites

- Node.js 18+
- Docker + Docker Compose
- npm

---

## 2. Setup

### 2.1. Clone / Extract

```bash
cd mini-compete
```

### 2.2. Start Postgres + Redis

```bash
docker-compose up -d postgres redis
```

### 2.3. Install backend dependencies

```bash
cd apps/backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
```

This will:

- create the DB schema
- seed:
  - 2 organizers: `org1@example.com`, `org2@example.com` (password: `password123`)
  - 5 participants: `user1@example.com` ... `user5@example.com` (password: `password123`)
  - 2 competitions

### 2.4. Run backend (dev)

```bash
npm run start:dev
```

Backend listens on: `http://localhost:3001` (see `.env`)

---

## 3. Frontend setup

In another terminal:

```bash
cd apps/frontend
npm install
npm run dev
```

Frontend listens on: `http://localhost:3000`

> Frontend uses `NEXT_PUBLIC_API_URL` from `apps/backend/.env`  
> Default: `http://localhost:3001`

---

## 4. Main API Flows (curl)

### 4.1 Signup (participant)

```bash
curl -X POST http://localhost:3001/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "New User",
    "email": "new@example.com",
    "password": "password123",
    "role": "PARTICIPANT"
  }'
```

Response:

```json
{ "token": "JWT_TOKEN" }
```

### 4.2 Login (organizer)

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "org1@example.com",
    "password": "password123"
  }'
```

Copy the `token` from response.

### 4.3 Create competition (organizer only)

```bash
TOKEN=...
curl -X POST http://localhost:3001/api/competitions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Code Golf",
    "description": "Shortest code wins",
    "tags": ["code", "golf"],
    "capacity": 100,
    "regDeadline": "2025-12-31T12:00:00.000Z",
    "startTime": "2026-01-01T10:00:00.000Z"
  }'
```

### 4.4 List competitions

```bash
curl http://localhost:3001/api/competitions
```

### 4.5 Register for competition (participant only)

```bash
PTOKEN=...  # participant JWT
curl -X POST http://localhost:3001/api/competitions/1/register \
  -H "Authorization: Bearer $PTOKEN"
```

### 4.6 View mailbox (simulated email)

```bash
PTOKEN=...
curl http://localhost:3001/api/me/mailbox \
  -H "Authorization: Bearer $PTOKEN"
```

---

## 5. Notes & Tradeoffs

- This implementation focuses on **end-to-end runnable flow**:
  - auth
  - competitions
  - registration
  - mailbox
- For simplicity:
  - No BullMQ / Redis queue worker
  - No cron scheduler
- However the DB schema (`MailBox` table) and structure make it easy to plug in:
  - a Nest worker that processes jobs and writes to `MailBox`
  - a cron job that finds upcoming competitions and enqueues reminders.

You can extend this codebase later to match the **full assignment spec** exactly.
