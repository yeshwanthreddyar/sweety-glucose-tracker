import React, { useEffect, useRef, useState } from "react";
import { useMetric, display } from "../common/Units";
import Cursor from "../common/Cursor";
import { X } from "lucide-react";
import { useReadingWindow } from "./useWindow";
import { slots, validate, iso, windows, slotError } from "../../domain";
import { saveReading, deleteReading } from "../service";
export default function Editor({ item, close, saved, notify, toast, cursor }) {
  const ref = useRef(null),
    [selected, choose] = useState(item.slot),
    [date, setDate] = useState(item.day),
    [error, fail] = useState(""),
    [busy, set] = useState(false);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector("[name=value]")?.focus();
    return () => dialog.close();
  }, []);
  const metric = useMetric(),
    [value, enter] = useState(String(item.value ?? "")),
    [dirty, mark] = useState(false);
  const { active, today } = useReadingWindow();
  const existing = item.id && item.day === date;
  const restricted = date === today;
  const slot =
    restricted && selected > active && !(existing && selected === item.slot)
      ? active
      : selected;
  function cancel() {
    if (!busy && (!dirty || window.confirm("Discard unsaved changes?")))
      close();
  }
  function invalid(message) {
    fail(message);
    notify(message, true);
  }
  async function submit(e) {
    e.preventDefault();
    const { day, notes, tags } = Object.fromEntries(new FormData(e.target));
    if (!item.remove) {
      const reason =
        slotError(day, slot, item.id ? item : null) ||
        validate(day, slot, value);
      if (reason) return invalid(reason);
    }
    set(true);
    try {
      if (item.remove) await deleteReading(item.id);
      else
        await saveReading(item.id, {
          day,
          value,
          slot,
          notes,
          tags: [
            ...new Set(
              tags
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean),
            ),
          ],
        });
      saved(
        item.remove ? item.day : day,
        item.remove
          ? "Reading deleted"
          : item.id
            ? "Reading updated"
            : "Reading added",
      );
    } catch (err) {
      invalid(err.message);
      set(false);
    }
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="editor-title"
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
    >
      <form
        onSubmit={submit}
        noValidate
        onChange={() => {
          fail("");
          mark(true);
        }}
      >
        <div className="row">
          <h2 id="editor-title">
            {item.remove ? "Delete" : item.id ? "Edit" : "Add"} reading
          </h2>
          <button
            type="button"
            disabled={busy}
            className="icon"
            aria-label="Close"
            onClick={cancel}
          >
            <X />
          </button>
        </div>
        {item.remove ? (
          <p className="my-6">
            Remove the {slots[item.slot]} reading of {item.value} mg/dl on{" "}
            {item.day}?
          </p>
        ) : (
          <>
            {item.updated_at && (
              <p className="text-sm">
                Last updated {new Date(item.updated_at).toLocaleString()}
              </p>
            )}
            <label>
              Date
              <input
                type="date"
                name="day"
                max={iso()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (e.target.value === item.day) choose(item.slot);
                }}
                required
              />
            </label>
            <fieldset className="mt-5">
              <legend>Time slot</legend>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {slots.map((s, i) => (
                  <label className="segment" key={s}>
                    <input
                      className="sr-only"
                      type="radio"
                      name="slot"
                      disabled={
                        restricted &&
                        i > active &&
                        !(existing && i === item.slot)
                      }
                      value={i}
                      checked={slot === i}
                      onChange={() => choose(i)}
                    />
                    {s}
                    <small className="block">From {windows[i]}</small>
                  </label>
                ))}
              </div>
            </fieldset>
            {restricted && (
              <p className="text-sm mt-2">
                {active < 0
                  ? "New readings open at 05:00."
                  : "You can log the current slot or any missed earlier slot."}
              </p>
            )}
            <label>
              Glucose value
              <div className="relative">
                <input
                  className="number"
                  type="text"
                  inputMode="numeric"
                  name="value"
                  value={value}
                  onChange={(e) => enter(e.target.value)}
                  placeholder="0"
                  required
                  aria-invalid={!!error}
                  aria-describedby="error"
                />
                <span className="unit">mg/dl</span>
              </div>
            </label>
            {metric && (
              <p className="text-sm mt-2">
                Enter 40–600 mg/dl (2.2–33.3 mmol/L).{" "}
                {/^\d+$/.test(value) &&
                  Number(value) <= 600 &&
                  "Preview: " + display(value, true) + " mmol/L"}
              </p>
            )}
            <label>
              Notes (optional)
              <textarea
                name="notes"
                maxLength={200}
                rows={2}
                defaultValue={item.notes}
                placeholder="Up to 200 characters"
              />
            </label>
            <label>
              Tags (comma separated)
              <input
                name="tags"
                defaultValue={item.tags?.join(", ")}
                placeholder="after exercise, skipped meal, stressed"
              />
            </label>
          </>
        )}
        <div role="alert" id="error">
          {error}
        </div>
        <div className="flex gap-3 mt-6">
          <button type="button" disabled={busy} onClick={cancel}>
            Cancel
          </button>
          <button
            disabled={busy || (!item.remove && slot < 0)}
            className="primary flex-1"
          >
            {busy
              ? "Working…"
              : item.remove
                ? "Delete reading"
                : "Save reading"}
          </button>
        </div>
        {toast?.error && error && (
          <div className="dialog-toast" aria-hidden>
            {error}
          </div>
        )}
      </form>
      {cursor && <Cursor />}
    </dialog>
  );
}
