# FinTracker API

[![CI](https://github.com/AbenezerYBekele/FinTrackerBackend/actions/workflows/ci.yml/badge.svg)](https://github.com/AbenezerYBekele/FinTrackerBackend/actions/workflows/ci.yml)

REST API behind the [FinTracker](https://github.com/AbenezerYBekele/FinTracker) mobile app. It stores income and expense transactions in Postgres and reads receipt photos with Google Gemini.

**Stack:** Node.js · Express · Neon Postgres · Clerk · Google Gemini · Upstash Redis · Vitest + Supertest · GitHub Actions

## Security model

- **Every route except `GET /` needs a Clerk session token** (`Authorization: Bearer <token>`). It's verified with `@clerk/express`.
- **The user comes from the verified token, never from the request.** Every query is scoped to that user, so one user cannot read, search or delete another user's data. `user_id` in a request body is ignored. A `:userId` in the path must match the token, or the request gets a 403.
- **The Gemini key lives only on the server.** The app sends the photo to `POST /receipts/scan`.
- **Input validation:** titles, amounts, types and categories are checked. An amount's sign always follows its type (expenses are stored negative). Search terms are escaped for `ILIKE`.
- **Per-user rate limits** (60 requests per minute, 10 scans per minute) with Upstash Redis.
- **No internal details leak:** errors return generic JSON, and request bodies and user data are not logged.

## Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Health check |
| `GET` | `/transactions/:userId` | The caller's transactions, newest first (`[]` when there are none) |
| `GET` | `/transactions/summary/:userId` | `{ balance, income, expenses }`, where `expenses` is positive |
| `GET` | `/transactions?search=rent` | Search the caller's transactions by title, category or type |
| `POST` | `/transactions` | Create `{ title, amount, type, category }` |
| `DELETE` | `/transactions/:id` | Delete one of the caller's transactions |
| `POST` | `/receipts/scan` | `{ image: <base64>, mimeType }` → `{ title, amount, type, category }` |

## Running locally

```bash
npm install
cp .env.example .env   # fill in the values
npm run dev
```

`DATABASE_URL`, `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` are required: the server exits at startup without them. On a fresh database the `transactions` table is created automatically.

## Tests

```bash
npm test
```

The tests mock the database and Clerk and check routing, authorization (401/403, per-user scoping), validation, search escaping, error handling and the receipt-scan flow. CI runs them on every push and pull request.

## Project structure

```
app.js                 Express app: middleware order, routes
server.js              env checks, DB init, listen, graceful shutdown
config/db.js           Neon client and schema bootstrap
middleware/            auth (Clerk), rate limiting, error handling
controllers/           transactions, receipt scanning
services/gemini.js     Gemini call with JSON schema output
lib/                   validation, receipt parsing, shared categories
tests/                 Vitest + Supertest
```
