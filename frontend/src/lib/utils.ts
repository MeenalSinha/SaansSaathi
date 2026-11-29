import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge conditional CSS class names with automatic Tailwind CSS conflict resolution.
 *
 * Combines `clsx` for conditional dictionary evaluation with `tailwind-merge` to ensure
 * conflicting utility classes (e.g., `px-2` vs `px-4`) resolve deterministically.
 *
 * @param inputs - Variable number of class values, objects, or arrays.
 * @returns Deduplicated, conflict-free class string.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Validate and sanitize open redirect parameters.
 *
 * Protects against open redirect attacks by strictly allowing same-origin relative paths
 * starting with a single forward slash. Rejects protocol-relative URLs (`//`), Windows path
 * separators (`\`), and null/undefined values.
 *
 * @param value - Candidate URL or path string from query parameter.
 * @param fallback - Safe relative fallback path (e.g., `/overview`).
 * @returns Safe, validated destination path.
 */
export function safeNextPath(value: string | null | undefined, fallback: string): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value;
}
