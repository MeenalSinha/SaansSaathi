import { z } from "zod";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/config/auth";
import { t } from "@/lib/i18n";

const email = () =>
  z
    .string()
    .trim()
    .min(1, t("validation.required"))
    .pipe(z.email(t("validation.email")));

export const passwordRules = () =>
  z
    .string()
    .min(1, t("validation.required"))
    .min(PASSWORD_MIN_LENGTH, t("validation.passwordMin", { min: PASSWORD_MIN_LENGTH }))
    .max(PASSWORD_MAX_LENGTH, t("validation.passwordMax", { max: PASSWORD_MAX_LENGTH }))
    .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), t("validation.passwordMix"));

export const loginSchema = () =>
  z.object({ email: email(), password: z.string().min(1, t("validation.required")) });

export const signupSchema = () =>
  z
    .object({
      email: email(),
      password: passwordRules(),
      confirmPassword: z.string().min(1, t("validation.required")),
    })
    .refine((v) => v.password === v.confirmPassword, {
      path: ["confirmPassword"],
      message: t("validation.passwordMatch"),
    });

export const forgotSchema = () => z.object({ email: email() });

export const resetSchema = () =>
  z
    .object({
      password: passwordRules(),
      confirmPassword: z.string().min(1, t("validation.required")),
    })
    .refine((v) => v.password === v.confirmPassword, {
      path: ["confirmPassword"],
      message: t("validation.passwordMatch"),
    });

export type LoginValues = z.infer<ReturnType<typeof loginSchema>>;
export type SignupValues = z.infer<ReturnType<typeof signupSchema>>;
export type ForgotValues = z.infer<ReturnType<typeof forgotSchema>>;
export type ResetValues = z.infer<ReturnType<typeof resetSchema>>;
