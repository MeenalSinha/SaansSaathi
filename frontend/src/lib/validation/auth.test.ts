import { describe, expect, it } from "vitest";
import { forgotSchema, loginSchema, resetSchema, signupSchema } from "./auth";

const msgs = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
  r.error?.issues.map((i) => i.message) ?? [];

describe("auth schemas", () => {
  it("login requires a valid e-mail and a password", () => {
    expect(loginSchema().safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(loginSchema().safeParse({ email: "nope", password: "" }).success).toBe(false);
  });
  it("signup enforces password policy and confirmation", () => {
    const ok = { email: "a@b.co", password: "correct horse 9", confirmPassword: "correct horse 9" };
    expect(signupSchema().safeParse(ok).success).toBe(true);
    expect(
      msgs(
        signupSchema().safeParse({ ...ok, password: "short1", confirmPassword: "short1" }),
      ).join(),
    ).toMatch(/at least 10/);
    expect(
      msgs(
        signupSchema().safeParse({
          ...ok,
          password: "onlyletterspassword",
          confirmPassword: "onlyletterspassword",
        }),
      ).join(),
    ).toMatch(/letter and one number/);
    expect(
      msgs(signupSchema().safeParse({ ...ok, confirmPassword: "different 9999" })).join(),
    ).toMatch(/do not match/);
  });
  it("forgot and reset validate", () => {
    expect(forgotSchema().safeParse({ email: "bad" }).success).toBe(false);
    expect(
      resetSchema().safeParse({ password: "correct horse 9", confirmPassword: "correct horse 9" })
        .success,
    ).toBe(true);
  });
});
