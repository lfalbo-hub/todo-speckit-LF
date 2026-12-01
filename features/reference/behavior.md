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
| Auth pages hide `MenuBar`; `MenuBar` renders a user-icon profile dropdown (`Edit Profile`, `Log out`) with no standalone **Sign out** button | `App.vue`, `MenuBar.vue` | [Feature 4](../feature-4-user-profile-management.md) |
| Profile endpoints enforce self-access only (`req.user.id`); cross-user `GET`/`PUT /todo/users/:id` returns `404` | `user.controller.js`, `getAccessibleUserOrNull` | [Feature 4](../feature-4-user-profile-management.md) |
| Profile updates trim strings, normalize `username` lowercase, use shared `emailRules`, optionally hash password (≥ 8 chars), and sync `localStorage` `user` + `user-logged-in` | `user.controller.js`, `MenuBar.vue` | [Feature 4](../feature-4-user-profile-management.md) |
| Lists are user-scoped (`userId: req.user.id`); body `userId` is ignored on create; cross-user list access returns `404` | `list.controller.js`, `getAccessibleListOrNull` | [Feature 2](../feature-2-todo-list-management.md) |
| List names are trimmed, required, max `100` chars; `GET /todo/lists` and UI sort lists alphabetically (`A–Z`) | `list.controller.js`, `Dashboard.vue` | [Feature 2](../feature-2-todo-list-management.md) |
| `Dashboard.vue` shows single-view lists with dialog add/rename/delete and empty-state `"No lists yet. Create your first list."` | `Dashboard.vue` | [Feature 2](../feature-2-todo-list-management.md) |
| Each list row exposes an **Items** icon that opens a list-items dialog; add/edit/delete todo actions use nested dialogs | `Dashboard.vue` | [Feature 3](../feature-3-todo-list-item-management.md) |
| Todos require owned parent list (`404` otherwise); `userId` and `listId` come from server context; `completed` defaults to `false` | `todo.controller.js`, `getAccessibleListOrNull`, `getAccessibleTodoOrNull` | [Feature 3](../feature-3-todo-list-item-management.md) |
| Todo titles are trimmed, required, max `255` chars; todos order incomplete first then `createdAt` ascending; deleting a list cascades todos | `todo.controller.js`, `models/index.js`, `Dashboard.vue` | [Feature 3](../feature-3-todo-list-item-management.md) |
| List-items dialog empty-state is `"No todos in this list yet."`; completed todos show struck-through/muted text | `Dashboard.vue` | [Feature 3](../feature-3-todo-list-item-management.md) |
| Todo `dueDate` is optional calendar-only (`YYYY-MM-DD` / `DATEONLY`); `null` clears on `PUT`, omitting preserves existing value | `dueDate.js`, `todo.controller.js`, `Dashboard.vue` | [Feature 5](../feature-5-todo-due-date.md) |
| Incomplete todos with `dueDate` before today (local browser calendar) display overdue styling (`text-error`); completed todos do not | `validation.js`, `Dashboard.vue` | [Feature 5](../feature-5-todo-due-date.md) |
