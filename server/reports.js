import { range, slots, iso } from "../domain.js";
import { check, schemas as s, problem } from "./validation.js";
export const fields =
  "id,day::text as day,slot,value,notes,tags,created_at,updated_at";
function cell(value) {
  let text = String(value);
  if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export function reports(api, rows) {
  const between = (patient, start, end) =>
    rows(
      "select " +
        fields +
        " from readings where patient=$1 and day between $2 and $3 order by day,slot",
      patient,
      start,
      end,
    );
  api.get("/reports", check(undefined, s.report), async (req, res) => {
    const { day, period } = req.filters;
    const [start, end] = range(day, period);
    const readings = await between(req.uid, start, end);
    const values = readings.map((r) => r.value),
      count = values.length;
    const avg = count ? values.reduce((a, b) => a + b, 0) / count : null;
    res.json({
      start,
      end,
      readings,
      count,
      highest: count ? Math.max(...values) : null,
      lowest: count ? Math.min(...values) : null,
      average: avg?.toFixed(1) ?? null,
      ...(period === "monthly" && count >= 30
        ? { estimatedHbA1c: ((avg + 46.7) / 28.7).toFixed(1) }
        : {}),
    });
  });
  api.get("/reports/export", check(undefined, s.csv), async (req, res) => {
    const { from, to } = req.filters;
    if (from > to)
      throw problem(400, "Start date must be before or equal to end date.");
    const records = await between(req.uid, from, to);
    const lines = records.map((r) =>
      [r.day, slots[r.slot], r.value, r.notes, r.tags.join("; ")]
        .map(cell)
        .join(","),
    );
    res
      .attachment("sweety-" + from + "-" + to + ".csv")
      .type("text/csv")
      .send(
        ["date,slot,value_mgdl,notes,tags", ...lines].join("\r\n") + "\r\n",
      );
  });
  api.get("/reports/weekly", check(), async (req, res) => {
    const [result] = await rows(
      `with bounds as (select date_trunc('week',$2::date)::date as monday)
select avg(value) filter(where day>=monday) as current, avg(value) filter(where day<monday) as previous from readings,bounds where patient=$1 and day between monday-7 and $2::date`,
      req.uid,
      iso(),
    );
    const a = Number(result.current),
      b = Number(result.previous);
    res.json({
      thisWeek: a ? a.toFixed(1) : null,
      lastWeek: b ? b.toFixed(1) : null,
      change: a && b ? Number((((a - b) * 100) / b).toFixed(1)) : null,
    });
  });
}
