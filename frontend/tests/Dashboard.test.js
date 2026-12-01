/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { nextTick } from "vue";
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import listServices from "../src/services/listServices.js";
import todoServices from "../src/services/todoServices.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

vi.mock("../src/services/listServices.js", () => ({
  default: {
    getLists: vi.fn(),
    createList: vi.fn(),
    updateList: vi.fn(),
    deleteList: vi.fn(),
  },
}));

vi.mock("../src/services/todoServices.js", () => ({
  default: {
    getTodos: vi.fn(),
    createTodo: vi.fn(),
    updateTodo: vi.fn(),
    deleteTodo: vi.fn(),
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

describe("Feature 3 — Todo list items dialogs", () => {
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

  describe("US-3.1 — Add tasks to a list", () => {
      it("User adds a todo to a list via dialog", async () => {
        listServices.getLists.mockResolvedValue({
          data: [{ id: 1, name: "Groceries", userId: 1 }],
        });
        todoServices.getTodos.mockResolvedValue({ data: [] });
        todoServices.createTodo.mockResolvedValue({
          data: {
            id: 101,
            listId: 1,
            title: "Buy milk",
            completed: false,
            userId: 1,
            createdAt: "2026-07-02T12:05:00.000Z",
          },
        });

        const { wrapper } = await mountDashboard();
        await flushPromises();

        await wrapper
          .find('[aria-label="View items for Groceries"]')
          .trigger("click");
        await flushPromises();

        const addBtn = wrapper
          .findAll("button")
          .find((btn) => btn.text().trim() === "+ Add Item");
        await addBtn.trigger("click");
        await nextTick();

        await wrapper.find('input[name="todoTitle"]').setValue("Buy milk");
        await wrapper.find("form").trigger("submit.prevent");
        await flushPromises();

        expect(todoServices.createTodo).toHaveBeenCalledWith(1, {
          title: "Buy milk",
        });
        expect(wrapper.text()).toContain("Buy milk");
      });

      it("User adds a todo with an empty title", async () => {
        listServices.getLists.mockResolvedValue({
          data: [{ id: 1, name: "Groceries", userId: 1 }],
        });
        todoServices.getTodos.mockResolvedValue({ data: [] });

        const { wrapper } = await mountDashboard();
        await flushPromises();

        await wrapper
          .find('[aria-label="View items for Groceries"]')
          .trigger("click");
        await flushPromises();

        const addBtn = wrapper
          .findAll("button")
          .find((btn) => btn.text().trim() === "+ Add Item");
        await addBtn.trigger("click");
        await nextTick();

        await wrapper.find('input[name="todoTitle"]').setValue("   ");
        await wrapper.find("form").trigger("submit.prevent");
        await flushPromises();

        expect(todoServices.createTodo).not.toHaveBeenCalled();
        expect(wrapper.text()).toContain("Todo title is required.");
      });

      it("Add item is only available inside the items dialog", async () => {
        listServices.getLists.mockResolvedValue({
          data: [{ id: 1, name: "Groceries", userId: 1 }],
        });

        const { wrapper } = await mountDashboard();
        await flushPromises();

        expect(wrapper.text()).not.toContain("+ Add Item");
        expect(wrapper.find('input[name="todoTitle"]').exists()).toBe(false);
      });
    });

    describe("US-3.2 — View tasks in a list", () => {
      it("List items dialog shows empty state", async () => {
        listServices.getLists.mockResolvedValue({
          data: [{ id: 2, name: "Personal", userId: 1 }],
        });
        todoServices.getTodos.mockResolvedValue({ data: [] });

        const { wrapper } = await mountDashboard();
        await flushPromises();

        await wrapper
          .find('[aria-label="View items for Personal"]')
          .trigger("click");
        await flushPromises();

        expect(wrapper.text()).toContain("No todos in this list yet.");
      });

      it("User opens items for different lists", async () => {
        listServices.getLists.mockResolvedValue({
          data: [
            { id: 2, name: "Personal", userId: 1 },
            { id: 3, name: "Work", userId: 1 },
          ],
        });
        todoServices.getTodos
          .mockResolvedValueOnce({
            data: [{ id: 1, listId: 2, title: "Call mom", completed: false }],
          })
          .mockResolvedValueOnce({
            data: [
              { id: 2, listId: 3, title: "Email client", completed: false },
              { id: 3, listId: 3, title: "Write report", completed: false },
            ],
          });

        const { wrapper } = await mountDashboard();
        await flushPromises();

        await wrapper
          .find('[aria-label="View items for Personal"]')
          .trigger("click");
        await flushPromises();
        expect(wrapper.text()).toContain("Call mom");

        const closeBtn = wrapper
          .findAll("button")
          .find((btn) => btn.text().trim() === "Close");
        await closeBtn.trigger("click");
        await nextTick();

        await wrapper
          .find('[aria-label="View items for Work"]')
          .trigger("click");
        await flushPromises();
        expect(wrapper.text()).toContain("Email client");
        expect(wrapper.text()).toContain("Write report");
        expect(wrapper.text()).not.toContain("Call mom");
      });
    });

    describe("US-3.3 — Complete tasks", () => {
      it("User marks a todo as complete", async () => {
        listServices.getLists.mockResolvedValue({
          data: [{ id: 1, name: "Groceries", userId: 1 }],
        });
        todoServices.getTodos.mockResolvedValue({
          data: [{ id: 10, listId: 1, title: "Buy milk", completed: false }],
        });
        todoServices.updateTodo.mockResolvedValue({
          data: { id: 10, listId: 1, title: "Buy milk", completed: true },
        });

        const { wrapper } = await mountDashboard();
        await flushPromises();

        await wrapper
          .find('[aria-label="View items for Groceries"]')
          .trigger("click");
        await flushPromises();

        const checkbox = wrapper.find('[aria-label="Toggle Buy milk"]');
        await checkbox.setValue(true);
        await flushPromises();

        expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
          completed: true,
        });
        expect(wrapper.find(".text-decoration-line-through").exists()).toBe(
          true
        );
      });

      it("User marks a completed todo as incomplete", async () => {
        listServices.getLists.mockResolvedValue({
          data: [{ id: 1, name: "Groceries", userId: 1 }],
        });
        todoServices.getTodos.mockResolvedValue({
          data: [{ id: 10, listId: 1, title: "Buy milk", completed: true }],
        });
        todoServices.updateTodo.mockResolvedValue({
          data: { id: 10, listId: 1, title: "Buy milk", completed: false },
        });

        const { wrapper } = await mountDashboard();
        await flushPromises();

        await wrapper
          .find('[aria-label="View items for Groceries"]')
          .trigger("click");
        await flushPromises();

        const checkbox = wrapper.find('[aria-label="Toggle Buy milk"]');
        await checkbox.setValue(false);
        await flushPromises();

        expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
          completed: false,
        });
        expect(wrapper.find(".text-decoration-line-through").exists()).toBe(
          false
        );
      });
    });

    describe("US-3.4 — Edit and remove tasks", () => {
      it("User edits a todo title", async () => {
        listServices.getLists.mockResolvedValue({
          data: [{ id: 1, name: "Groceries", userId: 1 }],
        });
        todoServices.getTodos.mockResolvedValue({
          data: [{ id: 10, listId: 1, title: "Buy milk", completed: false }],
        });
        todoServices.updateTodo.mockResolvedValue({
          data: { id: 10, listId: 1, title: "Buy oat milk", completed: false },
        });

        const { wrapper } = await mountDashboard();
        await flushPromises();

        await wrapper
          .find('[aria-label="View items for Groceries"]')
          .trigger("click");
        await flushPromises();

        await wrapper.find('[aria-label="Edit todo"]').trigger("click");
        await nextTick();

        const input = wrapper.find('input[name="editTodoTitle"]');
        expect(input.element.value).toBe("Buy milk");
        await input.setValue("Buy oat milk");
        await wrapper.find("form").trigger("submit.prevent");
        await flushPromises();

        expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
          title: "Buy oat milk",
        });
        expect(wrapper.text()).toContain("Buy oat milk");
        expect(wrapper.text()).not.toContain("Buy milk");
      });

      it("User deletes a todo", async () => {
        listServices.getLists.mockResolvedValue({
          data: [{ id: 1, name: "Groceries", userId: 1 }],
        });
        todoServices.getTodos.mockResolvedValue({
          data: [{ id: 10, listId: 1, title: "Buy milk", completed: false }],
        });
        todoServices.deleteTodo.mockResolvedValue({
          data: { message: "Todo deleted successfully." },
        });

        const { wrapper } = await mountDashboard();
        await flushPromises();

        await wrapper
          .find('[aria-label="View items for Groceries"]')
          .trigger("click");
        await flushPromises();

        await wrapper.find('[aria-label="Delete todo"]').trigger("click");
        await nextTick();

        const confirmBtn = wrapper
          .findAll("button")
          .find((btn) => btn.text().trim() === "Delete");
        await confirmBtn.trigger("click");
        await flushPromises();

        expect(todoServices.deleteTodo).toHaveBeenCalledWith(10);
        expect(wrapper.text()).not.toContain("Buy milk");
        expect(wrapper.text()).toContain("No todos in this list yet.");
      });
    });
});

describe("Feature 5 — Todo Due Date UI", () => {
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

  const getLocalYesterdayString = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({ data: [] });
      todoServices.createTodo.mockResolvedValue({
        data: {
          id: 105,
          listId: 1,
          title: "Buy milk",
          dueDate: "2026-07-15",
          completed: false,
          userId: 1,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await wrapper
        .find('[aria-label="View items for Groceries"]')
        .trigger("click");
      await flushPromises();

      const addBtn = wrapper
        .findAll("button")
        .find((btn) => btn.text().trim() === "+ Add Item");
      await addBtn.trigger("click");
      await nextTick();

      await wrapper.find('input[name="todoTitle"]').setValue("Buy milk");
      await wrapper.find('input[name="todoDueDate"]').setValue("2026-07-15");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, {
        title: "Buy milk",
        dueDate: "2026-07-15",
      });
      expect(wrapper.find('[data-testid="todo-due-date"]').exists()).toBe(true);
      expect(wrapper.find('[data-testid="todo-due-date"]').text()).toContain(
        "2026"
      );
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            dueDate: null,
            completed: false,
          },
        ],
      });
      todoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          dueDate: "2026-07-20",
          completed: false,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await wrapper
        .find('[aria-label="View items for Groceries"]')
        .trigger("click");
      await flushPromises();

      await wrapper.find('[aria-label="Edit todo"]').trigger("click");
      await nextTick();

      await wrapper
        .find('input[name="editTodoDueDate"]')
        .setValue("2026-07-20");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: "2026-07-20",
      });
      expect(wrapper.find('[data-testid="todo-due-date"]').exists()).toBe(true);
    });

    it("User clears a due date when editing a todo", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            dueDate: "2026-07-20",
            completed: false,
          },
        ],
      });
      todoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          dueDate: null,
          completed: false,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await wrapper
        .find('[aria-label="View items for Groceries"]')
        .trigger("click");
      await flushPromises();

      await wrapper.find('[aria-label="Edit todo"]').trigger("click");
      await nextTick();

      const dueDateInput = wrapper.find('input[name="editTodoDueDate"]');
      expect(dueDateInput.element.value).toBe("2026-07-20");
      await dueDateInput.setValue("");
      await wrapper.find("form").trigger("submit.prevent");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: null,
      });
      expect(wrapper.find('[data-testid="todo-due-date"]').exists()).toBe(
        false
      );
    });
  });

  describe("US-5.4 — Spot overdue todos", () => {
    it("Incomplete todo past due date is styled as overdue", async () => {
      const yesterday = getLocalYesterdayString();
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Overdue task",
            dueDate: yesterday,
            completed: false,
          },
        ],
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await wrapper
        .find('[aria-label="View items for Groceries"]')
        .trigger("click");
      await flushPromises();

      const dueEl = wrapper.find('[data-testid="todo-due-date"]');
      expect(dueEl.exists()).toBe(true);
      expect(dueEl.classes()).toContain("text-error");
    });

    it("Completed todo past due date is not styled as overdue", async () => {
      const yesterday = getLocalYesterdayString();
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Finished task",
            dueDate: yesterday,
            completed: true,
          },
        ],
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await wrapper
        .find('[aria-label="View items for Groceries"]')
        .trigger("click");
      await flushPromises();

      const dueEl = wrapper.find('[data-testid="todo-due-date"]');
      expect(dueEl.exists()).toBe(true);
      expect(dueEl.classes()).not.toContain("text-error");
    });
  });
});
