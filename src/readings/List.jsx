import { Value } from "../common/Units";
import React, { useState } from "react";
import { Pencil, Trash2, Sunrise, Coffee, Sun, Moon } from "lucide-react";
import { slots } from "../../domain";
import { Drop } from "../common/Art";
export function RangeLabel({ value }) {
  return value < 70 || value > 180 ? (
    <small className="range">
      {value < 70 ? "Below" : "Above"} typical range
    </small>
  ) : null;
}
export function Safety() {
  return (
    <p className="safety glass my-5 p-4 text-sm">
      This app doesn't replace advice from your doctor. Estimates are for
      tracking only, not for diagnosis or emergency decisions.
    </p>
  );
}
export function Empty() {
  return (
    <div className="flex flex-col items-center gap-3 py-10">
      <Drop size={54} />
      <h3>No readings yet</h3>
      <p>Try a different date or add a reading.</p>
    </div>
  );
}
export default function List({ rows, edit, title, history = false }) {
  const [tag, filter] = useState("");
  const tags = [...new Set(rows.flatMap((r) => r.tags || []))];
  const filtered = tags.includes(tag)
    ? rows.filter((r) => r.tags.includes(tag))
    : rows;
  return (
    <article className="glass list">
      <div className="row px-5 sm:px-7 py-5">
        <h2>{title}</h2>
        {tags.length ? (
          <select
            aria-label="Filter by tag"
            className="tag-filter"
            value={tags.includes(tag) ? tag : ""}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All tags</option>
            {tags.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        ) : (
          <span className="muted text-sm">
            {rows.length} reading{rows.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>
      {!rows.length ? (
        <Empty />
      ) : (
        [...filtered]
          .sort((a, b) => b.day.localeCompare(a.day))
          .map((r) => {
            const Icon = [Sunrise, Coffee, Sun, Moon][r.slot];
            return (
              <div className="entry" key={r.id}>
                <div className="flex items-center gap-3">
                  <span className={"slot-icon s" + r.slot}>
                    <Icon size={19} />
                  </span>
                  <div>
                    {slots[r.slot]}
                    <small className="block">
                      Last updated {new Date(r.updated_at).toLocaleString()}
                    </small>
                    {r.notes && <p className="reading-note">{r.notes}</p>}
                    {r.tags?.length > 0 && (
                      <small className="block reading-note">
                        {r.tags.join(" · ")}
                      </small>
                    )}
                    {history && <small className="block muted">{r.day}</small>}
                  </div>
                </div>
                <div>
                  <b>
                    <Value value={r.value} />
                  </b>
                  <RangeLabel value={r.value} />
                </div>
                <div className="flex justify-end gap-1">
                  <button
                    className="icon"
                    aria-label={"Edit " + slots[r.slot]}
                    onClick={() => edit(r)}
                  >
                    <Pencil />
                  </button>
                  <button
                    className="icon"
                    aria-label={"Delete " + slots[r.slot]}
                    onClick={() => edit({ ...r, remove: true })}
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            );
          })
      )}
    </article>
  );
}
