/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";
import authConfig from "../app/config/auth.config.js";
import { authenticate } from "../app/authorization/authorization.js";
import db from "../app/models/index.js";
import app from "../server.js";
import { syncTestDatabase, resetTestDatabase, registerUser } from "./helpers.js";

const buildProtectedTestApp = () => {
  const testApp = express();
  testApp.get("/protected", authenticate, (req, res) => {
    res.status(200).json({ user: req.user });
  });
  return testApp;
};

describe("Feature 1 — authenticate middleware", () => {
  const protectedApp = buildProtectedTestApp();

  beforeAll(async () => {
    await syncTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-1.3 — Stay signed in across page loads", () => {
    it("API request includes session token", async () => {
      const user = await registerUser({ username: "tokentester" });

      const res = await request(protectedApp)
        .get("/protected")
        .set("Authorization", `Bearer ${user.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({
        id: user.userId,
        role: "worker",
      });
    });

    it("Protected API request succeeds with a valid session", async () => {
      const userA = await registerUser({ username: "usera" });
      const userB = await registerUser({ username: "userb" });

      const res = await request(protectedApp)
        .get("/protected")
        .set("Authorization", `Bearer ${userA.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user.id).toBe(userA.userId);
      expect(res.body.user.id).not.toBe(userB.userId);
    });

    it("Expired or invalid session token", async () => {
      const user = await registerUser({ username: "expireduser" });

      const invalidRes = await request(protectedApp)
        .get("/protected")
        .set("Authorization", "Bearer not-a-valid-jwt");
      expect(invalidRes.status).toBe(401);
      expect(invalidRes.body.message).toMatch(/Unauthorized/i);

      await db.session.update(
        { expirationDate: new Date(Date.now() - 60000) },
        { where: { userId: user.userId } }
      );

      const expiredSessionRes = await request(protectedApp)
        .get("/protected")
        .set("Authorization", `Bearer ${user.token}`);
      expect(expiredSessionRes.status).toBe(401);
      expect(expiredSessionRes.body.message).toMatch(/Unauthorized/i);

      const expiredJwt = jwt.sign(
        { id: user.userId, email: user.email },
        authConfig.secret,
        { expiresIn: -10 }
      );
      const expiredJwtRes = await request(protectedApp)
        .get("/protected")
        .set("Authorization", `Bearer ${expiredJwt}`);
      expect(expiredJwtRes.status).toBe(401);
      expect(expiredJwtRes.body.message).toMatch(/Unauthorized/i);
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      const protectedRes = await request(protectedApp).get("/protected");
      expect(protectedRes.status).toBe(401);
      expect(protectedRes.body.message).toMatch(/Unauthorized/i);

      const logoutRes = await request(app).post("/todo/logout");
      expect(logoutRes.status).toBe(401);
      expect(logoutRes.body.message).toMatch(/Unauthorized/i);
    });
  });
});
