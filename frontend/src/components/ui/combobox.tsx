"use client";

import { Search } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";
import { inputBase } from "./input";

export interface ComboOption {
  id: string;
  label: string;
  description?: string;
}

interface Props {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: ComboOption[];
  onSelect: (id: string) => void;
  loading?: boolean;
  statusMessage?: string;
  error?: string;
  loadingLabel: string;
}

/** WAI-ARIA 1.2 combobox with a listbox popup. Filtering is done by the caller (live search). */
export function Combobox({
  id,
  label,
  hint,
  value,
  onValueChange,
  options,
  onSelect,
  loading,
  statusMessage,
  error,
  loadingLabel,
}: Props) {
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(-1);
  const listId = `${id}-listbox`;
  const showList = open && options.length > 0;

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(options.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter" && showList && active >= 0) {
      e.preventDefault();
      const opt = options[active];
      if (opt) {
        onSelect(opt.id);
        setOpen(false);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          id={id}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? `${id}-opt-${active}` : undefined}
          aria-describedby={hint ? `${id}-hint` : undefined}
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          value={value}
          onChange={(e) => {
            onValueChange(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          className={cn(inputBase, "pl-9")}
        />
        {showList ? (
          <ul
            id={listId}
            role="listbox"
            aria-label={label}
            className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-md border border-border-strong bg-surface shadow-raised"
          >
            {options.map((opt, i) => (
              <li
                key={opt.id}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelect(opt.id);
                  setOpen(false);
                }}
                className={cn(
                  "min-h-touch cursor-pointer px-3 py-2",
                  i === active ? "bg-primary-soft" : "hover:bg-surface-muted",
                )}
              >
                <span className="block font-medium">{opt.label}</span>
                {opt.description ? (
                  <span className="block text-sm text-muted">{opt.description}</span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div aria-live="polite" className="min-h-5 text-sm text-muted">
        {loading ? <Spinner label={loadingLabel} /> : statusMessage}
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
