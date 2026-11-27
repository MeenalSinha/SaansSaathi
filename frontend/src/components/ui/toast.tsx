"use client";

import { CheckCircle2, Info, OctagonAlert, X } from "lucide-react";
import * as React from "react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Tone = "success" | "danger" | "info";
interface ToastItem {
  id: number;
  tone: Tone;
  message: string;
}
interface ToastContextValue {
  notify: (message: string, tone?: Tone) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);
const DISMISS_AFTER_MS = 7000;
const icons = { success: CheckCircle2, danger: OctagonAlert, info: Info };

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const counter = React.useRef(0);

  const dismiss = React.useCallback(
    (id: number) => setItems((cur) => cur.filter((i) => i.id !== id)),
    [],
  );
  const notify = React.useCallback(
    (message: string, tone: Tone = "info") => {
      const id = ++counter.current;
      setItems((cur) => [...cur, { id, tone, message }]);
      setTimeout(() => dismiss(id), DISMISS_AFTER_MS);
    },
    [dismiss],
  );
  const value = React.useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4 sm:w-96"
      >
        {items.map((item) => {
          const Icon = icons[item.tone];
          return (
            <div
              key={item.id}
              role={item.tone === "danger" ? "alert" : "status"}
              className={cn(
                "pointer-events-auto flex w-full items-start gap-3 rounded-md border bg-surface p-3 text-sm shadow-raised",
                item.tone === "danger"
                  ? "border-danger"
                  : item.tone === "success"
                    ? "border-success"
                    : "border-info",
              )}
            >
              <Icon
                className={cn(
                  "mt-0.5 size-5 shrink-0",
                  item.tone === "danger"
                    ? "text-danger"
                    : item.tone === "success"
                      ? "text-success"
                      : "text-info",
                )}
                aria-hidden="true"
              />
              <p className="flex-1">{item.message}</p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label={t("common.dismiss")}
                className="-m-2 flex size-11 items-center justify-center rounded-md text-muted hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
