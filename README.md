# Task Pulse

Task Pulse is a full-stack project and task management application with workspaces, projects, Kanban boards, team roles, task assignments, priorities, filtering, comments, and JWT-based authentication.

<div align="center">
  <img src="./frontend/src/assets/hero.png" alt="Task Pulse application preview" width="720">
</div>

## Features

- User registration, login, logout, profile, and automatic access-token refresh
- Workspace creation and management
- Workspace members with `admin`, `member`, and `viewer` roles
- Project creation and project status management
- Kanban board with `To Do`, `In Progress`, `Review`, and `Done` columns
- Drag-and-drop task status changes
- Task priorities: `low`, `medium`, `high`, and `urgent`
- Task assignees, tags, due dates, and comments
- Priority and assignee filtering
- Protected frontend routes and role-based backend authorization

## Tech Stack

### Frontend

- React 19
- Vite 8
- React Router
- Redux Toolkit
- Axios
- Tailwind CSS 4
- Lucide React

### Backend

- Node.js
- Express 5
- MongoDB
- Mongoose
- JSON Web Tokens
- bcryptjs
- Zod
- Cookie Parser
- CORS

## Project Structure

```text
task-pulse/
├── backend/
│   ├── aggregation/
│   ├── config/
│   ├── controller/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env
│   └── index.js
└── frontend/
    ├── public/
    └── src/
        ├── api/
        ├── components/
        ├── pages/
        ├── redux/
        └── assets/
```

## Prerequisites

- Node.js 20 or later
- npm
- MongoDB Community Server or a MongoDB Atlas connection

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/fenil321/task-pulse.git
cd task-pulse
```

### 2. Configure MongoDB

Start MongoDB locally, or replace `MONGO_URI` with a MongoDB Atlas connection string.

The default local database URL used by the application is:

```text
mongodb://localhost:27017/task-pulse
```

### 3. Configure the backend

Create `backend/.env`:

```env
PORT=8000
MONGO_URI=mongodb://localhost:27017/task-pulse

JWT_ACCESS_SECRET=replace_with_a_long_random_access_secret
JWT_REFRESH_SECRET=replace_with_a_long_random_refresh_secret
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d

CLIENT_ORIGIN=http://localhost:5173
```

> Use different, randomly generated secrets for development and production environments.

Install dependencies and start the backend:

```bash
cd backend
npm install
npm run dev
```

The API will be available at `http://localhost:8000`.

### 4. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite will serve the application at `http://localhost:5173`.

## Available Scripts

### Backend

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Express server with Node watch mode |

### Frontend

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## API Overview

All API routes except registration, login, and token refresh are protected by authentication.

### Authentication

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register a user |
| `POST` | `/api/auth/login` | Log in and receive an access token |
| `POST` | `/api/auth/refresh` | Refresh the access token |
| `POST` | `/api/auth/logout` | Log out and clear the refresh session |
| `GET` | `/api/auth/profile` | Get the authenticated user profile |

### Workspaces

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/workspaces` | List workspaces for the current user |
| `POST` | `/api/workspaces` | Create a workspace |
| `PATCH` | `/api/workspaces/:workspaceId` | Update a workspace |
| `DELETE` | `/api/workspaces/:workspaceId` | Delete a workspace |
| `POST` | `/api/workspaces/:workspaceId/leave` | Leave a workspace |
| `GET` | `/api/workspaces/:workspaceId/members` | List workspace members |
| `POST` | `/api/workspaces/:workspaceId/members` | Add a workspace member |
| `PUT` | `/api/workspaces/:workspaceId/members/:memberId` | Update a member role |
| `DELETE` | `/api/workspaces/:workspaceId/members/:memberId` | Remove a member |

### Projects

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/workspaces/:workspaceId/projects` | List workspace projects |
| `POST` | `/api/workspaces/:workspaceId/projects` | Create a project |
| `PATCH` | `/api/workspaces/:workspaceId/projects/:projectId` | Update a project |
| `DELETE` | `/api/workspaces/:workspaceId/projects/:projectId` | Delete a project |

### Tasks

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/workspaces/:workspaceId/projects/:projectId/tasks` | List project tasks |
| `POST` | `/api/workspaces/:workspaceId/projects/:projectId/tasks` | Create a task |
| `GET` | `/api/workspaces/:workspaceId/tasks/:taskId` | Get task details |
| `PATCH` | `/api/workspaces/:workspaceId/tasks/:taskId` | Update or move a task |
| `DELETE` | `/api/workspaces/:workspaceId/tasks/:taskId` | Delete a task |
| `POST` | `/api/workspaces/:workspaceId/tasks/:taskId/comments` | Add a comment |

## Role Permissions

| Action | Viewer | Member | Admin |
| --- | --- | --- | --- |
| View workspaces, projects, and tasks | Yes | Yes | Yes |
| Create projects and tasks | No | Yes | Yes |
| Update tasks and add comments | No | Yes | Yes |
| Update workspace and project settings | No | No | Yes |
| Manage members and roles | No | No | Yes |
| Delete projects and tasks | No | No | Yes |

## Authentication Flow

1. The user registers or logs in.
2. The backend sets a refresh token in an HTTP-only cookie.
3. The frontend stores the access token in Redux memory and the user in local storage.
4. Axios adds the access token to authenticated requests.
5. When an access token expires, Axios refreshes it and retries the failed request.

## Environment Variables

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Backend server port | `8000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/task-pulse` |
| `JWT_ACCESS_SECRET` | Secret used to sign access tokens | Random secure string |
| `JWT_REFRESH_SECRET` | Secret used to sign refresh tokens | Random secure string |
| `JWT_ACCESS_EXPIRATION` | Access-token lifetime | `15m` |
| `JWT_REFRESH_EXPIRATION` | Refresh-token lifetime | `7d` |
| `CLIENT_ORIGIN` | Allowed frontend origin | `http://localhost:5173` |

## Production Notes

- Replace development JWT secrets with strong, independently generated secrets.
- Use HTTPS and set appropriate cookie security options.
- Restrict CORS to the deployed frontend domain.
- Use environment-specific MongoDB credentials and connection strings.
- Build the frontend with `npm run build` and serve it through a static host or reverse proxy.
- Keep refresh-token and database secrets out of source control.
