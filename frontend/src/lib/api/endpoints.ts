import type { ApiClient } from "./client";
import type {
  CoverageInfo,
  EnvironmentalSummaryResponse,
  HourlyForecastPoint,
  HouseholdCreate,
  HouseholdOut,
  HouseholdSummary,
  HouseholdUpdate,
  LiveOut,
  LocationSearchResult,
  MeOut,
  OptionsOut,
  ReadyOut,
  RecommendationEvaluationRequest,
  RecommendationEvaluationResponse,
  WeatherSummary,
} from "./types";

export const api = {
  live: (c: ApiClient, signal?: AbortSignal) =>
    c.request<LiveOut>("health/live", { auth: false, signal }),
  ready: (c: ApiClient, signal?: AbortSignal) =>
    c.request<ReadyOut>("health/ready", { auth: false, signal, acceptStatus: [503] }),
  options: (c: ApiClient) => c.request<OptionsOut>("meta/options", { auth: false }),
  me: (c: ApiClient) => c.request<MeOut>("me"),
  searchLocations: (c: ApiClient, q: string, signal?: AbortSignal) =>
    c.request<LocationSearchResult>("locations/search", { query: { q }, signal }),
  listHouseholds: (c: ApiClient) => c.request<HouseholdSummary[]>("households"),
  getHousehold: (c: ApiClient, id: string) => c.request<HouseholdOut>(`households/${id}`),
  createHousehold: (c: ApiClient, body: HouseholdCreate) =>
    c.request<HouseholdOut>("households", { method: "POST", body }),
  updateHousehold: (c: ApiClient, id: string, body: HouseholdUpdate) =>
    c.request<HouseholdOut>(`households/${id}`, { method: "PUT", body }),
  deleteHousehold: (c: ApiClient, id: string) =>
    c.request<void>(`households/${id}`, { method: "DELETE" }),
  deleteAccount: (c: ApiClient) =>
    c.request<void>("account/delete", { method: "POST", body: { confirm: true } }),
  getEnvironmentalSummary: (
    c: ApiClient,
    query?: { latitude?: number; longitude?: number; locality?: string; city?: string },
    signal?: AbortSignal,
  ) =>
    c.request<EnvironmentalSummaryResponse>("environment/summary", {
      query: query as Record<string, string | number | undefined>,
      signal,
    }),
  getCoverage: (
    c: ApiClient,
    query: { latitude: number; longitude: number; city?: string },
    signal?: AbortSignal,
  ) =>
    c.request<CoverageInfo>("environment/coverage", {
      query: query as Record<string, string | number | undefined>,
      signal,
    }),
  getForecast: (
    c: ApiClient,
    query: { latitude: number; longitude: number },
    signal?: AbortSignal,
  ) =>
    c.request<HourlyForecastPoint[]>("environment/forecast", {
      query: query as Record<string, string | number | undefined>,
      signal,
    }),
  getWeather: (
    c: ApiClient,
    query: { latitude: number; longitude: number },
    signal?: AbortSignal,
  ) =>
    c.request<WeatherSummary>("environment/weather", {
      query: query as Record<string, string | number | undefined>,
      signal,
    }),
  evaluateRecommendations: (
    c: ApiClient,
    body?: RecommendationEvaluationRequest,
    signal?: AbortSignal,
  ) =>
    c.request<RecommendationEvaluationResponse>("recommendations/evaluate", {
      method: "POST",
      body: body ?? {},
      signal,
    }),
  listRecommendationRules: (c: ApiClient, signal?: AbortSignal) =>
    c.request<Array<Record<string, unknown>>>("recommendations/rules", { signal }),
};
