import React from "react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
  useSpring,
} from "framer-motion";
import { Sunrise, Sun, Sunset, Moon, ChevronDown } from "lucide-react";
import { useReducedMotion } from "./motion";
import { phases } from "./useScene";
export function SceneControl({ settings: { choice, choose, scene } }) {
  const Icon = [Sunrise, Sun, Sunset, Moon][phases.indexOf(scene)];
  return (
    <label className="scene-control">
      <Icon size={17} />
      <select
        aria-label="Scene"
        value={choice}
        onChange={(e) => choose(e.target.value)}
      >
        {["Auto", ...phases].map((p) => (
          <option key={p}>{p}</option>
        ))}
      </select>
      <ChevronDown size={14} />
    </label>
  );
}
export default function Sky({ scene, active }) {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 22,
    mass: 0.7,
  });
  const blend = useTransform(smooth, [0, 1], [0, 0.48]);
  const drift = useTransform(smooth, [0, 1], ["0vh", "29vh"]);
  const animate = active && !reduced;
  return (
    <AnimatePresence initial={false}>
      <motion.div
        key={scene}
        className="sky"
        data-scene={scene}
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduced ? 0 : 0.85, ease: [0.4, 0, 0.2, 1] }}
      >
        <motion.div
          className={"sky next " + phases[(phases.indexOf(scene) + 1) % 4]}
          style={{ opacity: animate ? blend : 0 }}
        />
        <motion.div className="orb" style={{ y: animate ? drift : 0 }} />
        {scene === "Night"
          ? Array.from({ length: 85 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 57.18) % 100) + "%",
                  top: ((i * i * 7.147) % 100) + "%",
                  animationDelay: -i * 0.35 + "s",
                }}
              />
            ))
          : [0, 1, 2].map((i) => <div className={"cloud c" + i} key={i} />)}
      </motion.div>
    </AnimatePresence>
  );
}
