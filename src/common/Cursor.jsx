import React, { useEffect, useState } from "react";
import { motion, useSpring } from "framer-motion";
import { useReducedMotion } from "../scene/motion";
export default function Cursor() {
  const reduced = useReducedMotion();
  const config = { stiffness: 640, damping: 37, mass: 0.55 };
  const x = useSpring(-100, config),
    y = useSpring(-100, config);
  const [mode, set] = useState("hidden"),
    [click, ripple] = useState(null);
  useEffect(() => {
    const media = matchMedia(
      "(hover:hover) and (pointer:fine) and (not (any-pointer:coarse))",
    );
    const hide = () => {
      set("hidden");
      document.documentElement.classList.remove("liquid");
    };
    if (reduced) return hide();
    function move(e) {
      if (!media.matches || e.pointerType !== "mouse") return hide();
      document.documentElement.classList.add("liquid");
      x.set(e.clientX);
      y.set(e.clientY);
      set(
        e.target.closest("input,textarea")
          ? "typing"
          : e.target.closest("button,.glass,article,label")
            ? "over"
            : "free",
      );
    }
    function down(e) {
      if (media.matches && e.pointerType === "mouse")
        ripple({ x: e.clientX, y: e.clientY, id: e.timeStamp });
    }
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerdown", down);
    document.addEventListener("pointerleave", hide);
    media.addEventListener("change", hide);
    return () => {
      hide();
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerleave", hide);
      media.removeEventListener("change", hide);
    };
  }, [reduced, x, y]);
  if (reduced || mode === "hidden") return null;
  return (
    <>
      <motion.div className={"blob " + mode} style={{ x, y }} />
      <motion.div className="aim" style={{ x, y }} />
      {click && (
        <motion.div
          key={click.id}
          className="ripple"
          style={{ left: click.x, top: click.y }}
          initial={{ scale: 0.1, opacity: 1 }}
          animate={{ scale: 2, opacity: 0 }}
          transition={{ duration: 0.4 }}
        />
      )}
    </>
  );
}
