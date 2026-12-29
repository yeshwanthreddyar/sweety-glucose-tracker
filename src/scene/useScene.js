import { useEffect, useState } from "react";
export const phases = ["Morning", "Day", "Sunset", "Night"];
export const greetings = [
  "Good morning",
  "Good afternoon",
  "Good evening",
  "Good night",
];
export function phaseAt(hour) {
  if (hour < 5 || hour >= 20) return "Night";
  if (hour < 12) return "Morning";
  return hour < 17 ? "Day" : "Sunset";
}
export function useScene() {
  const [choice, choose] = useState(() => sessionStorage.scene || "Auto");
  const [current, update] = useState(() => phaseAt(new Date().getHours()));
  useEffect(() => {
    const timer = setInterval(
      () => update(phaseAt(new Date().getHours())),
      15000,
    );
    return () => clearInterval(timer);
  }, []);
  const scene = phases.includes(choice) ? choice : current;
  useEffect(() => {
    sessionStorage.scene = choice;
    document.documentElement.dataset.scene = scene;
    document.documentElement.dataset.theme =
      scene === "Night" ? "dark" : "light";
  }, [scene, choice]);
  return { scene, choice, choose, greeting: greetings[phases.indexOf(scene)] };
}
