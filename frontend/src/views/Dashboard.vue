<script setup>
import { onMounted, ref } from "vue";
import listServices from "../services/listServices.js";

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

const listNameRules = [(v) => !!v?.trim() || "List name is required."];

const sortLists = (items) =>
  [...items].sort((a, b) => a.name.localeCompare(b.name));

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
  </v-container>
</template>
