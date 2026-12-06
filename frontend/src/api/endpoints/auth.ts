import {
  loginSchema,
  registerSchema,
  userSchema,
  type LoginRequest,
  type RegisterRequest,
} from "@tracker/shared";
import { request } from "@/api/client";

export async function login(body: LoginRequest) {
  return userSchema.parse(
    await request<unknown>("/auth/login", { method: "POST", body: loginSchema.parse(body) }),
  );
}

export async function register(body: RegisterRequest) {
  return userSchema.parse(
    await request<unknown>("/auth/register", { method: "POST", body: registerSchema.parse(body) }),
  );
}

export function logout() {
  return request<void>("/auth/logout", { method: "POST" });
}
