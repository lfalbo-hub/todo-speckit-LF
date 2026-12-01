/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Register from "../src/views/Register.vue";
import authServices from "../src/services/authServices.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    registerUser: vi.fn(),
    loginUser: vi.fn(),
    logoutUser: vi.fn(),
  },
}));

describe("Feature 1 — Register view", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  const fillRegisterForm = async (wrapper, overrides = {}) => {
    const values = {
      fName: "Jane",
      lName: "Doe",
      email: "jdoe@example.com",
      username: "jdoe",
      password: "password123",
      confirmPassword: "password123",
      ...overrides,
    };

    await wrapper.find('input[name="fName"]').setValue(values.fName);
    await wrapper.find('input[name="lName"]').setValue(values.lName);
    await wrapper.find('input[name="email"]').setValue(values.email);
    await wrapper.find('input[name="username"]').setValue(values.username);
    await wrapper.find('input[name="password"]').setValue(values.password);
    await wrapper
      .find('input[name="confirmPassword"]')
      .setValue(values.confirmPassword);
  };

  describe("US-1.1 — Registration", () => {
    it("User registers with valid information", async () => {
      let resolveRegister;
      authServices.registerUser.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveRegister = resolve;
          })
      );

      const router = await createTestRouter("/register");
      const { wrapper } = await mountWithPlugins(Register, { router });

      await fillRegisterForm(wrapper);
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(authServices.registerUser).toHaveBeenCalledWith({
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "jdoe",
        password: "password123",
      });
      expect(wrapper.find('button[type="submit"]').classes()).toContain(
        "v-btn--loading"
      );

      resolveRegister({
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
      await flushPromises();

      expect(JSON.parse(localStorage.getItem("user"))).toMatchObject({
        userId: 1,
        username: "jdoe",
        token: "jwt-token",
      });
      expect(router.currentRoute.value.name).toBe("home");
    });

    it("User submits registration with invalid email format", async () => {
      const router = await createTestRouter("/register");
      const { wrapper } = await mountWithPlugins(Register, { router });

      await fillRegisterForm(wrapper, { email: "notanemail" });
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(authServices.registerUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Enter a valid email address.");
    });

    it("User submits registration with missing username", async () => {
      const router = await createTestRouter("/register");
      const { wrapper } = await mountWithPlugins(Register, { router });

      await fillRegisterForm(wrapper, { username: "" });
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(authServices.registerUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Username is required.");
    });

    it("User submits registration with password too short", async () => {
      const router = await createTestRouter("/register");
      const { wrapper } = await mountWithPlugins(Register, { router });

      await fillRegisterForm(wrapper, {
        password: "short",
        confirmPassword: "short",
      });
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(authServices.registerUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain(
        "Password must be at least 8 characters."
      );
    });

    it("User submits registration with mismatched passwords", async () => {
      const router = await createTestRouter("/register");
      const { wrapper } = await mountWithPlugins(Register, { router });

      await fillRegisterForm(wrapper, {
        password: "password123",
        confirmPassword: "different123",
      });
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(authServices.registerUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Passwords do not match.");
    });

    it("User registers with a duplicate username", async () => {
      authServices.registerUser.mockRejectedValue({
        response: {
          status: 400,
          data: { message: "Username is already taken." },
        },
      });

      const router = await createTestRouter("/register");
      const { wrapper } = await mountWithPlugins(Register, { router });

      await fillRegisterForm(wrapper);
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      const alert = wrapper.find(".v-alert");
      expect(alert.exists()).toBe(true);
      expect(alert.text()).toContain("Username is already taken.");
      expect(router.currentRoute.value.name).toBe("register");
    });
  });
});
