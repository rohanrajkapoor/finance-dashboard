# Finance Data Processing & Access Control Backend
### Node.js + Express + MongoDB + Mongoose

A production-ready REST API for managing financial records with role-based access control. Built following MERN stack conventions.

---

## Tech Stack

| Layer         | Technology               |
|---------------|--------------------------|
| Runtime       | Node.js v16+             |
| Framework     | Express.js               |
| Database      | MongoDB (via Mongoose)   |
| Auth          | JWT (jsonwebtoken)       |
| Password Hash | bcryptjs (pre-save hook) |
| Validation    | express-validator        |
| Rate Limiting | express-rate-limit       |

---

## Project Structure

```
finance-backend/
├── src/
│   ├── config/
│   │   └── database.js          # Mongoose connect + graceful shutdown
│   ├── models/
│   │   ├── User.js              # User schema + password hashing + seedAdmin()
│   │   └── FinancialRecord.js   # Financial record schema + indexes
│   ├── middleware/
│   │   ├── auth.js              # JWT verify → attach req.user (async)
│   │   ├── rbac.js              # authorize(...roles) middleware
│   │   └── validate.js          # express-validator rule sets
│   ├── controllers/
│   │   ├── authController.js    # register, login, getMe
│   │   ├── userController.js    # user CRUD (admin only)
│   │   ├── recordController.js  # financial record CRUD + filtering
│   │   └── dashboardController.js # aggregation pipeline analytics
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── recordRoutes.js
│   │   └── dashboardRoutes.js
│   └── app.js                   # Express setup + async startup
├── .env                         # environment config (do not commit)
├── .env.example                 # template
└── package.json
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v16+
- [MongoDB](https://www.mongodb.com/try/download/community) running locally **or** a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Install MongoDB (Windows)

Download and install MongoDB Community Edition:
https://www.mongodb.com/try/download/community

After install, start the MongoDB service:
```
net start MongoDB
```

Or run manually:
```
"C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" --dbpath="C:\data\db"
```

### 2. Install and run the project

```bash
# Navigate to the project folder
cd finance-backend

# Install dependencies (no native modules — pure JavaScript)
npm install

# Start the server
npm start

# Or for development with auto-restart
npm run dev
```

Server runs at: **http://localhost:3000**

### 3. Verify it's running

```bash
curl http://localhost:3000/health
```

```json
{
  "success": true,
  "message": "Finance Backend API is running.",
  "database": "MongoDB"
}
```

---

## Default Credentials

| Email              | Password  | Role  |
|--------------------|-----------|-------|
| admin@finance.com  | Admin@123 | admin |

Seeded automatically on first run.

---

## Environment Variables

Copy `.env.example` to `.env` and edit as needed:

```env
PORT=3000
NODE_ENV=development

# Local MongoDB
MONGO_URI=mongodb://localhost:27017/finance_db

# MongoDB Atlas (replace with your connection string)
# MONGO_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/finance_db

JWT_SECRET=your_long_random_secret_here
JWT_EXPIRES_IN=7d
```

---

## Role & Permission Matrix

| Action                     | viewer | analyst | admin |
|----------------------------|--------|---------|-------|
| Login / view own profile   | ✅     | ✅      | ✅    |
| View dashboard summaries   | ✅     | ✅      | ✅    |
| View financial records     | ❌     | ✅      | ✅    |
| Create financial records   | ❌     | ❌      | ✅    |
| Update financial records   | ❌     | ❌      | ✅    |
| Delete financial records   | ❌     | ❌      | ✅    |
| Manage users (CRUD)        | ❌     | ❌      | ✅    |

---

## API Reference

**Base URL:** `http://localhost:3000/api`

**Auth Header:** `Authorization: Bearer <token>`

---

### Auth

| Method | Endpoint            | Auth | Description          |
|--------|---------------------|------|----------------------|
| POST   | /auth/register      | ❌   | Create account       |
| POST   | /auth/login         | ❌   | Get JWT token        |
| GET    | /auth/me            | ✅   | Get own profile      |

### Users (Admin only)

| Method | Endpoint      | Description        |
|--------|---------------|--------------------|
| GET    | /users        | List all users     |
| GET    | /users/:id    | Get user by ID     |
| POST   | /users        | Create user        |
| PATCH  | /users/:id    | Update user        |
| DELETE | /users/:id    | Delete user        |

### Financial Records

| Method | Endpoint       | Role            | Description          |
|--------|----------------|-----------------|----------------------|
| GET    | /records       | analyst, admin  | List with filters    |
| GET    | /records/:id   | analyst, admin  | Get by ID            |
| POST   | /records       | admin           | Create record        |
| PATCH  | /records/:id   | admin           | Update record        |
| DELETE | /records/:id   | admin           | Soft-delete record   |

**GET /records query params:**

| Param     | Example              | Description                          |
|-----------|----------------------|--------------------------------------|
| type      | `?type=income`       | Filter by income or expense          |
| category  | `?category=Salary`   | Exact category match                 |
| startDate | `?startDate=2024-01-01` | Date range start (YYYY-MM-DD)     |
| endDate   | `?endDate=2024-12-31`   | Date range end                    |
| search    | `?search=rent`       | Search in notes and category         |
| page      | `?page=2`            | Page number (default: 1)             |
| limit     | `?limit=20`          | Results per page (max: 100)          |
| sortBy    | `?sortBy=amount`     | date, amount, category, type, createdAt |
| sortOrder | `?sortOrder=ASC`     | ASC or DESC (default: DESC)          |

### Dashboard (All authenticated users)

| Method | Endpoint                        | Description                    |
|--------|---------------------------------|--------------------------------|
| GET    | /dashboard/overview             | All analytics in one request   |
| GET    | /dashboard/summary              | Total income, expenses, balance|
| GET    | /dashboard/categories           | Totals by category             |
| GET    | /dashboard/trends/monthly?months=6 | Monthly income vs expenses  |
| GET    | /dashboard/trends/weekly?weeks=4   | Weekly income vs expenses   |
| GET    | /dashboard/recent?limit=5       | Most recent records            |

---

## curl Examples

### Step 1 — Login and get token
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@finance.com","password":"Admin@123"}'
```
Copy the `token` from the response. Use it as `<TOKEN>` below.

### Step 2 — Create a record
```bash
curl -X POST http://localhost:3000/api/records \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"amount":5000,"type":"income","category":"Salary","date":"2024-01-15","notes":"January salary"}'
```

### Step 3 — Filter records
```bash
curl "http://localhost:3000/api/records?type=income&startDate=2024-01-01&page=1&limit=5" \
  -H "Authorization: Bearer <TOKEN>"
```

### Step 4 — Dashboard overview
```bash
curl http://localhost:3000/api/dashboard/overview \
  -H "Authorization: Bearer <TOKEN>"
```

### Step 5 — Create analyst user
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"name":"Carol Analyst","email":"carol@example.com","password":"pass1234","role":"analyst"}'
```

---

## Error Response Format

```json
{
  "success": false,
  "message": "Descriptive error message.",
  "errors": [
    { "field": "email", "message": "Must be a valid email address" }
  ]
}
```

| Code | Meaning                              |
|------|--------------------------------------|
| 200  | Success                              |
| 201  | Created                              |
| 400  | Validation error / bad request       |
| 401  | Not authenticated                    |
| 403  | Authenticated but not authorized     |
| 404  | Resource not found                   |
| 409  | Conflict (duplicate email, etc.)     |
| 429  | Rate limited                         |
| 500  | Internal server error                |

---

## Key Design Decisions

1. **MongoDB over SQLite** — Document model fits financial records well. Native date types enable powerful aggregation pipelines. No schema migrations needed.

2. **Mongoose pre-save hook for passwords** — Controllers set `user.password = plainText`; the model hashes it automatically. Impossible to accidentally store plain text.

3. **`select: false` on password field** — The password hash is never returned in any query unless explicitly requested with `.select("+password")`. Prevents accidental leaks.

4. **MongoDB Aggregation Pipeline for dashboard** — Replaces multiple SQL GROUP BY queries with a single expressive pipeline. The `getOverview` endpoint fires 4 pipelines in parallel with `Promise.all()`.

5. **Soft delete with `isDeleted: true`** — Financial records are never physically removed. All queries filter `{ isDeleted: false }`. Deleted records are invisible but preserved for auditing.

6. **Async auth middleware** — `protect` is now `async` because `User.findById()` returns a Promise. Role/status changes take effect on the next request without requiring re-login.

7. **CastError handling** — MongoDB throws `CastError` when a route receives an invalid ObjectId (e.g. `/api/users/abc`). Every controller catches this and returns a clean 400.

---

## Quick Reference

```bash
npm install     # install dependencies
npm start       # start server
npm run dev     # start with nodemon (auto-restart)

# MongoDB must be running before npm start
# Default: mongodb://localhost:27017/finance_db
```
