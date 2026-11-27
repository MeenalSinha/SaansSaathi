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
