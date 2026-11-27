import { Activity, CalendarCheck, Check, Clock, Leaf, ShieldCheck, Wind, Home } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { t, tList } from "@/lib/i18n";

interface Benefit {
  title: string;
  body: string;
}
interface Step {
  title: string;
  body: string;
  status: "available" | "planned";
}
const BENEFIT_ICONS = [Wind, CalendarCheck, ShieldCheck, Home, Leaf, Activity];

export default function LandingPage() {
  const benefits = tList<Benefit>("landing.benefits.items");
  const steps = tList<Step>("landing.how.steps");
  return (
    <div>
      <a href="#main" className="skip-link">
        {t("common.skipToContent")}
      </a>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-header max-w-content items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label={t("brand.name")}>
            <BrandMark />
          </Link>
          <nav
            aria-label={t("common.primaryNavigation")}
            className="flex items-center gap-1 sm:gap-3"
          >
            <a
              href="#how"
              className="hidden rounded-md px-3 py-2 text-sm hover:bg-surface-muted md:block"
            >
              {t("landing.nav.how")}
            </a>
            <a
              href="#privacy"
              className="hidden rounded-md px-3 py-2 text-sm hover:bg-surface-muted md:block"
            >
              {t("landing.nav.privacy")}
            </a>
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">{t("landing.nav.login")}</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/signup">{t("landing.nav.signup")}</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="relative overflow-hidden border-b border-border">
          <ContourBackdrop />
          <div className="relative mx-auto max-w-content px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">
              {t("landing.hero.eyebrow")}
            </p>
            <h1 className="mt-4 max-w-3xl text-4xl font-semibold sm:text-5xl sm:leading-[1.1]">
              {t("landing.hero.title")}
            </h1>
            <p className="mt-5 max-w-prose text-lg text-muted">{t("landing.hero.body")}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/signup">{t("landing.hero.primary")}</Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/login">{t("landing.hero.secondary")}</Link>
              </Button>
            </div>
            <p className="mt-8 font-serif text-lg italic text-primary">{t("brand.tagline")}</p>
          </div>
        </section>

        <section
          className="mx-auto max-w-content px-4 py-16 sm:px-6 lg:px-8"
          aria-labelledby="benefits-title"
        >
          <h2 id="benefits-title" className="text-3xl font-semibold">
            {t("landing.benefits.title")}
          </h2>
          <p className="mt-3 max-w-prose text-muted">{t("landing.benefits.lead")}</p>
          <ul className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {benefits.map((b, i) => {
              const Icon = BENEFIT_ICONS[i % BENEFIT_ICONS.length] ?? Wind;
              return (
                <li key={b.title} className="flex gap-4 border-t border-border pt-5">
                  <Icon className="mt-1 size-6 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <h3 className="font-sans text-base font-semibold">{b.title}</h3>
                    <p className="mt-1 text-sm text-muted">{b.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="how" className="border-y border-border bg-surface" aria-labelledby="how-title">
          <div className="mx-auto max-w-content px-4 py-16 sm:px-6 lg:px-8">
            <h2 id="how-title" className="text-3xl font-semibold">
              {t("landing.how.title")}
            </h2>
            <p className="mt-3 max-w-prose text-muted">{t("landing.how.lead")}</p>
            <ol className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {steps.map((s, i) => (
                <li key={s.title} className="rounded-lg border border-border bg-background p-5">
                  <div className="flex items-center justify-between">
                    <span
                      className="font-serif text-2xl font-semibold text-primary"
                      aria-hidden="true"
                    >
                      {i + 1}
                    </span>
                    <span
                      className={
                        s.status === "available"
                          ? "inline-flex items-center gap-1 rounded-sm border border-success/40 bg-success-soft px-2 py-0.5 text-xs font-semibold text-success"
                          : "inline-flex items-center gap-1 rounded-sm border border-border-strong bg-surface-muted px-2 py-0.5 text-xs font-semibold"
                      }
                    >
                      {s.status === "available" ? (
                        <Check className="size-3.5" aria-hidden="true" />
                      ) : (
                        <Clock className="size-3.5" aria-hidden="true" />
                      )}
                      {s.status === "available"
                        ? t("landing.how.availableNow")
                        : t("landing.how.planned")}
                    </span>
                  </div>
                  <h3 className="mt-3 font-sans text-base font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="privacy"
          className="mx-auto max-w-content px-4 py-16 sm:px-6 lg:px-8"
          aria-labelledby="privacy-title"
        >
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <h2 id="privacy-title" className="text-3xl font-semibold">
                {t("landing.privacy.title")}
              </h2>
              <ul className="mt-6 space-y-3">
                {tList<string>("landing.privacy.items").map((item) => (
                  <li key={item} className="flex gap-3">
                    <Check className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="self-start rounded-lg border border-warning/40 bg-warning-soft p-6">
              <p className="text-sm">{t("brand.disclaimer")}</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-content flex-col gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>{t("landing.footer.rights")}</p>
          <Link href="/status" className="underline underline-offset-4 hover:text-foreground">
            {t("landing.footer.status")}
          </Link>
        </div>
      </footer>
    </div>
  );
}

/** Decorative contour lines; purely visual, hidden from assistive technology. */
function ContourBackdrop() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute -right-24 top-0 h-full w-[46rem] max-w-none text-primary/10"
      viewBox="0 0 600 500"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      {Array.from({ length: 11 }, (_, i) => (
        <path
          key={i}
          d={`M-20 ${60 + i * 38} C 120 ${10 + i * 38}, 220 ${130 + i * 34}, 330 ${70 + i * 36} S 520 ${20 + i * 40}, 640 ${80 + i * 34}`}
        />
      ))}
    </svg>
  );
}
