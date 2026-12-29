import React from "react";
import { Value } from "../common/Units";
export default function Weekly({ summary }) {
  return (
    <article className="glass weekly mt-6 p-6 flex flex-wrap items-center gap-5 justify-between">
      <h2>Weekly averages</h2>
      {[
        ["This week", summary.thisWeek],
        ["Last week", summary.lastWeek],
      ].map(([title, value]) => (
        <div key={title}>
          <p>{title}</p>
          <b>
            <Value value={value} />
          </b>
        </div>
      ))}
      <div>
        <p>Change</p>
        <b>
          {summary.change == null
            ? "—"
            : (summary.change > 0 ? "+" : "") + summary.change + "%"}
        </b>
      </div>
    </article>
  );
}
