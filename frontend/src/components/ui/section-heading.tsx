import * as React from "react";

export function SectionHeading({
  title,
  description,
  actions,
  as: Tag = "h1",
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  as?: "h1" | "h2";
}) {
  return (
    <div className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <Tag
          className={
            Tag === "h1"
              ? "font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-foreground"
              : "font-serif text-xl sm:text-2xl font-semibold tracking-tight text-foreground"
          }
        >
          {title}
        </Tag>
        {description ? (
          <p className="max-w-prose text-sm text-muted leading-relaxed">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}
