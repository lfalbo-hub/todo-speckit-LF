/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { describe, it, expect, beforeEach } from "vitest";
import { createMemoryHistory } from "vue-router";
import { createAppRouter } from "../src/router.js";

describe("Feature 1 — Router auth guards", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("US-1.3 — Stay signed in across page loads", () => {
    it("Signed-in user visits login page", async () => {
      localStorage.setItem(
        "user",
        JSON.stringify({
          userId: 1,
          username: "jdoe",
          token: "valid-token",
        })
      );

      const router = createAppRouter(createMemoryHistory());
      await router.push("/login");
      await router.isReady();

      expect(router.currentRoute.value.name).toBe("home");
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      localStorage.removeItem("user");

      const router = createAppRouter(createMemoryHistory());
      await router.push("/");
      await router.isReady();

      expect(router.currentRoute.value.name).toBe("login");
    });
  });
});
