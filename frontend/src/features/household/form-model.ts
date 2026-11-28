import { z } from "zod";
import type { HouseholdCreate, HouseholdOut, HouseholdUpdate, OptionsOut } from "@/lib/api/types";
import { t } from "@/lib/i18n";

export interface LocationValue {
  label: string;
  locality: string | null;
  city: string;
  region: string | null;
  country_code: string;
  latitude: number | null;
  longitude: number | null;
  precision_level: "locality" | "coarse_coordinates";
}

export interface HouseholdFormValues {
  display_name: string;
  adults: number;
  children: number;
  older_adults: number;
  morning_exercise: boolean;
  evening_exercise: boolean;
  work_commute: boolean;
  school_commute: boolean;
  grocery_trips: boolean;
  other_activities: string[];
  share_commute: boolean;
  commute_mode: string;
  commute_distance: string;
  commute_trips: string;
  commute_vehicle: string;
  commute_fuel: string;
  commute_occupancy: string;
  share_budget: boolean;
  budget: string;
  preferred_language: string;
  distance_unit: string;
  temperature_unit: string;
  location: LocationValue | null;
}

export const ACTIVITY_KEYS = [
  "morning_exercise",
  "evening_exercise",
  "work_commute",
  "school_commute",
  "grocery_trips",
] as const;

export function emptyForm(options: OptionsOut): HouseholdFormValues {
  return {
    display_name: "",
    adults: 1,
    children: 0,
    older_adults: 0,
    morning_exercise: false,
    evening_exercise: false,
    work_commute: false,
    school_commute: false,
    grocery_trips: false,
    other_activities: [],
    share_commute: false,
    commute_mode: "",
    commute_distance: "",
    commute_trips: "",
    commute_vehicle: "",
    commute_fuel: "",
    commute_occupancy: "1",
    share_budget: false,
    budget: "",
    preferred_language: options.default_language,
    distance_unit: "km",
    temperature_unit: "celsius",
    location: null,
  };
}

const parse = (v: string): number => (v.trim() === "" ? Number.NaN : Number(v));

/** Validation mirrors the backend rules; limits come from the backend's /meta/options so the two
 * never drift. The backend remains authoritative. */
export function buildFormSchema(o: OptionsOut) {
  const decimal = (max: number) =>
    z.string().superRefine((v, ctx) => {
      const n = parse(v);
      if (Number.isNaN(n)) ctx.addIssue({ code: "custom", message: t("validation.number") });
      else if (n < 0) ctx.addIssue({ code: "custom", message: t("validation.nonNegative") });
      else if (n > max) ctx.addIssue({ code: "custom", message: t("validation.max", { max }) });
    });

  return z
    .object({
      display_name: z
        .string()
        .trim()
        .max(80, t("validation.nameLength", { max: 80 })),
      adults: z.number().int().min(1, t("validation.adults")),
      children: z.number().int().min(0),
      older_adults: z.number().int().min(0),
      morning_exercise: z.boolean(),
      evening_exercise: z.boolean(),
      work_commute: z.boolean(),
      school_commute: z.boolean(),
      grocery_trips: z.boolean(),
      other_activities: z.array(z.string()),
      share_commute: z.boolean(),
      commute_mode: z.string(),
      commute_distance: z.string(),
      commute_trips: z.string(),
      commute_vehicle: z.string(),
      commute_fuel: z.string(),
      commute_occupancy: z.string(),
      share_budget: z.boolean(),
      budget: z.string(),
      preferred_language: z.string(),
      distance_unit: z.string(),
      temperature_unit: z.string(),
      location: z.custom<LocationValue | null>(),
    })
    .superRefine((v, ctx) => {
      if (v.adults + v.children + v.older_adults > o.max_household_size) {
        ctx.addIssue({
          code: "custom",
          path: ["adults"],
          message: t("validation.householdSize", { max: o.max_household_size }),
        });
      }
      if (v.share_commute) {
        if (!v.commute_mode)
          ctx.addIssue({
            code: "custom",
            path: ["commute_mode"],
            message: t("validation.chooseOne"),
          });
        for (const [field, max] of [
          ["commute_distance", o.max_commute_distance_km],
          ["commute_trips", o.max_trips_per_week],
        ] as const) {
          const res = decimal(max).safeParse(v[field]);
          if (!res.success)
            ctx.addIssue({
              code: "custom",
              path: [field],
              message: res.error.issues[0]?.message ?? t("validation.number"),
            });
        }
        const occ = parse(v.commute_occupancy);
        if (!Number.isInteger(occ) || occ < 1 || occ > 12) {
          ctx.addIssue({
            code: "custom",
            path: ["commute_occupancy"],
            message: t("validation.integer"),
          });
        }
      }
      if (v.share_budget) {
        const res = decimal(o.max_monthly_budget).safeParse(v.budget);
        if (!res.success || !Number.isInteger(parse(v.budget))) {
          ctx.addIssue({
            code: "custom",
            path: ["budget"],
            message: res.success
              ? t("validation.integer")
              : (res.error.issues[0]?.message ?? t("validation.number")),
          });
        }
      }
      if (!v.location)
        ctx.addIssue({
          code: "custom",
          path: ["location"],
          message: t("validation.locationRequired"),
        });
    });
}

export type FormSchema = ReturnType<typeof buildFormSchema>;

/** Which fields belong to which onboarding step, for per-step validation. */
export const STEP_FIELDS: Record<string, (keyof HouseholdFormValues)[]> = {
  basics: ["display_name"],
  members: ["adults", "children", "older_adults"],
  activities: [],
  commute: ["commute_mode", "commute_distance", "commute_trips", "commute_occupancy"],
  budget: ["budget"],
  location: ["location"],
};

export function formToProfile(
  v: HouseholdFormValues,
  options: OptionsOut,
): Omit<HouseholdUpdate, "location"> & { location: HouseholdUpdate["location"] } {
  const isVehicleMode = options.private_vehicle_modes.includes(v.commute_mode);
  return {
    display_name: v.display_name.trim() || null,
    conservative_guidance: false,
    member_groups: { adults: v.adults, children: v.children, older_adults: v.older_adults },
    activity_preferences: {
      morning_exercise: v.morning_exercise,
      evening_exercise: v.evening_exercise,
      work_commute: v.work_commute,
      school_commute: v.school_commute,
      grocery_trips: v.grocery_trips,
      other: v.other_activities as never,
    },
    monthly_budget_inr: v.share_budget ? Number(v.budget) : null,
    preferred_language: v.preferred_language,
    unit_preferences: {
      distance: v.distance_unit as never,
      temperature: v.temperature_unit as never,
    },
    commute: v.share_commute
      ? {
          mode: v.commute_mode as never,
          distance_km_one_way: Number(v.commute_distance),
          trips_per_week: Number(v.commute_trips),
          vehicle_type: isVehicleMode && v.commute_vehicle ? (v.commute_vehicle as never) : null,
          fuel_type: isVehicleMode && v.commute_fuel ? (v.commute_fuel as never) : null,
          occupancy_persons: Number(v.commute_occupancy),
        }
      : null,
    location: v.location ? { ...v.location, confirmed: true } : null,
  };
}

export function formToCreate(
  v: HouseholdFormValues,
  options: OptionsOut,
  clientRequestId: string,
): HouseholdCreate {
  const profile = formToProfile(v, options);
  return {
    ...profile,
    location: profile.location as NonNullable<typeof profile.location>,
    client_request_id: clientRequestId,
  };
}

export function householdToForm(h: HouseholdOut): HouseholdFormValues {
  const a = h.activity_preferences;
  const c = h.commute;
  return {
    display_name: h.display_name ?? "",
    adults: h.member_groups.adults,
    children: h.member_groups.children ?? 0,
    older_adults: h.member_groups.older_adults ?? 0,
    morning_exercise: a.morning_exercise ?? false,
    evening_exercise: a.evening_exercise ?? false,
    work_commute: a.work_commute ?? false,
    school_commute: a.school_commute ?? false,
    grocery_trips: a.grocery_trips ?? false,
    other_activities: [...(a.other ?? [])],
    share_commute: c !== null,
    commute_mode: c?.mode ?? "",
    commute_distance: c ? String(c.distance_km_one_way) : "",
    commute_trips: c ? String(c.trips_per_week) : "",
    commute_vehicle: c?.vehicle_type ?? "",
    commute_fuel: c?.fuel_type ?? "",
    commute_occupancy: c ? String(c.occupancy_persons ?? 1) : "1",
    share_budget: h.monthly_budget_inr !== null,
    budget: h.monthly_budget_inr !== null ? String(h.monthly_budget_inr) : "",
    preferred_language: h.preferred_language,
    distance_unit: h.unit_preferences.distance ?? "km",
    temperature_unit: h.unit_preferences.temperature ?? "celsius",
    location: h.location
      ? {
          label: h.location.label,
          locality: h.location.locality,
          city: h.location.city,
          region: h.location.region,
          country_code: h.location.country_code,
          latitude: h.location.latitude_rounded,
          longitude: h.location.longitude_rounded,
          precision_level:
            h.location.precision_level === "coarse_coordinates" ? "coarse_coordinates" : "locality",
        }
      : null,
  };
}
