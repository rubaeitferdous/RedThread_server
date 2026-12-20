# Red Thread — Server

REST API for the Red Thread blood donation platform. This repository is maintained separately from the client.

Live URL: [https://redthread-server-rubaeitferdous.vercel.app](https://redthread-server-rubaeitferdous.vercel.app).

## Key features

- Express API with `GET /` and a database-aware `GET /health` endpoint.
- MongoDB driver connection pool, validated port/origin configuration, and indexes for users, requests, and funds.
- Modular user, donation request, and funding models, services, controllers, and route entry points.
- Bearer JWT verification, database-backed role and active-account middleware, and registration profile sync.
- Authenticated funding history, Stripe Checkout session creation, and verified funding recording.
- Dependencies ready for JWT auth, input validation, Stripe funding, and user password hashing.


## Roles planned for the API

- **Donor:** access and manage their own donation requests.
- **Volunteer:** view/filter all requests and change status only.
- **Admin:** manage users and all requests, and view platform statistics.

## Run locally

```bash
npm install
Copy-Item .env.example .env
npm run dev
```

The API listens at [http://localhost:4000](http://localhost:4000). `GET /health` verifies MongoDB connectivity and ensures the initial indexes. Production health endpoint: [https://redthread-server-rubaeitferdous.vercel.app/health](https://redthread-server-rubaeitferdous.vercel.app/health).

The client-side Next.js server validates Better Auth sessions and signs short-lived API JWTs with the shared `JWT_SECRET`; this API verifies those Bearer tokens. `verifyRole` reloads the persisted user role, and `verifyActive` rejects blocked/missing users for active-only operations.

The public `POST /chatbot` endpoint uses Gemini to answer blood-donation questions. Configure `GEMINI_API_KEY` and optionally `GEMINI_MODEL` on the server only. Requests are limited to 15 per IP per 10 minutes, retain at most 10 messages, and cap each message at 1,200 characters.

## Stripe test mode

Set `STRIPE_SECRET_KEY` to a Stripe test secret key in the server environment. Add the client live/local origin to `CLIENT_ORIGIN`. Checkout records USD test funding. Test card: `4242 4242 4242 4242`, with a future expiry, any three-digit CVC, and any postal code.

## Packages

Express, MongoDB driver, CORS, dotenv, JSON Web Token, bcryptjs, Zod, Stripe, TypeScript, and tsx.
