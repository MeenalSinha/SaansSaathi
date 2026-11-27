import { CheckCircle2, Circle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { HouseholdOut } from "@/lib/api/types";
import { t } from "@/lib/i18n";

export function CompletionCard({ completion }: { completion: HouseholdOut["completion"] }) {
  const all = [...completion.completed, ...completion.missing];
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{t("household.completion.title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 py-5">
        <div>
          <p className="text-sm font-medium">
            {t("household.completion.percent", { percent: completion.percent })}
          </p>
          <div
            className="mt-2 h-2 rounded-full bg-border"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={completion.percent}
            aria-label={t("household.completion.title")}
          >
            <div
              className="h-2 rounded-full bg-primary"
              style={{ width: `${completion.percent}%` }}
            />
          </div>
        </div>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {all.map((key) => {
            const done = completion.completed.includes(key);
            const Icon = done ? CheckCircle2 : Circle;
            return (
              <li key={key} className="flex items-center gap-2">
                <Icon
                  className={done ? "size-4 text-success" : "size-4 text-muted"}
                  aria-hidden="true"
                />
                <span>{t(`household.completion.items.${key}`)}</span>
                <span className="text-muted">
                  ({done ? t("household.completion.done") : t("household.completion.todo")})
                </span>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
