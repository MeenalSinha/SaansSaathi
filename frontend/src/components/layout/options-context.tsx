"use client";

import * as React from "react";
import type { OptionsOut } from "@/lib/api/types";

const OptionsContext = React.createContext<OptionsOut | null>(null);

export function OptionsProvider({
  options,
  children,
}: {
  options: OptionsOut;
  children: React.ReactNode;
}) {
  return <OptionsContext.Provider value={options}>{children}</OptionsContext.Provider>;
}

export function useOptions(): OptionsOut {
  const ctx = React.useContext(OptionsContext);
  if (!ctx) throw new Error("useOptions must be used within OptionsProvider");
  return ctx;
}
