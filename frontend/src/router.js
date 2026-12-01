import { createRouter, createWebHistory } from "vue-router";
import Dashboard from "./views/Dashboard.vue";
import Login from "./views/Login.vue";
import Register from "./views/Register.vue";
import Utils from "./config/utils.js";

export function createAppRouter(
  history = createWebHistory(import.meta.env.BASE_URL)
) {
  const router = createRouter({
    history,
    routes: [
      {
        path: "/",
        name: "home",
        component: Dashboard,
        meta: { requiresAuth: true },
      },
      {
        path: "/login",
        name: "login",
        component: Login,
        meta: { guestOnly: true },
      },
      {
        path: "/register",
        name: "register",
        component: Register,
        meta: { guestOnly: true },
      },
      {
        path: "/:pathMatch(.*)*",
        redirect: { name: "home" },
      },
    ],
  });

  router.beforeEach((to) => {
    const user = Utils.getStore("user");
    const isAuthenticated = Boolean(user?.token);

    if (to.meta.requiresAuth && !isAuthenticated) {
      return { name: "login" };
    }

    if (to.meta.guestOnly && isAuthenticated) {
      return { name: "home" };
    }

    return true;
  });

  return router;
}

const router = createAppRouter();

export default router;
