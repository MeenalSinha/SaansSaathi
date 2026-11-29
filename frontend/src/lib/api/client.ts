export type ApiErrorKind =
  "config_missing" | "network" | "timeout" | "cancelled" | "http" | "invalid_response";

/**
 * Strongly-typed HTTP error envelope encapsulating status, error code, and correlation ID.
 */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;
  readonly code?: string;
  readonly details?: unknown;
  readonly requestId?: string;

  constructor(
    kind: ApiErrorKind,
    message: string,
    extra: { status?: number; code?: string; details?: unknown; requestId?: string } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = extra.status;
    this.code = extra.code;
    this.details = extra.details;
    this.requestId = extra.requestId;
  }

  get isAuth(): boolean {
    return this.status === 401;
  }
}

export interface ApiClientOptions {
  baseUrl: string | null;
  getToken?: () => Promise<string | null>;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
  auth?: boolean;
  /** Non-2xx statuses whose JSON body is a valid payload (for example 503 from /health/ready). */
  acceptStatus?: number[];
}

const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Core HTTP client for executing type-safe REST operations against the backend API.
 */
export class ApiClient {
  private readonly opts: ApiClientOptions;

  constructor(opts: ApiClientOptions) {
    this.opts = opts;
  }

  /**
   * Execute an asynchronous HTTP request with timeout, JWT authentication, and structured error handling.
   *
   * @typeParam T - Expected return type deserialized from JSON.
   * @param path - Relative route path (e.g., `/health/ready`, `/recommendations/evaluate`).
   * @param options - Request options including method, body, query parameters, and abort signal.
   * @returns Deserialized JSON payload matching type `T`.
   * @throws {@link ApiError} On network failure, request timeout, or non-2xx status.
   */
  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { baseUrl } = this.opts;
    if (!baseUrl) throw new ApiError("config_missing", "The API base URL is not configured.");
    const fetchImpl = this.opts.fetchImpl ?? fetch;

    const headers: Record<string, string> = { Accept: "application/json" };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.auth !== false && this.opts.getToken) {
      const token = await this.opts.getToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    const url = new URL(`${baseUrl.replace(/\/$/, "")}/${path.replace(/^\//, "")}`);
    for (const [k, v] of Object.entries(options.query ?? {})) {
      if (v !== undefined) url.searchParams.set(k, String(v));
    }

    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, this.opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);
    const onCallerAbort = () => controller.abort();
    if (options.signal?.aborted) controller.abort();
    options.signal?.addEventListener("abort", onCallerAbort, { once: true });

    let response: Response;
    try {
      response = await fetchImpl(url, {
        method: options.method ?? "GET",
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: controller.signal,
        cache: "no-store",
      });
    } catch (error) {
      if (timedOut) throw new ApiError("timeout", "The request timed out.");
      if (
        options.signal?.aborted ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        throw new ApiError("cancelled", "The request was cancelled.");
      }
      throw new ApiError("network", "The server could not be reached.");
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", onCallerAbort);
    }

    return this.parse<T>(response, options.acceptStatus ?? []);
  }

  private async parse<T>(response: Response, accept: number[]): Promise<T> {
    if (response.status === 204) return undefined as T;
    let json: unknown;
    try {
      json = await response.json();
    } catch {
      throw new ApiError("invalid_response", "The server returned an unreadable response.", {
        status: response.status,
      });
    }
    const obj = (typeof json === "object" && json !== null ? json : {}) as Record<string, unknown>;
    if (response.ok || accept.includes(response.status)) {
      if ("data" in obj) {
        return obj.data as T;
      }
      return json as T;
    }
    const err = (typeof obj.error === "object" && obj.error !== null ? obj.error : {}) as Record<
      string,
      unknown
    >;
    throw new ApiError(
      "http",
      typeof err.message === "string" ? err.message : "The request failed.",
      {
        status: response.status,
        code: typeof err.code === "string" ? err.code : undefined,
        details: err.details,
        requestId: typeof err.request_id === "string" ? err.request_id : undefined,
      },
    );
  }
}
