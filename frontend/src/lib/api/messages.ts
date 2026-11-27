import { t } from "@/lib/i18n";
import { ApiError } from "./client";

/** Maps any thrown value to safe, user-facing copy. Raw server messages are not shown except for
 * validation errors, whose text is written for end users. */
export function describeApiError(error: unknown): string {
  if (!(error instanceof ApiError)) return t("errors.generic");
  switch (error.kind) {
    case "config_missing":
      return t("errors.configMissing");
    case "network":
      return t("errors.network");
    case "timeout":
      return t("errors.timeout");
    case "invalid_response":
      return t("errors.invalidResponse");
    case "cancelled":
      return t("errors.generic");
    case "http":
      if (error.status === 401) return t("errors.sessionExpired");
      if (error.status === 403) return t("errors.forbidden");
      if (error.status === 404) return t("errors.notFound");
      if (error.status === 422 || error.code === "validation_error") return error.message;
      if (error.status === 429) return error.message;
      return t("errors.unavailable");
  }
}

export function fieldErrors(error: unknown): { field: string; message: string }[] {
  if (error instanceof ApiError && Array.isArray(error.details)) {
    return error.details.filter(
      (d): d is { field: string; message: string } =>
        typeof d === "object" && d !== null && "field" in d && "message" in d,
    );
  }
  return [];
}
