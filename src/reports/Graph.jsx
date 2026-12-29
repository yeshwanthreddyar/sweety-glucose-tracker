import React from "react";
import { slots } from "../../domain";
import { display, useMetric } from "../common/Units";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
const format = (d) =>
  new Date(d + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export default function Graph({ rows, daily }) {
  const metric = useMetric();
  const points = rows.map((r) => ({
    ...r,
    value: Number(display(r.value, metric)),
    label: daily
      ? ["Fasting", "Breakfast", "Lunch", "Dinner"][r.slot]
      : r.day.slice(-2),
  }));
  return (
    <article className="glass p-5 sm:p-7 my-5">
      <h2>
        Glucose trend <small>{metric ? "mmol/L" : "mg/dl"}</small>
      </h2>
      <div className="h-60 mt-5">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart data={points} margin={{ right: 22, top: 12, left: -18 }}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              interval={daily ? 0 : undefined}
              minTickGap={22}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
            />
            <YAxis
              domain={
                metric
                  ? ["dataMin - 1", "dataMax + 1"]
                  : ["dataMin - 10", "dataMax + 10"]
              }
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
            />
            <Tooltip
              isAnimationActive={false}
              content={({ active, payload }) => {
                const r = payload?.[0]?.payload;
                return active && r ? (
                  <div className="tip">
                    {format(r.day)}
                    <br />
                    {slots[r.slot]} ·{" "}
                    <b>
                      {r.value} {metric ? "mmol/L" : "mg/dl"}
                    </b>
                  </div>
                ) : null;
              }}
            />
            <Line
              type="linear"
              dataKey="value"
              stroke="var(--accent)"
              strokeWidth={2.6}
              dot={{ r: daily ? 5 : 2, fill: "var(--panel)" }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}
