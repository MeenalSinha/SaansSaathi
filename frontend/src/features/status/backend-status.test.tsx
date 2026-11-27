import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { jsonResponse } from "@/test/fixtures";
import { ApiClient, ApiError } from "@/lib/api/client";
import { BackendStatus, classify } from "./backend-status";

const client = (impl: unknown, baseUrl: string | null = "http://api.test/api/v1") =>
  new ApiClient({ baseUrl, fetchImpl: impl as typeof fetch });

describe("classify", () => {
  it.each([
    [new ApiError("network", "x"), "unavailable"],
    [new ApiError("timeout", "x"), "unavailable"],
    [new ApiError("config_missing", "x"), "config_missing"],
    [new ApiError("invalid_response", "x"), "invalid_response"],
    [new ApiError("http", "x", { status: 500 }), "failed"],
  ])("%#", (err, kind) => expect(classify(err)).toBe(kind));
});

describe("BackendStatus", () => {
  it("shows available with dependency readiness", async () => {
    const f = vi.fn(async (url: URL) =>
      String(url).includes("live")
        ? jsonResponse({ data: { status: "ok", service: "s", environment: "test" }, meta: {} })
        : jsonResponse(
            {
              data: {
                status: "not_ready",
                checks: { jwks: { status: "ok" }, database: { status: "not_configured" } },
              },
              meta: {},
            },
            503,
          ),
    );
    render(<BackendStatus client={client(f)} />);
    expect(await screen.findByText("Backend available")).toBeInTheDocument();
    expect(screen.getByText("One or more dependencies are not ready.")).toBeInTheDocument();
    expect(screen.getByText("Not configured")).toBeInTheDocument();
  });
  it("distinguishes unavailable, failed, config missing and invalid response", async () => {
    const cases: [unknown, string | null, string][] = [
      [vi.fn().mockRejectedValue(new TypeError("x")), "http://api.test", "Backend unavailable"],
      [
        vi.fn().mockResolvedValue(jsonResponse({ error: { code: "x", message: "m" } }, 500)),
        "http://api.test",
        "Backend request failed",
      ],
      [vi.fn(), null, "Configuration missing"],
      [
        vi.fn().mockResolvedValue(new Response("<html>", { status: 200 })),
        "http://api.test",
        "Invalid response",
      ],
    ];
    for (const [impl, base, label] of cases) {
      const { unmount } = render(<BackendStatus client={client(impl, base)} />);
      expect(await screen.findByText(label)).toBeInTheDocument();
      unmount();
    }
  });
});
