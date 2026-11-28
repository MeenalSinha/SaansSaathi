import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { addUser, as, createHousehold, freshDb, profile } from "./harness";

let db: PGlite; let alice: string; let bob: string; let carol: string; let hAlice: string; let hBob: string;

beforeAll(async () => {
  db = await freshDb();
  alice = await addUser(db, "alice@example.test");
  bob = await addUser(db, "bob@example.test");
  carol = await addUser(db, "carol@example.test");
  hAlice = await createHousehold(db, alice, profile({ display_name: "Alice home" }));
  hBob = await createHousehold(db, bob, profile({ display_name: "Bob home" }));
  // Carol is an adult_member of Alice's household (set up by the privileged test harness).
  await db.query("insert into public.household_memberships (household_id,user_id,role) values ($1,$2,'adult_member')", [hAlice, carol]);
});

const count = async (uid: string | null, table: string, role: "authenticated" | "anon" = "authenticated") =>
  as(db, uid, async () => (await db.query<{ n: number }>(`select count(*)::int n from public.${table}`)).rows[0].n, role);

describe("RLS reads", () => {
  it("a user sees only their own household rows in every table", async () => {
    for (const t of ["households", "household_memberships", "household_preferences", "saved_locations", "commute_profiles"]) {
      expect(await count(bob, t), t).toBe(1);
    }
  });
  it("a member sees their shared household; a non-member sees nothing of it", async () => {
    const seen = await as(db, carol, async () => (await db.query<{ id: string }>("select id from public.households")).rows.map((r) => r.id));
    expect(seen).toEqual([hAlice]);
    const byId = await as(db, bob, async () => (await db.query("select * from public.households where id=$1", [hAlice])).rows);
    expect(byId).toEqual([]);
  });
  it("a non-member cannot read another household's preferences, location or commute by id", async () => {
    for (const t of ["household_preferences", "saved_locations", "commute_profiles"]) {
      const rows = await as(db, bob, async () => (await db.query(`select * from public.${t} where household_id=$1`, [hAlice])).rows);
      expect(rows, t).toEqual([]);
    }
  });
  it("anonymous requests are denied outright", async () => {
    await expect(as(db, null, () => db.query("select * from public.households"), "anon")).rejects.toThrow(/permission denied/);
  });
  it("an authenticated session with no subject sees nothing", async () => {
    expect(await count(null, "households")).toBe(0);
  });
});

describe("RLS writes", () => {
  it("a non-member cannot update another household or its children (zero rows affected)", async () => {
    const res = await as(db, bob, async () => {
      const a = await db.query("update public.households set display_name='pwned' where id=$1", [hAlice]);
      const b = await db.query("update public.household_preferences set monthly_budget_inr=1 where household_id=$1", [hAlice]);
      const c = await db.query("update public.saved_locations set city='pwned' where household_id=$1", [hAlice]);
      const d = await db.query("update public.commute_profiles set trips_per_week=99 where household_id=$1", [hAlice]);
      return [a.affectedRows, b.affectedRows, c.affectedRows, d.affectedRows];
    });
    expect(res).toEqual([0, 0, 0, 0]);
    const name = (await db.query<{ display_name: string }>("select display_name from public.households where id=$1", [hAlice])).rows[0];
    expect(name.display_name).toBe("Alice home");
  });
  it("a non-member cannot insert child rows into another household", async () => {
    await expect(as(db, bob, () => db.query(
      "insert into public.saved_locations (household_id,label,city,country_code,precision_level,is_primary) values ($1,'x','y','IN','locality',false)", [hAlice]))
    ).rejects.toThrow(/row-level security/);
    await expect(as(db, bob, () => db.query(
      "insert into public.daily_plans (household_id,plan_date,status,input_context_hash,summary) values ($1,'2026-11-28','active','hash','summary')", [hAlice]))
    ).rejects.toThrow(/row-level security/);
    await expect(as(db, bob, () => db.query(
      "insert into public.room_profiles (household_id,name,room_type,length_m,width_m,height_m) values ($1,'Bedroom','bedroom',4.0,3.5,3.0)", [hAlice]))
    ).rejects.toThrow(/row-level security/);
  });
  it("direct inserts into households and memberships are impossible for users", async () => {
    await expect(as(db, bob, () => db.query("insert into public.households (timezone) values ('Asia/Kolkata')"))).rejects.toThrow();
    await expect(as(db, bob, () => db.query("insert into public.household_memberships (household_id,user_id,role) values ($1,$2,'owner')", [hAlice, bob]))).rejects.toThrow();
  });
  it("users cannot change membership rows (privilege escalation)", async () => {
    await expect(as(db, carol, () => db.query("update public.household_memberships set role='owner' where user_id=$1", [carol]))).rejects.toThrow(/permission denied/);
    await expect(as(db, carol, () => db.query("delete from public.household_memberships where user_id=$1", [alice]))).rejects.toThrow(/permission denied/);
  });
  it("only owners can delete a household; adult members get zero rows deleted", async () => {
    const memberDelete = await as(db, carol, () => db.query("delete from public.households where id=$1", [hAlice]));
    expect(memberDelete.affectedRows).toBe(0);
    const strangerDelete = await as(db, bob, () => db.query("delete from public.households where id=$1", [hAlice]));
    expect(strangerDelete.affectedRows).toBe(0);
    expect(await count(alice, "households")).toBe(1);
  });
  it("a member cannot move a child row to a household they do not belong to", async () => {
    await expect(as(db, bob, () => db.query("update public.saved_locations set household_id=$1 where household_id=$2", [hAlice, hBob]))).rejects.toThrow(/row-level security/);
  });
});

describe("RPC authorisation", () => {
  it("create_household_profile requires an authenticated subject", async () => {
    await expect(as(db, null, () => db.query("select public.create_household_profile(gen_random_uuid(), $1::jsonb)", [JSON.stringify(profile())]))).rejects.toThrow();
  });
  it("create_household_profile is not executable by anon", async () => {
    await expect(as(db, null, () => db.query("select public.create_household_profile(gen_random_uuid(), $1::jsonb)", [JSON.stringify(profile())]), "anon")).rejects.toThrow(/permission denied/);
  });
  it("the creator is always the owner and the subject comes from the token, not the payload", async () => {
    const forged = profile({ created_by_user_id: alice, user_id: alice });
    const id = await createHousehold(db, carol, forged);
    const m = await db.query<{ user_id: string; role: string }>("select user_id, role from public.household_memberships where household_id=$1", [id]);
    expect(m.rows).toEqual([{ user_id: carol, role: "owner" }]);
  });
  it("update_household_profile succeeds for owner and member, and fails with PT404 for a stranger", async () => {
    const edit = profile({ display_name: "Edited", monthly_budget_inr: 9000, location: null, commute: null });
    for (const uid of [alice, carol]) {
      await as(db, uid, () => db.query("select public.update_household_profile($1,$2::jsonb)", [hAlice, JSON.stringify(edit)]));
    }
    const row = (await db.query<{ display_name: string; monthly_budget_inr: number }>(
      "select h.display_name, p.monthly_budget_inr from public.households h join public.household_preferences p on p.household_id=h.id where h.id=$1", [hAlice])).rows[0];
    expect(row).toEqual({ display_name: "Edited", monthly_budget_inr: 9000 });
    expect((await db.query<{ n: number }>("select count(*)::int n from public.saved_locations where household_id=$1", [hAlice])).rows[0].n).toBe(0);
    await expect(as(db, bob, () => db.query("select public.update_household_profile($1,$2::jsonb)", [hAlice, JSON.stringify(edit)]))).rejects.toThrow(/household not found/);
  });
  it("a failed update leaves the previous profile intact (atomic)", async () => {
    const before = (await db.query<{ n: number }>("select monthly_budget_inr n from public.household_preferences where household_id=$1", [hBob])).rows[0].n;
    const broken = profile({ monthly_budget_inr: 1234, commute: { mode: "car", distance_km_one_way: -1, trips_per_week: 1 } });
    await expect(as(db, bob, () => db.query("select public.update_household_profile($1,$2::jsonb)", [hBob, JSON.stringify(broken)]))).rejects.toThrow();
    const after = (await db.query<{ n: number }>("select monthly_budget_inr n from public.household_preferences where household_id=$1", [hBob])).rows[0].n;
    expect(after).toBe(before);
  });
});

describe("Environmental & Recommendation RLS", () => {
  it("isolates recommendation evaluations and private snapshots across households", async () => {
    // Harness inserts a recommendation evaluation and environment snapshot for Alice's household
    await db.query(
      "insert into public.recommendation_evaluations (household_id, aqi, dominant_pollutant, applicable_rules, input_context_hash) values ($1, 280, 'pm2_5', '[]'::jsonb, 'test_hash_alice')",
      [hAlice],
    );
    await db.query(
      "insert into public.environment_snapshots (household_id, location_latitude, location_longitude, city, aqi, source_type, freshness_status, payload) values ($1, 28.6139, 77.2090, 'Delhi', 280, 'calculated_cpcb', 'live', '[]'::jsonb)",
      [hAlice],
    );

    // Alice and Carol (members of Alice's household) can read them
    const aliceRecs = await as(db, alice, () => db.query("select * from public.recommendation_evaluations where household_id=$1", [hAlice]));
    expect(aliceRecs.rows.length).toBe(1);

    const carolRecs = await as(db, carol, () => db.query("select * from public.recommendation_evaluations where household_id=$1", [hAlice]));
    expect(carolRecs.rows.length).toBe(1);

    // Bob (different household) gets 0 rows
    const bobRecs = await as(db, bob, () => db.query("select * from public.recommendation_evaluations where household_id=$1", [hAlice]));
    expect(bobRecs.rows.length).toBe(0);

    const bobSnapshots = await as(db, bob, () => db.query("select * from public.environment_snapshots where household_id=$1", [hAlice]));
    expect(bobSnapshots.rows.length).toBe(0);

    // Phase 9: Test conversation and message isolation
    const convAlice = await as(db, alice, () =>
      db.query<{ id: string }>(
        "insert into public.conversations (household_id, title) values ($1, 'Smog Advisory') returning id",
        [hAlice],
      ),
    );
    const convId = convAlice.rows[0].id;
    await as(db, alice, () =>
      db.query(
        "insert into public.messages (conversation_id, role, content) values ($1, 'user', 'What is AQI today?')",
        [convId],
      ),
    );

    // Carol (member of Alice's household) can view conversation and messages
    const carolConv = await as(db, carol, () =>
      db.query("select * from public.conversations where household_id=$1", [hAlice]),
    );
    expect(carolConv.rows.length).toBe(1);

    const carolMsg = await as(db, carol, () =>
      db.query("select * from public.messages where conversation_id=$1", [convId]),
    );
    expect(carolMsg.rows.length).toBe(1);

    // Bob (different household) gets 0 rows
    const bobConv = await as(db, bob, () =>
      db.query("select * from public.conversations where household_id=$1", [hAlice]),
    );
    expect(bobConv.rows.length).toBe(0);

    const bobMsg = await as(db, bob, () =>
      db.query("select * from public.messages where conversation_id=$1", [convId]),
    );
    expect(bobMsg.rows.length).toBe(0);

    // Phase 10: Test impact estimates isolation
    await as(db, alice, () =>
      db.query(
        "insert into public.impact_estimates (household_id, calculation_type, inputs, results) values ($1, 'commute_modal_shift', '{\"distance\":10}', '{\"saved_co2\":500}')",
        [hAlice],
      ),
    );
    const carolImpact = await as(db, carol, () =>
      db.query("select * from public.impact_estimates where household_id=$1", [hAlice]),
    );
    expect(carolImpact.rows.length).toBe(1);

    const bobImpact = await as(db, bob, () =>
      db.query("select * from public.impact_estimates where household_id=$1", [hAlice]),
    );
    expect(bobImpact.rows.length).toBe(0);

    // Anon is denied permission
    await expect(as(db, null, () => db.query("select * from public.recommendation_evaluations"), "anon")).rejects.toThrow(/permission denied/);
  });
});
