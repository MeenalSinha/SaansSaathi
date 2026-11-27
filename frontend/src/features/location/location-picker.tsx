"use client";

import { LocateFixed, MapPin, Trash2 } from "lucide-react";
import * as React from "react";
import { useOptions } from "@/components/layout/options-context";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { useApi } from "@/lib/api/browser";
import { api } from "@/lib/api/endpoints";
import { describeApiError } from "@/lib/api/messages";
import type { LocationCandidate } from "@/lib/api/types";
import { t } from "@/lib/i18n";
import type { LocationValue } from "@/features/household/form-model";

const DEBOUNCE_MS = 350;
const KM_PER_DEGREE = 111;

type Mode = "search" | "device" | "manual";
interface Pending {
  value: LocationValue;
}

export function precisionText(value: LocationValue, decimals: number): string {
  if (value.precision_level === "coarse_coordinates")
    return t("location.precision.coarse_coordinates", { decimals });
  return value.latitude === null
    ? t("location.precision.locality_manual")
    : t("location.precision.locality", { decimals });
}

function describe(v: LocationValue): string {
  return [v.locality, v.city, v.region, v.country_code]
    .filter((x, i, arr) => x && arr.indexOf(x) === i)
    .join(", ");
}

interface Props {
  value: LocationValue | null;
  onChange: (value: LocationValue | null) => void;
  error?: string;
  /** Test seam; defaults to navigator.geolocation. */
  geolocation?: Pick<Geolocation, "getCurrentPosition"> | null;
  allowRemove?: boolean;
}

export function LocationPicker({ value, onChange, error, geolocation, allowRemove }: Props) {
  const options = useOptions();
  const client = useApi();
  const decimals = options.coordinate_decimals;
  const km = Math.max(1, Math.round(KM_PER_DEGREE / 10 ** decimals));

  const [mode, setMode] = React.useState<Mode>("search");
  const [changing, setChanging] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [results, setResults] = React.useState<LocationCandidate[]>([]);
  const [searched, setSearched] = React.useState<string | null>(null);
  const [searchError, setSearchError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<Pending | null>(null);
  const [removeOpen, setRemoveOpen] = React.useState(false);

  const trimmed = query.trim();
  const tooShort = trimmed.length > 0 && trimmed.length < options.geocoding_min_query_length;

  // Debounced, cancellable live search against the real geocoding provider (via the backend).
  React.useEffect(() => {
    if (mode !== "search" || trimmed.length < options.geocoding_min_query_length) {
      setResults([]);
      setSearched(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setSearchError(null);
    const timer = setTimeout(async () => {
      try {
        const res = await api.searchLocations(client, trimmed, controller.signal);
        setResults(res.results);
        setSearched(res.query);
        setLoading(false);
      } catch (e) {
        if (e instanceof ApiError && e.kind === "cancelled") return;
        setResults([]);
        setSearched(null);
        setSearchError(describeApiError(e));
        setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, mode, client, options.geocoding_min_query_length]);

  function pick(id: string) {
    const c = results.find((r) => String(r.provider_id) === id);
    if (!c) return;
    const rounded = (n: number) => Number(n.toFixed(decimals));
    setPending({
      value: {
        label: c.suggested.label,
        locality: c.suggested.locality,
        city: c.suggested.city,
        region: c.suggested.region,
        country_code: c.suggested.country_code,
        latitude: rounded(c.latitude),
        longitude: rounded(c.longitude),
        precision_level: "locality",
      },
    });
  }

  function confirm() {
    if (!pending) return;
    onChange(pending.value);
    setPending(null);
    setChanging(false);
    setQuery("");
    setResults([]);
  }

  if (value && !changing) {
    return (
      <div className="space-y-3">
        <div className="rounded-md border border-border bg-primary-soft/50 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <MapPin className="size-4" aria-hidden="true" />
            {t("location.confirmedTitle")}
          </p>
          <p className="mt-1 text-lg font-medium">{value.label}</p>
          <p className="text-sm text-muted">{describe(value)}</p>
          <p className="mt-2 text-sm">
            <span className="font-medium">{t("location.precision.label")}:</span>{" "}
            {precisionText(value, decimals)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setChanging(true)}>
            {t("location.change")}
          </Button>
          {allowRemove ? (
            <Button variant="ghost" onClick={() => setRemoveOpen(true)}>
              <Trash2 className="size-4" aria-hidden="true" />
              {t("location.remove")}
            </Button>
          ) : null}
        </div>
        <ConfirmDialog
          open={removeOpen}
          onOpenChange={setRemoveOpen}
          title={t("location.removeTitle")}
          description={t("location.removeBody")}
          confirmLabel={t("common.remove")}
          onConfirm={() => {
            onChange(null);
            setRemoveOpen(false);
          }}
        />
      </div>
    );
  }

  if (pending) {
    return (
      <div
        className="space-y-4 rounded-md border border-border-strong bg-surface p-4"
        role="group"
        aria-labelledby="loc-confirm-title"
      >
        <h3 id="loc-confirm-title" className="font-sans text-base font-semibold">
          {t("location.confirmTitle")}
        </h3>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">{t("location.fields.label")}</dt>
            <dd className="font-medium">{pending.value.label}</dd>
          </div>
          <div>
            <dt className="text-muted">{t("location.fields.city")}</dt>
            <dd className="font-medium">{pending.value.city}</dd>
          </div>
          {pending.value.locality ? (
            <div>
              <dt className="text-muted">{t("location.fields.locality")}</dt>
              <dd className="font-medium">{pending.value.locality}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-muted">{t("location.fields.region")}</dt>
            <dd className="font-medium">{pending.value.region ?? t("common.notProvided")}</dd>
          </div>
          <div>
            <dt className="text-muted">{t("location.fields.country")}</dt>
            <dd className="font-medium">{pending.value.country_code}</dd>
          </div>
        </dl>
        <p className="text-sm text-muted">{t("location.confirmBody", { km })}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={confirm}>{t("location.confirmAction")}</Button>
          <Button variant="secondary" onClick={() => setPending(null)}>
            {t("location.chooseDifferent")}
          </Button>
        </div>
      </div>
    );
  }

  const status = tooShort
    ? t("location.tooShort", { min: options.geocoding_min_query_length })
    : searched !== null
      ? results.length === 0
        ? t("location.noResults", { query: searched })
        : t("location.results", { count: results.length })
      : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("location.modeGroup")}>
        {(["search", "device", "manual"] as const).map((m) => (
          <Button
            key={m}
            size="sm"
            variant={mode === m ? "primary" : "secondary"}
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
          >
            {t(`location.modes.${m}`)}
          </Button>
        ))}
      </div>

      {mode === "search" ? (
        <div className="space-y-3">
          <Combobox
            id="location-search"
            label={t("location.searchLabel")}
            hint={t("location.searchHint")}
            value={query}
            onValueChange={setQuery}
            options={results.map((r) => ({
              id: String(r.provider_id),
              label: r.name,
              description: r.description,
            }))}
            onSelect={pick}
            loading={loading}
            loadingLabel={t("location.searching")}
            statusMessage={status}
            error={error}
          />
          {searchError ? (
            <Alert
              tone="warning"
              title={t("location.providerFailed")}
              actions={
                <Button size="sm" variant="secondary" onClick={() => setMode("manual")}>
                  {t("location.manual.action")}
                </Button>
              }
            >
              {searchError} {t("location.providerFailedHint")}
            </Alert>
          ) : null}
          <p className="text-xs text-muted">{t("location.attribution")}</p>
        </div>
      ) : null}

      {mode === "device" ? (
        <DeviceLocation
          geolocation={geolocation}
          decimals={decimals}
          km={km}
          onReady={setPending}
        />
      ) : null}
      {mode === "manual" ? <ManualLocation onReady={setPending} /> : null}

      {changing && value ? (
        <Button variant="ghost" onClick={() => setChanging(false)}>
          {t("common.cancel")}
        </Button>
      ) : null}
      {error && mode !== "search" ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function DeviceLocation({
  geolocation,
  decimals,
  km,
  onReady,
}: {
  geolocation?: Props["geolocation"];
  decimals: number;
  km: number;
  onReady: (p: Pending) => void;
}) {
  const [state, setState] = React.useState<
    "idle" | "waiting" | "denied" | "unavailable" | "unsupported" | "named"
  >("idle");
  const [coords, setCoords] = React.useState<{ lat: number; lon: number } | null>(null);
  const [label, setLabel] = React.useState("");
  const [city, setCity] = React.useState("");
  const geo =
    geolocation === undefined
      ? typeof navigator !== "undefined"
        ? navigator.geolocation
        : null
      : geolocation;

  // Permission is requested only from this explicit button press, never on page load.
  function request() {
    if (!geo) return setState("unsupported");
    setState("waiting");
    geo.getCurrentPosition(
      (pos) => {
        // Precise coordinates are rounded immediately and never leave this component unrounded.
        const r = (n: number) => Number(n.toFixed(decimals));
        setCoords({ lat: r(pos.coords.latitude), lon: r(pos.coords.longitude) });
        setState("named");
      },
      (err) => setState(err.code === 1 ? "denied" : "unavailable"),
      { enableHighAccuracy: false, maximumAge: 600_000, timeout: 10_000 },
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">{t("location.device.explain", { km })}</p>
      {state === "idle" ||
      state === "waiting" ||
      state === "denied" ||
      state === "unavailable" ||
      state === "unsupported" ? (
        <Button variant="secondary" onClick={request} loading={state === "waiting"}>
          <LocateFixed className="size-4" aria-hidden="true" />
          {state === "waiting" ? t("location.device.waiting") : t("location.device.action")}
        </Button>
      ) : null}
      {state === "denied" ? <Alert tone="info">{t("location.device.denied")}</Alert> : null}
      {state === "unavailable" ? (
        <Alert tone="warning">{t("location.device.unavailable")}</Alert>
      ) : null}
      {state === "unsupported" ? (
        <Alert tone="info">{t("location.device.unsupported")}</Alert>
      ) : null}
      {state === "named" && coords ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!label.trim() || !city.trim()) return;
            onReady({
              value: {
                label: label.trim(),
                locality: null,
                city: city.trim(),
                region: null,
                country_code: "IN",
                latitude: coords.lat,
                longitude: coords.lon,
                precision_level: "coarse_coordinates",
              },
            });
          }}
        >
          <Field
            id="device-label"
            label={t("location.fields.label")}
            hint={t("location.device.labelHint")}
            required
          >
            {(p) => (
              <Input
                {...p}
                value={label}
                maxLength={80}
                onChange={(e) => setLabel(e.target.value)}
              />
            )}
          </Field>
          <Field
            id="device-city"
            label={t("location.fields.city")}
            hint={t("location.device.cityHint")}
            required
          >
            {(p) => (
              <Input
                {...p}
                value={city}
                maxLength={120}
                onChange={(e) => setCity(e.target.value)}
              />
            )}
          </Field>
          <Button type="submit" disabled={!label.trim() || !city.trim()}>
            {t("common.continue")}
          </Button>
        </form>
      ) : null}
    </div>
  );
}

function ManualLocation({ onReady }: { onReady: (p: Pending) => void }) {
  const [label, setLabel] = React.useState("");
  const [city, setCity] = React.useState("");
  const [region, setRegion] = React.useState("");
  const [country, setCountry] = React.useState("IN");
  const valid = label.trim() && city.trim() && /^[A-Za-z]{2}$/.test(country);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onReady({
          value: {
            label: label.trim(),
            locality: null,
            city: city.trim(),
            region: region.trim() || null,
            country_code: country.toUpperCase(),
            latitude: null,
            longitude: null,
            precision_level: "locality",
          },
        });
      }}
    >
      <p className="text-sm text-muted">{t("location.manual.explain")}</p>
      <Field id="manual-label" label={t("location.fields.label")} required>
        {(p) => (
          <Input {...p} value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} />
        )}
      </Field>
      <Field id="manual-city" label={t("location.fields.city")} required>
        {(p) => (
          <Input {...p} value={city} maxLength={120} onChange={(e) => setCity(e.target.value)} />
        )}
      </Field>
      <Field id="manual-region" label={t("location.fields.region")} optional>
        {(p) => (
          <Input
            {...p}
            value={region}
            maxLength={120}
            onChange={(e) => setRegion(e.target.value)}
          />
        )}
      </Field>
      <Field id="manual-country" label={t("location.fields.country")} required>
        {(p) => (
          <Input
            {...p}
            value={country}
            maxLength={2}
            onChange={(e) => setCountry(e.target.value)}
          />
        )}
      </Field>
      <Button type="submit" disabled={!valid}>
        {t("location.manual.submit")}
      </Button>
    </form>
  );
}
