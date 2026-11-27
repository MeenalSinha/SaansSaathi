import type { ApiClient } from "./client";
import type {
  HouseholdCreate,
  HouseholdOut,
  HouseholdSummary,
  HouseholdUpdate,
  LiveOut,
  LocationSearchResult,
  MeOut,
  OptionsOut,
  ReadyOut,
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
};
