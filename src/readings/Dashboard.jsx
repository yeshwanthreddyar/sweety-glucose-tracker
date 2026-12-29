import React from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { useReducedMotion } from "../scene/motion";
import { Plus, Check, CalendarDays } from "lucide-react";
import { Scene, Waves } from "../common/Art";
import Weekly from "./Weekly";
import { Value } from "../common/Units";
import List, { RangeLabel, Safety } from "./List";
import { slots } from "../../domain";
function Ring({ count }) {
  return (
    <div
      className="ring"
      role="img"
      aria-label={count + " of 4 readings logged"}
    >
      <svg viewBox="0 0 180 180" aria-hidden>
        <defs>
          <linearGradient id="progress" x1="0" y1="1" x2="1" y2="0">
            <stop stopColor="#4264d7" />
            <stop offset=".55" stopColor="#009ea9" />
            <stop offset="1" stopColor="#48ead4" />
          </linearGradient>
        </defs>
        <circle
          cx="90"
          cy="90"
          r="75"
          stroke="var(--track)"
          fill="none"
          strokeWidth="16"
        />
        {count > 0 && (
          <motion.circle
            initial={false}
            cx="90"
            cy="90"
            r="75"
            fill="none"
            strokeWidth="16"
            stroke="url(#progress)"
            strokeLinecap="round"
            transform="rotate(-90 90 90)"
            strokeDasharray="471.24"
            animate={{ strokeDashoffset: 471.24 * (1 - count / 4) }}
            transition={{ duration: 0.6 }}
          />
        )}
      </svg>
      <div>
        <strong>
          {count}
          <small> / 4</small>
        </strong>
        <span>Logged</span>
      </div>
    </div>
  );
}
function Tile({ slot, r, open }) {
  const reduced = useReducedMotion(),
    x = useMotionValue(0),
    y = useMotionValue(0);
  const rotateX = useSpring(x),
    rotateY = useSpring(y);
  function tilt(e) {
    if (reduced || e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect();
    x.set((0.5 - (e.clientY - b.top) / b.height) * 9);
    y.set(((e.clientX - b.left) / b.width - 0.5) * 9);
  }
  return (
    <motion.button
      className={"glass tile s" + slot + (!r ? " empty" : "")}
      style={{ rotateX, rotateY, transformPerspective: 800 }}
      whileHover={reduced ? {} : { y: -4 }}
      onPointerMove={tilt}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
      onClick={open}
    >
      <div className="row w-full">
        <Scene slot={slot} />
        {r && <Check className="tick" size={22} />}
      </div>
      <span>{slots[slot]}</span>
      {r ? (
        <>
          <div>
            <strong>
              <Value value={r.value} />
            </strong>
          </div>
          <RangeLabel value={r.value} />
        </>
      ) : (
        <span className="add">
          <Plus size={18} />
          Add reading
        </span>
      )}
    </motion.button>
  );
}
export default function Dashboard({ summary, greeting, name, data, edit }) {
  const { count, readings, start } = data;
  const missing = slots.findIndex(
    (_, s) => !readings.some((r) => r.slot === s),
  );
  return (
    <>
      <section className="glass hero">
        <Waves />
        <div className="relative">
          <p className="flex items-center gap-2 text-sm font-medium">
            <CalendarDays size={17} />
            {new Date(start + "T12:00").toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
          <h1>
            {greeting}, {name.split(" ")[0]}!
          </h1>
          <p>
            {count === 4
              ? "All four readings logged for today."
              : count === 3
                ? "Just one more reading to complete your day."
                : count
                  ? 4 - count + " readings left for today."
                  : "Start your day with your first reading."}
          </p>
          <button
            className="primary mt-5"
            onClick={() => edit({ day: start, slot: Math.max(0, missing) })}
          >
            <Plus />
            Add reading
          </button>
        </div>
        <Ring count={count} />
      </section>
      <h2 className="mt-8 mb-4">Today’s slots</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5 mb-7">
        {slots.map((s, i) => {
          const r = readings.find((r) => r.slot === i);
          return (
            <Tile
              key={s}
              slot={i}
              r={r}
              open={() => edit(r || { day: start, slot: i })}
            />
          );
        })}
      </div>
      <List rows={readings} edit={edit} title="Today’s readings" />
      <Weekly summary={summary} />
      <Safety />
    </>
  );
}
