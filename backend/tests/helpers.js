import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";

let userCounter = 0;

export const syncTestDatabase = async () => {
  await db.sequelize.query("SET FOREIGN_KEY_CHECKS = 0");
  try {
    await db.sequelize.sync({ force: true });
  } finally {
    await db.sequelize.query("SET FOREIGN_KEY_CHECKS = 1");
  }
};

export const resetTestDatabase = async () => {
  if (db.todo) {
    await db.todo.destroy({ where: {} });
  }
  if (db.list) {
    await db.list.destroy({ where: {} });
  }
  if (db.session) {
    await db.session.destroy({ where: {} });
  }
  if (db.user) {
    await db.user.destroy({ where: {} });
  }
};

export const createListForUser = async (token, overrides = {}) => {
  const res = await request(app)
    .post("/todo/lists")
    .set("Authorization", `Bearer ${token}`)
    .send({ name: "My List", ...overrides });
  return res.body;
};

export const createTodoForList = async (token, listId, overrides = {}) => {
  const res = await request(app)
    .post(`/todo/lists/${listId}/todos`)
    .set("Authorization", `Bearer ${token}`)
    .send({ title: "My Todo", ...overrides });
  return res.body;
};

export const registerUser = async (overrides = {}) => {
  userCounter += 1;
  const payload = {
    fName: "Jane",
    lName: "Doe",
    email: `user${userCounter}@example.com`,
    username: `user${userCounter}`,
    password: "password123",
    ...overrides,
  };

  const res = await request(app).post("/todo/register").send(payload);
  return {
    ...res.body,
    status: res.status,
    password: payload.password,
  };
};
