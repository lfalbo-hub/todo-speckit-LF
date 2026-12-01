<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import userServices from "../services/userServices.js";
import Utils from "../config/utils.js";
import { emailRules } from "../config/validation.js";

const route = useRoute();
const router = useRouter();

const user = ref(Utils.getStore("user"));
const menuOpen = ref(false);
const loggingOut = ref(false);

const editDialog = ref(false);
const editFormRef = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");
const saving = ref(false);
const editError = ref("");

const fNameRules = [(v) => !!v?.trim() || "First name is required."];
const lNameRules = [(v) => !!v?.trim() || "Last name is required."];
const usernameRules = [(v) => !!v?.trim() || "Username is required."];
const passwordRules = [
  (v) => !v || v.length >= 8 || "Password must be at least 8 characters.",
];
const confirmPasswordRules = [
  (v) =>
    (!password.value && !v) ||
    v === password.value ||
    "Passwords do not match.",
];

const syncUser = () => {
  user.value = Utils.getStore("user");
};

onMounted(() => {
  window.addEventListener("user-logged-in", syncUser);
  window.addEventListener("user-logged-out", syncUser);
});

onUnmounted(() => {
  window.removeEventListener("user-logged-in", syncUser);
  window.removeEventListener("user-logged-out", syncUser);
});

watch(() => route.fullPath, syncUser);

const showMenuBar = computed(
  () =>
    Boolean(user.value?.token) &&
    route.name !== "login" &&
    route.name !== "register"
);

const fullName = computed(() => {
  if (!user.value) {
    return "";
  }
  const combined = [user.value.fName, user.value.lName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return combined || user.value.username || "";
});

const openEditDialog = async () => {
  menuOpen.value = false;
  editError.value = "";
  fName.value = user.value?.fName || "";
  lName.value = user.value?.lName || "";
  email.value = user.value?.email || "";
  username.value = user.value?.username || "";
  password.value = "";
  confirmPassword.value = "";
  editDialog.value = true;

  if (user.value?.userId) {
    try {
      const res = await userServices.getUser(user.value.userId);
      if (res?.data) {
        fName.value = res.data.fName ?? fName.value;
        lName.value = res.data.lName ?? lName.value;
        email.value = res.data.email ?? email.value;
        username.value = res.data.username ?? username.value;
      }
    } catch {
      // Keep pre-filled session values if profile refresh fails.
    }
  }
};

const closeEditDialog = () => {
  editDialog.value = false;
  editError.value = "";
};

const handleSaveProfile = async () => {
  if (!user.value?.userId) {
    return;
  }
  editError.value = "";
  const validation = await editFormRef.value?.validate();
  if (validation && !validation.valid) {
    return;
  }

  const payload = {
    fName: fName.value.trim(),
    lName: lName.value.trim(),
    email: email.value.trim(),
    username: username.value.trim(),
  };
  if (password.value) {
    payload.password = password.value;
  }

  saving.value = true;
  try {
    const res = await userServices.updateUser(user.value.userId, payload);
    const updatedUser = {
      ...user.value,
      userId: res.data.id ?? user.value.userId,
      fName: res.data.fName,
      lName: res.data.lName,
      email: res.data.email,
      username: res.data.username,
      role: res.data.role ?? user.value.role,
    };
    Utils.setStore("user", updatedUser);
    syncUser();
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    closeEditDialog();
  } catch (err) {
    editError.value =
      err.response?.data?.message || "Unable to update profile.";
  } finally {
    saving.value = false;
  }
};

const handleLogout = async () => {
  menuOpen.value = false;
  loggingOut.value = true;
  try {
    await authServices.logoutUser();
  } catch {
    // Clear local session even if server session already expired.
  } finally {
    Utils.removeItem("user");
    syncUser();
    window.dispatchEvent(new CustomEvent("user-logged-out"));
    loggingOut.value = false;
    await router.push({ name: "login" });
  }
};
</script>

<template>
  <v-app-bar v-if="showMenuBar" color="surface" elevation="1">
    <v-app-bar-title class="font-weight-bold text-primary">
      Todo
    </v-app-bar-title>

    <v-spacer />

    <v-menu v-model="menuOpen" :close-on-content-click="false">
      <template #activator="{ props }">
        <v-btn
          icon="mdi-account-circle"
          aria-label="Profile menu"
          v-bind="props"
        />
      </template>

      <v-card min-width="260">
        <v-list>
          <v-list-item>
            <v-list-item-title class="font-weight-bold">
              {{ fullName }}
            </v-list-item-title>
            <v-list-item-subtitle>{{ user?.username }}</v-list-item-subtitle>
            <v-list-item-subtitle>{{ user?.email }}</v-list-item-subtitle>
          </v-list-item>
        </v-list>

        <v-divider />

        <v-card-actions class="flex-column align-stretch pa-3 ga-2">
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            block
            @click="openEditDialog"
          >
            Edit Profile
          </v-btn>
          <v-btn
            color="secondary"
            variant="text"
            block
            :loading="loggingOut"
            @click="handleLogout"
          >
            Log out
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-menu>

    <v-dialog v-model="editDialog" max-width="520">
      <v-card>
        <v-card-item>
          <v-card-title>Edit Profile</v-card-title>
        </v-card-item>

        <v-form ref="editFormRef" @submit.prevent="handleSaveProfile">
          <v-card-text>
            <v-alert
              v-if="editError"
              type="error"
              density="compact"
              class="mb-4"
            >
              {{ editError }}
            </v-alert>

            <v-row>
              <v-col cols="12" sm="6">
                <v-text-field
                  v-model="fName"
                  label="First name"
                  name="fName"
                  :rules="fNameRules"
                />
              </v-col>
              <v-col cols="12" sm="6">
                <v-text-field
                  v-model="lName"
                  label="Last name"
                  name="lName"
                  :rules="lNameRules"
                />
              </v-col>
            </v-row>

            <v-text-field
              v-model="email"
              label="Email"
              name="email"
              type="email"
              :rules="emailRules"
              class="mb-2"
            />

            <v-text-field
              v-model="username"
              label="Username"
              name="username"
              :rules="usernameRules"
              class="mb-2"
            />

            <v-text-field
              v-model="password"
              label="New password (optional)"
              name="password"
              type="password"
              :rules="passwordRules"
              class="mb-2"
            />

            <v-text-field
              v-model="confirmPassword"
              label="Confirm new password"
              name="confirmPassword"
              type="password"
              :rules="confirmPasswordRules"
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
              :loading="saving"
            >
              Save
            </v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>
  </v-app-bar>
</template>
