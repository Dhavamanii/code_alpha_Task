# ProjectFlow

A collaborative project management and team collaboration platform — Kanban boards, tasks, real-time
updates, comments, notifications, and analytics, built as a full-stack web application.

**Stack:** React 18 + Vite + Tailwind CSS (frontend) · FastAPI + Motor (async MongoDB driver) + JWT (backend) ·
MongoDB (database) · native WebSockets (real-time).

---

## 1. Features

- **Auth** — register/login/logout, JWT access + refresh tokens, bcrypt password hashing, protected routes,
  role-based access control (`ADMIN`, `PROJECT_OWNER`, `PROJECT_MEMBER`), persistent sessions.
- **Projects** — create/edit/delete/archive, owners & members, status (Planning/Active/On Hold/Completed/Archived),
  priority, start date & deadline, search/filter/sort, live progress bar.
- **Kanban boards** — To Do / In Progress / Review / Done columns, drag-and-drop via `dnd-kit`, optimistic UI
  updates, position persisted to MongoDB, live sync to every connected viewer via WebSockets.
- **Tasks** — full CRUD, assignment, priority (Low/Medium/High/Urgent), due dates, labels, subtasks with
  progress (e.g. "3/5 completed"), comment threads with edit/delete and `@mention` support.
- **Notifications** — task assigned, comment added, added to project, task completed, mentions; bell dropdown
  with unread count, full notifications page, mark as read / mark all / delete.
- **Real-time** — FastAPI WebSocket endpoint (`/ws/{user_id}`), automatic reconnect with backoff, live
  "Live / Connecting / Offline" indicator, board/task/comment/notification updates pushed to every relevant user.
- **Dashboard & Analytics** — project/task counters, recent projects & tasks, upcoming deadlines, activity feed,
  completion rate, tasks by status/priority, completion trend, team workload — charted with Recharts.
- **Calendar** — month view of task and project deadlines, click-through to task detail.
- **Team & Admin** — team directory with workload, admin dashboard for role management and
  activation/deactivation of users.
- **UI/UX** — indigo/violet theme, light & dark mode (persisted), toast notifications, skeleton loaders,
  empty states, micro-animations, responsive from 320px mobile to large desktop with a dedicated mobile nav.

---

## 2. Project structure

```
CodeAlpha_ProjectManagementTool/
├── backend/
│   ├── app/
│   │   ├── models/         # enums shared across the app
│   │   ├── schemas/        # Pydantic request/response models
│   │   ├── routes/         # FastAPI routers (auth, users, projects, tasks, comments, notifications, ...)
│   │   ├── services/       # activity + notification side-effect helpers
│   │   ├── websocket/      # connection manager + /ws/{user_id} route
│   │   ├── utils/          # security (JWT/bcrypt), auth dependencies, ObjectId helpers
│   │   ├── database.py     # Motor client + index creation
│   │   ├── config.py       # pydantic-settings, reads .env
│   │   └── main.py         # FastAPI app, CORS, routers
│   ├── tests/              # pytest unit tests
│   ├── seed.py             # demo data generator
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/     # ui/, layout/, project/, task/, notification/, charts/, common/
│   │   ├── pages/          # Login, Register, Dashboard, Projects, ProjectDetails, MyTasks, Calendar,
│   │   │                   # Team, Notifications, Analytics, Profile, Settings, AdminDashboard
│   │   ├── layouts/        # AuthLayout, AppLayout (sidebar + topbar + mobile nav)
│   │   ├── hooks/          # useWebSocket, useDebounce, useOnClickOutside
│   │   ├── services/       # axios instance + REST clients, WebSocket client
│   │   ├── store/          # zustand stores: auth, theme, notifications
│   │   ├── routes/         # ProtectedRoute / PublicOnlyRoute
│   │   └── utils/          # constants, date helpers, classnames
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── Dockerfile
│   └── .env.example
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## 3. Prerequisites

- **Node.js 18+** and **npm**
- **Python 3.10+**
- **MongoDB 6+** running locally, or **Docker**

---

## 4. Run with Docker

```bash
cd CodeAlpha_ProjectManagementTool
docker compose up --build
```

Then seed demo data in a separate terminal (the backend container must be running):

```bash
docker compose exec backend python seed.py
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API docs (Swagger): http://localhost:8000/docs

---

## 5. Run manually (step by step)

Five processes in total: **MongoDB**, then **backend setup**, **seed**, **backend server**, **frontend server**.
Commands are for **Windows PowerShell**. On macOS/Linux use `source venv/bin/activate` instead of
`venv\Scripts\Activate.ps1`.

### Step 1 — Start MongoDB

MongoDB must be running on `mongodb://localhost:27017`.

```powershell
Get-Service MongoDB        # should say "Running"; if not:  Start-Service MongoDB
```

If you use MongoDB Atlas instead, set `MONGO_URI` in `backend/.env` to your cluster connection string.

### Step 2 — Backend: virtual environment

```powershell
cd CodeAlpha_ProjectManagementTool\backend
python -m venv venv
venv\Scripts\Activate.ps1
```

Create `venv` on the machine you run it on — a copied virtual environment will not work.
If PowerShell blocks activation, run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
Your prompt should now start with `(venv)`.

### Step 3 — Backend: install dependencies and env file

```powershell
pip install -r requirements.txt
copy .env.example .env
```

### Step 4 — Seed the database

Run from `backend/` with `(venv)` active:

```powershell
python seed.py
```

Creates the demo users, projects, tasks, comments, notifications, and activity feed.
Use `python seed.py --reset` (all on one line) to wipe and reseed.

### Step 5 — Start the backend server

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Keep this terminal open. API: http://localhost:8000 · Docs: http://localhost:8000/docs

### Step 6 — Start the frontend server (new terminal)

```powershell
cd CodeAlpha_ProjectManagementTool\frontend
npm install
copy .env.example .env
npm run dev
```

### Step 7 — Open the app

Open http://localhost:5173 and log in with a demo account from section 6.

---

## 6. Demo accounts

Created by `python seed.py`. Password is the same for every account: `Demo@1234`

| Role           | Email                  |
|----------------|------------------------|
| Admin          | admin@projectflow.com  |
| Project Owner  | owner@projectflow.com  |
| Project Owner  | casey@projectflow.com  |
| Project Member | sam@projectflow.com    |
| Project Member | taylor@projectflow.com |
| Project Member | morgan@projectflow.com |
| Project Member | riley@projectflow.com  |

The seed also creates 5 projects, ~25 tasks with subtasks across all four board columns, comments,
notifications, and an activity feed. The Login page has one-click buttons that pre-fill these credentials.

---

## 7. Environment variables

**`backend/.env`** (see `backend/.env.example`):

| Variable | Description | Default |
|---|---|---|
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017` |
| `MONGO_DB_NAME` | Database name | `projectflow` |
| `JWT_SECRET_KEY` | Secret used to sign JWTs — change in production | dev value |
| `JWT_ALGORITHM` | JWT signing algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifetime | `1440` (24h) |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Refresh token lifetime | `30` |
| `CORS_ORIGINS` | Comma-separated allowed origins | `http://localhost:5173,http://127.0.0.1:5173` |

**`frontend/.env`** (see `frontend/.env.example`):

| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Backend REST base URL | `http://localhost:8000` |
| `VITE_WS_URL` | Backend WebSocket base URL | `ws://localhost:8000` |

Both `.env` files are git-ignored; only the `.env.example` templates are committed.

---

## 8. How real-time works

1. After login, the frontend opens `ws://<api>/ws/{user_id}?token=<jwt>`.
2. The server validates the token, registers the connection in an in-memory `ConnectionManager`, and the UI
   shows a **Live** badge in the top bar.
3. Every mutating REST call (create/update/move task, add comment, add member, create project, ...) makes the
   route handler broadcast a typed event (`task_moved`, `comment_added`, `notification_created`, etc.) to
   every affected user's open socket(s).
4. The frontend's `socketService` re-emits events to whichever page/component is listening
   (`useSocketEvent(type, callback)`), so boards, task modals, dashboards and the notification bell update
   live for every user viewing the same project.
5. If the socket drops, the client reconnects with exponential backoff (capped at 15s) and the badge switches
   to **Connecting** / **Offline**.

---

## 9. Running tests

```bash
cd backend
pip install -r requirements.txt pytest pytest-asyncio
pytest
```

---

## 10. Responsive design

Built mobile-first and tested at 320 / 375 / 425 / 768 / 1024 / 1440 / 1920px:

- Sidebar collapses into a bottom tab bar + slide-over drawer below `lg` (1024px).
- The Kanban board scrolls horizontally on narrow viewports instead of squeezing columns.
- Modals become full-width bottom sheets on mobile, centered dialogs on larger screens.
- Charts and stat grids reflow from 4 → 2 → 1 columns as the viewport shrinks.
- All interactive targets stay touch-friendly (≥ 40px) and no page has horizontal overflow.
