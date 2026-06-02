import { apiFetch } from "./api";

export async function getMe() {
  return apiFetch<{ id: number; username: string }>("/auth/me");
}

export async function login(username: string, password: string) {
  return apiFetch<{ id: number; username: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export async function register(username: string, password: string) {
  return apiFetch<{ id: number; username: string }>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export async function logout() {
  return apiFetch<{ message: string }>("/auth/logout", { method: "POST" });
}
