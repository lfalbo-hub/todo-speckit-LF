<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();

const formRef = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");
const loading = ref(false);
const errorMessage = ref("");

const fNameRules = [(v) => !!v?.trim() || "First name is required."];
const lNameRules = [(v) => !!v?.trim() || "Last name is required."];
const usernameRules = [(v) => !!v?.trim() || "Username is required."];
const passwordRules = [
  (v) => !!v?.trim() || "Password is required.",
  (v) => (v && v.length >= 8) || "Password must be at least 8 characters.",
];
const confirmPasswordRules = [
  (v) => !!v?.trim() || "Confirm password is required.",
  (v) => v === password.value || "Passwords do not match.",
];

const handleRegister = async () => {
  errorMessage.value = "";
  const validation = await formRef.value?.validate();
  if (validation && !validation.valid) {
    return;
  }

  loading.value = true;
  try {
    const res = await authServices.registerUser({
      fName: fName.value.trim(),
      lName: lName.value.trim(),
      email: email.value.trim(),
      username: username.value.trim(),
      password: password.value,
    });
    Utils.setStore("user", res.data);
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    await router.push({ name: "home" });
  } catch (err) {
    errorMessage.value =
      err.response?.data?.message || "Unable to create account.";
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <v-container class="fill-height py-10">
    <v-row justify="center" align="center">
      <v-col cols="12" sm="8" md="6">
        <v-card elevation="4" class="pa-4">
          <v-card-item>
            <v-card-title class="text-h5">Create account</v-card-title>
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

            <v-form ref="formRef" @submit.prevent="handleRegister">
              <v-row>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="fName"
                    label="First name"
                    name="fName"
                    :rules="fNameRules"
                    autocomplete="given-name"
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="lName"
                    label="Last name"
                    name="lName"
                    :rules="lNameRules"
                    autocomplete="family-name"
                  />
                </v-col>
              </v-row>

              <v-text-field
                v-model="email"
                label="Email"
                name="email"
                type="email"
                :rules="emailRules"
                autocomplete="email"
                class="mb-2"
              />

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
                autocomplete="new-password"
                class="mb-2"
              />

              <v-text-field
                v-model="confirmPassword"
                label="Confirm password"
                name="confirmPassword"
                type="password"
                :rules="confirmPasswordRules"
                autocomplete="new-password"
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
                Create account
              </v-btn>
            </v-form>
          </v-card-text>

          <v-card-actions class="justify-center">
            <router-link :to="{ name: 'login' }" class="text-body-2">
              Already have an account? Sign in
            </router-link>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>
