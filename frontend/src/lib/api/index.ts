/**
 * Unified API Client Layer for SaansSaathi Frontend.
 *
 * Provides strongly-typed HTTP clients for browser (client component) and
 * server (Server Component / Route Handler) contexts with automated Supabase JWT
 * authentication injection and standard error envelopes.
 */

export * from "./client";
export * from "./browser";
export * from "./server";
export * from "./types";
export * from "./endpoints";
