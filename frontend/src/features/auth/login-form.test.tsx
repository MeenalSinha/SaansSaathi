import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "./login-form";

const replace = vi.fn();
const refresh = vi.fn();
let search = "";
const signIn = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh }),
  useSearchParams: () => new URLSearchParams(search),
}));
vi.mock("@/lib/supabase/client", () => ({
  getBrowserSupabase: () => ({ auth: { signInWithPassword: signIn } }),
}));

beforeEach(() => {
  replace.mockReset();
  refresh.mockReset();
  signIn.mockReset();
  search = "";
});

async function fill(email = "a@b.co", password = "pw") {
  await userEvent.type(screen.getByLabelText(/E-mail address/), email);
  await userEvent.type(screen.getByLabelText(/^Password/), password);
  await userEvent.click(screen.getByRole("button", { name: "Log in" }));
}

describe("LoginForm", () => {
  it("shows validation errors without calling Supabase", async () => {
    render(<LoginForm />);
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect((await screen.findAllByRole("alert")).length).toBeGreaterThanOrEqual(2);
    expect(signIn).not.toHaveBeenCalled();
  });
  it("signs in and redirects to the overview", async () => {
    signIn.mockResolvedValue({ error: null });
    render(<LoginForm />);
    await fill();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/overview"));
    expect(signIn).toHaveBeenCalledWith({ email: "a@b.co", password: "pw" });
  });
  it("honours a safe next path and ignores an external one", async () => {
    signIn.mockResolvedValue({ error: null });
    search = "next=/household";
    const { unmount } = render(<LoginForm />);
    await fill();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/household"));
    unmount();
    replace.mockReset();
    search = "next=//evil.example";
    render(<LoginForm />);
    await fill();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/overview"));
  });
  it("maps invalid credentials to safe copy and does not navigate", async () => {
    signIn.mockResolvedValue({
      error: {
        code: "invalid_credentials",
        message: "Invalid login credentials: internal",
        status: 400,
      },
    });
    render(<LoginForm />);
    await fill();
    expect(
      await screen.findByText("The e-mail address or password is not correct."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/internal/)).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
  it("reports network failure", async () => {
    signIn.mockRejectedValue(new Error("offline"));
    render(<LoginForm />);
    await fill();
    expect(
      await screen.findByText(/could not reach the authentication service/),
    ).toBeInTheDocument();
  });
  it("shows the expired-session notice", () => {
    search = "reason=session_ended";
    render(<LoginForm />);
    expect(screen.getByText("You have been signed out. Please log in again.")).toBeInTheDocument();
  });
});
