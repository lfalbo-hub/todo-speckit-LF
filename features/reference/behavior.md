# Behavior & Rules Reference

**Living snapshot** of product rules currently in force.

These files answer: *"What rules does the app enforce right now?"*  
They do **not** authorize new scope — implement only from `features/feature-*.md`.

| File | Role |
|------|------|
| [api.md](./api.md) | Routes / payloads |
| [data-model.md](./data-model.md) | Tables / columns |
| **This file** | Ownership, sort, validation, UI rules |

## Product rules

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| Users sign in with `username` + `password` (`username` normalized via `trim().toLowerCase()`) | `auth.controller.js` + `Login.vue` | [Feature 1](../feature-1-user-auth.md) |
| Passwords hashed with `bcryptjs` (`SALT_ROUNDS = 10`); `password` excluded by `User` `defaultScope` | `auth.controller.js`, `user.model.js` | [Feature 1](../feature-1-user-auth.md) |
| New registrations require `fName`, `lName`, `email`, `username`, `password` (≥ 8 chars) and default `role` to `worker` | `auth.controller.js`, `Register.vue` | [Feature 1](../feature-1-user-auth.md) |
| Email validation uses shared `emailRules` (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`, `"Enter a valid email address."`) | `frontend/src/config/validation.js`, `auth.controller.js` | [Feature 1](../feature-1-user-auth.md) |
| Sessions use JWT + `sessions` table with 24-hour TTL (`86400`s); login reuses non-expired valid session | `auth.controller.js`, `authorization.js` | [Feature 1](../feature-1-user-auth.md) |
| Authenticated requests resolve `req.user.id` and `req.user.role` via `authenticate` Bearer middleware | `authorization.js` | [Feature 1](../feature-1-user-auth.md) |
| Frontend persists auth payload in `localStorage` key `user`; `401` responses clear `user` and redirect to `login` | `services.js`, `Login.vue`, `Register.vue` | [Feature 1](../feature-1-user-auth.md) |
| Protected routes require `user.token`; signed-in users visiting `login`/`register` redirect to `home` | `frontend/src/router.js` | [Feature 1](../feature-1-user-auth.md) |
| Auth pages and `Home.vue` placeholder use full-screen layout with no `MenuBar` and standalone **Sign out** button on `Home.vue` | `App.vue`, `Home.vue`, `Login.vue`, `Register.vue` | [Feature 1](../feature-1-user-auth.md) |
