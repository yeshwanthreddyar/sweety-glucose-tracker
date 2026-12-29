// @vitest-environment jsdom
import React from "react";
import { it, expect } from "vitest";
import { screen, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UnitsProvider, Value } from "./Units";
it("converts for display and preserves original mg/dl", async () => {
  const user = userEvent.setup();
  render(
    <UnitsProvider>
      <output>
        <Value value={126} />
      </output>
    </UnitsProvider>,
  );
  const btn = screen.getByRole("button", { name: "Use mmol/L" });
  await user.click(btn);
  expect(screen.getByRole("status").textContent).toBe("7.0 mmol/L");
  await user.click(btn);
  expect(screen.getByRole("status").textContent).toBe("126 mg/dl");
});
