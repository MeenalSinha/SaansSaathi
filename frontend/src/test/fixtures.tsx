// TEST-ONLY fixtures. Never imported by application code.
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { OptionsProvider } from "@/components/layout/options-context";
import { ToastProvider } from "@/components/ui/toast";
import type { OptionsOut } from "@/lib/api/types";

export const testOptions: OptionsOut = {
  commute_modes: [
    "walking",
    "cycling",
    "public_bus",
    "metro_rail",
    "auto_or_e_rickshaw",
    "ride_hailing",
    "car",
    "two_wheeler",
    "other",
  ],
  private_vehicle_modes: ["car", "two_wheeler"],
  vehicle_types: ["hatchback", "sedan", "suv", "scooter", "motorcycle", "other"],
  fuel_types: ["petrol", "diesel", "cng", "electric", "hybrid"],
  other_activities: ["outdoor_play", "walking_for_leisure"],
  distance_units: ["km", "mi"],
  temperature_units: ["celsius", "fahrenheit"],
  supported_languages: ["en", "hi"],
  default_language: "en",
  default_timezone: "Asia/Kolkata",
  currency: "INR",
  max_household_size: 20,
  max_monthly_budget: 1_000_000,
  max_commute_distance_km: 500,
  max_trips_per_week: 100,
  coordinate_decimals: 2,
  geocoding_min_query_length: 2,
};

export function renderWithProviders(ui: ReactElement) {
  return render(
    <ToastProvider>
      <OptionsProvider options={testOptions}>{ui}</OptionsProvider>
    </ToastProvider>,
  );
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
