import { useState } from "react";
import { AccountPage } from "@/auth/AccountPage";
import { AuthForm } from "@/auth/AuthForm";
import { RequireAuth } from "@/auth/RequireAuth";

function SignInPages() {
  const [mode, setMode] = useState<"login" | "register">("login");

  return (
    <AuthForm
      key={mode}
      mode={mode}
      onSwitch={() => setMode(mode === "login" ? "register" : "login")}
    />
  );
}

export default function App() {
  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <RequireAuth fallback={<SignInPages />}>
        <AccountPage />
      </RequireAuth>
    </main>
  );
}
