import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClient } from "@/lib/api/client";
import { jsonResponse, renderWithProviders } from "@/test/fixtures";
import { OnboardingWizard } from "./onboarding-wizard";

const fetchMock = vi.fn();
let stableClient: ApiClient | undefined;
const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh: vi.fn() }) }));
vi.mock("@/lib/api/browser", () => ({
  // Stable instance, like the memoised hook in production (a new object per render would loop effects).
  useApi: () =>
    (stableClient ??= new ApiClient({
      baseUrl: "http://api.test/api/v1",
      fetchImpl: ((...a: unknown[]) =>
        (fetchMock as (...x: unknown[]) => unknown)(...a)) as unknown as typeof fetch,
    })),
}));

beforeEach(() => {
  fetchMock.mockReset();
  replace.mockReset();
});
const next = () => userEvent.click(screen.getByRole("button", { name: "Continue" }));

async function reachLocationStep() {
  await next(); // basics -> members
  await next(); // members -> routines
  await next(); // routines -> commute (optional, skipped)
  await next(); // commute -> budget (optional, skipped)
  await next(); // budget -> location
}

describe("OnboardingWizard", () => {
  it("starts on step 1 of 7 and keeps optional steps skippable", async () => {
    renderWithProviders(<OnboardingWizard />);
    expect(screen.getByText(/Step 1 of 7: Basics/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();
    await next();
    await next();
    await next();
    await next();
    expect(screen.getByText(/Step 5 of 7: Budget/)).toBeInTheDocument();
  });

  it("never allows zero adults and blocks an over-sized household with a clear message", async () => {
    renderWithProviders(<OnboardingWizard />);
    await next();
    expect(screen.getByRole("button", { name: "Decrease Adults" })).toBeDisabled();
    const adults = screen.getByRole("spinbutton", { name: "Adults" });
    await userEvent.clear(adults);
    await userEvent.type(adults, "20");
    await userEvent.click(screen.getByRole("button", { name: "Increase Children" }));
    await next();
    expect(await screen.findByRole("alert")).toHaveTextContent("at most 20");
    expect(screen.getByText(/Step 2 of 7/)).toBeInTheDocument();
  });

  it("requires a confirmed location before the review step", async () => {
    renderWithProviders(<OnboardingWizard />);
    await reachLocationStep();
    await next();
    expect(
      await screen.findByText("Search for and confirm a location to continue."),
    ).toBeInTheDocument();
    expect(screen.getByText(/Step 6 of 7/)).toBeInTheDocument();
  });

  it("validates commute details only when the user opts in", async () => {
    renderWithProviders(<OnboardingWizard />);
    await next();
    await next();
    await next();
    await userEvent.click(screen.getByRole("switch", { name: /add commute details/ }));
    await next();
    const alerts = await screen.findAllByRole("alert");
    expect(alerts.map((a) => a.textContent).join(" ")).toContain("Choose an option.");
    expect(screen.getByText(/Step 4 of 7/)).toBeInTheDocument();
  });

  it("goes back without losing data", async () => {
    renderWithProviders(<OnboardingWizard />);
    await userEvent.type(screen.getByLabelText(/Household name/), "Flat 4B");
    await next();
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByLabelText(/Household name/)).toHaveValue("Flat 4B");
  });

  it("saves through the API with an idempotency key and redirects", async () => {
    fetchMock.mockImplementation(async (url: URL, init: RequestInit) => {
      if (String(url).includes("locations/search")) {
        return jsonResponse({
          data: {
            query: "sector",
            attribution: "x",
            results: [
              {
                provider_id: 9,
                name: "Sector 62",
                feature_code: "PPL",
                admin1: "Uttar Pradesh",
                admin2: "Gautam Buddh Nagar",
                admin3: null,
                country: "India",
                country_code: "IN",
                latitude: 28.627,
                longitude: 77.366,
                description: "Sector 62, Noida",
                suggested: {
                  label: "Sector 62",
                  locality: "Sector 62",
                  city: "Gautam Buddh Nagar",
                  region: "Uttar Pradesh",
                  country_code: "IN",
                  precision_level: "locality",
                },
              },
            ],
          },
          meta: {},
        });
      }
      expect(init.method).toBe("POST");
      return jsonResponse({ data: {}, meta: {} }, 201);
    });
    renderWithProviders(<OnboardingWizard />);
    await reachLocationStep();
    await userEvent.type(screen.getByRole("combobox"), "sector");
    await userEvent.click((await screen.findAllByRole("option"))[0]!);
    await userEvent.click(screen.getByRole("button", { name: "Confirm location" }));
    await next();
    expect(screen.getByText(/Step 7 of 7: Review/)).toBeInTheDocument();
    expect(screen.getByText(/What we collect, and why/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save household" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/overview"));
    const post = fetchMock.mock.calls.find((c) => (c[1] as RequestInit).method === "POST")!;
    const body = JSON.parse((post[1] as RequestInit).body as string);
    expect(body.client_request_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(body.location).toMatchObject({ confirmed: true, latitude: 28.63, longitude: 77.37 });
    expect(body.member_groups).toEqual({ adults: 1, children: 0, older_adults: 0 });
  });

  it("surfaces a save failure without navigating", async () => {
    fetchMock.mockImplementation(async (url: URL) => {
      if (String(url).includes("locations/search"))
        return jsonResponse({
          data: {
            query: "s",
            attribution: "x",
            results: [
              {
                provider_id: 9,
                name: "Sector 62",
                feature_code: "PPL",
                admin1: null,
                admin2: null,
                admin3: null,
                country: "India",
                country_code: "IN",
                latitude: 28.6,
                longitude: 77.3,
                description: "Sector 62",
                suggested: {
                  label: "Sector 62",
                  locality: null,
                  city: "Noida",
                  region: null,
                  country_code: "IN",
                  precision_level: "locality",
                },
              },
            ],
          },
          meta: {},
        });
      return jsonResponse(
        { error: { code: "service_unavailable", message: "internal db detail" } },
        503,
      );
    });
    renderWithProviders(<OnboardingWizard />);
    await reachLocationStep();
    await userEvent.type(screen.getByRole("combobox"), "se");
    await userEvent.click((await screen.findAllByRole("option"))[0]!);
    await userEvent.click(screen.getByRole("button", { name: "Confirm location" }));
    await next();
    await userEvent.click(screen.getByRole("button", { name: "Save household" }));
    expect(await screen.findByText(/could not be saved/)).toBeInTheDocument();
    expect(screen.queryByText(/internal db detail/)).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});
