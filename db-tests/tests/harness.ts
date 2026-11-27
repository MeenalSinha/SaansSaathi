// TEST-ONLY harness. It creates the minimal parts of Supabase that the migrations depend on
// (auth.users, auth.uid(), the anon/authenticated roles) so the real migration SQL can run.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const here = dirname(fileURLToPath(import.meta.url));
export const MIGRATIONS_DIR = join(here, "..", "..", "supabase", "migrations");

export const SUPABASE_STUB = `
  create schema if not exists auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create role anon nologin;
  create role authenticated nologin;
  create or replace function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public to anon, authenticated;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`;

export function migrationFiles(): string[] {
  return readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
}

export async function freshDb(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of migrationFiles()) {
    await db.exec(readFileSync(join(MIGRATIONS_DIR, file), "utf8"));
  }
  return db;
}

export async function addUser(db: PGlite, email: string): Promise<string> {
  const r = await db.query<{ id: string }>("insert into auth.users (email) values ($1) returning id", [email]);
  return r.rows[0].id;
}

export type Role = "authenticated" | "anon";

/** Runs fn with the session role and JWT subject Supabase would set for a request. */
export async function as<T>(db: PGlite, uid: string | null, fn: () => Promise<T>, role: Role = "authenticated"): Promise<T> {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false); set role ${role};`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role; select set_config('request.jwt.claim.sub', '', false);");
  }
}

export function profile(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    display_name: "Home",
    timezone: "Asia/Kolkata",
    member_groups: { adults: 2, children: 1, older_adults: 0 },
    activity_preferences: { morning_exercise: true, other: [] },
    monthly_budget_inr: 4000,
    preferred_language: "en",
    unit_preferences: { distance: "km", temperature: "celsius" },
    commute: { mode: "car", distance_km_one_way: 12.5, trips_per_week: 10, vehicle_type: "hatchback", fuel_type: "petrol", occupancy_persons: 2 },
    location: { label: "Test Locality", locality: "Test Locality", city: "Test City", region: "Test State", country_code: "IN", latitude_rounded: 28.63, longitude_rounded: 77.37, precision_level: "locality" },
    ...overrides,
  };
}

export async function createHousehold(db: PGlite, uid: string, p = profile(), requestId = crypto.randomUUID()): Promise<string> {
  return as(db, uid, async () => {
    const r = await db.query<{ create_household_profile: string }>(
      "select public.create_household_profile($1::uuid, $2::jsonb)", [requestId, JSON.stringify(p)]);
    return r.rows[0].create_household_profile;
  });
}
