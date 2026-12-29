// @vitest-environment jsdom
import React from "react";
import { it, expect, vi, afterEach, beforeAll } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Editor from "./Editor";
import { saveReading } from "../service";
vi.mock("../service", () => ({ saveReading: vi.fn() }));
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
function setup() {
  const saved = vi.fn();
  render(
    <Editor
      item={{ day: "2025-02-01", slot: 0 }}
      saved={saved}
      notify={vi.fn()}
      close={vi.fn()}
    />,
  );
  return {
    saved,
    input: screen.getByRole("textbox", { name: /Glucose value/ }),
    submit: screen.getByRole("button", { name: "Save reading" }),
  };
}
it.each(["", "39", "601", "45.5"])('rejects invalid glucose "%s"', (value) => {
  const { input, submit } = setup();
  fireEvent.change(input, { target: { value } });
  fireEvent.click(submit);
  expect(screen.getByRole("alert").textContent).toBe(
    value
      ? "Value must be between 40 and 600 mg/dl."
      : "Please enter a glucose value.",
  );
  expect(saveReading).not.toHaveBeenCalled();
});
it("rejects a future date even if entered manually", () => {
  const { input, submit } = setup();
  fireEvent.change(input, { target: { value: "90" } });
  fireEvent.change(screen.getByLabelText("Date"), {
    target: { value: "2999-02-01" },
  });
  fireEvent.click(submit);
  expect(screen.getByRole("alert").textContent).toBe(
    "Date cannot be in the future.",
  );
  expect(saveReading).not.toHaveBeenCalled();
});
it.each([
  "You already have an After lunch reading for this date.",
  "You can add only 4 readings per day.",
])("keeps the form open on conflict: %s", async (message) => {
  saveReading.mockRejectedValueOnce(Error(message));
  const { input, submit, saved } = setup();
  const user = userEvent.setup();
  await user.click(screen.getByLabelText(/After lunch/));
  await user.type(input, "120");
  await user.click(submit);
  expect(await screen.findByText(message)).toBeTruthy();
  expect(saveReading).toHaveBeenCalledWith(undefined, {
    slot: 2,
    day: "2025-02-01",
    value: "120",
    tags: [],
    notes: "",
  });
  expect(saved).not.toHaveBeenCalled();
});
it("submits a valid boundary reading with Enter", async () => {
  const { input, saved } = setup();
  await userEvent.type(input, "600{Enter}");
  expect(saved).toHaveBeenCalledWith("2025-02-01", "Reading added");
});
// Simulating the clock also verifies that past dates unlock all four slots.
it.each([
  [4, -1],
  [5, 0],
  [9, 1],
  [13, 2],
  [19, 3],
])("limits the form at hour %i", (hour, allowed) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    vi.setSystemTime(new Date(2026, 2, 9, hour, 0));
    render(<Editor item={{ day: "2026-03-09", slot: 0 }} />);
    const choices = screen.getAllByRole("radio");
    choices.forEach((input, index) =>
      expect(input.disabled).toBe(index > allowed),
    );
    expect(screen.getByRole("button", { name: "Save reading" }).disabled).toBe(
      allowed === -1,
    );
    if (hour === 13) {
      expect(choices[0].checked).toBe(true);
      fireEvent.click(choices[2]);
      fireEvent.click(choices[0]);
      expect(choices[0].checked).toBe(true);
    }
    fireEvent.change(screen.getByLabelText("Date"), {
      target: { value: "2026-03-08" },
    });
    expect(choices.every((input) => !input.disabled)).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});
