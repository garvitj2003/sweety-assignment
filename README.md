# Sweety — Blood Glucose Tracker

A full-stack blood glucose tracking application where diabetes patients log up to 4 readings per day across mealtime slots, view daily, month-to-date, and previous-month reports, and share progress with an assigned doctor.

## Tech Stack

- **Backend**: Node.js, Express, Prisma ORM, PostgreSQL 16, `bcrypt`, `jsonwebtoken`
- **Caching & Jobs**: Redis 7 (`ioredis`) for report caching, `bullmq` for daily reminder jobs
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Recharts
- **Testing**: Vitest, Supertest (backend), React Testing Library (frontend)
- **Containerization**: Docker & Docker Compose

## Implemented Features

### Required
- **Authentication**: Register & log in with `name`, `email`, and `password` (`bcrypt` hashing + JWT). Users only access their own readings.
- **Readings CRUD**: Add, view, edit, and delete readings (`date`, `slot`, `value` in `mg/dl`) across the 4 slots (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`).
- **Validation**:
  - Value required: `"Please enter a glucose value."`
  - Whole number 40–600: `"Value must be between 40 and 600 mg/dl."`
  - One reading per slot per day: `"You already have an <Slot> reading for this date."`
  - Max 4 readings per day: `"You can add only 4 readings per day."`
  - No future dates: `"Date cannot be in the future."`
- **Reports**: Daily (with slot breakdown), Month-to-date, and Previous month summaries showing highest, lowest, average (rounded to 1 decimal), and reading count, with empty states.

### Bonus Tasks
- **Pagination**: `GET /api/readings?page=1&limit=20` with UI pagination controls.
- **Charts**: Interactive Recharts trend line for Month-to-date and Previous month readings.
- **Docker**: `docker-compose.yml` starting PostgreSQL, Redis, Express API, and Nginx-served React client.
- **Frontend Tests**: React Testing Library tests for `ReadingForm` validation and submission.
- **Redis Caching**: Report results cached per user/date in Redis and invalidated on any reading `POST`/`PUT`/`DELETE`.
- **BullMQ Background Job**: Daily reminder worker (`0 20 * * *`) logging reminders for patients with fewer than 4 readings today (also triggerable via `POST /api/jobs/reminders/run`).
- **Doctor Role**: Doctor accounts can assign patients by email and inspect their daily, month-to-date, and monthly reports + trend charts.

---

## Getting Started

### Option 1: Docker Compose (Recommended)

```bash
cp .env.example .env
docker compose up --build
```

Then seed the database in another terminal:

```bash
docker compose exec server npm run db:seed
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:5000/api`

### Option 2: Local Development

#### 1. Environment Variables
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Update `server/.env` with your local `DATABASE_URL` (PostgreSQL) and `REDIS_URL` (optional — set `ENABLE_REDIS=false` and `ENABLE_BULLMQ=false` if running without Redis).

#### 2. Database Setup & Seed
```bash
cd server
npm install
npx prisma generate
npx prisma db push
npm run db:seed
```

#### 3. Run Server & Client
```bash
# Terminal 1 (API)
cd server
npm run dev

# Terminal 2 (Frontend)
cd client
npm install
npm run dev
```

---

## Running Tests

### Backend Tests (Vitest + Supertest)
```bash
cd server
npm test
```

### Frontend Typecheck, Tests (React Testing Library), & Build
```bash
cd client
npm run typecheck
npm test
npm run build
```

---

## Seeded Demo Accounts

| Role | Email | Password |
|---|---|---|
| Patient | `demo@sweety.app` | `Password123!` |
| Patient 2 | `alex@sweety.app` | `Password123!` |
| Doctor | `doctor@sweety.app` | `Password123!` |

`demo@sweety.app` is pre-assigned to `doctor@sweety.app` and has sample readings across today, the current month, and the previous month.

---

## Notes

### Assumptions
- **Calendar Dates**: Readings store `reading_date` as a PostgreSQL `DATE` (`YYYY-MM-DD`) rather than a UTC timestamp so mealtime slots stay anchored to the calendar day regardless of timezone.
- **Graceful Cache/Queue Degradation**: If Redis is unavailable or `ENABLE_REDIS=false` / `ENABLE_BULLMQ=false`, the API continues to serve reports directly from PostgreSQL without crashing.
- **Doctor Assignment**: For simplicity in a screening app, a doctor can assign any registered patient by email (`POST /api/doctor/patients`). In production, this would use a patient consent/invite flow.

### What I Would Improve With More Time
- Add refresh-token rotation + HTTP-only cookies instead of storing JWTs in `localStorage`.
- Add CSV/PDF export for monthly reports so patients can download or print summaries for clinic visits.
- Add end-to-end tests with Playwright running against the Docker Compose stack.
- Add patient-initiated doctor invite/approval workflow and audit logging for doctor report views.
