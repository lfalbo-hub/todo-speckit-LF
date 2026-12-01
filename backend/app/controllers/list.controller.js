import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull } from "../authorization/authorization.js";

const List = db.list;

const MAX_LIST_NAME_LENGTH = 100;

const parsePositiveId = (rawId) => {
  if (!/^\d+$/.test(String(rawId))) {
    return null;
  }
  const parsed = parseInt(rawId, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const validateListName = (rawName) => {
  const name = typeof rawName === "string" ? rawName.trim() : "";
  if (!name) {
    return { error: "List name is required." };
  }
  if (name.length > MAX_LIST_NAME_LENGTH) {
    return { error: "List name must be 100 characters or fewer." };
  }
  return { name };
};

const exports = {};

exports.findAll = async (req, res) => {
  try {
    const lists = await List.findAll({
      where: { userId: req.user.id },
      order: [["name", "ASC"]],
    });
    return res.status(200).send(lists);
  } catch (err) {
    logger.error(`Error fetching lists: ${err.message}`);
    return res.status(500).send({ message: "Unable to retrieve lists." });
  }
};

exports.create = async (req, res) => {
  const { name, error } = validateListName(req.body?.name);
  if (error) {
    return res.status(400).send({ message: error });
  }

  try {
    const list = await List.create({
      name,
      userId: req.user.id,
    });
    return res.status(201).send(list);
  } catch (err) {
    logger.error(`Error creating list: ${err.message}`);
    return res.status(500).send({ message: "Unable to create list." });
  }
};

exports.update = async (req, res) => {
  const listId = parsePositiveId(req.params.listId);
  if (!listId) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  const { name, error } = validateListName(req.body?.name);
  if (error) {
    return res.status(400).send({ message: error });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res
        .status(404)
        .send({ message: `List with id=${listId} not found.` });
    }

    list.name = name;
    await list.save();
    return res.status(200).send(list);
  } catch (err) {
    logger.error(`Error updating list ${listId}: ${err.message}`);
    return res.status(500).send({ message: "Unable to update list." });
  }
};

exports.remove = async (req, res) => {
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

    await list.destroy();
    return res.status(200).send({ message: "List deleted successfully." });
  } catch (err) {
    logger.error(`Error deleting list ${listId}: ${err.message}`);
    return res.status(500).send({ message: "Unable to delete list." });
  }
};

export default exports;
