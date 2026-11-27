"use client";

import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

interface CheckboxFieldProps extends Omit<
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>,
  "children"
> {
  label: string;
  description?: string;
}

export const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  CheckboxFieldProps
>(({ className, label, description, id, ...props }, ref) => {
  const autoId = React.useId();
  const cid = id ?? autoId;
  return (
    <div className="flex min-h-touch items-start gap-3 py-1.5">
      <CheckboxPrimitive.Root
        ref={ref}
        id={cid}
        aria-describedby={description ? `${cid}-desc` : undefined}
        className={cn(
          "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-sm border border-border-strong bg-surface data-[state=checked]:border-primary data-[state=checked]:bg-primary disabled:opacity-60",
          className,
        )}
        {...props}
      >
        <CheckboxPrimitive.Indicator>
          <Check className="size-4 text-primary-foreground" aria-hidden="true" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      <label htmlFor={cid} className="cursor-pointer text-base leading-6">
        {label}
        {description ? (
          <span id={`${cid}-desc`} className="block text-sm text-muted">
            {description}
          </span>
        ) : null}
      </label>
    </div>
  );
});
Checkbox.displayName = "Checkbox";
