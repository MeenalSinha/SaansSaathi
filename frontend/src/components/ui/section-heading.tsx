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
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <Tag className={Tag === "h1" ? "text-3xl font-semibold" : "text-2xl font-semibold"}>
          {title}
        </Tag>
        {description ? <p className="max-w-prose text-muted">{description}</p> : null}
      </div>
      {actions}
    </div>
  );
}
