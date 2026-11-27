# Frontend architecture

- **Next.js 15 App Router**, React 19, TypeScript `strict` plus `noUncheckedIndexedAccess`.
- **Route groups**: `(public)` landing and status, `(auth)` login/signup/recovery, `(app)` protected shell.
- **Protection**: `middleware.ts` refreshes the session and redirects (`getUser()` validates with Supabase Auth, not just cookie contents). The `(app)` layout re-checks server-side. Missing configuration fails closed.
- **Data**: server components call the API with the session token; client components use `useApi()`. Types come from the OpenAPI document (`npm run gen:api`). Enums and limits come from `GET /meta/options`.
- **Design system**: `src/design/tokens.css` is the only place colours, radii, shadows, layout sizes, focus and motion are defined; `tailwind.config.ts` only maps names to those variables. Components in `src/components/ui` use Radix primitives where behaviour is non-trivial (dialog, checkbox, radio, switch, slider).
- **Accessibility**: skip link, landmarks, visible focus ring, `aria-invalid`/`aria-describedby` wiring, `role="alert"` errors, accessible dialogs, ARIA combobox for location search, 44 px touch targets, reduced-motion support, status never conveyed by colour alone.
- **Localisation**: all copy in `messages/en/common.json` via `t()`. Hindi is an empty catalog; missing keys fall back to English, never to machine translation. A test verifies every literal key used in source exists.
- **Errors**: `error.tsx`, `global-error.tsx`, `not-found.tsx`; API failures map to `ApiError` kinds (`config_missing`, `network`, `timeout`, `cancelled`, `http`, `invalid_response`) and safe copy.
- **No web storage**: lint forbids `localStorage`/`sessionStorage`.
