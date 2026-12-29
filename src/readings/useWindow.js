import { useEffect, useState } from "react";
import { currentSlot, iso } from "../../domain";
export function useReadingWindow() {
  const [now, set] = useState(() => new Date());
  useEffect(() => {
    const update = () => set(new Date());
    const timer = setInterval(update, 10000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, []);
  return { today: iso(now), active: currentSlot(now) };
}
