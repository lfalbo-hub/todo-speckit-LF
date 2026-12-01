# Data Model Reference

**Status:** Features 1–2 implemented (`users`, `sessions`, `lists`).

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

## Associations

- `User.hasMany(Session, { foreignKey: "userId", as: "sessions", onDelete: "CASCADE" })`
- `Session.belongsTo(User, { foreignKey: "userId", as: "user" })`
- `User.hasMany(List, { foreignKey: "userId", as: "lists", onDelete: "CASCADE" })`
- `List.belongsTo(User, { foreignKey: "userId", as: "user" })`

## Feature provenance

| Area | Introduced |
|------|------------|
| `users`, `sessions`, User↔Session association | [Feature 1 — User Authentication & Session Management](../feature-1-user-auth.md) |
| `lists`, User↔List association | [Feature 2 — Todo List Management](../feature-2-todo-list-management.md) |
