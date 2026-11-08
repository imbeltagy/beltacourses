import { ApiClient } from "@repo/frontend/utils/api-client";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!apiBaseUrl) {
  throw new Error(
    "NEXT_PUBLIC_API_BASE_URL is not set — add it to the app's .env.",
  );
}

// Same-origin route handlers
const session = {
  login: "/api/auth/login",
  moderatorLogin: "/api/auth/moderators/login",
  refresh: "/api/auth/refresh",
  logout: "/api/auth/logout",
} as const;

ApiClient.configure({
  refreshUrl: session.refresh,
  logoutUrl: session.logout,
});

export const endpoints = {
  session,
  auth: {
    login: () => `${apiBaseUrl}/auth/login`,
    moderatorLogin: () => `${apiBaseUrl}/auth/moderators/login`,
    register: () => `${apiBaseUrl}/auth/register`,
    logout: () => `${apiBaseUrl}/auth/logout`,
    refresh: () => `${apiBaseUrl}/auth/refresh`,
  },
  users: {
    list: () => `${apiBaseUrl}/users`,
    me: () => `${apiBaseUrl}/users/me`,
    byId: (userId: string) => `${apiBaseUrl}/users/${userId}`,
    group: (userId: string) => `${apiBaseUrl}/users/${userId}/group`,
  },
  groups: {
    list: () => `${apiBaseUrl}/groups`,
    permissions: () => `${apiBaseUrl}/groups/permissions`,
    byId: (groupId: string) => `${apiBaseUrl}/groups/${groupId}`,
  },
};
