# Red Thread — Server

REST API for the Red Thread blood donation platform. This repository is maintained separately from the client.

## Key features

- Express API foundation with health endpoints and origin-restricted CORS.
- MongoDB connection configured through environment variables.
- Dependencies ready for JWT auth, input validation, Stripe funding, and user password hashing.

## Run locally

```bash
npm install
Copy-Item .env.example .env
npm run dev
```

The API listens at [http://localhost:4000](http://localhost:4000). `GET /health` reports service configuration. Add the deployed API URL here when available.

## Packages

Express, MongoDB driver, CORS, dotenv, JSON Web Token, bcryptjs, Zod, Stripe, TypeScript, and tsx.
