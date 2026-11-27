"use client";

import { getPublicConfig } from "@/config/env";

export function siteOrigin(): string {
  const cfg = getPublicConfig();
  if (cfg.ok && cfg.config.siteUrl) return cfg.config.siteUrl.replace(/\/$/, "");
  return window.location.origin;
}
