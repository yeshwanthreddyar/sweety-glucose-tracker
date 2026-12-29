import { useEffect, useState } from "react";
import { currentSlot, iso, slotHours } from "../../domain";
function snapshot(now) {
  return { today: iso(now), active: currentSlot(now) };
}
export function useReadingWindow() {
  const [state, set] = useState(() => snapshot(new Date()));
  useEffect(() => {
    let timer;
    function sync() {
      clearTimeout(timer);
      const now = new Date();
      const next = snapshot(now);
      set((old) =>
        old.today === next.today && old.active === next.active ? old : next,
      );
      // Use local calendar boundaries so daylight-saving changes don't shift the schedule.
      const boundary = new Date(now);
      boundary.setHours(slotHours[next.active + 1] ?? 24, 0, 0, 0);
      timer = setTimeout(sync, Math.max(1, boundary - now));
    }
    sync();
    window.addEventListener("focus", sync);
    window.addEventListener("pageshow", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", sync);
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return state;
}
