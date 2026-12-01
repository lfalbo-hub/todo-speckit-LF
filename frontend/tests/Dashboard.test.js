/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { nextTick } from "vue";
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import listServices from "../src/services/listServices.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

vi.mock("../src/services/listServices.js", () => ({
  default: {
    getLists: vi.fn(),
    createList: vi.fn(),
    updateList: vi.fn(),
    deleteList: vi.fn(),
  },
}));

const VDialogStub = {
  props: ["modelValue"],
  template: '<div v-if="modelValue" class="v-dialog-stub"><slot /></div>',
};

describe("Feature 2 — Dashboard lists view", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      "user",
      JSON.stringify({
        userId: 1,
        username: "jdoe",
        fName: "Jane",
        lName: "Doe",
        token: "jwt-token",
      })
    );
    vi.clearAllMocks();
  });

  const mountDashboard = async () => {
    const router = await createTestRouter("/");
    return mountWithPlugins(Dashboard, {
      router,
      global: {
        stubs: {
          VDialog: VDialogStub,
        },
      },
    });
  };

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      listServices.getLists.mockResolvedValue({ data: [] });
      listServices.createList.mockResolvedValue({
        data: { id: 10, name: "Groceries", userId: 1 },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await wrapper.find("button.oc-cta").trigger("click");
      await nextTick();

      const input = wrapper.find('input[name="listName"]');
      await input.setValue("Groceries");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(listServices.createList).toHaveBeenCalledWith({
        name: "Groceries",
      });
      expect(wrapper.text()).toContain("Groceries");
      expect(wrapper.find('input[name="listName"]').exists()).toBe(false);
    });

    it("User creates a list with an empty name", async () => {
      listServices.getLists.mockResolvedValue({ data: [] });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await wrapper.find("button.oc-cta").trigger("click");
      await nextTick();

      await wrapper.find('input[name="listName"]').setValue("   ");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(listServices.createList).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("List name is required.");
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      let resolveLists;
      listServices.getLists.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveLists = resolve;
          })
      );

      const { wrapper } = await mountDashboard();
      await nextTick();
      expect(wrapper.find('[data-testid="lists-loading"]').exists()).toBe(true);

      resolveLists({
        data: [
          { id: 1, name: "Personal", userId: 1 },
          { id: 2, name: "Work", userId: 1 },
        ],
      });
      await flushPromises();
      await nextTick();

      expect(wrapper.text()).toContain("Personal");
      expect(wrapper.text()).toContain("Work");
      expect(wrapper.find('[data-testid="lists-loading"]').exists()).toBe(false);
      expect(wrapper.findAll('[aria-label="Edit list"]')).toHaveLength(2);
      expect(wrapper.findAll('[aria-label="Delete list"]')).toHaveLength(2);
    });

    it("User has no lists", async () => {
      listServices.getLists.mockResolvedValue({ data: [] });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      expect(wrapper.text()).toContain("No lists yet. Create your first list.");
    });
  });

  describe("US-2.3 — Manage list rows", () => {
    it("List rows show edit and delete actions", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      expect(wrapper.text()).toContain("Groceries");
      expect(wrapper.find('[aria-label="Edit list"]').exists()).toBe(true);
      expect(wrapper.find('[aria-label="Delete list"]').exists()).toBe(true);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      listServices.updateList.mockResolvedValue({
        data: { id: 1, name: "Shopping", userId: 1 },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await wrapper.find('[aria-label="Edit list"]').trigger("click");
      await nextTick();

      const input = wrapper.find('input[name="editListName"]');
      expect(input.element.value).toBe("Groceries");
      await input.setValue("Shopping");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(listServices.updateList).toHaveBeenCalledWith(1, {
        name: "Shopping",
      });
      expect(wrapper.text()).toContain("Shopping");
      expect(wrapper.text()).not.toContain("Groceries");
    });

    it("User deletes a list", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      listServices.deleteList.mockResolvedValue({
        data: { message: "List deleted successfully." },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await wrapper.find('[aria-label="Delete list"]').trigger("click");
      await nextTick();

      const confirmBtn = wrapper
        .findAll("button")
        .find((btn) => btn.text().trim() === "Delete");
      await confirmBtn.trigger("click");
      await flushPromises();

      expect(listServices.deleteList).toHaveBeenCalledWith(1);
      expect(wrapper.text()).not.toContain("Groceries");
      expect(wrapper.text()).toContain("No lists yet. Create your first list.");
    });
  });
});
