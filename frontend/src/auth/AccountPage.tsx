import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { useLogout } from "@/hooks/useAuthMutations";

export function AccountPage() {
  const auth = useAuth();
  const logout = useLogout();
  if (auth.status !== "authenticated") return null;

  const { user } = auth;
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Your account</h1>
      <dl className="grid gap-2">
        {user.name && (
          <div>
            <dt className="font-medium">Name</dt>
            <dd>{user.name}</dd>
          </div>
        )}
        <div>
          <dt className="font-medium">Email</dt>
          <dd className="wrap-anywhere">{user.email}</dd>
        </div>
        <div>
          <dt className="font-medium">Role</dt>
          <dd>{user.role}</dd>
        </div>
      </dl>
      <button
        className="mt-6 rounded-md border border-current px-3 py-2 disabled:opacity-60"
        type="button"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        {logout.isPending ? "Logging out…" : "Log out"}
      </button>
      {logout.isError && (
        <p className="mt-4" role="alert">
          {logout.error instanceof ApiError
            ? logout.error.message
            : "Unable to log out. Try again."}
        </p>
      )}
    </>
  );
}
