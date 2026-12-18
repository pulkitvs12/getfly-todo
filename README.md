# GetFly To-Do: Personal Task Manager

A multi-user to-do web app built for the **GetFly Technologies Internship Assignment 1**. Each person signs up for their own account and can only see and manage their own tasks. That rule is enforced by the backend on every task operation, not just hidden in the UI.

![Dashboard](docs/screenshots/dashboard.png)

---

## Key features

| Area | What it does |
| --- | --- |
| **User accounts** | Register, log in and log out. Passwords are hashed with bcrypt. Sessions use JWT. |
| **Task management** | Create, view, edit and delete tasks. Mark a task complete or reopen it with one click. |
| **Task details** | Every task has a title, description, priority (low / medium / high) and a due date and time. |
| **Task overview** | Summary cards and tabs for **Pending**, **Upcoming** (due within 7 days), **Overdue** and **Completed**. |
| **Search & filter** | Search across title and description, filter by status and priority, and sort by due date, priority, creation date or title. |
| **Profile** | View and update your name and email, and change your password. Changing the password signs out every other session. |
| **Privacy** | Every task query is scoped to the logged-in user on the server. Requests for another user's task return `404 Not Found`. |

Extras: server-side validation with field-level error messages, rate limiting on login and registration, a responsive layout for mobile and desktop, toast notifications, and delete confirmation.

## Tech stack

- **Frontend:** React 19, React Router 7, Vite 8, plain CSS
- **Backend:** Node.js (20+), Express 4, Mongoose 9
- **Database:** MongoDB
- **Auth & security:** JSON Web Tokens, bcryptjs, helmet, express-rate-limit, CORS allow-list

## Project structure

```
getfly-todo/
├── client/                    React frontend (Vite)
│   ├── src/
│   │   ├── api/client.js      fetch wrapper, token storage, API calls
│   │   ├── context/           AuthContext: session state, login/register/logout
│   │   ├── components/        TaskItem, TaskFormModal, SummaryCards, Modal, route guards…
│   │   ├── pages/             Login, Register, Dashboard, Profile, 404
│   │   ├── utils/             date helpers, client-side validation
│   │   └── styles.css
│   └── vite.config.js         dev proxy: /api → http://localhost:5000
├── server/                    Express REST API
│   └── src/
│       ├── config/            env loading, MongoDB connection
│       ├── models/            User, Task (Mongoose schemas)
│       ├── middleware/        auth (JWT), ObjectId check, error handling
│       ├── controllers/       auth, task, user logic
│       ├── routes/            /api/auth, /api/tasks, /api/users
│       ├── utils/             validators, token helpers, HttpError
│       ├── app.js             Express app setup
│       └── server.js          entry point
└── docs/screenshots/
```

## Getting started

### Prerequisites

- **Node.js 20 or newer** and npm
- **MongoDB**: either a local install (Community Server, listening on `mongodb://127.0.0.1:27017`) or a free MongoDB Atlas cluster

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/getfly-todo.git
cd getfly-todo
```

### 2. Backend setup

```bash
cd server
npm install
cp .env.example .env
```

Open `server/.env` and set the values (see [Environment variables](#environment-variables)). Then start the API:

```bash
npm run dev
```

The API runs at `http://localhost:5000`. Check it with `http://localhost:5000/api/health`.

### 3. Frontend setup

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. In development, Vite proxies every `/api` request to the backend on port 5000, so no extra configuration is needed.

### Production build

```bash
cd client
npm run build
```

The static files are written to `client/dist`. If the frontend is hosted on a different domain from the API, set `VITE_API_URL` before building and add the frontend URL to the backend's `CLIENT_ORIGIN`.

## Environment variables

### `server/.env`

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Port the API listens on |
| `MONGODB_URI` | **Yes** | `mongodb://127.0.0.1:27017/getfly_todo` | MongoDB connection string (local or Atlas) |
| `JWT_SECRET` | **Yes** | *(long random string)* | Secret used to sign login tokens |
| `JWT_EXPIRES_IN` | No | `7d` | How long a login stays valid |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | Allowed frontend origin(s) for CORS, comma-separated |

Generate a strong secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### `client/.env` (optional)

| Variable | Example | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `https://api.example.com` | Base URL of the API. Leave empty in development to use the Vite proxy. |

> `.env` files are git-ignored. Only the `.env.example` templates, which contain no real secrets, are committed.

## How accounts and private tasks work

### Authentication

1. On **register** or **login**, the server validates the input, hashes or checks the password with bcrypt (12 rounds), and returns a signed JWT together with the public user profile. Password hashes are never sent to the client.
2. The React app stores the token and sends it as `Authorization: Bearer <token>` on every request.
3. The `auth` middleware verifies the token, loads the user from the database and attaches the user to `req.user`. Missing, invalid or expired tokens get `401`, and the frontend then returns to the login page.
4. Each user has a `tokenVersion` stored in the database and embedded in the token. **Logging out** or **changing the password** increments it, which immediately revokes previously issued tokens on the server.

### Task privacy, enforced by the backend

- The `Task` model has a required, immutable `user` field that references the owner.
- On create, the owner is always set from `req.user._id`. Any `user` value sent in the request body is ignored, because the validators only accept known fields.
- **Every** read, update, status change and delete query includes the owner in the filter:

  ```js
  Task.findOne({ _id: req.params.id, user: req.user._id })
  Task.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, ...)
  Task.findOneAndDelete({ _id: req.params.id, user: req.user._id })
  ```

  Listing, search and summary counts are scoped the same way.
- If a task does not exist **or belongs to someone else**, the API responds with `404 Task not found`. It never reveals that another user's task exists.
- There is no admin role, no sharing and no task assignment.

### Task status rules

| Status | Rule |
| --- | --- |
| Pending | not completed |
| Upcoming | not completed and due within the next 7 days |
| Overdue | not completed and due date has passed |
| Completed | marked as done (`completedAt` is recorded) |

## API reference

All task and user routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create account `{ name, email, password }` |
| POST | `/api/auth/login` | Log in `{ email, password }` |
| POST | `/api/auth/logout` | Revoke current tokens |
| GET | `/api/users/me` | Get profile |
| PATCH | `/api/users/me` | Update `{ name?, email? }` |
| PATCH | `/api/users/me/password` | Change password `{ currentPassword, newPassword }`; returns a new token |
| GET | `/api/tasks` | List own tasks. Query: `status` (all/pending/upcoming/overdue/completed), `priority` (low/medium/high), `search`, `sort` (dueDate, -dueDate, priority, -priority, createdAt, -createdAt, title) |
| GET | `/api/tasks/summary` | Counts for total / pending / upcoming / overdue / completed |
| POST | `/api/tasks` | Create `{ title, description?, priority?, dueDate }` |
| GET | `/api/tasks/:id` | Get one own task |
| PATCH | `/api/tasks/:id` | Edit any of `{ title, description, priority, dueDate, completed }` |
| PATCH | `/api/tasks/:id/status` | Complete or reopen `{ completed: true \| false }` |
| DELETE | `/api/tasks/:id` | Delete own task |

Errors use a consistent shape: `{ "message": "...", "errors": { "field": "..." } }`.

Password rules: 8–128 characters, with at least one letter and one number.

## Screenshots

| Login | Register (validation) |
| --- | --- |
| ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register-validation.png) |

| New task | Search |
| --- | --- |
| ![New task](docs/screenshots/new-task.png) | ![Search](docs/screenshots/search.png) |

| Delete confirmation | Profile |
| --- | --- |
| ![Delete](docs/screenshots/delete-confirm.png) | ![Profile](docs/screenshots/profile.png) |

<p align="center"><img src="docs/screenshots/mobile.png" alt="Mobile view" width="320" /></p>

## Author

**Pulkit Saini**, B.E. Information Technology, Vidyalankar Institute of Technology
