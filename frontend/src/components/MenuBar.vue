<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const route = useRoute();
const router = useRouter();

const user = ref(Utils.getStore("user"));
const signingOut = ref(false);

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

const displayName = computed(() => {
  if (!user.value) {
    return "";
  }
  const fullName = [user.value.fName, user.value.lName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return fullName || user.value.username || "";
});

const handleSignOut = async () => {
  signingOut.value = true;
  try {
    await authServices.logoutUser();
  } catch {
    // Clear local session even if server session already expired.
  } finally {
    Utils.removeItem("user");
    syncUser();
    window.dispatchEvent(new CustomEvent("user-logged-out"));
    signingOut.value = false;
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

    <span v-if="displayName" class="text-body-2 mr-4">
      {{ displayName }}
    </span>

    <v-btn
      color="primary"
      variant="text"
      class="oc-cta mr-2"
      :loading="signingOut"
      @click="handleSignOut"
    >
      Sign out
    </v-btn>
  </v-app-bar>
</template>
