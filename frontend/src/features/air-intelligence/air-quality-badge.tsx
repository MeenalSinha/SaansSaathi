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
      bg: "bg-surface-muted",
      text: "text-muted",
      border: "border-border",
      label: "Unavailable",
    };
  }
  if (aqi <= 50) {
    return {
      bg: "bg-emerald-50",
      text: "text-emerald-900",
      border: "border-emerald-300",
      label: "Good (0–50)",
    };
  }
  if (aqi <= 100) {
    return {
      bg: "bg-green-50",
      text: "text-green-900",
      border: "border-green-300",
      label: "Satisfactory (51–100)",
    };
  }
  if (aqi <= 200) {
    return {
      bg: "bg-amber-50",
      text: "text-amber-950",
      border: "border-amber-300",
      label: "Moderate (101–200)",
    };
  }
  if (aqi <= 300) {
    return {
      bg: "bg-orange-50",
      text: "text-orange-950",
      border: "border-orange-300",
      label: "Poor (201–300)",
    };
  }
  if (aqi <= 400) {
    return {
      bg: "bg-rose-50",
      text: "text-rose-950",
      border: "border-rose-300",
      label: "Very Poor (301–400)",
    };
  }
  return {
    bg: "bg-red-50",
    text: "text-red-950",
    border: "border-red-400 font-bold",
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
