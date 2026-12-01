<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const loading = ref(false);
const user = computed(() => Utils.getStore("user"));

const handleSignOut = async () => {
  loading.value = true;
  try {
    await authServices.logoutUser();
  } catch {
    // Clear local session even if server session is already invalid/expired.
  } finally {
    Utils.removeItem("user");
    window.dispatchEvent(new CustomEvent("user-logged-out"));
    loading.value = false;
    await router.push({ name: "login" });
  }
};
</script>

<template>
  <v-container class="py-10">
    <v-card elevation="4" class="pa-6">
      <v-card-item>
        <v-card-title class="text-h4">
          Welcome, {{ user?.fName || "User" }}
        </v-card-title>
        <template #append>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="loading"
            @click="handleSignOut"
          >
            Sign out
          </v-btn>
        </template>
      </v-card-item>

      <v-card-text>
        <p class="text-body-1">
          You are signed in as <strong>{{ user?.username }}</strong>.
        </p>
      </v-card-text>
    </v-card>
  </v-container>
</template>
