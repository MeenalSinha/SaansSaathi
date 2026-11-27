import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClient } from "@/lib/api/client";
import { jsonResponse, renderWithProviders } from "@/test/fixtures";
import { LocationPicker } from "./location-picker";
import type { LocationValue } from "@/features/household/form-model";

const fetchMock = vi.fn();
let stableClient: ApiClient | undefined;
vi.mock("@/lib/api/browser", () => ({
  // Stable instance, like the memoised hook in production (a new object per render would loop effects).
  useApi: () =>
    (stableClient ??= new ApiClient({
      baseUrl: "http://api.test/api/v1",
      fetchImpl: ((...a: unknown[]) =>
        (fetchMock as (...x: unknown[]) => unknown)(...a)) as unknown as typeof fetch,
    })),
}));

const candidates = {
  data: {
    query: "noida",
    attribution: "x",
    results: [
      {
        provider_id: 1,
        name: "Noida",
        feature_code: "PPLA2",
        admin1: "Uttar Pradesh",
        admin2: "Gautam Buddh Nagar",
        admin3: null,
        country: "India",
        country_code: "IN",
        latitude: 28.5355161,
        longitude: 77.3910265,
        description: "Noida, Gautam Buddh Nagar, Uttar Pradesh, India",
        suggested: {
          label: "Noida",
          locality: null,
          city: "Noida",
          region: "Uttar Pradesh",
          country_code: "IN",
          precision_level: "locality",
        },
      },
      {
        provider_id: 2,
        name: "Noida",
        feature_code: "PPL",
        admin1: "Karnataka",
        admin2: "Bengaluru",
        admin3: null,
        country: "India",
        country_code: "IN",
        latitude: 12.1,
        longitude: 77.1,
        description: "Noida, Bengaluru, Karnataka, India",
        suggested: {
          label: "Noida",
          locality: null,
          city: "Bengaluru",
          region: "Karnataka",
          country_code: "IN",
          precision_level: "locality",
        },
      },
    ],
  },
  meta: {},
};

beforeEach(() => fetchMock.mockReset());

function setup(props: Partial<React.ComponentProps<typeof LocationPicker>> = {}) {
  const onChange = vi.fn();
  renderWithProviders(<LocationPicker value={null} onChange={onChange} {...props} />);
  return onChange;
}

describe("LocationPicker", () => {
  it("debounces, searches the live API, disambiguates and requires explicit confirmation", async () => {
    fetchMock.mockResolvedValue(jsonResponse(candidates));
    const onChange = setup();
    await userEvent.type(screen.getByRole("combobox"), "noida");
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(2));
    expect(fetchMock).toHaveBeenCalledTimes(1); // typed 5 characters, one debounced request
    expect(String(fetchMock.mock.calls[0]![0])).toContain("q=noida");
    expect(screen.getByText(/Karnataka/)).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole("option")[0]!);
    expect(onChange).not.toHaveBeenCalled(); // selection alone does not save
    expect(screen.getByText("Confirm this location")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Confirm location" }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        label: "Noida",
        city: "Noida",
        latitude: 28.54,
        longitude: 77.39,
        precision_level: "locality",
      }),
    );
  });

  it("does not search below the minimum length", async () => {
    setup();
    await userEvent.type(screen.getByRole("combobox"), "n");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText(/at least 2 characters/)).toBeInTheDocument();
  });

  it("shows an empty-results message", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ data: { query: "zzzz", results: [], attribution: "x" }, meta: {} }),
    );
    setup();
    await userEvent.type(screen.getByRole("combobox"), "zzzz");
    expect(await screen.findByText(/No locations match "zzzz"/)).toBeInTheDocument();
  });

  it("explains provider failure and offers manual entry", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { code: "upstream_timeout", message: "x" } }, 504),
    );
    setup();
    await userEvent.type(screen.getByRole("combobox"), "delhi");
    expect(
      await screen.findByText("Location search is unavailable right now."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: "Enter manually" })[0]!);
    expect(screen.getByLabelText(/Place name/)).toBeInTheDocument();
  });

  it("works with manual entry only, storing no coordinates", async () => {
    const onChange = setup();
    await userEvent.click(screen.getByRole("button", { name: "Enter manually" }));
    await userEvent.type(screen.getByLabelText(/Place name/), "My area");
    await userEvent.type(screen.getByLabelText(/^City/), "Gurugram");
    await userEvent.click(screen.getByRole("button", { name: "Use this location" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm location" }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ city: "Gurugram", latitude: null, longitude: null }),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never requests device permission on load, and denial does not block onboarding", async () => {
    const getCurrentPosition = vi.fn((_ok: PositionCallback, err?: PositionErrorCallback | null) =>
      err?.({ code: 1 } as GeolocationPositionError),
    );
    setup({ geolocation: { getCurrentPosition } });
    expect(getCurrentPosition).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Device location" }));
    expect(getCurrentPosition).not.toHaveBeenCalled(); // explanation first, permission only on explicit action
    await userEvent.click(screen.getByRole("button", { name: /Share approximate location/ }));
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/permission was not granted/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Search" })); // manual search still works
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("rounds device coordinates before they are ever held", async () => {
    const getCurrentPosition = vi.fn((ok: PositionCallback) =>
      ok({ coords: { latitude: 28.612345678, longitude: 77.209876543 } } as GeolocationPosition),
    );
    const onChange = setup({ geolocation: { getCurrentPosition } });
    await userEvent.click(screen.getByRole("button", { name: "Device location" }));
    await userEvent.click(screen.getByRole("button", { name: /Share approximate location/ }));
    await userEvent.type(screen.getByLabelText(/Place name/), "Home area");
    await userEvent.type(screen.getByLabelText(/^City/), "Delhi");
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm location" }));
    await act(async () => {});
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        latitude: 28.61,
        longitude: 77.21,
        precision_level: "coarse_coordinates",
      }),
    );
  });

  it("shows a saved location with its precision and lets the user change or remove it", async () => {
    const value: LocationValue = {
      label: "Sector 62",
      locality: "Sector 62",
      city: "Noida",
      region: "UP",
      country_code: "IN",
      latitude: 28.63,
      longitude: 77.37,
      precision_level: "locality",
    };
    const onChange = setup({ value, allowRemove: true });
    expect(screen.getByText(/rounded to 2 decimal places/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove saved location" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
