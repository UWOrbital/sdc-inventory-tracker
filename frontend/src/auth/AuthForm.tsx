import { useState, type FormEvent } from "react";
import { loginSchema, registerSchema } from "@tracker/shared";
import { ApiError } from "@/api/client";
import { useSignIn } from "@/hooks/useAuthMutations";

const inputClass = "mt-1 block w-full rounded-md border border-current px-3 py-2";

export function AuthForm({ mode, onSwitch }: { mode: "login" | "register"; onSwitch: () => void }) {
  const signIn = useSignIn(mode);
  const [validationError, setValidationError] = useState<string>();
  const registering = mode === "register";
  const title = registering ? "Create an account" : "Log in";
  const requestError =
    signIn.error instanceof ApiError ? signIn.error.message : "Unable to submit. Try again.";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signIn.isPending) return;

    const fields = new FormData(event.currentTarget);
    const input = {
      email: String(fields.get("email") ?? ""),
      password: String(fields.get("password") ?? ""),
      name: String(fields.get("name") ?? "").trim() || undefined,
    };
    const schema = registering ? registerSchema : loginSchema;
    const result = schema.safeParse(input);

    signIn.reset();
    if (!result.success) {
      const field = result.error.issues[0].path[0];
      if (field === "email") {
        setValidationError("Enter a valid email address.");
      } else if (field === "password") {
        setValidationError(
          registering
            ? "Use a password between 8 and 128 characters."
            : "Enter your password (up to 128 characters).",
        );
      } else {
        setValidationError("Use a name of up to 100 characters.");
      }
      return;
    }

    setValidationError(undefined);
    signIn.mutate(result.data);
  }

  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">{title}</h1>
      <form noValidate onSubmit={handleSubmit}>
        <fieldset className="grid gap-4" disabled={signIn.isPending}>
          {registering && (
            <label>
              Name (optional)
              <input className={inputClass} name="name" autoComplete="name" />
            </label>
          )}
          <label>
            Email
            <input
              className={inputClass}
              name="email"
              type="email"
              autoComplete="username"
              required
            />
          </label>
          <label>
            Password
            <input
              className={inputClass}
              name="password"
              type="password"
              autoComplete={registering ? "new-password" : "current-password"}
              required
            />
          </label>
          <button
            className="rounded-md bg-blue-700 px-3 py-2 text-white disabled:opacity-60"
            type="submit"
          >
            {signIn.isPending ? "Submitting…" : title}
          </button>
        </fieldset>
        {validationError && (
          <p className="mt-3" role="alert">
            {validationError}
          </p>
        )}
        {signIn.isError && (
          <p className="mt-3" role="alert">
            {requestError}
          </p>
        )}
      </form>
      <button
        className="mt-4 underline"
        type="button"
        disabled={signIn.isPending}
        onClick={onSwitch}
      >
        {registering ? "Back to log in" : "Create an account"}
      </button>
    </>
  );
}
