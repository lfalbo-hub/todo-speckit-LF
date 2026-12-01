<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();

const formRef = ref(null);
const username = ref("");
const password = ref("");
const loading = ref(false);
const errorMessage = ref("");

const usernameRules = [(v) => !!v?.trim() || "Username is required."];
const passwordRules = [(v) => !!v?.trim() || "Password is required."];

const handleLogin = async () => {
  errorMessage.value = "";
  const validation = await formRef.value?.validate();
  if (validation && !validation.valid) {
    return;
  }

  loading.value = true;
  try {
    const res = await authServices.loginUser({
      username: username.value.trim(),
      password: password.value,
    });
    Utils.setStore("user", res.data);
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    await router.push({ name: "home" });
  } catch (err) {
    errorMessage.value =
      err.response?.data?.message || "Invalid username or password.";
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <v-container class="fill-height py-10">
    <v-row justify="center" align="center">
      <v-col cols="12" sm="8" md="5">
        <v-card elevation="4" class="pa-4">
          <v-card-item>
            <v-card-title class="text-h5">Sign in</v-card-title>
          </v-card-item>

          <v-card-text>
            <v-alert
              v-if="errorMessage"
              type="error"
              density="compact"
              class="mb-4"
            >
              {{ errorMessage }}
            </v-alert>

            <v-form ref="formRef" @submit.prevent="handleLogin">
              <v-text-field
                v-model="username"
                label="Username"
                name="username"
                :rules="usernameRules"
                autocomplete="username"
                class="mb-2"
              />

              <v-text-field
                v-model="password"
                label="Password"
                name="password"
                type="password"
                :rules="passwordRules"
                autocomplete="current-password"
                class="mb-4"
              />

              <v-btn
                color="primary"
                variant="elevated"
                class="oc-cta"
                block
                type="submit"
                :loading="loading"
              >
                Sign in
              </v-btn>
            </v-form>
          </v-card-text>

          <v-card-actions class="justify-center">
            <router-link :to="{ name: 'register' }" class="text-body-2">
              Need an account? Create one
            </router-link>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>
