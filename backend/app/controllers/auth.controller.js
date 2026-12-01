import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import authConfig from "../config/auth.config.js";
import db from "../models/index.js";
import logger from "../config/logger.js";

const User = db.user;
const Session = db.session;

const SALT_ROUNDS = 10;
const SESSION_TTL_SECONDS = 86400; // 24 hours
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const buildAuthResponse = (user, token) => ({
  userId: user.id,
  username: user.username,
  email: user.email,
  fName: user.fName,
  lName: user.lName,
  role: user.role,
  token,
});

const issueSession = async (user) => {
  const token = jwt.sign(
    { id: user.id, email: user.email },
    authConfig.secret,
    { expiresIn: SESSION_TTL_SECONDS }
  );
  const expirationDate = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  await Session.create({
    token,
    email: user.email,
    expirationDate,
    userId: user.id,
  });

  return token;
};

const exports = {};

exports.register = async (req, res) => {
  const fName = typeof req.body?.fName === "string" ? req.body.fName.trim() : "";
  const lName = typeof req.body?.lName === "string" ? req.body.lName.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const username =
    typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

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
  if (!password || !password.trim()) {
    return res.status(400).send({ message: "Password is required." });
  }
  if (password.length < 8) {
    return res
      .status(400)
      .send({ message: "Password must be at least 8 characters." });
  }

  try {
    const existingUsername = await User.findOne({ where: { username } });
    if (existingUsername) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const existingEmail = await User.findOne({ where: { email } });
    if (existingEmail) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({
      fName,
      lName,
      email,
      username,
      password: hashedPassword,
      role: "worker",
    });

    const token = await issueSession(user);
    return res.status(201).send(buildAuthResponse(user, token));
  } catch (err) {
    logger.error(`Registration error: ${err.message}`);
    return res.status(500).send({
      message: "Unable to register user.",
    });
  }
};

exports.login = async (req, res) => {
  const username =
    typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!username) {
    return res.status(400).send({ message: "Username is required." });
  }
  if (!password || !password.trim()) {
    return res.status(400).send({ message: "Password is required." });
  }

  try {
    const user = await User.unscoped().findOne({ where: { username } });
    if (!user) {
      return res.status(401).send({ message: "Invalid username or password." });
    }

    const passwordIsValid = await bcrypt.compare(password, user.password);
    if (!passwordIsValid) {
      return res.status(401).send({ message: "Invalid username or password." });
    }

    let token = null;
    const existingSession = await Session.findOne({
      where: {
        userId: user.id,
        token: { [Op.ne]: "" },
        expirationDate: { [Op.gt]: new Date() },
      },
      order: [["expirationDate", "DESC"]],
    });

    if (existingSession) {
      try {
        jwt.verify(existingSession.token, authConfig.secret);
        token = existingSession.token;
      } catch {
        token = null;
      }
    }

    if (!token) {
      token = await issueSession(user);
    }

    return res.status(200).send(buildAuthResponse(user, token));
  } catch (err) {
    logger.error(`Login error: ${err.message}`);
    return res.status(500).send({
      message: "Unable to sign in.",
    });
  }
};

exports.logout = async (req, res) => {
  try {
    if (req.session) {
      req.session.token = "";
      await req.session.save();
    }
    return res.status(200).send({ message: "Signed out successfully." });
  } catch (err) {
    logger.error(`Logout error: ${err.message}`);
    return res.status(500).send({
      message: "Unable to sign out.",
    });
  }
};

export default exports;
