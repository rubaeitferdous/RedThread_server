# Red Thread — Server

REST API for the Red Thread blood donation platform. This repository is maintained separately from the client.

Live URL: [https://redthread-server-rubaeitferdous.vercel.app](https://redthread-server-rubaeitferdous.vercel.app).

## Key features

- Express API foundation with health endpoints and origin-restricted CORS.
- MongoDB connection configured through environment variables.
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

The API listens at [http://localhost:4000](http://localhost:4000). `GET /health` reports service configuration. Production health endpoint: [https://redthread-server-rubaeitferdous.vercel.app/health](https://redthread-server-rubaeitferdous.vercel.app/health).

## Packages

Express, MongoDB driver, CORS, dotenv, JSON Web Token, bcryptjs, Zod, Stripe, TypeScript, and tsx.
