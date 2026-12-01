import db from "../models/index.js";
import logger from "../config/logger.js";
import {
  getAccessibleListOrNull,
  getAccessibleTodoOrNull,
} from "../authorization/authorization.js";
import { parseAndValidateDueDate } from "../utils/dueDate.js";

const Todo = db.todo;

const MAX_TITLE_LENGTH = 255;

const parsePositiveId = (rawId) => {
  if (!/^\d+$/.test(String(rawId))) {
    return null;
  }
  const parsed = parseInt(rawId, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const validateTitle = (rawTitle) => {
  const title = typeof rawTitle === "string" ? rawTitle.trim() : "";
  if (!title) {
    return { error: "Todo title is required." };
  }
  if (title.length > MAX_TITLE_LENGTH) {
    return { error: "Todo title must be 255 characters or fewer." };
  }
  return { title };
};

const exports = {};

exports.findAllByList = async (req, res) => {
  const listId = parsePositiveId(req.params.listId);
  if (!listId) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res
        .status(404)
        .send({ message: `List with id=${listId} not found.` });
    }

    const todos = await Todo.findAll({
      where: { listId: list.id, userId: req.user.id },
      order: [
        ["completed", "ASC"],
        ["createdAt", "ASC"],
        ["id", "ASC"],
      ],
    });
    return res.status(200).send(todos);
  } catch (err) {
    logger.error(`Error fetching todos for list ${listId}: ${err.message}`);
    return res.status(500).send({ message: "Unable to retrieve todos." });
  }
};

exports.create = async (req, res) => {
  const listId = parsePositiveId(req.params.listId);
  if (!listId) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res
        .status(404)
        .send({ message: `List with id=${listId} not found.` });
    }

    const { title, error } = validateTitle(req.body?.title);
    if (error) {
      return res.status(400).send({ message: error });
    }

    const parsedDueDate = parseAndValidateDueDate(req.body?.dueDate);
    if (parsedDueDate.error) {
      return res.status(400).send({ message: parsedDueDate.error });
    }

    const todo = await Todo.create({
      title,
      completed: false,
      dueDate: parsedDueDate.provided ? parsedDueDate.dueDate : null,
      listId: list.id,
      userId: req.user.id,
    });
    return res.status(201).send(todo);
  } catch (err) {
    logger.error(`Error creating todo in list ${listId}: ${err.message}`);
    return res.status(500).send({ message: "Unable to create todo." });
  }
};

exports.update = async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).send({ message: "Invalid todo id." });
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, id);
    if (!todo) {
      return res.status(404).send({ message: `Todo with id=${id} not found.` });
    }

    const hasTitle = req.body?.title !== undefined;
    const hasCompleted = req.body?.completed !== undefined;
    const parsedDueDate = parseAndValidateDueDate(req.body?.dueDate);
    const hasDueDate = parsedDueDate.provided;

    if (!hasTitle && !hasCompleted && !hasDueDate) {
      return res
        .status(400)
        .send({ message: "Provide title, completed, or dueDate to update." });
    }

    if (hasTitle) {
      const { title, error } = validateTitle(req.body.title);
      if (error) {
        return res.status(400).send({ message: error });
      }
      todo.title = title;
    }

    if (hasCompleted) {
      if (typeof req.body.completed !== "boolean") {
        return res
          .status(400)
          .send({ message: "Completed must be a boolean." });
      }
      todo.completed = req.body.completed;
    }

    if (hasDueDate) {
      if (parsedDueDate.error) {
        return res.status(400).send({ message: parsedDueDate.error });
      }
      todo.dueDate = parsedDueDate.dueDate;
    }

    await todo.save();
    return res.status(200).send(todo);
  } catch (err) {
    logger.error(`Error updating todo ${id}: ${err.message}`);
    return res.status(500).send({ message: "Unable to update todo." });
  }
};

exports.remove = async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).send({ message: "Invalid todo id." });
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, id);
    if (!todo) {
      return res.status(404).send({ message: `Todo with id=${id} not found.` });
    }

    await todo.destroy();
    return res.status(200).send({ message: "Todo deleted successfully." });
  } catch (err) {
    logger.error(`Error deleting todo ${id}: ${err.message}`);
    return res.status(500).send({ message: "Unable to delete todo." });
  }
};

export default exports;
