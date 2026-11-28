import type { ApiClient } from "./client";
import type {
  ActivityItemDomain,
  AssistantMessageResponse,
  CommuteComparisonRequest,
  CommuteComparisonResponse,
  CommunityDashboardSummary,
  CommunityGroupDomain,
  CommunityInitiativeDomain,
  CommunityMembershipDomain,
  CommunityReportDomain,
  ConsentRecordDomain,
  ConversationDomain,
  CoverageInfo,
  CreateInitiativeRequest,
  CreateMessageRequest,
  CreatePlanRequest,
  CreateReportRequest,
  CreateRoomRequest,
  DailyPlanDomain,
  EmissionFactorDomain,
  EnvironmentalSummaryResponse,
  EstimateCADRRequest,
  EstimateCADRResponse,
  ExposureProxyRequest,
  ExposureProxyResponse,
  FamilyPreferencesUpdate,
  FamilyProtectionSummary,
  FamilyRecommendationCard,
  HourlyForecastPoint,
  HouseholdCreate,
  HouseholdOut,
  HouseholdSummary,
  HouseholdUpdate,
  InitiativeParticipationDomain,
  LiveOut,
  LocationSearchResult,
  MeOut,
  MessageDomain,
  ModerateReportRequest,
  NotificationEventDomain,
  NotificationPreferencesDomain,
  OptionsOut,
  PledgeInitiativeRequest,
  PrivacyRequestDomain,
  ReadyOut,
  RecommendationEvaluationRequest,
  RecommendationEvaluationResponse,
  RecordConsentRequest,
  RoomProfileDomain,
  SourceControlGuidance,
  UpdateActivityStatusRequest,
  UpdateNotificationPreferencesRequest,
  UpdateRoomRequest,
  UserDataExportDomain,
  WeatherSummary,
  WeeklyReportDomain,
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
  getDailyPlan: (
    c: ApiClient,
    query?: { plan_date?: string; household_id?: string },
    signal?: AbortSignal,
  ) =>
    c.request<DailyPlanDomain>("plans/daily", {
      query: query as Record<string, string | number | undefined>,
      signal,
    }),
  generateDailyPlan: (c: ApiClient, body?: CreatePlanRequest, signal?: AbortSignal) =>
    c.request<DailyPlanDomain>("plans/daily", { method: "POST", body: body ?? {}, signal }),
  updateActivityStatus: (
    c: ApiClient,
    activityId: string,
    body: UpdateActivityStatusRequest,
    signal?: AbortSignal,
  ) =>
    c.request<ActivityItemDomain>(`plans/activities/${activityId}`, {
      method: "PATCH",
      body,
      signal,
    }),
  estimateCADR: (c: ApiClient, body: EstimateCADRRequest, signal?: AbortSignal) =>
    c.request<EstimateCADRResponse>("indoor/estimate", { method: "POST", body, signal }),
  getSourceControlGuidance: (
    c: ApiClient,
    query?: { room_type?: string; budget_tier?: string },
    signal?: AbortSignal,
  ) =>
    c.request<SourceControlGuidance[]>("indoor/guidance", {
      query: query as Record<string, string | number | undefined>,
      signal,
    }),
  listRooms: (c: ApiClient, householdId?: string, signal?: AbortSignal) =>
    c.request<RoomProfileDomain[]>("indoor/rooms", {
      query: householdId ? { household_id: householdId } : undefined,
      signal,
    }),
  createRoom: (c: ApiClient, body: CreateRoomRequest, householdId?: string, signal?: AbortSignal) =>
    c.request<RoomProfileDomain>("indoor/rooms", {
      method: "POST",
      body,
      query: householdId ? { household_id: householdId } : undefined,
      signal,
    }),
  updateRoom: (c: ApiClient, roomId: string, body: UpdateRoomRequest, signal?: AbortSignal) =>
    c.request<RoomProfileDomain>(`indoor/rooms/${roomId}`, { method: "PATCH", body, signal }),
  deleteRoom: (c: ApiClient, roomId: string, signal?: AbortSignal) =>
    c.request<void>(`indoor/rooms/${roomId}`, { method: "DELETE", signal }),
  sendAssistantMessage: (c: ApiClient, body: CreateMessageRequest, signal?: AbortSignal) =>
    c.request<AssistantMessageResponse>("assistant/messages", { method: "POST", body, signal }),
  listConversations: (c: ApiClient, householdId?: string, signal?: AbortSignal) =>
    c.request<ConversationDomain[]>("assistant/conversations", {
      query: householdId ? { household_id: householdId } : undefined,
      signal,
    }),
  getConversationMessages: (c: ApiClient, convId: string, signal?: AbortSignal) =>
    c.request<MessageDomain[]>(`assistant/conversations/${convId}/messages`, { signal }),
  deleteConversation: (c: ApiClient, convId: string, signal?: AbortSignal) =>
    c.request<void>(`assistant/conversations/${convId}`, { method: "DELETE", signal }),
  calculateExposureProxy: (c: ApiClient, body: ExposureProxyRequest, signal?: AbortSignal) =>
    c.request<ExposureProxyResponse>("impact/exposure-proxy", { method: "POST", body, signal }),
  compareCommute: (c: ApiClient, body: CommuteComparisonRequest, signal?: AbortSignal) =>
    c.request<CommuteComparisonResponse>("impact/commute", { method: "POST", body, signal }),
  listEmissionFactors: (c: ApiClient, signal?: AbortSignal) =>
    c.request<EmissionFactorDomain[]>("impact/factors", { signal }),
  getFamilyProtection: (c: ApiClient, query?: { household_id?: string }, signal?: AbortSignal) =>
    c.request<FamilyProtectionSummary>("family/protection", {
      query: query as Record<string, string | number | undefined>,
      signal,
    }),
  updateFamilyPreferences: (
    c: ApiClient,
    body: FamilyPreferencesUpdate,
    query?: { household_id?: string },
  ) =>
    c.request<{ status: string; household_id: string; updated_fields: string[] }>(
      "family/preferences",
      {
        method: "PATCH",
        body,
        query: query as Record<string, string | number | undefined>,
      },
    ),
  listFamilyRecommendations: (
    c: ApiClient,
    query?: { target_group?: string; household_id?: string },
    signal?: AbortSignal,
  ) =>
    c.request<FamilyRecommendationCard[]>("family/recommendations", {
      query: query as Record<string, string | number | undefined>,
      signal,
    }),
  listCommunityGroups: (c: ApiClient, signal?: AbortSignal) =>
    c.request<CommunityGroupDomain[]>("community/groups", { signal }),
  getCommunityGroup: (c: ApiClient, groupId: string, signal?: AbortSignal) =>
    c.request<CommunityGroupDomain>(`community/groups/${groupId}`, { signal }),
  joinCommunityGroup: (c: ApiClient, groupId: string, householdId?: string) =>
    c.request<CommunityMembershipDomain>(`community/groups/${groupId}/join`, {
      method: "POST",
      query: householdId ? { household_id: householdId } : undefined,
    }),
  getCommunityDashboard: (c: ApiClient, groupId: string, signal?: AbortSignal) =>
    c.request<CommunityDashboardSummary>(`community/groups/${groupId}/dashboard`, { signal }),
  createCommunityReport: (c: ApiClient, body: CreateReportRequest) =>
    c.request<CommunityReportDomain>("community/reports", { method: "POST", body }),
  listCommunityReports: (c: ApiClient, groupId: string, status?: string, signal?: AbortSignal) =>
    c.request<CommunityReportDomain[]>(`community/groups/${groupId}/reports`, {
      query: status ? { status } : undefined,
      signal,
    }),
  moderateCommunityReport: (c: ApiClient, reportId: string, body: ModerateReportRequest) =>
    c.request<CommunityReportDomain>(`community/reports/${reportId}/moderate`, {
      method: "POST",
      body,
    }),
  listCommunityInitiatives: (c: ApiClient, groupId: string, signal?: AbortSignal) =>
    c.request<CommunityInitiativeDomain[]>(`community/groups/${groupId}/initiatives`, { signal }),
  createCommunityInitiative: (c: ApiClient, body: CreateInitiativeRequest) =>
    c.request<CommunityInitiativeDomain>("community/initiatives", { method: "POST", body }),
  pledgeCommunityInitiative: (c: ApiClient, body: PledgeInitiativeRequest) =>
    c.request<InitiativeParticipationDomain>("community/initiatives/pledge", {
      method: "POST",
      body,
    }),
  getNotificationPreferences: (c: ApiClient, householdId: string, signal?: AbortSignal) =>
    c.request<NotificationPreferencesDomain>("notifications/preferences", {
      query: { household_id: householdId },
      signal,
    }),
  updateNotificationPreferences: (
    c: ApiClient,
    householdId: string,
    body: UpdateNotificationPreferencesRequest,
  ) =>
    c.request<NotificationPreferencesDomain>("notifications/preferences", {
      method: "PATCH",
      query: { household_id: householdId },
      body,
    }),
  listNotificationInbox: (
    c: ApiClient,
    householdId: string,
    unreadOnly?: boolean,
    limit?: number,
    signal?: AbortSignal,
  ) =>
    c.request<NotificationEventDomain[]>("notifications/inbox", {
      query: {
        household_id: householdId,
        unread_only: unreadOnly ? "true" : undefined,
        limit,
      },
      signal,
    }),
  markNotificationRead: (c: ApiClient, eventId: string) =>
    c.request<NotificationEventDomain>(`notifications/inbox/${eventId}/read`, {
      method: "PATCH",
    }),
  markAllNotificationsRead: (c: ApiClient, householdId: string) =>
    c.request<{ marked_read_count: number }>("notifications/inbox/mark-all-read", {
      method: "POST",
      query: { household_id: householdId },
    }),
  getWeeklyReport: (c: ApiClient, householdId: string, weekStart: string, signal?: AbortSignal) =>
    c.request<WeeklyReportDomain>("notifications/reports/weekly", {
      query: { household_id: householdId, week_start: weekStart },
      signal,
    }),
  listConsents: (c: ApiClient, signal?: AbortSignal) =>
    c.request<ConsentRecordDomain[]>("privacy/consents", { signal }),
  recordConsent: (c: ApiClient, body: RecordConsentRequest) =>
    c.request<ConsentRecordDomain>("privacy/consents", { method: "POST", body }),
  exportUserData: (c: ApiClient) =>
    c.request<UserDataExportDomain>("privacy/export", { method: "POST" }),
  requestDataErasure: (c: ApiClient) =>
    c.request<PrivacyRequestDomain>("privacy/erasure", { method: "POST" }),
};
