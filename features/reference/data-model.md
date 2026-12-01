# Data Model Reference

**Status:** Features 1–5 implemented (`users`, `sessions`, `lists`, `todos`).

## Tables

### `users`
| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `fName` | STRING | Required |
| `lName` | STRING | Required |
| `email` | STRING | Required, unique |
| `username` | STRING(100) | Required, unique; stored lowercase |
| `password` | STRING(255) | Required; bcrypt hash only (`defaultScope` excludes) |
| `role` | STRING(20) | Required; default `worker` |

### `sessions`
| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `token` | STRING | Required; cleared (`""`) on logout |
| `email` | STRING | Required |
| `expirationDate` | DATE | Required (24 hours from issuance) |
| `userId` | INTEGER FK | Required, references `users.id` |

### `lists`
| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `name` | STRING(100) | Required; trimmed, max 100 chars |
| `userId` | INTEGER FK | Required; references `users.id`; set from `req.user.id` on create |
| `createdAt` | DATE | Sequelize timestamps |
| `updatedAt` | DATE | Sequelize timestamps |

### `todos`
| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `listId` | INTEGER FK | Required; references `lists.id`; cascade on list delete |
| `title` | STRING(255) | Required; trimmed, max 255 chars |
| `completed` | BOOLEAN | Required; default `false` |
| `dueDate` | DATEONLY | Nullable (`null` default); optional calendar date (`YYYY-MM-DD`) |
| `userId` | INTEGER FK | Required; references `users.id`; set from `req.user.id` on create |
| `createdAt` | DATE | Sequelize timestamps |
| `updatedAt` | DATE | Sequelize timestamps |

## Associations

- `User.hasMany(Session, { foreignKey: "userId", as: "sessions", onDelete: "CASCADE" })`
- `Session.belongsTo(User, { foreignKey: "userId", as: "user" })`
- `User.hasMany(List, { foreignKey: "userId", as: "lists", onDelete: "CASCADE" })`
- `List.belongsTo(User, { foreignKey: "userId", as: "user" })`
- `List.hasMany(Todo, { foreignKey: "listId", as: "todos", onDelete: "CASCADE" })`
- `Todo.belongsTo(List, { foreignKey: "listId", as: "list" })`
- `User.hasMany(Todo, { foreignKey: "userId", as: "todos", onDelete: "CASCADE" })`
- `Todo.belongsTo(User, { foreignKey: "userId", as: "user" })`

## Feature provenance

| Area | Introduced |
|------|------------|
| `users`, `sessions`, User↔Session association | [Feature 1 — User Authentication & Session Management](../feature-1-user-auth.md) |
| `lists`, User↔List association | [Feature 2 — Todo List Management](../feature-2-todo-list-management.md) |
| `todos`, List↔Todo & User↔Todo associations | [Feature 3 — Todo List Item Management](../feature-3-todo-list-item-management.md) |
| User profile fields editable via `PUT /todo/users/:id` (`role` read-only) | [Feature 4 — User Profile Management](../feature-4-user-profile-management.md) |
| `todos.dueDate` (`DATEONLY`) | [Feature 5 — Todo Due Date](../feature-5-todo-due-date.md) |
