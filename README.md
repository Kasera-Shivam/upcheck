# UpCheck

API and website uptime monitoring with secure authentication. Add HTTP monitors, watch their status and response time, get email and webhook alerts when something goes down, share a public status page, and upgrade your plan with Razorpay.

## Features

**Accounts and security**

- Signup with email + password, verified with a 6-digit email OTP (hashed, 10 min expiry, 5 attempts, 60 s resend cooldown)
- Passwords hashed with bcrypt (`Bun.password`)
- Database-backed sessions: an httpOnly cookie holds a random token and only its SHA-256 hash is stored
- Password reset by email (hashed single-use token, 15 min expiry, all sessions revoked after reset)
- Change password (needs the current password, signs out every other device)
- Session management: see every signed-in device (browser, OS, IP), sign out one device or all others
- Logout from this device or from all devices
- Rate limiting on signup, OTP verification, login, forgot and reset password, change password and admin login
- Profile update and avatar upload (Cloudinary, JPG, PNG or WebP, max 3 MB)
- Daily cleanup job for expired sessions, expired verification tokens, old ping logs and expired plans

**Monitoring**

- HTTP monitors with GET, POST or HEAD, check interval of 1 to 60 minutes, timeout of 3 to 30 seconds
- Failure threshold (1 to 10 consecutive failures before a monitor is marked down)
- Alert email per monitor (defaults to the account email) and an optional webhook (paid plans)
- Pause, resume, edit and delete monitors (delete needs the monitor name as confirmation)
- SSRF protection: monitor and webhook URLs must resolve to public IP addresses, and redirects are not followed
- A response with status 200 to 399 counts as up
- Background worker checks due monitors every 5 seconds, with optional BullMQ + Redis queues and an automatic fallback to node-cron and direct alerts

**Incidents and alerts**

- An incident opens when the failure threshold is reached and closes on the next successful check (one open incident per monitor)
- Down and recovery alerts by email and webhook (Discord, Slack style JSON payload)
- Per-monitor incident history with duration

**Dashboard and status pages**

- Monitor list with search, status filter and pagination
- Monitor details: 24 hour uptime, average response time, latency chart, ping logs and incidents tabs
- PDF export of ping logs and incidents
- Public status page at `/status/:monitorId` (hides the target URL, alert email and webhook)

**Plans and billing**

- Free, Pro and Scale plans with limits on monitor count, minimum interval, log retention and webhooks
- Razorpay checkout with HMAC signature check, order ownership and amount check
- Prorated credit when upgrading from a paid plan, no downgrade while a paid plan is active
- Paid plans last 30 days, then the account is moved back to Free (extra monitors are paused, webhooks removed, intervals raised)
- Payment history with status filter, PDF receipts and PDF history export

**Admin panel**

- Separate admin login (`/admin/login`) with its own cookie
- Overview, users, monitors (without URLs or emails), plans (create, edit, enable or disable) and payments

## Tech Stack

| Layer    | Tech                                                                                                                         |
| -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix UI), TanStack Query, React Router, React Hook Form, Zod, Axios, Recharts |
| Backend  | Bun, Express, TypeScript, Zod, Multer, Cloudinary, node-cron, BullMQ + ioredis (optional), express-rate-limit, Razorpay, Brevo (email API)       |
| Database | PostgreSQL, Drizzle ORM                                                                                                      |

## Auth Design

1. Login creates a row in `sessions` and sets the `upcheck_session` cookie (httpOnly, 7 days). The cookie is `secure` and `sameSite=none` in production, and `sameSite=lax` in development.
2. Only the SHA-256 hash of the session token is stored in the database. Every request looks the hash up and joins the user and the active plan.
3. Because sessions live in the database, revoking one takes effect immediately.
4. The frontend treats a 401 as "signed out", so a wrong current password on the change-password route returns 400, not 401.
5. Admins use a separate cookie (`upcheck_admin_session`, 24 hours) and the same session table with `actor_type = admin`. Admin 401 responses do not sign out normal users.

**Signup:** `create` stores the password hash and the OTP hash in `verification_tokens`. The user row is created only after the OTP is verified, in one transaction together with the credentials account, the session and the Free plan.

**Password reset:** `forgot-password` always returns the same message, whether or not the email exists. A random token is emailed as a link and only its SHA-256 hash is stored with a 15 minute expiry. Using the token updates the password, deletes the token and deletes every session of that user in one transaction.

**Rate limits** (kept in memory, per IP, responds with 429):

| Route                                  | Limit                               |
| -------------------------------------- | ----------------------------------- |
| Signup and resend OTP                  | 10 per hour                         |
| Verify OTP                             | 10 failed attempts per 15 minutes   |
| Login                                  | 10 failed attempts per 15 minutes   |
| Forgot and reset password              | 5 per 15 minutes                    |
| Change password                        | 5 failed attempts per 15 minutes    |
| Admin login                            | 5 failed attempts per 15 minutes    |

## Known limitations

- Rate limits are kept in memory per IP, so they reset when the server restarts and are not shared between several API instances
- No email change flow, and only email + password login (the schema already has a `google` provider value)
- Emails are sent fire-and-forget: a failed OTP or reset email is only logged
- Razorpay payments are confirmed from the browser (`verify-payment`), there is no Razorpay webhook yet, so a payment made while the browser is closed is not activated automatically
- Plans are one-time 30 day purchases, there is no auto-renewal
- Only HTTP status checks are supported (no keyword, port or ping checks)
- Workers run inside the API process. With several API instances the monitor claim uses `FOR UPDATE SKIP LOCKED`, but the daily cleanup runs on every instance
- The public status page is open to anyone who has the monitor id
- The admin seed script falls back to a default password if `ADMIN_PASSWORD` is not set, always set your own

## API

All routes are under `/api`. Routes marked "No" for auth don't need a session cookie.

**Account (auth)**

| Method | Path                       | Auth | Description                                          |
| ------ | -------------------------- | ---- | ---------------------------------------------------- |
| POST   | `/account/create`          | No   | Start signup and email an OTP                        |
| POST   | `/account/verify`          | No   | Verify the OTP, create the account and sign in       |
| POST   | `/account/resend-otp`      | No   | Send a new OTP (60 s cooldown)                       |
| POST   | `/account/login`           | No   | Log in                                               |
| POST   | `/account/forgot-password` | No   | Email a password reset link (always responds the same) |
| POST   | `/account/reset-password`  | No   | Set a new password using the emailed token           |
| POST   | `/account/logout`          | Yes  | Log out (`?all=true` signs out every device)         |

**Account (profile and security)**

| Method | Path                      | Auth | Description                                                   |
| ------ | ------------------------- | ---- | ------------------------------------------------------------- |
| GET    | `/account/me`             | Yes  | Current user with active plan                                 |
| PATCH  | `/account/update`         | Yes  | Update first and last name                                    |
| PATCH  | `/account/avatar/update`  | Yes  | Upload avatar (form field `avatar`)                           |
| DELETE | `/account/avatar/delete`  | Yes  | Remove avatar                                                 |
| PATCH  | `/account/change-password`| Yes  | Change password, signs out other devices                      |
| GET    | `/account/security`       | Yes  | Linked providers and active sessions (`isCurrent`)            |
| DELETE | `/account/sessions`       | Yes  | Revoke one session (`?sessionId=`) or all others (`?allOther=true`) |

**Monitors**

| Method | Path                            | Auth     | Description                                   |
| ------ | ------------------------------- | -------- | --------------------------------------------- |
| POST   | `/monitor/create`               | Yes      | Create a monitor                              |
| GET    | `/monitor/list`                 | Optional | List monitors (empty list when signed out)    |
| GET    | `/monitor/:monitor_id/details`  | Yes      | Monitor, 24 hour stats, recent logs and incidents |
| GET    | `/monitor/:monitor_id/logs`     | Yes      | Paginated ping logs (limited by plan retention) |
| GET    | `/monitor/:monitor_id/incidents`| Yes      | Paginated incidents                           |
| GET    | `/monitor/public/:monitor_id`   | No       | Public status page data                       |
| PATCH  | `/monitor/:monitor_id/update`   | Yes      | Update a monitor                              |
| PATCH  | `/monitor/:monitor_id/toggle`   | Yes      | Pause or resume                               |
| DELETE | `/monitor/:monitor_id/delete`   | Yes      | Delete (`{ "name": "<monitor name>" }` in the body) |

**Plans and payments**

| Method | Path                    | Auth | Description                                      |
| ------ | ----------------------- | ---- | ------------------------------------------------ |
| GET    | `/plan/list`            | No   | Active plans                                     |
| GET    | `/plan/history`         | Yes  | Payment history                                  |
| POST   | `/plan/create-order`    | Yes  | Create a Razorpay order for an upgrade           |
| POST   | `/plan/verify-payment`  | Yes  | Verify the signature and activate the plan       |
| POST   | `/plan/record-failure`  | Yes  | Mark a pending payment as failed                 |
| POST   | `/plan/record-cancellation` | Yes | Mark a pending payment as cancelled           |

**Admin** (admin cookie required except login)

| Method | Path                     | Description                          |
| ------ | ------------------------ | ------------------------------------ |
| POST   | `/admin/login`           | Admin login                          |
| POST   | `/admin/logout`          | Admin logout                         |
| GET    | `/admin/me`              | Current admin                        |
| GET    | `/admin/overview`        | Totals, revenue, recent payments and incidents |
| GET    | `/admin/users`           | Users (`search`, `page`, `limit`)    |
| GET    | `/admin/monitors`        | Monitors (`search`, `status`, `page`, `limit`) |
| GET    | `/admin/plans`           | All plans                            |
| POST   | `/admin/plans`           | Create a plan                        |
| PATCH  | `/admin/plans/:plan_id`  | Update a plan (the Free plan cannot be disabled) |
| GET    | `/admin/payments`        | Payments (`status`, `page`, `limit`) |

**Query params:** monitor list takes `search`, `status` (`pending`, `up`, `down`, `paused`), `page` and `limit` (max 50). Logs take `page`, `limit` (max 100) and `status` (`all`, `up`, `down`). Incidents take `page`, `limit` (max 100) and `status` (`open`, `resolved`).

## Frontend Routes

| Path                              | Page                                                    |
| --------------------------------- | ------------------------------------------------------- |
| `/`                               | Landing page when signed out, monitor dashboard when signed in |
| `/monitors`                       | Monitor dashboard (needs login)                         |
| `/monitors/:monitorId`            | Monitor details, charts, logs and incidents             |
| `/plans`                          | Plans, checkout and payment history                     |
| `/settings`                       | Profile, change password, active sessions               |
| `/status/:monitorId`              | Public status page                                      |
| `/account/login`                  | Log in                                                  |
| `/account/create`                 | Sign up and OTP verification                            |
| `/account/password/forgot`        | Ask for a password reset link                           |
| `/account/reset-password?token=…` | Set a new password (opened from the email link)         |
| `/admin/login`                    | Admin login                                             |
| `/admin`                          | Admin dashboard                                         |

## Getting Started

### Prerequisites

- [Bun](https://bun.sh)
- PostgreSQL
- A [Cloudinary](https://cloudinary.com) account (avatar upload)
- A [Razorpay](https://razorpay.com) account (test keys are enough)
- A [Brevo](https://www.brevo.com) account and API key (OTP, reset and alert emails)
- Redis (optional, enables BullMQ queues)

### Backend

```bash
cd backend
cp .env.example .env     # fill in the values
bun install
bun run db:push          # creates the tables
bun run seed:plans       # creates the Free, Pro and Scale plans
bun run seed:admin       # creates the admin user
bun run dev
```

The API runs on `http://localhost:5000` by default.

Database scripts:

| Script                | What it does                                   |
| --------------------- | ---------------------------------------------- |
| `bun run db:push`     | Push the schema straight to the database (dev) |
| `bun run db:generate` | Generate a SQL migration from schema changes   |
| `bun run db:migrate`  | Apply the generated migrations                 |
| `bun run db:studio`   | Open Drizzle Studio                            |

Seed scripts:

| Script               | What it does                                                                      |
| -------------------- | --------------------------------------------------------------------------------- |
| `bun run seed:plans` | Upsert the default plans: Free (3 monitors, 5 min), Pro (15, 1 min), Scale (50, 1 min) |
| `bun run seed:admin` | Create or update the admin from `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `ADMIN_NAME`  |

### Frontend

```bash
cd frontend
cp .env.example .env
bun install
bun run dev
```

The app runs on `http://localhost:5173`. Set `FRONTEND_URL=http://localhost:5173` in `backend/.env`, otherwise CORS and the password reset link will not work.

Production build: `bun run build`.

### Environment variables

`backend/.env`

| Variable                | Description                                                              |
| ----------------------- | ------------------------------------------------------------------------ |
| `PORT`                  | API port (default `5000`, must be between 1000 and 65534)                |
| `NODE_ENV`              | `development`, `production` or `test` (production makes cookies secure)  |
| `DATABASE_URL`          | PostgreSQL connection string                                             |
| `REDIS_URL`             | Optional. Redis URL, enables BullMQ queues                               |
| `BACKEND_URL`           | Public URL of the API                                                    |
| `FRONTEND_URL`          | URL of the frontend (CORS origin and base of the reset link)             |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name                                                    |
| `CLOUDINARY_API_KEY`    | Cloudinary API key                                                       |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret                                                    |
| `RAZORPAY_KEY_ID`       | Razorpay key id                                                          |
| `RAZORPAY_KEY_SECRET`   | Razorpay key secret                                                      |
| `BREVO_API_URL`         | Brevo transactional email endpoint                                       |
| `BREVO_SENDER_EMAIL`    | Verified sender email address                                            |
| `BREVO_API_KEY`         | Brevo API key                                                            |
| `SUPPORT_EMAIL`         | Support address shown in emails                                          |
| `ADMIN_EMAIL`           | Only for `seed:admin`. Admin email                                       |
| `ADMIN_PASSWORD`        | Only for `seed:admin`. Admin password                                    |
| `ADMIN_NAME`            | Only for `seed:admin`. Admin display name                                |

`frontend/.env`

```
VITE_API_URL=http://localhost:5000
```

Use the server address only, without `/api` at the end. The app adds it.

## Deployment Notes

- Set `NODE_ENV=production` on the backend. Cookies then become `secure` with `sameSite=none`, so both the API and the frontend must be served over HTTPS.
- `FRONTEND_URL` must match the frontend origin exactly (no trailing slash), because it is the CORS origin.
- Set `VITE_API_URL` at build time to the public API address.
- `frontend/vercel.json` rewrites every path to `index.html` so React Router routes work after a reload.
- The API trusts one proxy hop (`trust proxy = 1`) so the session list shows the real client IP behind a reverse proxy.
- Start the API with `bun run start`.

## Project Structure

```
upcheck/
  backend/
    src/
      config/        # env, constants, Razorpay client
      db/            # Drizzle client and schema
      helpers/       # user and active plan helpers
      lib/           # Cloudinary, mailer (Brevo)
      middlewares/   # auth, admin auth, validation, upload, errors
      modules/       # account, admin, auth, monitor, plan (controller, schema, service)
      queues/        # BullMQ queues and Redis connection
      rateLimit/     # express-rate-limit setup
      routes/        # Express routers
      schemas/       # shared Zod schemas
      scripts/       # plan and admin seed scripts
      services/      # alert (email and webhook) service
      templates/     # email templates
      utils/         # crypto, pagination, response, SSRF-safe URL validator
      workers/       # ping worker, ping executor, daily cleanup
    drizzle/         # generated SQL migrations
  frontend/
    src/
      api/           # axios calls
      hooks/         # React Query hooks
      components/    # app components (ui/ holds shadcn components, settings/ the settings sections)
      pages/         # account, home, monitor, plans, settings, public, admin
      layouts/ routes/ context/ validations/ lib/
```
