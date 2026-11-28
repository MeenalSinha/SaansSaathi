import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdvisorChat } from "./advisor-chat";
import type { MessageDomain } from "@/lib/api/types";

describe("AdvisorChat", () => {
  it("renders suggested prompts when message history is empty", () => {
    const handleSend = vi.fn();
    render(<AdvisorChat messages={[]} onSendMessage={handleSend} sending={false} />);

    expect(
      screen.getByText(/How can SaansSaathi assist your household today\?/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Should my elderly parents go for a morning walk tomorrow\?/i),
    ).toBeInTheDocument();
  });

  it("submits prompt when user clicks send", async () => {
    const handleSend = vi.fn();
    render(<AdvisorChat messages={[]} onSendMessage={handleSend} sending={false} />);

    const input = screen.getByLabelText("Ask assistant");
    fireEvent.change(input, { target: { value: "What is AQI today?" } });

    const sendBtn = screen.getByRole("button", { name: /Send/i });
    fireEvent.click(sendBtn);

    expect(handleSend).toHaveBeenCalledWith("What is AQI today?");
  });

  it("renders structured payload with tool executions and medical disclaimer", () => {
    const mockMessages: MessageDomain[] = [
      {
        id: "m-1",
        conversation_id: "c-1",
        role: "assistant",
        content: "Avoid morning walks.",
        structured_payload: {
          answer: "Ground-level PM2.5 peaks in early morning.",
          headline: "Routine Advisory: Avoid Early Morning Smog",
          source_refs: ["CPCB Air Quality Network"],
          limitations: [],
          follow_up_needed: false,
          safety_category: "general_environmental_guidance",
          tool_calls_executed: ["get_environment_summary", "get_daily_plan"],
          medical_disclaimer: "SaansSaathi provides environmental air quality intelligence.",
        },
        created_at: "2026-11-28T06:00:00Z",
      },
    ];

    render(<AdvisorChat messages={mockMessages} onSendMessage={vi.fn()} sending={false} />);

    expect(screen.getByText("Routine Advisory: Avoid Early Morning Smog")).toBeInTheDocument();
    expect(screen.getByText("get_environment_summary")).toBeInTheDocument();
    expect(screen.getByText("get_daily_plan")).toBeInTheDocument();
    expect(
      screen.getByText(/SaansSaathi provides environmental air quality intelligence/i),
    ).toBeInTheDocument();
  });
});
