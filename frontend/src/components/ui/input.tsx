import * as React from "react";
import { cn } from "@/lib/utils";

export const inputBase =
  "block min-h-touch w-full rounded-md border border-border-strong bg-surface px-3 text-base text-foreground placeholder:text-muted/80 transition-colors duration-fast disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted aria-[invalid=true]:border-danger aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-danger";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = "text", ...props }, ref) => (
  <input ref={ref} type={type} className={cn(inputBase, className)} {...props} />
));
Input.displayName = "Input";
