# Red Thread — Server

REST API for the Red Thread blood donation platform. This repository is maintained separately from the client.

Live URL: [https://redthread-server-rubaeitferdous.vercel.app](https://redthread-server-rubaeitferdous.vercel.app).

## Key features

- Express API with `GET /` and a database-aware `GET /health` endpoint.
- MongoDB driver connection pool, validated port/origin configuration, and indexes for users, requests, and funds.
- Modular user, donation request, and funding models, services, controllers, and route entry points.
- Dependencies ready for JWT auth, input validation, Stripe funding, and user password hashing.

The three resource routers intentionally return `501` until their authenticated feature endpoints are implemented in later stages.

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

## Packages

Express, MongoDB driver, CORS, dotenv, JSON Web Token, bcryptjs, Zod, Stripe, TypeScript, and tsx.
