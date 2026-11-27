# End-to-end tests

- `public.spec.ts` needs only the frontend (and optionally the backend for the status page).
- `household-journey.spec.ts` is the full signup-to-persistence journey and needs a live Supabase
  project with the migrations applied, the backend running, and outbound access to the geocoding
  provider. It is skipped unless `E2E_AUTH=1`.

```bash
npx playwright install chromium
npm run test:e2e                      # public specs (starts a production build)
E2E_AUTH=1 E2E_BASE_URL=http://localhost:3000 npm run test:e2e   # full journey
```
