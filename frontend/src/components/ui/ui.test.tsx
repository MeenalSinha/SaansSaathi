import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Alert } from "./alert";
import { Button } from "./button";
import { Combobox } from "./combobox";
import { ConfirmDialog } from "./dialog";
import { Field } from "./field";
import { Input } from "./input";
import { NumberStepper } from "./number-stepper";
import { PasswordInput } from "./password-input";

describe("Field", () => {
  it("links label, hint and error to the control and announces the error", () => {
    render(
      <Field id="e" label="E-mail" hint="Used to log in" error="Enter a valid e-mail address.">
        {(p) => <Input {...p} />}
      </Field>,
    );
    const input = screen.getByLabelText("E-mail");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toContain("e-hint");
    expect(input.getAttribute("aria-describedby")).toContain("e-error");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid e-mail address.");
  });
});

describe("Button", () => {
  it("is busy and disabled while loading", () => {
    render(<Button loading>Save</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true");
  });
});

describe("PasswordInput", () => {
  it("toggles visibility with an accessible pressed control", async () => {
    render(<PasswordInput aria-label="Password" />);
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    await userEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

describe("NumberStepper", () => {
  it("respects bounds and is keyboard operable", async () => {
    const onChange = vi.fn();
    render(<NumberStepper id="a" label="Adults" value={1} min={1} max={3} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Decrease Adults" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Increase Adults" }));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});

describe("Alert", () => {
  it("uses role=alert for danger and role=status for info, with a text title (not colour alone)", () => {
    const { rerender } = render(
      <Alert tone="danger" title="Problem">
        x
      </Alert>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Problem");
    rerender(
      <Alert tone="info" title="FYI">
        x
      </Alert>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("FYI");
  });
});

describe("ConfirmDialog", () => {
  it("is an accessible modal that can be cancelled with Escape", async () => {
    const onOpenChange = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Delete?"
        description="Sure?"
        confirmLabel="Delete"
        onConfirm={() => {}}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Delete?" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
  it("disables confirmation until allowed", () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="T"
        description="D"
        confirmLabel="Go"
        confirmDisabled
        onConfirm={() => {}}
      />,
    );
    expect(screen.getByRole("button", { name: "Go" })).toBeDisabled();
  });
});

describe("Combobox", () => {
  const setup = () => {
    const onSelect = vi.fn();
    render(
      <Combobox
        id="c"
        label="Search"
        value="no"
        onValueChange={() => {}}
        options={[
          { id: "1", label: "Noida", description: "UP, India" },
          { id: "2", label: "Noida", description: "Karnataka, India" },
        ]}
        onSelect={onSelect}
        loadingLabel="Searching"
        statusMessage="2 locations found"
      />,
    );
    return onSelect;
  };
  it("supports keyboard selection with ARIA combobox semantics", async () => {
    const onSelect = setup();
    const box = screen.getByRole("combobox", { name: "Search" });
    await userEvent.click(box);
    expect(box).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenCalledWith("2");
  });
  it("lets users tell similar names apart through their descriptions", async () => {
    setup();
    await userEvent.click(screen.getByRole("combobox"));
    expect(screen.getAllByRole("option")).toHaveLength(2);
    expect(screen.getByText("Karnataka, India")).toBeInTheDocument();
  });
});
