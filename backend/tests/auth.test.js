/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import request from "supertest";
import bcrypt from "bcryptjs";
import app from "../server.js";
import db from "../app/models/index.js";
import { syncTestDatabase, resetTestDatabase, registerUser } from "./helpers.js";

describe("Feature 1 — Auth API", () => {
  beforeAll(async () => {
    await syncTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-1.1 — Registration", () => {
    it("User registers with valid information", async () => {
      const res = await request(app).post("/todo/register").send({
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "JDoe",
        password: "password123",
      });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        username: "jdoe",
        email: "jdoe@example.com",
        fName: "Jane",
        lName: "Doe",
        role: "worker",
      });
      expect(typeof res.body.userId).toBe("number");
      expect(typeof res.body.token).toBe("string");
      expect(res.body.password).toBeUndefined();

      const stored = await db.user.unscoped().findByPk(res.body.userId);
      expect(stored).not.toBeNull();
      expect(stored.password).not.toBe("password123");
      expect(await bcrypt.compare("password123", stored.password)).toBe(true);

      const defaultUser = await db.user.findByPk(res.body.userId);
      expect(defaultUser.password).toBeUndefined();

      const session = await db.session.findOne({ where: { userId: res.body.userId } });
      expect(session).not.toBeNull();
      expect(session.token).toBe(res.body.token);
      expect(session.expirationDate.getTime()).toBeGreaterThan(Date.now());
    });

    it("User submits registration with missing email", async () => {
      const res = await request(app).post("/todo/register").send({
        fName: "Jane",
        lName: "Doe",
        email: "   ",
        username: "jdoe",
        password: "password123",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Email is required." });
    });

    it("User submits registration with password too short", async () => {
      const res = await request(app).post("/todo/register").send({
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "jdoe",
        password: "short",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "Password must be at least 8 characters.",
      });
    });

    it("User registers with a duplicate username", async () => {
      await registerUser({
        username: "jdoe",
        email: "first@example.com",
      });

      const res = await request(app).post("/todo/register").send({
        fName: "Jane",
        lName: "Doe",
        email: "second@example.com",
        username: "JDoe",
        password: "password123",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Username is already taken." });
    });

    it("User registers with a duplicate email", async () => {
      await registerUser({
        username: "firstuser",
        email: "jane@example.com",
      });

      const res = await request(app).post("/todo/register").send({
        fName: "Jane",
        lName: "Doe",
        email: "jane@example.com",
        username: "seconduser",
        password: "password123",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Email is already registered." });
    });
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with valid credentials", async () => {
      const created = await registerUser({
        username: "jdoe",
        email: "jdoe@example.com",
        password: "password123",
      });

      const res = await request(app).post("/todo/login").send({
        username: "JDoe",
        password: "password123",
      });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        userId: created.userId,
        username: "jdoe",
        role: "worker",
      });
      expect(res.body.token).toBe(created.token);
      expect(res.body.password).toBeUndefined();

      const sessionCount = await db.session.count({
        where: { userId: created.userId },
      });
      expect(sessionCount).toBe(1);
    });

    it("User signs in with invalid password", async () => {
      await registerUser({
        username: "jdoe",
        password: "password123",
      });

      const res = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "wrongpassword",
      });

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ message: "Invalid username or password." });

      const unknownUserRes = await request(app).post("/todo/login").send({
        username: "nobody",
        password: "password123",
      });
      expect(unknownUserRes.status).toBe(401);
      expect(unknownUserRes.body).toEqual({
        message: "Invalid username or password.",
      });
    });

    it("User signs in with missing username", async () => {
      const res = await request(app).post("/todo/login").send({
        username: "   ",
        password: "password123",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Username is required." });
    });

    it("User signs in with missing password", async () => {
      const res = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Password is required." });
    });
  });

  describe("US-1.4 — Sign out", () => {
    it("User signs out", async () => {
      const user = await registerUser({
        username: "jdoe",
        password: "password123",
      });

      const res = await request(app)
        .post("/todo/logout")
        .set("Authorization", `Bearer ${user.token}`);

      expect(res.status).toBe(200);

      const session = await db.session.findOne({
        where: { userId: user.userId },
      });
      expect(session.token).toBe("");

      const reuseRes = await request(app)
        .post("/todo/logout")
        .set("Authorization", `Bearer ${user.token}`);
      expect(reuseRes.status).toBe(401);
    });
  });
});
