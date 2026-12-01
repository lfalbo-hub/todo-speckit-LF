# API Reference

**Status:** Features 1–5 implemented.

Base path: `/todo` (mounted in `backend/server.js`).

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/health` | No | Health check (`{ "status": "ok" }`) |
| `POST` | `/todo/register` | No | Create user account (`worker`), issue JWT + Session (`201`) |
| `POST` | `/todo/login` | No | Authenticate username/password, reuse or issue session (`200`) |
| `POST` | `/todo/logout` | Yes | Invalidate current session token (`200`) |
| `GET` | `/todo/lists` | Yes | Fetch all owned lists ordered alphabetically (`200`) |
| `POST` | `/todo/lists` | Yes | Create a new list owned by caller (`201`) |
| `PUT` | `/todo/lists/:listId` | Yes | Rename an owned list (`200`) |
| `DELETE` | `/todo/lists/:listId` | Yes | Delete an owned list and cascade todos (`200`) |
| `GET` | `/todo/lists/:listId/todos` | Yes | Fetch todos in an owned list (`200`) |
| `POST` | `/todo/lists/:listId/todos` | Yes | Add a todo (`completed: false`) to an owned list (`201`) |
| `PUT` | `/todo/todos/:id` | Yes | Update an owned todo (`title` and/or `completed`) (`200`) |
| `DELETE` | `/todo/todos/:id` | Yes | Delete an owned todo (`200`) |
| `GET` | `/todo/users/:id` | Yes | Fetch authenticated user's own profile (`200`) |
| `PUT` | `/todo/users/:id` | Yes | Update authenticated user's own profile (`200`) |

## Payloads

### `POST /todo/register` request
```json
{
  "fName": "Jane",
  "lName": "Doe",
  "email": "jdoe@example.com",
  "username": "jdoe",
  "password": "password123"
}
```

### `POST /todo/login` request
```json
{
  "username": "jdoe",
  "password": "password123"
}
```

### Register (`201`) / Login (`200`) success response
Flat JSON (no envelope):
```json
{
  "userId": 1,
  "username": "jdoe",
  "email": "jdoe@example.com",
  "fName": "Jane",
  "lName": "Doe",
  "role": "worker",
  "token": "<jwt>"
}
```

### `POST /todo/lists` & `PUT /todo/lists/:listId` request
```json
{
  "name": "Groceries"
}
```

### List success response (`200` / `201`)
```json
{
  "id": 1,
  "name": "Groceries",
  "userId": 42,
  "createdAt": "2026-07-02T12:00:00.000Z",
  "updatedAt": "2026-07-02T12:00:00.000Z"
}
```

### `POST /todo/lists/:listId/todos` request
```json
{
  "title": "Buy milk",
  "dueDate": "2026-07-15"
}
```
(`dueDate` is optional; omit or send `null` for no due date.)

### `PUT /todo/todos/:id` request
```json
{
  "title": "Buy oat milk",
  "completed": true,
  "dueDate": "2026-07-20"
}
```
(Send `"dueDate": null` to clear; omit to keep current value.)

### Todo success response (`200` / `201`)
```json
{
  "id": 10,
  "listId": 1,
  "title": "Buy milk",
  "completed": false,
  "dueDate": "2026-07-15",
  "userId": 42,
  "createdAt": "2026-07-02T12:05:00.000Z",
  "updatedAt": "2026-07-02T12:05:00.000Z"
}
```
(`dueDate` is `null` when not set.)

### `PUT /todo/users/:id` request
`password` is optional (omit to keep current password):
```json
{
  "fName": "Jane",
  "lName": "Doe",
  "email": "jane@example.com",
  "username": "jdoe",
  "password": "newpassword123"
}
```

### Profile success response (`200`)
```json
{
  "id": 42,
  "fName": "Jane",
  "lName": "Doe",
  "email": "jane@example.com",
  "username": "jdoe",
  "role": "worker",
  "createdAt": "2026-07-02T12:00:00.000Z",
  "updatedAt": "2026-07-02T12:05:00.000Z"
}
```

### Errors
- `400 Bad Request`: `{ "message": "Human-readable explanation." }` (missing/invalid fields, list name > 100 chars, todo title > 255 chars, invalid `dueDate` not in `YYYY-MM-DD` format, short password < 8 chars, invalid route ID, duplicate username `"Username is already taken."`, duplicate email `"Email is already registered."`).
- `401 Unauthorized`:
  - Invalid login credentials: `{ "message": "Invalid username or password." }`
  - Missing/invalid/expired Bearer token on protected routes: `{ "message": "Unauthorized! ..." }`
- `404 Not Found`:
  - Missing or unowned list: `{ "message": "List with id=<id> not found." }`
  - Missing or unowned todo: `{ "message": "Todo with id=<id> not found." }`
  - Missing or other user's profile: `{ "message": "User with id=<id> not found." }`

## Conventions

- Flat JSON responses (no `{ success, data }` envelope).
- Errors: `{ "message": "..." }`.
- Authenticated routes: `Authorization: Bearer <token>`.

## Feature provenance

| Area | Introduced |
|------|------------|
| `/todo/register`, `/todo/login`, `/todo/logout` | [Feature 1 — User Authentication & Session Management](../feature-1-user-auth.md) |
| `/todo/lists`, `/todo/lists/:listId` | [Feature 2 — Todo List Management](../feature-2-todo-list-management.md) |
| `/todo/lists/:listId/todos`, `/todo/todos/:id` | [Feature 3 — Todo List Item Management](../feature-3-todo-list-item-management.md) |
| `/todo/users/:id` | [Feature 4 — User Profile Management](../feature-4-user-profile-management.md) |
| Todo optional `dueDate` (`YYYY-MM-DD` / `null`) | [Feature 5 — Todo Due Date](../feature-5-todo-due-date.md) |
