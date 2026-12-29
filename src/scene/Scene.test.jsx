// @vitest-environment jsdom
import React from "react";
import { afterEach, it, expect, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { phaseAt, useScene } from "./useScene";
import { SceneControl } from "./Sky";
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.restoreAllMocks();
});
it.each([
  [0, "Night"],
  [4, "Night"],
  [5, "Morning"],
  [11, "Morning"],
  [12, "Day"],
  [16, "Day"],
  [17, "Sunset"],
  [19, "Sunset"],
  [20, "Night"],
  [23, "Night"],
])("maps local hour %i to %s", (h, expected) =>
  expect(phaseAt(h)).toBe(expected),
);
function Preview() {
  const settings = useScene();
  return (
    <>
      <SceneControl settings={settings} />
      <p>{settings.greeting}</p>
    </>
  );
}
it("uses local time, preserves manual choice on remount and returns to Auto", async () => {
  vi.spyOn(Date.prototype, "getHours").mockReturnValue(8);
  const user = userEvent.setup();
  const { unmount } = render(<Preview />);
  expect(screen.getByText("Good morning")).toBeTruthy();
  await user.selectOptions(screen.getByLabelText("Scene"), "Night");
  expect(screen.getByText("Good night")).toBeTruthy();
  unmount();
  render(<Preview />);
  expect(screen.getByLabelText("Scene").value).toBe("Night");
  await user.selectOptions(screen.getByLabelText("Scene"), "Auto");
  expect(screen.getByText("Good morning")).toBeTruthy();
});
