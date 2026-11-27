import type { AuthError } from "@supabase/supabase-js";
import { t } from "@/lib/i18n";

/** Maps Supabase Auth errors to safe copy; raw provider messages are never displayed. */
export function describeAuthError(
  error: AuthError | { message: string; code?: string; status?: number } | null,
): string {
  if (!error) return t("auth.errors.generic");
  const code = "code" in error ? error.code : undefined;
  const status = "status" in error ? error.status : undefined;
  if (code === "invalid_credentials" || code === "user_not_found")
    return t("auth.errors.invalidCredentials");
  if (code === "email_not_confirmed") return t("auth.errors.emailNotConfirmed");
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit" || status === 429)
    return t("auth.errors.rateLimited");
  if (code === "weak_password") return t("auth.errors.weakPassword");
  if (status === 0 || /fetch|network/i.test(error.message)) return t("auth.errors.network");
  return t("auth.errors.generic");
}
