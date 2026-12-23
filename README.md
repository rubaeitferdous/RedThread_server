# 🩸 Red Thread — Server
 
REST API for **Red Thread**, a blood donation platform that connects donors with people who need blood.
 
- **Live API:** https://redthread-server-rubaeitferdous.vercel.app
- **Health check:** https://redthread-server-rubaeitferdous.vercel.app/health
- **Client repository:** https://github.com/rubaeitferdous/RedThread_client
 
## Features
 
- Bearer JWT authentication with role-based and active-account checks
- Donation requests with a status workflow (`pending`, `inprogress`, `done`, `canceled`)
- Donor search by blood group, district and upazila
- Admin user management (roles and blocking)
- Stripe Checkout funding with server-side payment verification
- Gemini-powered, rate-limited blood donation assistant
- Input validation with Zod
 
## Tech stack
 
Node.js, TypeScript, Express 5, MongoDB (native driver), JSON Web Token, Zod, Stripe, Google Gen AI SDK, express-rate-limit, tsx.
 
## Getting started
 
### Prerequisites
 
- Node.js 20.19 or later
- A MongoDB database (local or Atlas)
- Optional: a Stripe test secret key and a Gemini API key
 
### Installation
 
```bash
git clone https://github.com/rubaeitferdous/RedThread_server.git
cd RedThread_server
npm install
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
npm run dev
```
 
The API runs at `http://localhost:4000`.
 
### Environment variables
 
| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Defaults to `4000` |
| `CLIENT_ORIGIN` | Production | Allowed origins, comma-separated. The first is used for Stripe redirects |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `MONGODB_DB` | No | Database name, e.g. `redthread` |
| `JWT_SECRET` | Yes | Must match the client's `JWT_SECRET` |
| `STRIPE_SECRET_KEY` | For funding | Stripe secret key |
| `GEMINI_API_KEY` | For chatbot | Gemini API key |
| `GEMINI_MODEL` | No | Overrides the default model |
 
### Scripts
 
| Command | Description |
| --- | --- |
| `npm run dev` | Start with file watching |
| `npm start` | Start the server |
| `npm run typecheck` | Type-check without emitting files |
 
## Authentication
 
The client signs a 15-minute JWT (issuer `red-thread-client`) after validating the user's Better Auth session. Send it with protected requests:
 
```http
Authorization: Bearer <token>
```
 
Roles and active status are read from the API database on each protected request, not trusted from the token. Admin role and status changes are also mirrored to Better Auth's `user` collection so client-side dashboards and API authorization stay in sync. The first admin must still be configured in both user collections manually.
 
## API reference
 
**Access:** Public, Auth (any valid token), Active (not blocked), or the listed roles.
 
### General
 
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/` | Public | API info |
| GET | `/health` | Public | Database check and index setup |
| GET | `/stats` | Admin, Volunteer | Total donors, requests and funding |
| GET | `/stats/request-activity` | Admin, Volunteer | Request counts by day (7 days), week (8 weeks), and month (12 months) |
| POST | `/chatbot` | Public | Ask the assistant |
 
### Users
 
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/users` | Auth | Create or sync own profile |
| GET | `/users/donors/search` | Public | Search active donors (`bloodGroup`, `district`, `upazila`) |
| GET | `/users/role/:email` | Auth (own) | Get own role and status |
| GET | `/users/:email` | Auth (own) | Get own profile |
| PATCH | `/users/:email` | Auth (own) | Update own profile |
| GET | `/users` | Admin | List users (`status`, `page`, `limit`) |
| PATCH | `/users/:id/status` | Admin | Set `active` or `blocked` |
| PATCH | `/users/:id/role` | Admin | Set `donor`, `volunteer` or `admin` |
 
### Donation requests
 
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/donation-requests/public` | Public | Pending requests |
| GET | `/donation-requests/all` | Admin, Volunteer | All requests (`status`, `page`, `limit`) |
| GET | `/donation-requests/recent` | Donor, Admin | Own 3 latest requests |
| GET | `/donation-requests/my` | Donor, Admin | Own requests (`status`, `page`, `limit`) |
| GET | `/donation-requests/:id` | Auth | Request details |
| POST | `/donation-requests` | Active Donor or Admin | Create a request |
| PATCH | `/donation-requests/:id` | Donor (own), Admin | Edit a request |
| DELETE | `/donation-requests/:id` | Donor (own), Admin | Delete a request |
| PATCH | `/donation-requests/:id/donate` | Active | Accept a pending request (not your own) |
| PATCH | `/donation-requests/:id/status` | Donor (own), Volunteer, Admin | Change status |
 
Donors can only move their own request from `inprogress` to `done` or `canceled`.
 
### Funding
 
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/funds` | Auth | Funding history (`page`, `limit`) |
| POST | `/funds/create-checkout-session` | Auth | Body: `{ "amount": 10 }` (whole USD) |
| POST | `/funds/record` | Auth | Body: `{ "sessionId": "cs_..." }` |
 
Stripe test card: `4242 4242 4242 4242`, any future expiry and CVC.
 
### Chatbot
 
```json
{ "messages": [{ "role": "user", "content": "How should I prepare to donate?" }] }
```
 
Limited to 15 requests per IP per 10 minutes; the last 10 messages are kept, each up to 1,200 characters. It gives general information, not medical advice.
 
## Project structure
 
```text
src/
├── app.ts            # Express app and root routes
├── server.ts         # Local server startup
├── config/           # Environment and database
├── middleware/       # JWT, role and status checks
└── modules/
    ├── user/
    ├── donationRequest/
    ├── funding/
    └── chatbot/
```
 
## Author
 
**S M Rubaeit Ferdus** — [@rubaeitferdous](https://github.com/rubaeitferdous)
 
