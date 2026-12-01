/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { nextTick } from "vue";
import { flushPromises } from "@vue/test-utils";
import MenuBar from "../src/components/MenuBar.vue";
import authServices from "../src/services/authServices.js";
import userServices from "../src/services/userServices.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    registerUser: vi.fn(),
    loginUser: vi.fn(),
    logoutUser: vi.fn(),
  },
}));

vi.mock("../src/services/userServices.js", () => ({
  default: {
    getUser: vi.fn(),
    updateUser: vi.fn(),
  },
}));

const VMenuStub = {
  props: ["modelValue"],
  emits: ["update:modelValue"],
  template: `
    <div class="v-menu-stub">
      <slot name="activator" :props="{ onClick: () => $emit('update:modelValue', !modelValue) }" />
      <div v-if="modelValue" class="v-menu-content"><slot /></div>
    </div>
  `,
};

const VDialogStub = {
  props: ["modelValue"],
  template: '<div v-if="modelValue" class="v-dialog-stub"><slot /></div>',
};

const MenuBarHost = {
  components: { MenuBar },
  template: "<v-app><MenuBar /></v-app>",
};

describe("Feature 4 — MenuBar profile management", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      "user",
      JSON.stringify({
        userId: 1,
        username: "jdoe",
        email: "jane@example.com",
        fName: "Jane",
        lName: "Doe",
        role: "worker",
        token: "jwt-token",
      })
    );
    vi.clearAllMocks();
    userServices.getUser.mockResolvedValue({
      data: {
        id: 1,
        username: "jdoe",
        email: "jane@example.com",
        fName: "Jane",
        lName: "Doe",
        role: "worker",
      },
    });
  });

  const mountMenuBar = async (initialPath = "/") => {
    const router = await createTestRouter(initialPath);
    return mountWithPlugins(MenuBarHost, {
      router,
      global: {
        stubs: {
          VMenu: VMenuStub,
          VDialog: VDialogStub,
        },
      },
    });
  };

  const openProfileDropdown = async (wrapper) => {
    await wrapper.find('[aria-label="Profile menu"]').trigger("click");
    await nextTick();
  };

  const openEditProfileDialog = async (wrapper) => {
    await openProfileDropdown(wrapper);
    const editBtn = wrapper
      .findAll("button")
      .find((btn) => btn.text().trim() === "Edit Profile");
    await editBtn.trigger("click");
    await flushPromises();
  };

  describe("US-4.1 — View profile from the menu bar", () => {
    it("User opens the profile dropdown from the menu bar", async () => {
      const { wrapper } = await mountMenuBar();

      await openProfileDropdown(wrapper);

      expect(wrapper.find(".v-menu-content").exists()).toBe(true);
      expect(wrapper.text()).toContain("Jane Doe");
      expect(wrapper.text()).toContain("jdoe");
      expect(wrapper.text()).toContain("jane@example.com");
      expect(wrapper.text()).toContain("Edit Profile");
      expect(wrapper.text()).toContain("Log out");
    });
  });

  describe("US-4.2 — Edit profile", () => {
    it("User opens the edit profile dialog", async () => {
      const { wrapper } = await mountMenuBar();

      await openEditProfileDialog(wrapper);

      expect(wrapper.find('input[name="fName"]').element.value).toBe("Jane");
      expect(wrapper.find('input[name="lName"]').element.value).toBe("Doe");
      expect(wrapper.find('input[name="email"]').element.value).toBe(
        "jane@example.com"
      );
      expect(wrapper.find('input[name="username"]').element.value).toBe("jdoe");
    });

    it("User cancels the edit profile dialog", async () => {
      const { wrapper } = await mountMenuBar();

      await openEditProfileDialog(wrapper);
      await wrapper.find('input[name="fName"]').setValue("Modified");

      const cancelBtn = wrapper
        .findAll("button")
        .find((btn) => btn.text().trim() === "Cancel");
      await cancelBtn.trigger("click");
      await nextTick();

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(wrapper.find('input[name="fName"]').exists()).toBe(false);
      expect(JSON.parse(localStorage.getItem("user")).fName).toBe("Jane");
    });

    it("User saves profile changes", async () => {
      let resolveUpdate;
      userServices.updateUser.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveUpdate = resolve;
          })
      );

      const { wrapper } = await mountMenuBar();
      await openEditProfileDialog(wrapper);

      await wrapper.find('input[name="fName"]').setValue("Janet");
      await wrapper.find('input[name="lName"]').setValue("Smith");
      await wrapper
        .find('input[name="email"]')
        .setValue("janet@example.com");
      await wrapper.find('input[name="username"]').setValue("jsmith");

      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(userServices.updateUser).toHaveBeenCalledWith(1, {
        fName: "Janet",
        lName: "Smith",
        email: "janet@example.com",
        username: "jsmith",
      });
      expect(wrapper.find('button[type="submit"]').classes()).toContain(
        "v-btn--loading"
      );

      resolveUpdate({
        data: {
          id: 1,
          fName: "Janet",
          lName: "Smith",
          email: "janet@example.com",
          username: "jsmith",
          role: "worker",
        },
      });
      await flushPromises();

      expect(wrapper.find('input[name="fName"]').exists()).toBe(false);
      expect(JSON.parse(localStorage.getItem("user"))).toMatchObject({
        fName: "Janet",
        lName: "Smith",
        email: "janet@example.com",
        username: "jsmith",
        token: "jwt-token",
      });

      await openProfileDropdown(wrapper);
      expect(wrapper.text()).toContain("Janet Smith");
      expect(wrapper.text()).toContain("jsmith");
      expect(wrapper.text()).toContain("janet@example.com");
    });

    it("User saves profile with invalid email format", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditProfileDialog(wrapper);

      await wrapper.find('input[name="email"]').setValue("notanemail");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Enter a valid email address.");
    });

    it("User saves profile with mismatched passwords", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditProfileDialog(wrapper);

      await wrapper.find('input[name="password"]').setValue("newpassword123");
      await wrapper
        .find('input[name="confirmPassword"]')
        .setValue("different123");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Passwords do not match.");
    });

    it("User saves profile with a password that is too short", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditProfileDialog(wrapper);

      await wrapper.find('input[name="password"]').setValue("short");
      await wrapper.find('input[name="confirmPassword"]').setValue("short");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain(
        "Password must be at least 8 characters."
      );
    });

    it("Profile update API returns an error", async () => {
      userServices.updateUser.mockRejectedValue({
        response: {
          status: 400,
          data: { message: "Username is already taken." },
        },
      });

      const { wrapper } = await mountMenuBar();
      await openEditProfileDialog(wrapper);

      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      const alert = wrapper.find(".v-alert");
      expect(alert.exists()).toBe(true);
      expect(alert.text()).toContain("Username is already taken.");
      expect(wrapper.find('input[name="fName"]').exists()).toBe(true);
    });
  });

  describe("US-4.3 — Log out from profile", () => {
    it("User logs out from the profile dropdown", async () => {
      authServices.logoutUser.mockResolvedValue({
        data: { message: "Signed out successfully." },
      });

      const { wrapper, router } = await mountMenuBar();
      await openProfileDropdown(wrapper);

      const logoutBtn = wrapper
        .findAll("button")
        .find((btn) => btn.text().trim() === "Log out");
      await logoutBtn.trigger("click");
      await flushPromises();

      expect(authServices.logoutUser).toHaveBeenCalled();
      expect(localStorage.getItem("user")).toBeNull();
      expect(router.currentRoute.value.name).toBe("login");
    });
  });

  describe("US-4.4 — Single logout entry point", () => {
    it("Menu bar does not show Sign out", async () => {
      const { wrapper } = await mountMenuBar();

      expect(wrapper.find(".v-app-bar").text()).not.toContain("Sign out");
    });
  });
});
