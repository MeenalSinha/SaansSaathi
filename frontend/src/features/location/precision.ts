import type { LocationValue } from "@/features/household/form-model";
import { t } from "@/lib/i18n";

export function precisionText(value: LocationValue, decimals: number): string {
  if (value.precision_level === "coarse_coordinates")
    return t("location.precision.coarse_coordinates", { decimals });
  return value.latitude === null
    ? t("location.precision.locality_manual")
    : t("location.precision.locality", { decimals });
}
