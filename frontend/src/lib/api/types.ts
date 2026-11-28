import type { components } from "./schema";

type S = components["schemas"];

export type HouseholdOut = S["HouseholdOut"];
export type HouseholdSummary = S["HouseholdSummary"];
export type HouseholdCreate = S["HouseholdCreate"];
export type HouseholdUpdate = S["HouseholdUpdate"];
export type LocationCandidate = S["LocationCandidate"];
export type LocationSearchResult = S["LocationSearchResult"];
export type OptionsOut = S["OptionsOut"];
export type ReadyOut = S["ReadyOut"];
export type LiveOut = S["LiveOut"];
export type MeOut = S["MeOut"];
export type PrecisionLevel = S["PrecisionLevel"];

export type EnvironmentalSummaryResponse = S["EnvironmentalSummaryResponse"];
export type CoverageInfo = S["CoverageInfo"];
export type PollutantCard = S["PollutantCard"];
export type WeatherSummary = S["WeatherSummary"];
export type HourlyForecastPoint = S["HourlyForecastPoint"];
export type AQISummary = S["AQISummary"];
export type DataFreshness = S["DataFreshness"];
export type StationInfo = S["StationInfo"];

export type RecommendationItem = S["RecommendationItem"];
export type RecommendationEvaluationRequest = S["RecommendationEvaluationRequest"];
export type RecommendationEvaluationResponse = S["RecommendationEvaluationResponse"];

export type DailyPlanDomain = S["DailyPlanDomain"];
export type ActivityItemDomain = S["ActivityItemDomain"];
export type CreatePlanRequest = S["CreatePlanRequest"];
export type UpdateActivityStatusRequest = S["UpdateActivityStatusRequest"];
export type ActionStatus = S["ActionStatus"];
export type ActivityType = S["ActivityType"];
export type PlanStatus = S["PlanStatus"];

export type RoomProfileDomain = S["RoomProfileDomain"];
export type CreateRoomRequest = S["CreateRoomRequest"];
export type UpdateRoomRequest = S["UpdateRoomRequest"];
export type EstimateCADRRequest = S["EstimateCADRRequest"];
export type EstimateCADRResponse = S["EstimateCADRResponse"];
export type SourceControlGuidance = S["SourceControlGuidance"];
export type RoomType = S["RoomType"];
export type BudgetTier = S["BudgetTier"];
export type PurifierAdequacy = S["PurifierAdequacy"];

export type AssistantMessageResponse = S["AssistantMessageResponse"];
export type AssistantMessagePayload = S["AssistantMessagePayload"];
export type ConversationDomain = S["ConversationDomain"];
export type MessageDomain = S["MessageDomain"];
export type CreateMessageRequest = S["CreateMessageRequest"];
export type SafetyCategory = S["SafetyCategory"];

export type CommuteComparisonRequest = S["CommuteComparisonRequest"];
export type CommuteComparisonResponse = S["CommuteComparisonResponse"];
export type EmissionFactorDomain = S["EmissionFactorDomain"];
export type ExposureProxyRequest = S["ExposureProxyRequest"];
export type ExposureProxyResponse = S["ExposureProxyResponse"];
export type ExposureSegment = S["ExposureSegment"];
export type TransportMode = S["TransportMode"];

export type TargetGroup = S["TargetGroup"];
export type FamilyPriority = S["FamilyPriority"];
export type FamilyRecommendationCard = S["FamilyRecommendationCard"];
export type FamilyPreferencesUpdate = S["FamilyPreferencesUpdate"];
export type FamilyProtectionSummary = S["FamilyProtectionSummary"];

export type CommunityGroupDomain = S["CommunityGroupDomain"];
export type CommunityMembershipDomain = S["CommunityMembershipDomain"];
export type CommunityReportDomain = S["CommunityReportDomain"];
export type CreateReportRequest = S["CreateReportRequest"];
export type ModerateReportRequest = S["ModerateReportRequest"];
export type CommunityInitiativeDomain = S["CommunityInitiativeDomain"];
export type CreateInitiativeRequest = S["CreateInitiativeRequest"];
export type InitiativeParticipationDomain = S["InitiativeParticipationDomain"];
export type PledgeInitiativeRequest = S["PledgeInitiativeRequest"];
export type CommunityDashboardSummary = S["CommunityDashboardSummary"];
export type ReportCategory = S["ReportCategory"];
export type ReportStatus = S["ReportStatus"];
export type ReportSeverity = S["ReportSeverity"];
export type CommunityRole = S["CommunityRole"];
export type InitiativeStatus = S["InitiativeStatus"];
export type InitiativeActionType = S["InitiativeActionType"];
export type ParticipationStatus = S["ParticipationStatus"];

export type NotificationChannel = S["NotificationChannel"];
export type NotificationEventType = S["NotificationEventType"];
export type NotificationSeverity = S["NotificationSeverity"];
export type MinSeverityLevel = S["MinSeverityLevel"];
export type NotificationPreferencesDomain = S["NotificationPreferencesDomain"];
export type UpdateNotificationPreferencesRequest = S["UpdateNotificationPreferencesRequest"];
export type NotificationEventDomain = S["NotificationEventDomain"];
export type WeeklyReportDomain = S["WeeklyReportDomain"];

export type ConsentType = S["ConsentType"];
export type ConsentRecordDomain = S["ConsentRecordDomain"];
export type RecordConsentRequest = S["RecordConsentRequest"];
export type PrivacyRequestType = S["PrivacyRequestType"];
export type PrivacyRequestStatus = S["PrivacyRequestStatus"];
export type PrivacyRequestDomain = S["PrivacyRequestDomain"];
export type UserDataExportDomain = S["UserDataExportDomain"];
