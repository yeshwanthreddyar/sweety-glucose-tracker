import React from "react";
const Graph = React.lazy(() => import("./Graph"));
import {
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  ListChecks,
  Plus,
} from "lucide-react";
import { useReadingWindow } from "../readings/useWindow";
import { iso } from "../../domain";
import { exportURL } from "../service";
import { Value } from "../common/Units";
import List, { Empty, Safety } from "../readings/List";
export function Controls({ period, change, day, select, edit }) {
  const { today, active } = useReadingWindow();
  return (
    <>
      <div className="row mb-6">
        <h1>Reports</h1>
        <button
          className="primary"
          disabled={today === day && active < 0}
          onClick={() => edit({ day, slot: today === day ? active : 0 })}
        >
          <Plus />
          Add reading
        </button>
      </div>
      <div className="row flex-wrap gap-3 mb-5">
        <div
          className="switch glass period"
          role="group"
          aria-label="Report period"
        >
          {["daily", "mtd", "monthly"].map((p, i) => (
            <button
              key={p}
              aria-pressed={period === p}
              onClick={() => change(p)}
            >
              {["Daily", "Month-to-date", "Monthly"][i]}
            </button>
          ))}
        </div>
        <input
          aria-label="Selected date"
          className="picker"
          type="date"
          max={iso()}
          value={day}
          onChange={(e) =>
            e.target.value && e.target.validity.valid && select(e.target.value)
          }
        />
      </div>
    </>
  );
}
const format = (d) =>
  new Date(d + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export default function Reports({ data, edit }) {
  const daily = data.start === data.end;
  return (
    <>
      <div className="row mb-4 flex-wrap gap-2">
        <p>
          {format(data.start)}
          {!daily && " – " + format(data.end)}
        </p>
        <a className="link" download href={exportURL(data.start, data.end)}>
          Export CSV
        </a>
      </div>
      {data.estimatedHbA1c && (
        <p className="glass mb-5 p-4">
          Estimated HbA1c (not a medical result) · <b>{data.estimatedHbA1c}%</b>
        </p>
      )}
      <Safety />
      {!data.count ? (
        <div className="glass">
          <Empty />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
            {[
              ["Average", data.average, Activity],
              ["Highest", data.highest, ArrowUpRight],
              ["Lowest", data.lowest, ArrowDownRight],
              ["Readings", data.count, ListChecks],
            ].map(([title, value, Icon], i) => (
              <article className="glass p-4 sm:p-6" key={title}>
                <p className="flex items-center gap-2 mb-2">
                  <Icon size={19} />
                  {title}
                </p>
                <strong>{i === 3 ? value : <Value value={value} />}</strong>
              </article>
            ))}
          </div>
          <React.Suspense
            fallback={<div className="glass animate-pulse h-64" />}
          >
            <Graph rows={data.readings} daily={daily} />
          </React.Suspense>
          <List
            title={daily ? "Daily readings" : "Reading history"}
            rows={data.readings}
            edit={edit}
            history={!daily}
          />
        </>
      )}
    </>
  );
}
