# API Reference

**Status:** Features 1–2 implemented.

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
| `DELETE` | `/todo/lists/:listId` | Yes | Delete an owned list (`200`) |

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

### Errors
- `400 Bad Request`: `{ "message": "Human-readable explanation." }` (missing/invalid fields, list name > 100 chars, invalid route ID, duplicate username `"Username is already taken."`, duplicate email `"Email is already registered."`).
- `401 Unauthorized`:
  - Invalid login credentials: `{ "message": "Invalid username or password." }`
  - Missing/invalid/expired Bearer token on protected routes: `{ "message": "Unauthorized! ..." }`
- `404 Not Found`: `{ "message": "List with id=<id> not found." }` (missing or unowned list; never `403`).

## Conventions

- Flat JSON responses (no `{ success, data }` envelope).
- Errors: `{ "message": "..." }`.
- Authenticated routes: `Authorization: Bearer <token>`.

## Feature provenance

| Area | Introduced |
|------|------------|
| `/todo/register`, `/todo/login`, `/todo/logout` | [Feature 1 — User Authentication & Session Management](../feature-1-user-auth.md) |
| `/todo/lists`, `/todo/lists/:listId` | [Feature 2 — Todo List Management](../feature-2-todo-list-management.md) |
