"use client";

import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import * as React from "react";
import { cn } from "@/lib/utils";

export const RadioGroup = RadioGroupPrimitive.Root;

interface RadioOptionProps {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function RadioOption({ value, label, description, disabled, className }: RadioOptionProps) {
  const id = React.useId();
  return (
    <div className={cn("flex min-h-touch items-start gap-3 py-1.5", className)}>
      <RadioGroupPrimitive.Item
        id={id}
        value={value}
        disabled={disabled}
        aria-describedby={description ? `${id}-desc` : undefined}
        className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface data-[state=checked]:border-primary disabled:opacity-60"
      >
        <RadioGroupPrimitive.Indicator className="size-3 rounded-full bg-primary" />
      </RadioGroupPrimitive.Item>
      <label
        htmlFor={id}
        className={cn("text-base leading-6", disabled ? "text-muted" : "cursor-pointer")}
      >
        {label}
        {description ? (
          <span id={`${id}-desc`} className="block text-sm text-muted">
            {description}
          </span>
        ) : null}
      </label>
    </div>
  );
}
