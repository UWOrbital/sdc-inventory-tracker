import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import App from "@/App";
import { AuthProvider } from "@/auth/AuthProvider";
import { userKeys } from "@/hooks/useUsers";

const apiUrl = "http://localhost:3000";
const profile = {
  id: "123e4567-e89b-42d3-a456-426614174000",
  email: "test@example.com",
  name: "Test User",
  role: "member",
  createdAt: "2026-01-01T00:00:00Z",
};

const unauthorized = () => Response.json({ error: "Unauthorized" }, { status: 401 });

function setup(session = unauthorized()) {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(session);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("VITE_API_URL", apiUrl);
  render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryClientProvider>,
  );
  return { fetchMock, client, user: userEvent.setup() };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("logs in, shows the user's details, and clears them on logout", async () => {
  const { fetchMock, client, user } = setup();
  fetchMock
    .mockResolvedValueOnce(Response.json(profile))
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(unauthorized());

  await screen.findByRole("heading", { name: "Log in" });
  await user.type(screen.getByLabelText("Email"), "TEST@example.com");
  await user.type(screen.getByLabelText("Password"), "test-password");
  await user.click(screen.getByRole("button", { name: "Log in" }));

  await screen.findByRole("heading", { name: "Your account" });
  expect(screen.getByText("Test User")).toBeTruthy();
  expect(screen.getByText(profile.email)).toBeTruthy();
  expect(screen.getByText(profile.role)).toBeTruthy();
  expect(fetchMock).toHaveBeenNthCalledWith(
    2,
    `${apiUrl}/auth/login`,
    expect.objectContaining({
      method: "POST",
      credentials: "include",
      body: JSON.stringify({ email: profile.email, password: "test-password" }),
    }),
  );

  client.setQueryData(userKeys.list, { users: [profile] });
  await user.click(screen.getByRole("button", { name: "Log out" }));

  await screen.findByRole("heading", { name: "Log in" });
  expect(screen.queryByText(profile.email)).toBeNull();
  expect(client.getQueryData(userKeys.current)).toBeUndefined();
  expect(client.getQueryData(userKeys.list)).toBeUndefined();
  expect(fetchMock).toHaveBeenNthCalledWith(
    3,
    `${apiUrl}/auth/logout`,
    expect.objectContaining({ method: "POST", credentials: "include" }),
  );
});

it("validates registration and allows registration without a name", async () => {
  const { fetchMock, user } = setup();
  fetchMock.mockResolvedValueOnce(Response.json({ ...profile, name: null }, { status: 201 }));

  await user.click(await screen.findByRole("button", { name: "Create an account" }));
  await user.type(screen.getByLabelText("Email"), profile.email);
  await user.type(screen.getByLabelText("Password"), "short");
  await user.click(screen.getByRole("button", { name: "Create an account" }));

  expect(screen.getByRole("alert").textContent).toMatch(/password between 8 and 128/);
  expect(fetchMock).toHaveBeenCalledTimes(1);

  await user.type(screen.getByLabelText("Password"), "-password");
  await user.click(screen.getByRole("button", { name: "Create an account" }));

  await screen.findByRole("heading", { name: "Your account" });
  expect(screen.getByText(profile.email)).toBeTruthy();
  expect(fetchMock).toHaveBeenNthCalledWith(
    2,
    `${apiUrl}/auth/register`,
    expect.objectContaining({
      method: "POST",
      credentials: "include",
      body: JSON.stringify({ email: profile.email, password: "short-password" }),
    }),
  );
});

it("shows login errors and keeps the form available to retry", async () => {
  const { fetchMock, user } = setup();
  fetchMock.mockResolvedValueOnce(
    Response.json({ error: "Invalid email or password" }, { status: 401 }),
  );

  await screen.findByRole("heading", { name: "Log in" });
  await user.type(screen.getByLabelText("Email"), profile.email);
  await user.type(screen.getByLabelText("Password"), "wrong-password");
  await user.click(screen.getByRole("button", { name: "Log in" }));

  expect((await screen.findByRole("alert")).textContent).toBe("Invalid email or password");
  expect(screen.getByRole("heading", { name: "Log in" })).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Your account" })).toBeNull();
});

it("shows the registration error when the email is already taken", async () => {
  const { fetchMock, user } = setup();
  fetchMock.mockResolvedValueOnce(
    Response.json({ error: "Email is already registered" }, { status: 409 }),
  );

  await user.click(await screen.findByRole("button", { name: "Create an account" }));
  await user.type(screen.getByLabelText("Email"), profile.email);
  await user.type(screen.getByLabelText("Password"), "test-password");
  await user.click(screen.getByRole("button", { name: "Create an account" }));

  expect((await screen.findByRole("alert")).textContent).toBe("Email is already registered");
  expect(screen.getByRole("heading", { name: "Create an account" })).toBeTruthy();
});

it("keeps the session visible when logout fails", async () => {
  const { fetchMock, user } = setup(Response.json(profile));
  fetchMock.mockRejectedValueOnce(new Error("Offline"));

  await screen.findByRole("heading", { name: "Your account" });
  await user.click(screen.getByRole("button", { name: "Log out" }));

  expect((await screen.findByRole("alert")).textContent).toBe("Unable to log out. Try again.");
  expect(screen.getByText(profile.email)).toBeTruthy();
});
