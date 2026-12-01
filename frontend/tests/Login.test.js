/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Login from "../src/views/Login.vue";
import authServices from "../src/services/authServices.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    registerUser: vi.fn(),
    loginUser: vi.fn(),
    logoutUser: vi.fn(),
  },
}));

describe("Feature 1 — Login view", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with valid credentials", async () => {
      authServices.loginUser.mockResolvedValue({
        data: {
          userId: 1,
          username: "jdoe",
          email: "jdoe@example.com",
          fName: "Jane",
          lName: "Doe",
          role: "worker",
          token: "jwt-token",
        },
      });

      const router = await createTestRouter("/login");
      const { wrapper } = await mountWithPlugins(Login, { router });

      await wrapper.find('input[name="username"]').setValue("jdoe");
      await wrapper.find('input[name="password"]').setValue("password123");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(authServices.loginUser).toHaveBeenCalledWith({
        username: "jdoe",
        password: "password123",
      });
      expect(JSON.parse(localStorage.getItem("user"))).toMatchObject({
        userId: 1,
        username: "jdoe",
        token: "jwt-token",
      });
      expect(router.currentRoute.value.name).toBe("home");
    });

    it("User signs in with invalid password", async () => {
      let rejectLogin;
      authServices.loginUser.mockImplementation(
        () =>
          new Promise((_, reject) => {
            rejectLogin = reject;
          })
      );

      const router = await createTestRouter("/login");
      const { wrapper } = await mountWithPlugins(Login, { router });

      await wrapper.find('input[name="username"]').setValue("jdoe");
      await wrapper.find('input[name="password"]').setValue("wrongpassword");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(wrapper.find('button[type="submit"]').classes()).toContain(
        "v-btn--loading"
      );

      rejectLogin({
        response: {
          status: 401,
          data: { message: "Invalid username or password." },
        },
      });
      await flushPromises();

      const alert = wrapper.find(".v-alert");
      expect(alert.exists()).toBe(true);
      expect(alert.text()).toContain("Invalid username or password.");
      expect(router.currentRoute.value.name).toBe("login");
      expect(wrapper.find('button[type="submit"]').classes()).not.toContain(
        "v-btn--loading"
      );
    });

    it("User signs in with missing username", async () => {
      const router = await createTestRouter("/login");
      const { wrapper } = await mountWithPlugins(Login, { router });

      await wrapper.find('input[name="username"]').setValue("");
      await wrapper.find('input[name="password"]').setValue("password123");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(authServices.loginUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Username is required.");
    });

    it("User signs in with missing password", async () => {
      const router = await createTestRouter("/login");
      const { wrapper } = await mountWithPlugins(Login, { router });

      await wrapper.find('input[name="username"]').setValue("jdoe");
      await wrapper.find('input[name="password"]').setValue("");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(authServices.loginUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Password is required.");
    });
  });
});
