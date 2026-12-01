import jwt from "jsonwebtoken";
import authConfig from "../config/auth.config.js";
import db from "../models/index.js";
import logger from "../config/logger.js";

const Session = db.session;
const User = db.user;

/**
 * Authenticate requests using Bearer JWT stored in the Session table.
 * Sets req.user = { id, role } and req.session / req.token.
 */
export async function authenticate(req, res, next) {
  const authHeader = req.get("authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).send({
      message: "Unauthorized! No token provided.",
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).send({
      message: "Unauthorized! No token provided.",
    });
  }

  try {
    jwt.verify(token, authConfig.secret);
  } catch (err) {
    logger.warn(`Token verification failed: ${err.message}`);
    return res.status(401).send({
      message: "Unauthorized! Invalid or expired token.",
    });
  }

  try {
    const session = await Session.findOne({
      where: { token },
      include: [{ model: User, as: "user" }],
    });

    if (
      !session ||
      !session.user ||
      new Date(session.expirationDate).getTime() < Date.now()
    ) {
      return res.status(401).send({
        message: "Unauthorized! Session is invalid or expired.",
      });
    }

    req.user = {
      id: session.user.id,
      role: session.user.role,
    };
    req.session = session;
    req.token = token;

    return next();
  } catch (err) {
    logger.error(`Authentication lookup failed: ${err.message}`);
    return res.status(500).send({
      message: "Error validating session.",
    });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role === "admin" || req.user?.role === "superadmin") {
    return next();
  }
  return res.status(403).send({
    message: "Forbidden! Admin role required.",
  });
}

export function requireSuperAdmin(req, res, next) {
  if (req.user?.role === "superadmin") {
    return next();
  }
  return res.status(403).send({
    message: "Forbidden! Superadmin role required.",
  });
}

/**
 * Load a list only when it belongs to the authenticated user.
 */
export async function getAccessibleListOrNull(req, listId) {
  const row = await db.list.findOne({
    where: { id: listId, userId: req.user.id },
  });
  return row ?? null;
}

/**
 * Load a todo only when it belongs to the authenticated user.
 */
export async function getAccessibleTodoOrNull(req, todoId) {
  const row = await db.todo.findOne({
    where: { id: todoId, userId: req.user.id },
  });
  return row ?? null;
}

/**
 * Load a user profile only when the target id matches the authenticated caller.
 */
export async function getAccessibleUserOrNull(req, userId) {
  if (Number(userId) !== Number(req.user.id)) {
    return null;
  }
  const row = await db.user.findByPk(req.user.id);
  return row ?? null;
}
