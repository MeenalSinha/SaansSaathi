import { describe, expect, it, vi } from "vitest";
import { jsonResponse } from "@/test/fixtures";
import { ApiClient, ApiError } from "./client";

const base = "http://api.test/api/v1";
const make = (fetchImpl: typeof fetch, extra = {}) =>
  new ApiClient({ baseUrl: base, fetchImpl, ...extra });

describe("ApiClient", () => {
  it("unwraps the data envelope and sends the bearer token", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ data: { ok: 1 }, meta: {} }));
    const c = make(fetchImpl as unknown as typeof fetch, { getToken: async () => "tok" });
    await expect(c.request("me")).resolves.toEqual({ ok: 1 });
    const init = fetchImpl.mock.calls[0]![1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
  });
  it("does not attach a token when auth is disabled", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ data: 1 }));
    const c = make(fetchImpl as unknown as typeof fetch, { getToken: async () => "tok" });
    await c.request("health/live", { auth: false });
    expect(
      ((fetchImpl.mock.calls[0]![1] as RequestInit).headers as Record<string, string>)
        .Authorization,
    ).toBeUndefined();
  });
  it("reports config_missing without calling the network", async () => {
    const fetchImpl = vi.fn();
    const c = new ApiClient({ baseUrl: null, fetchImpl: fetchImpl as unknown as typeof fetch });
    await expect(c.request("x")).rejects.toMatchObject({ kind: "config_missing" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it("classifies network failures", async () => {
    const c = make(
      vi.fn().mockRejectedValue(new TypeError("fetch failed")) as unknown as typeof fetch,
    );
    await expect(c.request("x")).rejects.toMatchObject({ kind: "network" });
  });
  it("classifies timeouts", async () => {
    const slow = ((_: unknown, init: RequestInit) =>
      new Promise((_res, rej) =>
        init.signal!.addEventListener("abort", () =>
          rej(new DOMException("aborted", "AbortError")),
        ),
      )) as unknown as typeof fetch;
    const c = make(slow, { timeoutMs: 20 });
    await expect(c.request("x")).rejects.toMatchObject({ kind: "timeout" });
  });
  it("supports caller cancellation", async () => {
    const slow = ((_: unknown, init: RequestInit) =>
      new Promise((_res, rej) =>
        init.signal!.addEventListener("abort", () =>
          rej(new DOMException("aborted", "AbortError")),
        ),
      )) as unknown as typeof fetch;
    const c = make(slow);
    const ctrl = new AbortController();
    const p = c.request("x", { signal: ctrl.signal });
    ctrl.abort();
    await expect(p).rejects.toMatchObject({ kind: "cancelled" });
  });
  it("parses structured server errors", async () => {
    const body = {
      error: {
        code: "validation_error",
        message: "Bad",
        request_id: "r1",
        details: [{ field: "a", message: "m" }],
      },
    };
    const c = make(vi.fn().mockResolvedValue(jsonResponse(body, 422)) as unknown as typeof fetch);
    const err = await c.request("x").catch((e: ApiError) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({
      kind: "http",
      status: 422,
      code: "validation_error",
      requestId: "r1",
    });
  });
  it("flags invalid responses (non-JSON)", async () => {
    const html = make(
      vi.fn().mockResolvedValue(new Response("<html>", { status: 200 })) as unknown as typeof fetch,
    );
    await expect(html.request("x")).rejects.toMatchObject({ kind: "invalid_response" });
  });
  it("supports both enveloped and direct json payloads", async () => {
    const enveloped = make(
      vi.fn().mockResolvedValue(jsonResponse({ data: { count: 42 } })) as unknown as typeof fetch,
    );
    await expect(enveloped.request("x")).resolves.toEqual({ count: 42 });

    const direct = make(
      vi.fn().mockResolvedValue(jsonResponse({ direct: true })) as unknown as typeof fetch,
    );
    await expect(direct.request("x")).resolves.toEqual({ direct: true });
  });
  it("accepts configured non-2xx statuses (readiness 503)", async () => {
    const c = make(
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ data: { status: "not_ready" } }, 503),
        ) as unknown as typeof fetch,
    );
    await expect(c.request("health/ready", { acceptStatus: [503] })).resolves.toEqual({
      status: "not_ready",
    });
  });
  it("handles 204 responses", async () => {
    const c = make(
      vi.fn().mockResolvedValue(new Response(null, { status: 204 })) as unknown as typeof fetch,
    );
    await expect(c.request("x", { method: "DELETE" })).resolves.toBeUndefined();
  });
});
