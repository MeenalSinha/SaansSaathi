/** Authentication policy shared by the signup and reset forms. Supabase enforces its own minimum;
 * keep this value at least as strict as the project's configured password policy. */
export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 72;
export const PROTECTED_PREFIXES = ["/overview", "/household", "/settings", "/onboarding"] as const;
export const AUTH_PAGES = ["/login", "/signup", "/forgot-password"] as const;
export const POST_LOGIN_PATH = "/overview";
export const POST_SIGNUP_PATH = "/onboarding";
