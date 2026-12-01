<script setup>
import { onMounted, ref } from "vue";
import listServices from "../services/listServices.js";
import todoServices from "../services/todoServices.js";
import {
  optionalDueDateRules,
  formatDueDate,
  isTodoOverdue,
  toDateInputValue,
} from "../config/validation.js";

const lists = ref([]);
const loading = ref(false);
const errorMessage = ref("");

const createDialog = ref(false);
const createFormRef = ref(null);
const newListName = ref("");

const editDialog = ref(false);
const editFormRef = ref(null);
const editingList = ref(null);
const editListName = ref("");

const deleteDialog = ref(false);
const deletingList = ref(null);

const submitting = ref(false);
const dialogError = ref("");

const itemsDialog = ref(false);
const activeList = ref(null);
const todos = ref([]);
const todosLoading = ref(false);
const todosError = ref("");

const addTodoDialog = ref(false);
const addTodoFormRef = ref(null);
const newTodoTitle = ref("");
const newTodoDueDate = ref("");

const editTodoDialog = ref(false);
const editTodoFormRef = ref(null);
const editingTodo = ref(null);
const editTodoTitle = ref("");
const editTodoDueDate = ref("");

const deleteTodoDialog = ref(false);
const deletingTodo = ref(null);

const todoSubmitting = ref(false);
const todoDialogError = ref("");

const listNameRules = [(v) => !!v?.trim() || "List name is required."];
const todoTitleRules = [(v) => !!v?.trim() || "Todo title is required."];

const sortLists = (items) =>
  [...items].sort((a, b) => a.name.localeCompare(b.name));

const sortTodos = (items) =>
  [...items].sort((a, b) => {
    const completedDiff =
      Number(Boolean(a.completed)) - Number(Boolean(b.completed));
    if (completedDiff !== 0) {
      return completedDiff;
    }
    const timeDiff =
      new Date(a.createdAt || 0).getTime() -
      new Date(b.createdAt || 0).getTime();
    if (timeDiff !== 0) {
      return timeDiff;
    }
    return (a.id || 0) - (b.id || 0);
  });

const fetchLists = async () => {
  loading.value = true;
  errorMessage.value = "";
  try {
    const res = await listServices.getLists();
    lists.value = sortLists(res.data || []);
  } catch (err) {
    errorMessage.value =
      err.response?.data?.message || "Unable to load your lists.";
  } finally {
    loading.value = false;
  }
};

onMounted(fetchLists);

const openCreateDialog = () => {
  newListName.value = "";
  dialogError.value = "";
  createDialog.value = true;
};

const closeCreateDialog = () => {
  createDialog.value = false;
  dialogError.value = "";
};

const handleCreateList = async () => {
  dialogError.value = "";
  const validation = await createFormRef.value?.validate();
  if (validation && !validation.valid) {
    return;
  }

  submitting.value = true;
  try {
    const res = await listServices.createList({
      name: newListName.value.trim(),
    });
    lists.value = sortLists([...lists.value, res.data]);
    closeCreateDialog();
  } catch (err) {
    dialogError.value =
      err.response?.data?.message || "Unable to create list.";
  } finally {
    submitting.value = false;
  }
};

const openEditDialog = (list) => {
  editingList.value = list;
  editListName.value = list.name;
  dialogError.value = "";
  editDialog.value = true;
};

const closeEditDialog = () => {
  editDialog.value = false;
  editingList.value = null;
  dialogError.value = "";
};

const handleRenameList = async () => {
  if (!editingList.value) {
    return;
  }
  dialogError.value = "";
  const validation = await editFormRef.value?.validate();
  if (validation && !validation.valid) {
    return;
  }

  submitting.value = true;
  try {
    const res = await listServices.updateList(editingList.value.id, {
      name: editListName.value.trim(),
    });
    lists.value = sortLists(
      lists.value.map((item) =>
        item.id === editingList.value.id ? res.data : item
      )
    );
    closeEditDialog();
  } catch (err) {
    dialogError.value =
      err.response?.data?.message || "Unable to rename list.";
  } finally {
    submitting.value = false;
  }
};

const openDeleteDialog = (list) => {
  deletingList.value = list;
  dialogError.value = "";
  deleteDialog.value = true;
};

const closeDeleteDialog = () => {
  deleteDialog.value = false;
  deletingList.value = null;
  dialogError.value = "";
};

const handleDeleteList = async () => {
  if (!deletingList.value) {
    return;
  }
  dialogError.value = "";
  submitting.value = true;
  try {
    await listServices.deleteList(deletingList.value.id);
    lists.value = lists.value.filter(
      (item) => item.id !== deletingList.value.id
    );
    closeDeleteDialog();
  } catch (err) {
    dialogError.value =
      err.response?.data?.message || "Unable to delete list.";
  } finally {
    submitting.value = false;
  }
};

const openItemsDialog = async (list) => {
  activeList.value = list;
  todos.value = [];
  todosError.value = "";
  itemsDialog.value = true;
  todosLoading.value = true;

  try {
    const res = await todoServices.getTodos(list.id);
    todos.value = sortTodos(res.data || []);
  } catch (err) {
    todosError.value =
      err.response?.data?.message || "Unable to load todo items.";
  } finally {
    todosLoading.value = false;
  }
};

const closeItemsDialog = () => {
  itemsDialog.value = false;
  activeList.value = null;
  todos.value = [];
  todosError.value = "";
};

const openAddTodoDialog = () => {
  newTodoTitle.value = "";
  newTodoDueDate.value = "";
  todoDialogError.value = "";
  addTodoDialog.value = true;
};

const closeAddTodoDialog = () => {
  addTodoDialog.value = false;
  todoDialogError.value = "";
};

const handleCreateTodo = async () => {
  if (!activeList.value) {
    return;
  }
  todoDialogError.value = "";
  const validation = await addTodoFormRef.value?.validate();
  if (validation && !validation.valid) {
    return;
  }

  const payload = {
    title: newTodoTitle.value.trim(),
  };
  if (newTodoDueDate.value) {
    payload.dueDate = toDateInputValue(newTodoDueDate.value);
  }

  todoSubmitting.value = true;
  try {
    const res = await todoServices.createTodo(activeList.value.id, payload);
    todos.value = sortTodos([...todos.value, res.data]);
    closeAddTodoDialog();
  } catch (err) {
    todoDialogError.value =
      err.response?.data?.message || "Unable to add todo item.";
  } finally {
    todoSubmitting.value = false;
  }
};

const toggleTodoCompleted = async (todo) => {
  todosError.value = "";
  try {
    const res = await todoServices.updateTodo(todo.id, {
      completed: !todo.completed,
    });
    todos.value = sortTodos(
      todos.value.map((item) => (item.id === todo.id ? res.data : item))
    );
  } catch (err) {
    todosError.value =
      err.response?.data?.message || "Unable to update todo item.";
  }
};

const openEditTodoDialog = (todo) => {
  editingTodo.value = todo;
  editTodoTitle.value = todo.title;
  editTodoDueDate.value = toDateInputValue(todo.dueDate);
  todoDialogError.value = "";
  editTodoDialog.value = true;
};

const closeEditTodoDialog = () => {
  editTodoDialog.value = false;
  editingTodo.value = null;
  todoDialogError.value = "";
};

const handleUpdateTodo = async () => {
  if (!editingTodo.value) {
    return;
  }
  todoDialogError.value = "";
  const validation = await editTodoFormRef.value?.validate();
  if (validation && !validation.valid) {
    return;
  }

  const payload = {
    title: editTodoTitle.value.trim(),
  };
  if (editTodoDueDate.value) {
    payload.dueDate = toDateInputValue(editTodoDueDate.value);
  } else if (editingTodo.value.dueDate) {
    payload.dueDate = null;
  }

  todoSubmitting.value = true;
  try {
    const res = await todoServices.updateTodo(editingTodo.value.id, payload);
    todos.value = sortTodos(
      todos.value.map((item) =>
        item.id === editingTodo.value.id ? res.data : item
      )
    );
    closeEditTodoDialog();
  } catch (err) {
    todoDialogError.value =
      err.response?.data?.message || "Unable to update todo item.";
  } finally {
    todoSubmitting.value = false;
  }
};

const openDeleteTodoDialog = (todo) => {
  deletingTodo.value = todo;
  todoDialogError.value = "";
  deleteTodoDialog.value = true;
};

const closeDeleteTodoDialog = () => {
  deleteTodoDialog.value = false;
  deletingTodo.value = null;
  todoDialogError.value = "";
};

const handleDeleteTodo = async () => {
  if (!deletingTodo.value) {
    return;
  }
  todoDialogError.value = "";
  todoSubmitting.value = true;
  try {
    await todoServices.deleteTodo(deletingTodo.value.id);
    todos.value = todos.value.filter(
      (item) => item.id !== deletingTodo.value.id
    );
    closeDeleteTodoDialog();
  } catch (err) {
    todoDialogError.value =
      err.response?.data?.message || "Unable to delete todo item.";
  } finally {
    todoSubmitting.value = false;
  }
};
</script>

<template>
  <v-container class="py-8">
    <v-row justify="center">
      <v-col cols="12" md="8">
        <v-card elevation="4" class="pa-4">
          <v-card-item>
            <v-card-title class="text-h5">My Lists</v-card-title>
            <template #append>
              <v-btn
                color="primary"
                variant="elevated"
                class="oc-cta"
                @click="openCreateDialog"
              >
                + New List
              </v-btn>
            </template>
          </v-card-item>

          <v-card-text>
            <v-progress-linear
              v-if="loading"
              data-testid="lists-loading"
              indeterminate
              color="primary"
              class="mb-4"
            />

            <v-alert
              v-if="errorMessage"
              type="error"
              density="compact"
              class="mb-4"
            >
              {{ errorMessage }}
            </v-alert>

            <p
              v-if="!loading && lists.length === 0"
              class="text-body-1 text-medium-emphasis py-4"
            >
              No lists yet. Create your first list.
            </p>

            <v-list v-else-if="lists.length > 0">
              <v-list-item
                v-for="list in lists"
                :key="list.id"
                :title="list.name"
                rounded="lg"
                class="mb-1"
              >
                <template #append>
                  <v-btn
                    icon="mdi-format-list-checks"
                    size="small"
                    variant="text"
                    :aria-label="`View items for ${list.name}`"
                    @click="openItemsDialog(list)"
                  />
                  <v-btn
                    icon="mdi-pencil"
                    size="small"
                    variant="text"
                    aria-label="Edit list"
                    @click="openEditDialog(list)"
                  />
                  <v-btn
                    icon="mdi-delete"
                    size="small"
                    variant="text"
                    color="error"
                    aria-label="Delete list"
                    @click="openDeleteDialog(list)"
                  />
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="createDialog" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>New List</v-card-title>
        </v-card-item>
        <v-form ref="createFormRef" @submit.prevent="handleCreateList">
          <v-card-text>
            <v-alert
              v-if="dialogError"
              type="error"
              density="compact"
              class="mb-4"
            >
              {{ dialogError }}
            </v-alert>
            <v-text-field
              v-model="newListName"
              label="List name"
              name="listName"
              :rules="listNameRules"
              autofocus
            />
          </v-card-text>
          <v-card-actions class="justify-end">
            <v-btn
              color="secondary"
              variant="text"
              @click="closeCreateDialog"
            >
              Cancel
            </v-btn>
            <v-btn
              color="primary"
              variant="elevated"
              class="oc-cta"
              type="submit"
              :loading="submitting"
            >
              Create
            </v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editDialog" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>Rename List</v-card-title>
        </v-card-item>
        <v-form ref="editFormRef" @submit.prevent="handleRenameList">
          <v-card-text>
            <v-alert
              v-if="dialogError"
              type="error"
              density="compact"
              class="mb-4"
            >
              {{ dialogError }}
            </v-alert>
            <v-text-field
              v-model="editListName"
              label="List name"
              name="editListName"
              :rules="listNameRules"
              autofocus
            />
          </v-card-text>
          <v-card-actions class="justify-end">
            <v-btn
              color="secondary"
              variant="text"
              @click="closeEditDialog"
            >
              Cancel
            </v-btn>
            <v-btn
              color="primary"
              variant="elevated"
              class="oc-cta"
              type="submit"
              :loading="submitting"
            >
              Save
            </v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteDialog" max-width="440">
      <v-card>
        <v-card-item>
          <v-card-title>Delete List</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-alert
            v-if="dialogError"
            type="error"
            density="compact"
            class="mb-4"
          >
            {{ dialogError }}
          </v-alert>
          <p class="text-body-1">
            Are you sure you want to delete "{{ deletingList?.name }}"?
          </p>
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn
            color="secondary"
            variant="text"
            @click="closeDeleteDialog"
          >
            Cancel
          </v-btn>
          <v-btn
            color="error"
            variant="elevated"
            class="oc-cta"
            :loading="submitting"
            @click="handleDeleteList"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="itemsDialog" max-width="640">
      <v-card>
        <v-card-item>
          <v-card-title>{{ activeList?.name }} — Items</v-card-title>
          <template #append>
            <v-btn
              color="primary"
              variant="elevated"
              class="oc-cta"
              @click="openAddTodoDialog"
            >
              + Add Item
            </v-btn>
          </template>
        </v-card-item>

        <v-card-text>
          <v-progress-linear
            v-if="todosLoading"
            data-testid="todos-loading"
            indeterminate
            color="primary"
            class="mb-4"
          />

          <v-alert
            v-if="todosError"
            type="error"
            density="compact"
            class="mb-4"
          >
            {{ todosError }}
          </v-alert>

          <p
            v-if="!todosLoading && todos.length === 0"
            class="text-body-1 text-medium-emphasis py-4"
          >
            No todos in this list yet.
          </p>

          <v-list v-else-if="todos.length > 0">
            <v-list-item
              v-for="todo in todos"
              :key="todo.id"
              rounded="lg"
              class="mb-1"
            >
              <template #prepend>
                <v-checkbox-btn
                  :model-value="todo.completed"
                  :aria-label="`Toggle ${todo.title}`"
                  @update:model-value="toggleTodoCompleted(todo)"
                />
              </template>

              <v-list-item-title
                :class="{
                  'text-decoration-line-through text-medium-emphasis':
                    todo.completed,
                }"
              >
                {{ todo.title }}
              </v-list-item-title>

              <v-list-item-subtitle
                v-if="todo.dueDate"
                data-testid="todo-due-date"
                :class="{ 'text-error font-weight-medium': isTodoOverdue(todo) }"
              >
                Due {{ formatDueDate(todo.dueDate) }}
              </v-list-item-subtitle>

              <template #append>
                <v-btn
                  icon="mdi-pencil"
                  size="small"
                  variant="text"
                  aria-label="Edit todo"
                  @click="openEditTodoDialog(todo)"
                />
                <v-btn
                  icon="mdi-delete"
                  size="small"
                  variant="text"
                  color="error"
                  aria-label="Delete todo"
                  @click="openDeleteTodoDialog(todo)"
                />
              </template>
            </v-list-item>
          </v-list>
        </v-card-text>

        <v-card-actions class="justify-end">
          <v-btn color="secondary" variant="text" @click="closeItemsDialog">
            Close
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="addTodoDialog" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>Add Item</v-card-title>
        </v-card-item>
        <v-form ref="addTodoFormRef" @submit.prevent="handleCreateTodo">
          <v-card-text>
            <v-alert
              v-if="todoDialogError"
              type="error"
              density="compact"
              class="mb-4"
            >
              {{ todoDialogError }}
            </v-alert>
            <v-text-field
              v-model="newTodoTitle"
              label="Todo title"
              name="todoTitle"
              :rules="todoTitleRules"
              autofocus
            />
            <v-text-field
              v-model="newTodoDueDate"
              label="Due date (optional)"
              name="todoDueDate"
              type="date"
              :rules="optionalDueDateRules"
              class="mt-2"
            />
          </v-card-text>
          <v-card-actions class="justify-end">
            <v-btn
              color="secondary"
              variant="text"
              @click="closeAddTodoDialog"
            >
              Cancel
            </v-btn>
            <v-btn
              color="primary"
              variant="elevated"
              class="oc-cta"
              type="submit"
              :loading="todoSubmitting"
            >
              Add
            </v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editTodoDialog" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>Edit Item</v-card-title>
        </v-card-item>
        <v-form ref="editTodoFormRef" @submit.prevent="handleUpdateTodo">
          <v-card-text>
            <v-alert
              v-if="todoDialogError"
              type="error"
              density="compact"
              class="mb-4"
            >
              {{ todoDialogError }}
            </v-alert>
            <v-text-field
              v-model="editTodoTitle"
              label="Todo title"
              name="editTodoTitle"
              :rules="todoTitleRules"
              autofocus
            />
            <v-text-field
              v-model="editTodoDueDate"
              label="Due date (optional)"
              name="editTodoDueDate"
              type="date"
              clearable
              :rules="optionalDueDateRules"
              class="mt-2"
            />
          </v-card-text>
          <v-card-actions class="justify-end">
            <v-btn
              color="secondary"
              variant="text"
              @click="closeEditTodoDialog"
            >
              Cancel
            </v-btn>
            <v-btn
              color="primary"
              variant="elevated"
              class="oc-cta"
              type="submit"
              :loading="todoSubmitting"
            >
              Save
            </v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteTodoDialog" max-width="440">
      <v-card>
        <v-card-item>
          <v-card-title>Delete Item</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-alert
            v-if="todoDialogError"
            type="error"
            density="compact"
            class="mb-4"
          >
            {{ todoDialogError }}
          </v-alert>
          <p class="text-body-1">
            Are you sure you want to delete "{{ deletingTodo?.title }}"?
          </p>
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn
            color="secondary"
            variant="text"
            @click="closeDeleteTodoDialog"
          >
            Cancel
          </v-btn>
          <v-btn
            color="error"
            variant="elevated"
            class="oc-cta"
            :loading="todoSubmitting"
            @click="handleDeleteTodo"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
