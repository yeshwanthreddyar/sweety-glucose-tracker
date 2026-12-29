import { z } from "zod";
import { validate, iso } from "../domain.js";
export function problem(status, message, code = "INVALID_REQUEST") {
  return Object.assign(new Error(message), { status, publicCode: code });
}
const none = z.strictObject({});
const password = z
  .string()
  .min(8)
  .refine((v) => Buffer.byteLength(v) <= 72);
const email = z.string().trim().email().toLowerCase();
export const schemas = {
  register: z.strictObject({
    name: z.string().trim().min(1).max(100),
    email,
    password,
  }),
  login: z.strictObject({ name: z.string().optional(), email, password }),
  forgot: z.strictObject({ email }),
  reset: z.strictObject({ token: z.string().length(64), password }),
  change: z.strictObject({ currentPassword: password, password }),
  read: z.strictObject({
    day: z.string(),
    slot: z.number().int(),
    value: z.unknown().optional(),
    notes: z.string().max(200).default(""),
    tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  }),
  page: z.strictObject({
    page: z.coerce.number().int().min(1).max(1000000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    tag: z.string().max(40).optional(),
  }),
  report: z.strictObject({
    day: z.string().default(() => iso()),
    period: z.enum(["daily", "monthly", "mtd"]).default("daily"),
  }),
  csv: z.strictObject({ from: z.string(), to: z.string() }),
};
export const check =
  (body = none, query = none) =>
  (req, res, next) => {
    const data = body.safeParse(req.body ?? {}),
      filters = query.safeParse(req.query);
    if (!filters.success) throw problem(400, "Invalid query parameters.");
    if (!data.success)
      throw problem(
        400,
        body === schemas.read
          ? "Check date, slot, notes (200 characters) and tags."
          : "Check your inputs. Passwords must be at least 8 characters and at most 72 bytes.",
      );
    req.data = data.data;
    req.filters = filters.data;

    const error =
      body === schemas.read
        ? validate(req.data.day, req.data.slot, req.data.value)
        : [req.filters.day, req.filters.from, req.filters.to]
            .filter((d) => d !== undefined)
            .map((d) => validate(d, 0, 40))
            .find(Boolean);
    if (error) throw problem(400, error);
    next();
  };
