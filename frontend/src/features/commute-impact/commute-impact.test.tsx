import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CommuteComparator } from "./commute-comparator";
import { ExposureSimulator } from "./exposure-simulator";

describe("CommuteComparator", () => {
  it("calculates emissions avoided and cost savings for standard 15km car to metro shift", () => {
    render(<CommuteComparator />);

    // 15km * 10 trips * 50 weeks = 7500 km
    // Petrol Car (142 g/km) to Metro (14.2 g/km) -> ~958.5 kg CO2 avoided
    expect(screen.getByText("958.5 kg")).toBeInTheDocument();
    expect(screen.getByText("183.8 g")).toBeInTheDocument();
    expect(screen.getByText("₹45,000")).toBeInTheDocument();
  });

  it("updates calculations when distance is changed", () => {
    render(<CommuteComparator />);

    const distanceInput = screen.getByLabelText("One-way commute distance");
    fireEvent.change(distanceInput, { target: { value: "30" } });

    // 30km * 10 trips * 50 weeks = 15,000 km -> 1917 kg CO2
    expect(screen.getByText("1,917 kg")).toBeInTheDocument();
  });
});

describe("ExposureSimulator", () => {
  it("computes total exposure proxy and time-weighted average PM2.5", () => {
    render(<ExposureSimulator />);

    // Default: 2h*220 + 12h*30 + 8h*75 + 2h*45 = 440 + 360 + 600 + 90 = 1490 ug.h/m3 over 24h
    // TWA: 1490 / 24 = ~62.1 ug/m3
    expect(screen.getByText("1,490")).toBeInTheDocument();
    expect(screen.getByText(/62.1/)).toBeInTheDocument();
    expect(screen.getByText(/Scientific Methodology Note:/i)).toBeInTheDocument();
  });
});
