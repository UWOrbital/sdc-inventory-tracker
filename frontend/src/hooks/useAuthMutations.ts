import { useMutation, useQueryClient } from "@tanstack/react-query";
import { login, logout, register } from "@/api/endpoints/auth";
import { userKeys } from "@/hooks/useUsers";

export function useSignIn(mode: "login" | "register") {
  const client = useQueryClient();
  return useMutation({
    mutationFn: mode === "login" ? login : register,
    gcTime: 0,
    onSuccess: async (user) => {
      await client.cancelQueries({ queryKey: userKeys.current });
      client.setQueryData(userKeys.current, user);
    },
  });
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: async () => {
      await client.cancelQueries({ queryKey: userKeys.all });
      client.removeQueries({ queryKey: userKeys.list });
      await client.resetQueries({ queryKey: userKeys.current });
    },
  });
}
