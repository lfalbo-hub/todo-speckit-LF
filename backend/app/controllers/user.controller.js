import bcrypt from "bcryptjs";
import { Op } from "sequelize";
import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleUserOrNull } from "../authorization/authorization.js";

const User = db.user;

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const parsePositiveId = (rawId) => {
  if (!/^\d+$/.test(String(rawId))) {
    return null;
  }
  const parsed = parseInt(rawId, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const exports = {};

exports.findOne = async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).send({ message: "Invalid user id." });
  }

  try {
    const user = await getAccessibleUserOrNull(req, id);
    if (!user) {
      return res.status(404).send({ message: `User with id=${id} not found.` });
    }
    return res.status(200).send(user);
  } catch (err) {
    logger.error(`Error fetching user ${id}: ${err.message}`);
    return res.status(500).send({ message: "Unable to retrieve user profile." });
  }
};

exports.update = async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).send({ message: "Invalid user id." });
  }

  try {
    const user = await getAccessibleUserOrNull(req, id);
    if (!user) {
      return res.status(404).send({ message: `User with id=${id} not found.` });
    }

    const rawPassword = req.body?.password;
    const hasPassword =
      rawPassword !== undefined && rawPassword !== null && rawPassword !== "";
    if (hasPassword) {
      if (
        typeof rawPassword !== "string" ||
        !rawPassword.trim() ||
        rawPassword.length < 8
      ) {
        return res
          .status(400)
          .send({ message: "Password must be at least 8 characters." });
      }
    }

    const fName =
      typeof req.body?.fName === "string" ? req.body.fName.trim() : "";
    const lName =
      typeof req.body?.lName === "string" ? req.body.lName.trim() : "";
    const email =
      typeof req.body?.email === "string" ? req.body.email.trim() : "";
    const username =
      typeof req.body?.username === "string"
        ? req.body.username.trim().toLowerCase()
        : "";

    if (!fName) {
      return res.status(400).send({ message: "First name is required." });
    }
    if (!lName) {
      return res.status(400).send({ message: "Last name is required." });
    }
    if (!email) {
      return res.status(400).send({ message: "Email is required." });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).send({ message: "Enter a valid email address." });
    }
    if (!username) {
      return res.status(400).send({ message: "Username is required." });
    }

    const existingUsername = await User.findOne({
      where: { username, id: { [Op.ne]: user.id } },
    });
    if (existingUsername) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const existingEmail = await User.findOne({
      where: { email, id: { [Op.ne]: user.id } },
    });
    if (existingEmail) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    user.fName = fName;
    user.lName = lName;
    user.email = email;
    user.username = username;

    if (hasPassword) {
      user.password = await bcrypt.hash(rawPassword, SALT_ROUNDS);
    }

    await user.save();

    const updated = await User.findByPk(user.id);
    return res.status(200).send(updated);
  } catch (err) {
    logger.error(`Error updating user ${id}: ${err.message}`);
    return res.status(500).send({ message: "Unable to update user profile." });
  }
};

export default exports;
