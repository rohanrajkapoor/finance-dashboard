# Finance Dashboard — Frontend

A clean, dark-themed finance dashboard frontend that connects to the Finance Backend API.

## Tech Stack

- Vanilla HTML, CSS, JavaScript (no build step required)
- Chart.js for charts (loaded from CDN)
- Google Fonts for typography
- Connects to backend at `http://localhost:3000`

## Project Structure

```
finance-frontend/
├── index.html         ← Login / Register page
├── dashboard.html     ← Overview: stat cards + charts + recent activity
├── records.html       ← Financial records CRUD (filter, search, paginate)
├── users.html         ← User management (admin only)
├── css/
│   └── style.css      ← Complete design system (Dark Ledger theme)
└── js/
    ├── api.js         ← Fetch wrapper + Auth helpers
    └── ui.js          ← Toast, Modal, Sidebar, Clock, helpers
```

## How to Run

### Option 1 — VS Code Live Server (Recommended)
1. Install the "Live Server" extension in VS Code
2. Right-click `index.html` → **Open with Live Server**
3. Browser opens at `http://127.0.0.1:5500`

### Option 2 — Python HTTP Server
```bash
cd finance-frontend
python -m http.server 5500
# Open http://localhost:5500
```

### Option 3 — Node HTTP Server
```bash
npm install -g serve
cd finance-frontend
serve -p 5500
# Open http://localhost:5500
```

> ⚠️ You must serve the files via HTTP — opening `index.html` directly as a `file://` URL will cause CORS errors.

## Backend Connection

The frontend expects the backend at **http://localhost:3000**.

To change this, edit line 4 of `js/api.js`:
```js
const API_BASE = 'http://localhost:3000/api';
```

## Default Login

| Field    | Value                |
|----------|----------------------|
| Email    | admin@finance.com    |
| Password | Admin@123            |

## Pages & Features

| Page             | URL               | Access       |
|------------------|-------------------|--------------|
| Login / Register | index.html        | Public       |
| Dashboard        | dashboard.html    | All roles    |
| Records          | records.html      | Analyst+     |
| Users            | users.html        | Admin only   |

### Dashboard
- Animated stat cards (total income, expenses, net balance, record count)
- Monthly income vs expense bar chart (adjustable: 3/6/12 months)
- Category doughnut chart (toggle income/expense)
- Category bar breakdown list
- Recent activity feed

### Records
- Paginated table with 15 rows per page
- Filter by type (income/expense), date range, search
- Sort by date, amount, or category
- Admin: add, edit, and soft-delete records via modal forms

### Users (Admin only)
- Stats: total, active, inactive user counts
- Filter by role and status
- Add new users with role assignment
- Edit name, role, and status
- Delete users (cannot delete own account)
