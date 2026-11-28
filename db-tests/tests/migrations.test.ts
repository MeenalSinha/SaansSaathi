import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { MIGRATIONS_DIR, SUPABASE_STUB, addUser, as, createHousehold, freshDb, migrationFiles, profile } from "./harness";
import { PGlite as PG } from "@electric-sql/pglite";

describe("migrations", () => {
  it("apply cleanly in order on an empty database", async () => {
    const db = await freshDb();
    const t = await db.query<{ tablename: string }>("select tablename from pg_tables where schemaname='public' order by 1");
    expect(t.rows.map((r) => r.tablename)).toEqual([
      "activity_events",
      "audit_events",
      "community_groups",
      "community_initiatives",
      "community_memberships",
      "community_reports",
      "commute_profiles",
      "consent_records",
      "conversations",
      "daily_plans",
      "emission_factor_versions",
      "environment_measurements",
      "environment_snapshots",
      "forecast_points",
      "forecast_runs",
      "household_memberships",
      "household_preferences",
      "households",
      "impact_estimates",
      "initiative_participation",
      "messages",
      "notification_events",
      "notification_preferences",
      "privacy_requests",
      "recommendation_evaluations",
      "report_moderation_events",
      "room_profiles",
      "saved_locations",
      "weekly_household_reports",
    ]);
  });

  it("fail loudly if applied out of order (RLS before tables)", async () => {
    const db = new PG();
    await db.exec(SUPABASE_STUB);
    const files = migrationFiles();
    await expect(db.exec(readFileSync(join(MIGRATIONS_DIR, files[1]), "utf8"))).rejects.toThrow();
  });

  it("enable and force RLS on every public table", async () => {
    const db = await freshDb();
    const r = await db.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      "select relname, relrowsecurity, relforcerowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'");
    expect(r.rows.length).toBe(29);
    for (const row of r.rows) {
      expect(row.relrowsecurity, row.relname).toBe(true);
      expect(row.relforcerowsecurity, row.relname).toBe(true);
    }
  });

  it("grant nothing on tables to anon", async () => {
    const db = await freshDb();
    const r = await db.query("select 1 from information_schema.role_table_grants where grantee='anon' and table_schema='public'");
    expect(r.rows.length).toBe(0);
  });

  it("readiness_probe is callable by anon", async () => {
    const db = await freshDb();
    const r = await as(db, null, () => db.query<{ readiness_probe: boolean }>("select public.readiness_probe()"), "anon");
    expect(r.rows[0].readiness_probe).toBe(true);
  });
});

describe("constraints", () => {
  let db: PGlite; let uid: string; let hid: string;
  beforeAll(async () => { db = await freshDb(); uid = await addUser(db, "a@example.test"); hid = await createHousehold(db, uid); });

  const bad = (sql: string, params: unknown[] = []) => expect(db.query(sql, params)).rejects.toThrow();

  it("rejects member_groups without an adult or with extra keys (no identities)", async () => {
    await bad("update public.household_preferences set member_groups='{\"adults\":0}' where household_id=$1", [hid]);
    await bad("update public.household_preferences set member_groups='{\"adults\":1,\"child_names\":[\"A\"]}' where household_id=$1", [hid]);
    await bad("update public.household_preferences set member_groups='[1]' where household_id=$1", [hid]);
  });
  it("rejects negative budget and malformed language", async () => {
    await bad("update public.household_preferences set monthly_budget_inr=-1 where household_id=$1", [hid]);
    await bad("update public.household_preferences set preferred_language='english' where household_id=$1", [hid]);
  });
  it("rejects invalid coordinates, unpaired coordinates and precise_opt_in", async () => {
    await bad("update public.saved_locations set latitude_rounded=95 where household_id=$1", [hid]);
    await bad("update public.saved_locations set longitude_rounded=null where household_id=$1", [hid]);
    await bad("update public.saved_locations set precision_level='precise_opt_in' where household_id=$1", [hid]);
    await bad("update public.saved_locations set country_code='in' where household_id=$1", [hid]);
  });
  it("rejects negative commute values and vehicle fields on non-vehicle modes", async () => {
    await bad("update public.commute_profiles set distance_km_one_way=-1 where household_id=$1", [hid]);
    await bad("update public.commute_profiles set occupancy_persons=0 where household_id=$1", [hid]);
    await bad("update public.commute_profiles set mode='metro_rail' where household_id=$1", [hid]);
    await bad("update public.commute_profiles set mode='teleport' where household_id=$1", [hid]);
  });
  it("enforces unique membership, one primary location and one commute profile", async () => {
    await bad("insert into public.household_memberships (household_id,user_id,role) values ($1,$2,'adult_member')", [hid, uid]);
    await bad("insert into public.saved_locations (household_id,label,city,country_code,precision_level) values ($1,'x','y','IN','locality')", [hid]);
    await bad("insert into public.commute_profiles (household_id,mode,distance_km_one_way,trips_per_week) values ($1,'walking',1,1)", [hid]);
  });
  it("enforces foreign keys and role vocabulary", async () => {
    await bad("insert into public.household_memberships (household_id,user_id,role) values (gen_random_uuid(),$1,'owner')", [uid]);
    const other = await addUser(db, "role@example.test");
    await bad("insert into public.household_memberships (household_id,user_id,role) values ($1,$2,'viewer')", [hid, other]);
  });
  it("maintains updated_at on update", async () => {
    const before = await db.query<{ updated_at: string }>("select updated_at from public.households where id=$1", [hid]);
    await new Promise((r) => setTimeout(r, 15));
    await db.query("update public.households set display_name='Renamed' where id=$1", [hid]);
    const after = await db.query<{ updated_at: string }>("select updated_at from public.households where id=$1", [hid]);
    expect(new Date(after.rows[0].updated_at).getTime()).toBeGreaterThan(new Date(before.rows[0].updated_at).getTime());
  });
});

describe("transactions and deletion", () => {
  it("rolls back every related row when household creation fails midway", async () => {
    const db = await freshDb();
    const uid = await addUser(db, "t@example.test");
    const broken = profile({ commute: { mode: "car", distance_km_one_way: -5, trips_per_week: 1 } });
    await expect(createHousehold(db, uid, broken)).rejects.toThrow();
    for (const t of ["households", "household_memberships", "household_preferences", "saved_locations", "commute_profiles"]) {
      const r = await db.query<{ n: number }>(`select count(*)::int as n from public.${t}`);
      expect(r.rows[0].n, t).toBe(0);
    }
  });

  it("is idempotent for the same client_request_id", async () => {
    const db = await freshDb();
    const uid = await addUser(db, "i@example.test");
    const rid = crypto.randomUUID();
    const a = await createHousehold(db, uid, profile(), rid);
    const b = await createHousehold(db, uid, profile(), rid);
    expect(a).toBe(b);
    expect((await db.query<{ n: number }>("select count(*)::int n from public.households")).rows[0].n).toBe(1);
  });

  it("cascades deletion to children only for the deleted household", async () => {
    const db = await freshDb();
    const u1 = await addUser(db, "d1@example.test"); const u2 = await addUser(db, "d2@example.test");
    const h1 = await createHousehold(db, u1); const h2 = await createHousehold(db, u2);
    await as(db, u1, () => db.query("delete from public.households where id=$1", [h1]));
    const left = await db.query<{ household_id: string }>("select household_id from public.household_preferences");
    expect(left.rows.map((r) => r.household_id)).toEqual([h2]);
    for (const t of ["household_memberships", "saved_locations", "commute_profiles"]) {
      expect((await db.query<{ n: number }>(`select count(*)::int n from public.${t} where household_id=$1`, [h1])).rows[0].n).toBe(0);
      expect((await db.query<{ n: number }>(`select count(*)::int n from public.${t} where household_id=$1`, [h2])).rows[0].n).toBe(1);
    }
  });

  it("keeps a household when its creating auth user is removed (set null) but drops their membership", async () => {
    const db = await freshDb();
    const u1 = await addUser(db, "c1@example.test");
    const h = await createHousehold(db, u1);
    await db.query("delete from auth.users where id=$1", [u1]);
    const r = await db.query<{ created_by_user_id: string | null }>("select created_by_user_id from public.households where id=$1", [h]);
    expect(r.rows[0].created_by_user_id).toBeNull();
    expect((await db.query<{ n: number }>("select count(*)::int n from public.household_memberships")).rows[0].n).toBe(0);
  });
});
