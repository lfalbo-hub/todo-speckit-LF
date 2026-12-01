# API Reference

**Status:** Feature 1 implemented.

Base path: `/todo` (mounted in `backend/server.js`).

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/health` | No | Health check (`{ "status": "ok" }`) |
| `POST` | `/todo/register` | No | Create user account (`worker`), issue JWT + Session (`201`) |
| `POST` | `/todo/login` | No | Authenticate username/password, reuse or issue session (`200`) |
| `POST` | `/todo/logout` | Yes | Invalidate current session token (`200`) |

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

### Errors
- `400 Bad Request`: `{ "message": "Human-readable explanation." }` (missing/invalid fields, duplicate username `"Username is already taken."`, duplicate email `"Email is already registered."`).
- `401 Unauthorized`:
  - Invalid login credentials: `{ "message": "Invalid username or password." }`
  - Missing/invalid/expired Bearer token on protected routes: `{ "message": "Unauthorized! ..." }`

## Conventions

- Flat JSON responses (no `{ success, data }` envelope).
- Errors: `{ "message": "..." }`.
- Authenticated routes: `Authorization: Bearer <token>`.

## Feature provenance

| Area | Introduced |
|------|------------|
| `/todo/register`, `/todo/login`, `/todo/logout` | [Feature 1 — User Authentication & Session Management](../feature-1-user-auth.md) |
