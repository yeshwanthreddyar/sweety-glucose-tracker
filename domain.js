export const slots = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];
export function iso(d = new Date()) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function validate(day, slot, value) {
  if (
    !/^\d{4}-\d\d-\d\d$/.test(day) ||
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day ||
    day < "0001-01-01"
  )
    return "Please choose a valid date.";
  if (day > iso()) return "Date cannot be in the future.";
  if (!Number.isInteger(slot) || !slots[slot])
    return "Please choose a time slot.";
  if (value == null || String(value).trim() === "")
    return "Please enter a glucose value.";
  if (
    !["string", "number"].includes(typeof value) ||
    !/^\d+$/.test(value) ||
    value < 40 ||
    value > 600
  )
    return "Value must be between 40 and 600 mg/dl.";
}
export function range(day, period) {
  const first = day.slice(0, 8) + "01";
  if (period === "daily") return [day, day];
  if (period === "mtd") return [first, day];
  const last = new Date(Date.parse(first) - 86400000)
    .toISOString()
    .slice(0, 10);
  return [last.slice(0, 8) + "01", last];
}
