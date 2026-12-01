/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import {
  syncTestDatabase,
  resetTestDatabase,
  registerUser,
  createListForUser,
} from "./helpers.js";

describe("Feature 2 — List API", () => {
  beforeAll(async () => {
    await syncTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      const user = await registerUser({ username: "listuser" });

      const res = await request(app)
        .post("/todo/lists")
        .set("Authorization", `Bearer ${user.token}`)
        .send({ name: "  Groceries  " });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        name: "Groceries",
        userId: user.userId,
      });
      expect(typeof res.body.id).toBe("number");
    });

    it("User creates a list with an empty name", async () => {
      const user = await registerUser({ username: "emptynameuser" });

      const res = await request(app)
        .post("/todo/lists")
        .set("Authorization", `Bearer ${user.token}`)
        .send({ name: "   " });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "List name is required." });
    });

    it("User creates a list with a name that is too long", async () => {
      const user = await registerUser({ username: "longnameuser" });

      const res = await request(app)
        .post("/todo/lists")
        .set("Authorization", `Bearer ${user.token}`)
        .send({ name: "a".repeat(101) });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "List name must be 100 characters or fewer.",
      });
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      const user = await registerUser({ username: "viewlistsuser" });
      await createListForUser(user.token, { name: "Work" });
      await createListForUser(user.token, { name: "Personal" });

      const res = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${user.token}`);

      expect(res.status).toBe(200);
      expect(res.body.map((item) => item.name)).toEqual(["Personal", "Work"]);
    });

    it("User cannot see another user's lists", async () => {
      const userA = await registerUser({ username: "usera" });
      const userB = await registerUser({ username: "userb" });

      await createListForUser(userA.token, { name: "User A List" });
      await createListForUser(userB.token, { name: "Secret Project" });

      const res = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${userA.token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].name).toBe("User A List");
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      const user = await registerUser({ username: "renameuser" });
      const created = await createListForUser(user.token, { name: "Groceries" });

      const res = await request(app)
        .put(`/todo/lists/${created.id}`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({ name: "Shopping" });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Shopping");

      const invalidIdRes = await request(app)
        .put("/todo/lists/not-a-number")
        .set("Authorization", `Bearer ${user.token}`)
        .send({ name: "Shopping" });
      expect(invalidIdRes.status).toBe(400);
    });

    it("User deletes a list", async () => {
      const user = await registerUser({ username: "deleteuser" });
      const created = await createListForUser(user.token, { name: "Groceries" });

      const res = await request(app)
        .delete(`/todo/lists/${created.id}`)
        .set("Authorization", `Bearer ${user.token}`);

      expect([200, 204]).toContain(res.status);

      const listInDb = await db.list.findByPk(created.id);
      expect(listInDb).toBeNull();
    });
  });

  describe("US-2.5 — Private lists only", () => {
    it("User attempts to rename another user's list", async () => {
      const userA = await registerUser({ username: "attacker" });
      const userB = await registerUser({ username: "owner" });
      const listB = await createListForUser(userB.token, { name: "Private" });

      const res = await request(app)
        .put(`/todo/lists/${listB.id}`)
        .set("Authorization", `Bearer ${userA.token}`)
        .send({ name: "Hijacked" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${listB.id} not found.`,
      });

      const unchanged = await db.list.findByPk(listB.id);
      expect(unchanged.name).toBe("Private");
    });

    it("User attempts to delete another user's list", async () => {
      const userA = await registerUser({ username: "attacker2" });
      const userB = await registerUser({ username: "owner2" });
      const listB = await createListForUser(userB.token, { name: "Keep Me" });

      const res = await request(app)
        .delete(`/todo/lists/${listB.id}`)
        .set("Authorization", `Bearer ${userA.token}`);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${listB.id} not found.`,
      });

      const stillExists = await db.list.findByPk(listB.id);
      expect(stillExists).not.toBeNull();
    });

    it("Client cannot assign a list to another user on create", async () => {
      const userA = await registerUser({ username: "creator" });
      const userB = await registerUser({ username: "otheruser" });

      const res = await request(app)
        .post("/todo/lists")
        .set("Authorization", `Bearer ${userA.token}`)
        .send({ name: "Groceries", userId: userB.userId });

      expect(res.status).toBe(201);
      expect(res.body.userId).toBe(userA.userId);
      expect(res.body.userId).not.toBe(userB.userId);
    });

    it("Unauthenticated API request to lists", async () => {
      const res = await request(app).get("/todo/lists");
      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });
  });
});
