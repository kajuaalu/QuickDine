# QuickDine

QuickDine is a full-stack restaurant discovery and reservation platform (React + Vite frontend, Express + MongoDB backend).

## Features (demo scope)
- User registration/login with JWT sessions (customer/owner/admin roles)
- Restaurant discovery with search and filters (location, cuisine, dish, dietary, occasion, rating, budget, offers, popularity/value)
- Restaurant detail pages with real availability, reviews, and offers
- Table reservations (create/cancel) with capacity checks
- Owner dashboard: create/update restaurant profile, manage bookings
- Admin dashboard: approve/reject restaurants and view platform stats
- Khalti sandbox payment integration structure (server-side initiation/verification; requires sandbox keys)

## Prerequisites
- Node.js 18+ (Node 20+ recommended)
- npm
- MongoDB (local MongoDB or MongoDB Atlas connection string)
- (Optional) Cloudinary account for restaurant image uploads
- (Optional) Khalti sandbox merchant keys for payment demo

## Project structure
- `client/` â€” React + Vite + TypeScript frontend
- `server/` â€” Express + TypeScript + Mongoose API

## Setup

### 1) Install dependencies
```bash
cd server
npm install

cd ../client
npm install
```

### 2) Configure environment variables
Create env files from the examples:

```bash
# Windows PowerShell (from repo root)
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

Edit `server/.env`:
- `MONGODB_URI` (required)
- `JWT_SECRET` (required)
- `CLIENT_URL` (frontend origin, default `http://localhost:5173`)
- Cloudinary vars (for image uploads)
- Khalti vars (for payment demo)

Edit `client/.env`:
- `VITE_API_URL` (default `http://localhost:5000/api`)

### 3) Seed demo data (recommended)
```bash
cd server
npm run seed
```

### 4) Start the app
Run backend:
```bash
cd server
npm run server
```

Run frontend (new terminal):
```bash
cd client
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

## Demo accounts (after seeding)
- **Customer:** `diner@quickdine.test` / `user123`
- **Owner:** `owner@quickdine.test` / `owner123`
- **Admin:** `admin@quickdine.test` / `admin123`

## Environment variables

### Server (`server/.env`)
| Variable | Required | Description |
|---|---:|---|
| `PORT` | no | API port (default 5000) |
| `MONGODB_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Secret used to sign JWTs |
| `CLIENT_URL` | no | Allowed frontend origin for CORS |
| `CLOUDINARY_URL` | for uploads | Cloudinary connection URL |
| `CLOUDINARY_CLOUD_NAME` | for uploads | Cloudinary cloud name (alternative) |
| `CLOUDINARY_API_KEY` | for uploads | Cloudinary API key (alternative) |
| `CLOUDINARY_API_SECRET` | for uploads | Cloudinary API secret (alternative) |
| `KHALTI_SECRET_KEY` | for payments | Khalti sandbox secret key |
| `KHALTI_PUBLIC_KEY` | for payments | Khalti sandbox public key |
| `KHALTI_BASE_URL` | no | Khalti API base (default sandbox) |
| `KHALTI_RETURN_URL` | no | Frontend return URL after Khalti payment |
| `KHALTI_WEBSITE_URL` | no | Website URL for Khalti initiation |

### Client (`client/.env`)
| Variable | Required | Description |
|---|---:|---|
| `VITE_API_URL` | yes | Backend API base URL |

## API overview
- `POST /api/auth/register` â€” register user/owner
- `POST /api/auth/login` â€” login
- `GET /api/auth/me` â€” current user (auth)
- `GET /api/restaurants` â€” list/search/filter restaurants
- `GET /api/restaurants/featured` â€” featured/popular restaurants
- `GET /api/restaurants/:slug` â€” restaurant details
- `GET /api/restaurants/:id/availability?date=YYYY-MM-DD` â€” slot availability
- `GET /api/restaurants/:id/reviews` â€” restaurant reviews
- `POST /api/restaurants/:id/reviews` â€” create review (auth)
- `POST /api/bookings` â€” create booking (auth)
- `GET /api/bookings/my` â€” my bookings (auth)
- `PUT /api/bookings/:id/cancel` â€” cancel booking (auth)
- `GET/POST/PUT /api/owner/restaurant` â€” owner restaurant profile
- `GET /api/owner/bookings` â€” owner bookings
- `PUT /api/owner/bookings/:id/status` â€” update booking status (owner)
- `GET /api/admin/restaurants` â€” admin restaurant list
- `PUT /api/admin/restaurants/:id/approve` â€” approve/reject restaurant
- `GET /api/admin/stats` â€” admin stats
- `POST /api/payments/khalti/initiate` â€” initiate Khalti sandbox payment (auth)
- `POST /api/payments/khalti/verify` â€” verify Khalti payment (auth, server-side)

## Khalti sandbox (demo)
- The app uses Khalti **sandbox** endpoints/keys (no real money).
- Configure `KHALTI_SECRET_KEY` and `KHALTI_PUBLIC_KEY` in `server/.env`.
- Payment is initiated on the backend and **verified on the backend** before booking/payment status is marked paid. After Khalti redirects back, the frontend calls /payment/verify (page) which triggers backend verification (POST /api/payments/khalti/verify).
- If keys are not configured, the payment flow will return a clear configuration error (no fake success).

## Notes
- Do not commit `.env` files or secrets.
- `server/dist` is build output and should not be committed.
- If image uploads fail, verify Cloudinary configuration.
