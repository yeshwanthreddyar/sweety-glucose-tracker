// @vitest-environment jsdom
import { it, vi, expect, afterEach } from "vitest";
import { renderHook, act, cleanup } from "@testing-library/react";
import { useReadingWindow } from "./useWindow";
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
it("rolls to a new day and unlocks every slot without remounting", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 59, 999));
  const { result } = renderHook(useReadingWindow);
  expect(result.current).toEqual({ today: "2026-12-31", active: 3 });
  act(() => vi.advanceTimersByTime(1));
  expect(result.current).toEqual({ today: "2027-01-01", active: -1 });
  for (const [hours, slot] of [
    [5, 0],
    [4, 1],
    [4, 2],
    [6, 3],
    [5, -1],
  ]) {
    act(() => vi.advanceTimersByTime(hours * 3600000 - 1));
    expect(result.current.active).toBe(slot === -1 ? 3 : slot - 1);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.active).toBe(slot);
  }
  expect(result.current.today).toBe("2027-01-02");
});
it("catches up after a tab was suspended overnight", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 15, 22));
  const { result } = renderHook(useReadingWindow);
  vi.setSystemTime(new Date(2026, 2, 16, 9, 30));
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  expect(result.current).toEqual({ today: "2026-03-16", active: 1 });
});
