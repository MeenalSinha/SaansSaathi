"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import * as React from "react";
import { cn } from "@/lib/utils";

interface ToggleProps extends React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> {
  label: string;
  description?: string;
}

export const Toggle = React.forwardRef<React.ElementRef<typeof SwitchPrimitive.Root>, ToggleProps>(
  ({ className, label, description, id, ...props }, ref) => {
    const autoId = React.useId();
    const sid = id ?? autoId;
    return (
      <div className="flex min-h-touch items-center justify-between gap-4 py-1.5">
        <label htmlFor={sid} className="cursor-pointer text-base leading-6">
          {label}
          {description ? <span className="block text-sm text-muted">{description}</span> : null}
        </label>
        <SwitchPrimitive.Root
          ref={ref}
          id={sid}
          className={cn(
            "relative h-7 w-12 shrink-0 rounded-full border border-border-strong bg-surface-muted transition-colors duration-fast data-[state=checked]:border-primary data-[state=checked]:bg-primary",
            className,
          )}
          {...props}
        >
          <SwitchPrimitive.Thumb className="block size-5 translate-x-0.5 rounded-full bg-surface shadow-card transition-transform duration-fast data-[state=checked]:translate-x-6 data-[state=unchecked]:bg-muted" />
        </SwitchPrimitive.Root>
      </div>
    );
  },
);
Toggle.displayName = "Toggle";
