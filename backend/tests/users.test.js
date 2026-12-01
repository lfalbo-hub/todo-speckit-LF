/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import request from "supertest";
import bcrypt from "bcryptjs";
import app from "../server.js";
import db from "../app/models/index.js";
import { syncTestDatabase, resetTestDatabase, registerUser } from "./helpers.js";

describe("Feature 4 — User API", () => {
  beforeAll(async () => {
    await syncTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-4.2 — Edit profile", () => {
    it("User fetches their own profile", async () => {
      const user = await registerUser({
        fName: "Jane",
        lName: "Doe",
        email: "jane@example.com",
        username: "jdoe",
      });

      const res = await request(app)
        .get(`/todo/users/${user.userId}`)
        .set("Authorization", `Bearer ${user.token}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: user.userId,
        fName: "Jane",
        lName: "Doe",
        email: "jane@example.com",
        username: "jdoe",
        role: "worker",
      });
      expect(res.body.password).toBeUndefined();
    });

    it("User attempts to fetch another user's profile", async () => {
      const userA = await registerUser({ username: "usera" });
      const userB = await registerUser({ username: "userb" });

      const res = await request(app)
        .get(`/todo/users/${userB.userId}`)
        .set("Authorization", `Bearer ${userA.token}`);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `User with id=${userB.userId} not found.`,
      });
    });

    it("Unauthenticated profile API request", async () => {
      const res = await request(app).get("/todo/users/1");
      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });

    it("User saves profile changes", async () => {
      const user = await registerUser({
        fName: "Jane",
        lName: "Doe",
        email: "jane@example.com",
        username: "jdoe",
        password: "password123",
      });

      const resNoPw = await request(app)
        .put(`/todo/users/${user.userId}`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({
          fName: "  Janet ",
          lName: " Smith ",
          email: "janet@example.com",
          username: " JSmith ",
        });

      expect(resNoPw.status).toBe(200);
      expect(resNoPw.body).toMatchObject({
        id: user.userId,
        fName: "Janet",
        lName: "Smith",
        email: "janet@example.com",
        username: "jsmith",
        role: "worker",
      });
      expect(resNoPw.body.password).toBeUndefined();

      const storedAfterNoPw = await db.user.unscoped().findByPk(user.userId);
      expect(await bcrypt.compare("password123", storedAfterNoPw.password)).toBe(
        true
      );

      const resWithPw = await request(app)
        .put(`/todo/users/${user.userId}`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({
          fName: "Janet",
          lName: "Smith",
          email: "janet@example.com",
          username: "jsmith",
          password: "newpassword123",
        });

      expect(resWithPw.status).toBe(200);
      expect(resWithPw.body.password).toBeUndefined();

      const storedAfterPw = await db.user.unscoped().findByPk(user.userId);
      expect(await bcrypt.compare("newpassword123", storedAfterPw.password)).toBe(
        true
      );
    });

    it("Profile update rejects a password that is too short", async () => {
      const user = await registerUser({ username: "shortpwuser" });

      const res = await request(app)
        .put(`/todo/users/${user.userId}`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({ password: "short" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "Password must be at least 8 characters.",
      });
    });

    it("Profile update rejects missing required fields", async () => {
      const user = await registerUser({
        fName: "Jane",
        lName: "Doe",
        email: "jane@example.com",
        username: "reqfields",
      });

      const res = await request(app)
        .put(`/todo/users/${user.userId}`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({
          lName: "Doe",
          email: "jane@example.com",
          username: "reqfields",
        });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "First name is required." });

      const unchanged = await db.user.findByPk(user.userId);
      expect(unchanged.fName).toBe("Jane");
    });

    it("Profile update rejects a duplicate username", async () => {
      const userA = await registerUser({
        username: "usera",
        email: "a@example.com",
      });
      const userB = await registerUser({
        username: "userb",
        email: "b@example.com",
      });

      const res = await request(app)
        .put(`/todo/users/${userA.userId}`)
        .set("Authorization", `Bearer ${userA.token}`)
        .send({
          fName: "User",
          lName: "A",
          email: "a@example.com",
          username: "UserB",
        });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Username is already taken." });

      const bRow = await db.user.findByPk(userB.userId);
      expect(bRow.username).toBe("userb");
    });

    it("Profile update rejects a duplicate email", async () => {
      const userA = await registerUser({
        username: "usera2",
        email: "a@example.com",
      });
      const userB = await registerUser({
        username: "userb2",
        email: "b@example.com",
      });

      const res = await request(app)
        .put(`/todo/users/${userA.userId}`)
        .set("Authorization", `Bearer ${userA.token}`)
        .send({
          fName: "User",
          lName: "A",
          email: "b@example.com",
          username: "usera2",
        });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Email is already registered." });

      const bRow = await db.user.findByPk(userB.userId);
      expect(bRow.email).toBe("b@example.com");
    });

    it("Unauthenticated profile update API request", async () => {
      const res = await request(app).put("/todo/users/1").send({
        fName: "Jane",
        lName: "Doe",
        email: "jane@example.com",
        username: "jdoe",
      });

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });

    it("User attempts to update another user's profile", async () => {
      const userA = await registerUser({ username: "attacker" });
      const userB = await registerUser({
        fName: "Bob",
        username: "victim",
        email: "victim@example.com",
      });

      const res = await request(app)
        .put(`/todo/users/${userB.userId}`)
        .set("Authorization", `Bearer ${userA.token}`)
        .send({
          fName: "Hijacked",
          lName: "User",
          email: "victim@example.com",
          username: "victim",
        });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `User with id=${userB.userId} not found.`,
      });

      const unchanged = await db.user.findByPk(userB.userId);
      expect(unchanged.fName).toBe("Bob");
    });
  });
});
