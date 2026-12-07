import type { Recipe, CurrentUser } from "../types";

const BASE_URL = "http://localhost:3001";

function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  return fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  })
    .then((res) => {
      if (!res.ok) {
        return res
          .json()
          .then((err) =>
            Promise.reject(new Error(err.message || "Request failed")),
          );
      }
      return res.json();
    })
    .then((body) => body.data);
}

export function getRecipes(): Promise<Recipe[]> {
  return request<Recipe[]>(`${BASE_URL}/recipes`);
}

export function getRecipe(id: string): Promise<Recipe> {
  return request<Recipe>(`${BASE_URL}/recipes/${id}`);
}

export function toggleLike(id: string): Promise<Recipe> {
  return request<Recipe>(`${BASE_URL}/recipes/${id}/likes`, { method: "PUT" });
}

export function getCurrentUser(): Promise<CurrentUser> {
  return request<CurrentUser>(`${BASE_URL}/users/me`);
}

export function loginUser(
  email: string,
  password: string,
): Promise<{ user: CurrentUser }> {
  return request(`${BASE_URL}/auth/login`, {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function registerUser(
  name: string,
  email: string,
  password: string,
): Promise<{ userId: string; name: string; email: string }> {
  return request(`${BASE_URL}/auth/register`, {
    method: "POST",
    body: JSON.stringify({ email, password, name }),
  });
}

export function logoutUser(): Promise<void> {
  return request(`${BASE_URL}/auth/logout`, { method: "POST" });
}
