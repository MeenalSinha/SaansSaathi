"use client";

import { CheckCircle2, OctagonAlert, RefreshCw, TriangleAlert } from "lucide-react";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { getPublicConfig } from "@/config/env";
import { ApiClient, ApiError } from "@/lib/api/client";
import { api } from "@/lib/api/endpoints";
import type { LiveOut, ReadyOut } from "@/lib/api/types";
import { t } from "@/lib/i18n";

export type StatusKind =
  "available" | "unavailable" | "failed" | "config_missing" | "invalid_response";

export function classify(error: unknown): StatusKind {
  if (!(error instanceof ApiError)) return "failed";
  switch (error.kind) {
    case "config_missing":
      return "config_missing";
    case "network":
    case "timeout":
      return "unavailable";
    case "invalid_response":
      return "invalid_response";
    default:
      return "failed";
  }
}

interface State {
  kind: StatusKind | "checking";
  live?: LiveOut;
  ready?: ReadyOut;
  requestId?: string;
}

export function BackendStatus({ client }: { client?: ApiClient }) {
  const [state, setState] = React.useState<State>({ kind: "checking" });
  const api0 = React.useMemo(
    () =>
      client ??
      new ApiClient({
        baseUrl: (() => {
          const c = getPublicConfig();
          return c.ok ? c.config.apiBaseUrl : null;
        })(),
        timeoutMs: 6000,
      }),
    [client],
  );

  const check = React.useCallback(
    async (signal?: AbortSignal) => {
      setState({ kind: "checking" });
      try {
        const live = await api.live(api0, signal);
        let ready: ReadyOut | undefined;
        try {
          ready = await api.ready(api0, signal);
        } catch {
          ready = undefined;
        }
        setState({ kind: "available", live, ready });
      } catch (e) {
        if (e instanceof ApiError && e.kind === "cancelled") return;
        setState({ kind: classify(e), requestId: e instanceof ApiError ? e.requestId : undefined });
      }
    },
    [api0],
  );

  React.useEffect(() => {
    const c = new AbortController();
    void check(c.signal);
    return () => c.abort();
  }, [check]);

  const kind = state.kind;
  const Icon =
    kind === "available"
      ? CheckCircle2
      : kind === "checking"
        ? RefreshCw
        : kind === "unavailable"
          ? OctagonAlert
          : TriangleAlert;
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3" role="status" aria-live="polite">
            <Icon
              className={
                kind === "available"
                  ? "mt-1 size-6 text-success"
                  : kind === "checking"
                    ? "mt-1 size-6 text-muted"
                    : "mt-1 size-6 text-danger"
              }
              aria-hidden="true"
            />
            <div>
              {kind === "checking" ? (
                <Spinner label={t("status.checking")} />
              ) : (
                <>
                  <p className="text-lg font-semibold">{t(`status.states.${kind}`)}</p>
                  <p className="text-sm text-muted">{t(`status.descriptions.${kind}`)}</p>
                  {state.requestId ? (
                    <p className="mt-1 text-xs text-muted">
                      {t("status.requestId")}: {state.requestId}
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </div>
          <Button variant="secondary" onClick={() => void check()} disabled={kind === "checking"}>
            <RefreshCw className="size-4" aria-hidden="true" />
            {t("status.check")}
          </Button>
        </CardContent>
      </Card>
      {state.kind === "available" && state.live ? (
        <Card>
          <CardHeader>
            <CardTitle as="h2">{t("status.readiness.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 py-5">
            <p className="text-sm text-muted">
              {t("status.environment")}: {state.live.environment}
            </p>
            {state.ready ? (
              <>
                <p className="text-sm font-medium">
                  {state.ready.status === "ready"
                    ? t("status.readiness.ready")
                    : t("status.readiness.notReady")}
                </p>
                <ul className="space-y-2">
                  {Object.entries(state.ready.checks).map(([name, c]) => (
                    <li key={name} className="flex items-center justify-between gap-3 text-sm">
                      <span>{t(`status.readiness.${name}`)}</span>
                      <Badge
                        tone={
                          c.status === "ok"
                            ? "success"
                            : c.status === "not_configured"
                              ? "warning"
                              : "danger"
                        }
                      >
                        {t(`status.readiness.values.${c.status}`)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
