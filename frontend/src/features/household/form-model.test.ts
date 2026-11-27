import { describe, expect, it } from "vitest";
import { testOptions } from "@/test/fixtures";
import type { HouseholdOut } from "@/lib/api/types";
import {
  buildFormSchema,
  emptyForm,
  formToCreate,
  formToProfile,
  householdToForm,
  type HouseholdFormValues,
} from "./form-model";

const location = {
  label: "Sector 62",
  locality: "Sector 62",
  city: "Noida",
  region: "Uttar Pradesh",
  country_code: "IN",
  latitude: 28.63,
  longitude: 77.37,
  precision_level: "locality" as const,
};
const valid = (over: Partial<HouseholdFormValues> = {}): HouseholdFormValues => ({
  ...emptyForm(testOptions),
  location,
  ...over,
});
const errors = (v: HouseholdFormValues) => {
  const r = buildFormSchema(testOptions).safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("household form validation", () => {
  it("accepts a minimal valid household", () => expect(errors(valid())).toEqual([]));
  it("requires an adult and a confirmed location", () => {
    expect(errors(valid({ adults: 0 })).join()).toMatch(/adult/i);
    expect(errors(valid({ location: null })).join()).toMatch(/location/);
  });
  it("enforces household size from backend-provided limits", () => {
    expect(errors(valid({ adults: 15, children: 6 })).join()).toMatch(/at most 20/);
  });
  it("validates commute only when shared", () => {
    expect(errors(valid({ share_commute: false, commute_distance: "abc" }))).toEqual([]);
    const bad = errors(
      valid({
        share_commute: true,
        commute_mode: "",
        commute_distance: "-3",
        commute_trips: "",
        commute_occupancy: "0",
      }),
    );
    expect(bad.some((e) => e.startsWith("commute_mode"))).toBe(true);
    expect(bad.some((e) => e.startsWith("commute_distance"))).toBe(true);
    expect(bad.some((e) => e.startsWith("commute_trips"))).toBe(true);
    expect(bad.some((e) => e.startsWith("commute_occupancy"))).toBe(true);
  });
  it("enforces distance and budget maximums", () => {
    expect(
      errors(
        valid({
          share_commute: true,
          commute_mode: "car",
          commute_distance: "9999",
          commute_trips: "5",
        }),
      ).join(),
    ).toMatch(/500 or less/);
    expect(errors(valid({ share_budget: true, budget: "12.5" })).join()).toMatch(/whole number/);
    expect(errors(valid({ share_budget: true, budget: "99999999" })).join()).toMatch(/or less/);
  });
});

describe("form <-> API mapping", () => {
  it("omits optional sections the user skipped and never sends names of people", () => {
    const p = formToProfile(valid({ display_name: "  Home  " }), testOptions);
    expect(p.display_name).toBe("Home");
    expect(p.commute).toBeNull();
    expect(p.monthly_budget_inr).toBeNull();
    expect(JSON.stringify(p)).not.toMatch(/child_names|full_name/);
  });
  it("sends numeric values exactly as entered and drops vehicle fields for non-vehicle modes", () => {
    const p = formToProfile(
      valid({
        share_commute: true,
        commute_mode: "metro_rail",
        commute_distance: "12.5",
        commute_trips: "10",
        commute_vehicle: "sedan",
        commute_fuel: "petrol",
        commute_occupancy: "1",
        share_budget: true,
        budget: "4000",
      }),
      testOptions,
    );
    expect(p.commute).toMatchObject({
      mode: "metro_rail",
      distance_km_one_way: 12.5,
      trips_per_week: 10,
      vehicle_type: null,
      fuel_type: null,
    });
    expect(p.monthly_budget_inr).toBe(4000);
  });
  it("marks the location as user-confirmed and adds a client request id on create", () => {
    const c = formToCreate(valid(), testOptions, "7c0d3a54-1b5a-4c64-8f8c-0d6f6b1c2a11");
    expect(c.location.confirmed).toBe(true);
    expect(c.client_request_id).toBe("7c0d3a54-1b5a-4c64-8f8c-0d6f6b1c2a11");
  });
  it("round-trips a saved household into form values", () => {
    const h = {
      id: "x",
      display_name: "Home",
      timezone: "Asia/Kolkata",
      role: "owner",
      created_at: "",
      updated_at: "",
      member_groups: { adults: 2, children: 1, older_adults: 0 },
      activity_preferences: { morning_exercise: true, other: ["outdoor_play"] },
      monthly_budget_inr: 3000,
      preferred_language: "en",
      unit_preferences: { distance: "km", temperature: "celsius" },
      commute: {
        mode: "car",
        distance_km_one_way: 8,
        trips_per_week: 10,
        vehicle_type: "sedan",
        fuel_type: "cng",
        occupancy_persons: 2,
      },
      location: {
        id: "l",
        label: "Sector 62",
        locality: "Sector 62",
        city: "Noida",
        region: "UP",
        country_code: "IN",
        latitude_rounded: 28.63,
        longitude_rounded: 77.37,
        precision_level: "locality",
        is_primary: true,
        updated_at: "",
      },
      completion: { percent: 100, completed: [], missing: [] },
    } as unknown as HouseholdOut;
    const f = householdToForm(h);
    expect(f).toMatchObject({
      display_name: "Home",
      adults: 2,
      share_commute: true,
      commute_distance: "8",
      share_budget: true,
      budget: "3000",
    });
    expect(f.location).toMatchObject({ latitude: 28.63, precision_level: "locality" });
    expect(formToProfile(f, testOptions).commute?.fuel_type).toBe("cng");
  });
});
