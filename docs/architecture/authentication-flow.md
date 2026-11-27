# Authentication flow

1. **Signup**: browser calls `supabase.auth.signUp` with an `emailRedirectTo` of `/auth/callback?next=/onboarding`. If a session is returned (confirmation disabled) the user goes to onboarding; otherwise a neutral "check your e-mail" message is shown, identical whether or not the address already exists.
2. **Confirmation / recovery link** -> `/auth/callback` exchanges the PKCE `code` (or verifies `token_hash`) for a session cookie, then redirects to a validated same-origin path (`safeNextPath`).
3. **Login**: `signInWithPassword`; Supabase errors are mapped to fixed copy. Redirect honours a safe `next`.
4. **Session**: cookies managed by `@supabase/ssr`; `middleware.ts` refreshes on every navigation. `SIGNED_OUT` events inside the shell send the user to `/login?reason=session_ended`.
5. **API calls**: the access token is sent as a Bearer token. FastAPI verifies: algorithm in the allow-list, `kid` present in JWKS, signature, `iss`, `aud`, `exp`, `sub` is a UUID, `role == authenticated`. Failures return 401; JWKS outages return 503 (not 401).
6. **Identity**: always `sub` from the verified token. Request bodies containing identity fields are rejected (`extra=forbid`).
7. **Password reset**: request sends a neutral confirmation; the reset page requires a recovery session and otherwise offers a new link.
8. **Logout**: `signOut()` clears cookies, then redirect to `/login`.

**Supabase dashboard configuration required**: Site URL, redirect allow-list (`<origin>/auth/callback`), e-mail confirmation setting, password policy at least as strict as `PASSWORD_MIN_LENGTH` in `frontend/src/config/auth.ts`, and asymmetric JWT signing keys (JWKS).
