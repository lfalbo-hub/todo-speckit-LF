/**
 * Feature 3 — Todo List Item Management
 * Spec: features/feature-3-todo-list-item-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import {
  syncTestDatabase,
  resetTestDatabase,
  registerUser,
  createListForUser,
  createTodoForList,
} from "./helpers.js";

describe("Feature 3 — Todo API", () => {
  beforeAll(async () => {
    await syncTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      const user = await registerUser({ username: "todouser" });
      const list = await createListForUser(user.token, { name: "Groceries" });

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({ title: "  Buy milk  " });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        title: "Buy milk",
        completed: false,
        listId: list.id,
        userId: user.userId,
      });
      expect(typeof res.body.id).toBe("number");
    });

    it("User adds a todo with an empty title", async () => {
      const user = await registerUser({ username: "emptytitleuser" });
      const list = await createListForUser(user.token, { name: "Groceries" });

      const emptyRes = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({ title: "   " });

      expect(emptyRes.status).toBe(400);
      expect(emptyRes.body).toEqual({ message: "Todo title is required." });

      const tooLongRes = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({ title: "a".repeat(256) });

      expect(tooLongRes.status).toBe(400);
      expect(tooLongRes.body).toEqual({
        message: "Todo title must be 255 characters or fewer.",
      });
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("User only sees their own todos when opening items", async () => {
      const userA = await registerUser({ username: "usera" });
      const userB = await registerUser({ username: "userb" });

      const listA = await createListForUser(userA.token, { name: "Work" });
      const listB = await createListForUser(userB.token, { name: "Work" });

      const first = await createTodoForList(userA.token, listA.id, {
        title: "My first task",
      });
      await createTodoForList(userA.token, listA.id, {
        title: "My second task",
      });
      await createTodoForList(userB.token, listB.id, { title: "Their task" });

      await request(app)
        .put(`/todo/todos/${first.id}`)
        .set("Authorization", `Bearer ${userA.token}`)
        .send({ completed: true });

      const res = await request(app)
        .get(`/todo/lists/${listA.id}/todos`)
        .set("Authorization", `Bearer ${userA.token}`);

      expect(res.status).toBe(200);
      expect(res.body.map((t) => t.title)).toEqual([
        "My second task",
        "My first task",
      ]);
      expect(res.body.every((t) => t.userId === userA.userId)).toBe(true);
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      const user = await registerUser({ username: "completeuser" });
      const list = await createListForUser(user.token, { name: "Groceries" });
      const todo = await createTodoForList(user.token, list.id, {
        title: "Buy milk",
      });

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({ completed: true });

      expect(res.status).toBe(200);
      expect(res.body.completed).toBe(true);
    });

    it("User marks a completed todo as incomplete", async () => {
      const user = await registerUser({ username: "incompleteuser" });
      const list = await createListForUser(user.token, { name: "Groceries" });
      const todo = await createTodoForList(user.token, list.id, {
        title: "Buy milk",
      });

      await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({ completed: true });

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({ completed: false });

      expect(res.status).toBe(200);
      expect(res.body.completed).toBe(false);
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      const user = await registerUser({ username: "edituser" });
      const list = await createListForUser(user.token, { name: "Groceries" });
      const todo = await createTodoForList(user.token, list.id, {
        title: "Buy milk",
      });

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({ title: "Buy oat milk" });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe("Buy oat milk");
    });

    it("User deletes a todo", async () => {
      const user = await registerUser({ username: "deleteuser" });
      const list = await createListForUser(user.token, { name: "Groceries" });
      const todo = await createTodoForList(user.token, list.id, {
        title: "Buy milk",
      });

      const res = await request(app)
        .delete(`/todo/todos/${todo.id}`)
        .set("Authorization", `Bearer ${user.token}`);

      expect([200, 204]).toContain(res.status);
      expect(await db.todo.findByPk(todo.id)).toBeNull();
    });
  });

  describe("US-3.5 — Private items only", () => {
    it("User cannot read todos in another user's list", async () => {
      const userA = await registerUser({ username: "readera" });
      const userB = await registerUser({ username: "ownerb" });
      const secretList = await createListForUser(userB.token, {
        name: "Secret",
      });
      await createTodoForList(userB.token, secretList.id, {
        title: "Hidden task",
      });

      const res = await request(app)
        .get(`/todo/lists/${secretList.id}/todos`)
        .set("Authorization", `Bearer ${userA.token}`);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${secretList.id} not found.`,
      });
    });

    it("User attempts to add a todo to another user's list", async () => {
      const userA = await registerUser({ username: "intrudera" });
      const userB = await registerUser({ username: "ownerb2" });
      const listB = await createListForUser(userB.token, { name: "Private" });

      const res = await request(app)
        .post(`/todo/lists/${listB.id}/todos`)
        .set("Authorization", `Bearer ${userA.token}`)
        .send({ title: "Intruder task" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${listB.id} not found.`,
      });
      expect(await db.todo.count({ where: { listId: listB.id } })).toBe(0);
    });

    it("User attempts to rename another user's todo", async () => {
      const userA = await registerUser({ username: "hijackera" });
      const userB = await registerUser({ username: "ownerb3" });
      const listB = await createListForUser(userB.token, { name: "Private" });
      const todoB = await createTodoForList(userB.token, listB.id, {
        title: "Original",
      });

      const res = await request(app)
        .put(`/todo/todos/${todoB.id}`)
        .set("Authorization", `Bearer ${userA.token}`)
        .send({ title: "Hijacked" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `Todo with id=${todoB.id} not found.`,
      });
      const unchanged = await db.todo.findByPk(todoB.id);
      expect(unchanged.title).toBe("Original");
    });

    it("User attempts to delete another user's todo", async () => {
      const userA = await registerUser({ username: "deletera" });
      const userB = await registerUser({ username: "ownerb4" });
      const listB = await createListForUser(userB.token, { name: "Private" });
      const todoB = await createTodoForList(userB.token, listB.id, {
        title: "Keep me",
      });

      const res = await request(app)
        .delete(`/todo/todos/${todoB.id}`)
        .set("Authorization", `Bearer ${userA.token}`);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `Todo with id=${todoB.id} not found.`,
      });
      expect(await db.todo.findByPk(todoB.id)).not.toBeNull();
    });

    it("Client cannot assign a todo to another user on create", async () => {
      const userA = await registerUser({ username: "creatora" });
      const userB = await registerUser({ username: "otherb" });
      const listA = await createListForUser(userA.token, { name: "Groceries" });

      const res = await request(app)
        .post(`/todo/lists/${listA.id}/todos`)
        .set("Authorization", `Bearer ${userA.token}`)
        .send({ title: "Buy milk", userId: userB.userId });

      expect(res.status).toBe(201);
      expect(res.body.userId).toBe(userA.userId);
      expect(res.body.userId).not.toBe(userB.userId);
    });

    it("Unauthenticated API request for todos", async () => {
      const res = await request(app).get("/todo/lists/1/todos");
      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });
  });

  describe("US-3.6 — Lists carry their items", () => {
    it("Deleting a list removes its todos", async () => {
      const user = await registerUser({ username: "cascadeuser" });
      const list = await createListForUser(user.token, { name: "Groceries" });
      const milk = await createTodoForList(user.token, list.id, {
        title: "Buy milk",
      });
      const eggs = await createTodoForList(user.token, list.id, {
        title: "Buy eggs",
      });

      const deleteRes = await request(app)
        .delete(`/todo/lists/${list.id}`)
        .set("Authorization", `Bearer ${user.token}`);

      expect([200, 204]).toContain(deleteRes.status);
      expect(await db.todo.findByPk(milk.id)).toBeNull();
      expect(await db.todo.findByPk(eggs.id)).toBeNull();

      const queryRes = await request(app)
        .get(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.token}`);
      expect(queryRes.status).toBe(404);
    });
  });

  describe("Feature 5 — Todo Due Date API", () => {
    describe("US-5.1 — Set a due date when creating a todo", () => {
      it("User adds a todo with a due date", async () => {
        const user = await registerUser({ username: "duedatecreate" });
        const list = await createListForUser(user.token, { name: "Groceries" });

        const res = await request(app)
          .post(`/todo/lists/${list.id}/todos`)
          .set("Authorization", `Bearer ${user.token}`)
          .send({ title: "Buy milk", dueDate: "2026-07-15" });

        expect(res.status).toBe(201);
        expect(res.body).toMatchObject({
          title: "Buy milk",
          dueDate: "2026-07-15",
          completed: false,
          listId: list.id,
          userId: user.userId,
        });

        const listRes = await request(app)
          .get(`/todo/lists/${list.id}/todos`)
          .set("Authorization", `Bearer ${user.token}`);
        expect(listRes.status).toBe(200);
        expect(listRes.body[0].dueDate).toBe("2026-07-15");
      });

      it("User adds a todo without a due date", async () => {
        const user = await registerUser({ username: "noduedate" });
        const list = await createListForUser(user.token, { name: "Groceries" });

        const res = await request(app)
          .post(`/todo/lists/${list.id}/todos`)
          .set("Authorization", `Bearer ${user.token}`)
          .send({ title: "Buy bread" });

        expect(res.status).toBe(201);
        expect(res.body.dueDate).toBeNull();
      });

      it("API rejects an invalid due date on create", async () => {
        const user = await registerUser({ username: "invaliddatecreate" });
        const list = await createListForUser(user.token, { name: "Groceries" });

        const res = await request(app)
          .post(`/todo/lists/${list.id}/todos`)
          .set("Authorization", `Bearer ${user.token}`)
          .send({ title: "Task", dueDate: "not-a-date" });

        expect(res.status).toBe(400);
        expect(res.body).toEqual({
          message: "Due date must be a valid date in YYYY-MM-DD format.",
        });
        expect(await db.todo.count({ where: { listId: list.id } })).toBe(0);

        const impossibleRes = await request(app)
          .post(`/todo/lists/${list.id}/todos`)
          .set("Authorization", `Bearer ${user.token}`)
          .send({ title: "Task", dueDate: "2026-02-30" });

        expect(impossibleRes.status).toBe(400);
      });
    });

    describe("US-5.3 — Edit or clear a due date", () => {
      it("User sets a due date when editing a todo", async () => {
        const user = await registerUser({ username: "setduedate" });
        const list = await createListForUser(user.token, { name: "Groceries" });
        const todo = await createTodoForList(user.token, list.id, {
          title: "Buy milk",
        });

        const res = await request(app)
          .put(`/todo/todos/${todo.id}`)
          .set("Authorization", `Bearer ${user.token}`)
          .send({ dueDate: "2026-07-20" });

        expect(res.status).toBe(200);
        expect(res.body.dueDate).toBe("2026-07-20");
      });

      it("User clears a due date when editing a todo", async () => {
        const user = await registerUser({ username: "clearduedate" });
        const list = await createListForUser(user.token, { name: "Groceries" });
        const todo = await createTodoForList(user.token, list.id, {
          title: "Buy milk",
          dueDate: "2026-07-20",
        });

        const titleOnlyRes = await request(app)
          .put(`/todo/todos/${todo.id}`)
          .set("Authorization", `Bearer ${user.token}`)
          .send({ title: "Buy whole milk" });
        expect(titleOnlyRes.status).toBe(200);
        expect(titleOnlyRes.body.dueDate).toBe("2026-07-20");

        const clearRes = await request(app)
          .put(`/todo/todos/${todo.id}`)
          .set("Authorization", `Bearer ${user.token}`)
          .send({ dueDate: null });

        expect(clearRes.status).toBe(200);
        expect(clearRes.body.dueDate).toBeNull();
      });

      it("API rejects an invalid due date on update", async () => {
        const user = await registerUser({ username: "invaliddateupdate" });
        const list = await createListForUser(user.token, { name: "Groceries" });
        const todo = await createTodoForList(user.token, list.id, {
          title: "Buy milk",
          dueDate: "2026-07-20",
        });

        const res = await request(app)
          .put(`/todo/todos/${todo.id}`)
          .set("Authorization", `Bearer ${user.token}`)
          .send({ dueDate: "2026-99-99" });

        expect(res.status).toBe(400);
        expect(res.body).toEqual({
          message: "Due date must be a valid date in YYYY-MM-DD format.",
        });
        const stored = await db.todo.findByPk(todo.id);
        expect(stored.dueDate).toBe("2026-07-20");
      });

      it("User cannot set due date on another user's todo", async () => {
        const userA = await registerUser({ username: "intruderdd" });
        const userB = await registerUser({ username: "ownerdd" });
        const listB = await createListForUser(userB.token, { name: "Private" });
        const todoB = await createTodoForList(userB.token, listB.id, {
          title: "Buy milk",
        });

        const res = await request(app)
          .put(`/todo/todos/${todoB.id}`)
          .set("Authorization", `Bearer ${userA.token}`)
          .send({ dueDate: "2026-07-15" });

        expect(res.status).toBe(404);
        expect(res.body).toEqual({
          message: `Todo with id=${todoB.id} not found.`,
        });
        const stored = await db.todo.findByPk(todoB.id);
        expect(stored.dueDate).toBeNull();
      });
    });
  });
});
