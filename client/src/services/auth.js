import { apiFetch, setToken, clearToken } from "./api";

export async function getMe() {
  return apiFetch("/auth/me");
}

export async function login(username, password) {
  const data = await apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  setToken(data.token);
  return data.user;
}

export async function register(username, password) {
  const data = await apiFetch("/auth/register", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  setToken(data.token);
  return data.user;
}

export async function logout() {
  try {
    // JWT is stateless: the server call is best-effort, the real logout
    // happens by discarding the token client-side.
    await apiFetch("/auth/logout", { method: "POST" });
  } catch {
    // ignore server errors on logout
  } finally {
    clearToken();
  }
}
