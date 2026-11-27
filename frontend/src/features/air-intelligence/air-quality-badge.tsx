import React from "react";

interface AirQualityBadgeProps {
  aqi: number | null | undefined;
  category?: string | null;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function getAqiColorTheme(aqi: number | null | undefined): {
  bg: string;
  text: string;
  border: string;
  label: string;
} {
  if (aqi === null || aqi === undefined) {
    return {
      bg: "bg-muted",
      text: "text-muted-foreground",
      border: "border-border",
      label: "Unavailable",
    };
  }
  if (aqi <= 50) {
    return {
      bg: "bg-emerald-500/15 dark:bg-emerald-500/25",
      text: "text-emerald-700 dark:text-emerald-300",
      border: "border-emerald-500/30",
      label: "Good (0–50)",
    };
  }
  if (aqi <= 100) {
    return {
      bg: "bg-green-500/15 dark:bg-green-500/25",
      text: "text-green-700 dark:text-green-300",
      border: "border-green-500/30",
      label: "Satisfactory (51–100)",
    };
  }
  if (aqi <= 200) {
    return {
      bg: "bg-amber-500/15 dark:bg-amber-500/25",
      text: "text-amber-800 dark:text-amber-300",
      border: "border-amber-500/30",
      label: "Moderate (101–200)",
    };
  }
  if (aqi <= 300) {
    return {
      bg: "bg-orange-500/15 dark:bg-orange-500/25",
      text: "text-orange-800 dark:text-orange-300",
      border: "border-orange-500/30",
      label: "Poor (201–300)",
    };
  }
  if (aqi <= 400) {
    return {
      bg: "bg-red-500/15 dark:bg-red-500/25",
      text: "text-red-800 dark:text-red-300",
      border: "border-red-500/30",
      label: "Very Poor (301–400)",
    };
  }
  return {
    bg: "bg-purple-500/15 dark:bg-purple-500/25",
    text: "text-purple-800 dark:text-purple-300",
    border: "border-purple-500/30",
    label: "Severe (401–500)",
  };
}

export function AirQualityBadge({
  aqi,
  category,
  className = "",
  size = "md",
}: AirQualityBadgeProps) {
  const theme = getAqiColorTheme(aqi);
  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs font-semibold",
    md: "px-3 py-1 text-sm font-semibold",
    lg: "px-4 py-2 text-base font-bold",
  }[size];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${theme.bg} ${theme.text} ${theme.border} ${sizeClasses} ${className}`}
      role="status"
      aria-label={`Air Quality Index ${aqi ?? "unavailable"}, category ${category ?? theme.label}`}
    >
      <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
      <span>{aqi !== null && aqi !== undefined ? aqi : "—"}</span>
      {category ? <span className="opacity-80">· {category}</span> : null}
    </span>
  );
}
