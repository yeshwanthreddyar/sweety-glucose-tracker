import express from "express";
import cookies from "cookie-parser";
import pino from "pino";
import pinoHttp from "pino-http";
import { auth } from "./server/auth.js";
import { reports, fields } from "./server/reports.js";
import { problem, check, schemas as s } from "./server/validation.js";
import { slots, slotError } from "./domain.js";
const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  redact: {
    paths: [
      "password",
      "token",
      "*.password",
      "*.token",
      "req.headers.cookie",
      "req.headers.authorization",
      'res.headers["set-cookie"]',
      "req.body",
      "req.query",
    ],
    remove: true,
  },
});
const missing = () => problem(404, "Reading not found.", "NOT_FOUND");
export function createApp(db, secret) {
  const app = express(),
    api = express.Router();
  const rows = async (sql, ...args) => (await db.query(sql, args)).rows;
  if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(
    pinoHttp({
      logger,
      wrapSerializers: false,
      serializers: {
        req: (r) => ({ id: r.id, method: r.method, path: r.url.split("?")[0] }),
        res: (r) => ({ status: r.statusCode }),
        err: () => ({ type: "request failed" }),
      },
    }),
  );
  app.use(express.static("dist"));
  app.use(["/api", "/"], express.json({ limit: "8kb" }), cookies(), api);
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      !["GET", "HEAD"].includes(req.method) &&
      !req.is("application/json") &&
      !(req.method === "DELETE" && !req.headers["content-length"])
    )
      throw problem(415, "Expected JSON.");
    next();
  });
  auth(api, rows, secret);
  reports(api, rows);
  api.get("/readings", check(undefined, s.page), async (req, res) => {
    const { page, limit, tag } = req.filters;
    res.json(
      await rows(
        "select " +
          fields +
          " from readings where patient=$1 and ($4::text is null or $4=any(tags)) order by day desc,slot limit $2 offset $3",
        req.uid,
        limit,
        (page - 1) * limit,
        tag ?? null,
      ),
    );
  });
  api.param("id", async (req, res, next, id) => {
    if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) throw missing();
    const [reading] = await rows(
      "select " + fields + " from readings where patient=$1 and id=$2",
      req.uid,
      id,
    );
    if (!reading) throw missing();
    req.reading = reading;
    next();
  });
  api.get("/readings/:id", check(), (req, res) => res.json(req.reading));
  async function save(req, res) {
    const { day, slot, value, notes, tags } = req.data;
    const id = req.reading?.id || 0;
    const existing = await rows(
      "select slot from readings where patient=$1 and day=$2 and id<>$3",
      req.uid,
      day,
      id,
    );
    if (existing.length === 4)
      throw problem(409, "You can add only 4 readings per day.", "DAY_FULL");
    const locked = slotError(day, slot, req.reading);
    if (locked) throw problem(409, locked, "SLOT_CLOSED");
    try {
      const args = [req.uid, day, slot, Number(value), notes, tags];
      const [result] = id
        ? await rows(
            "update readings set day=$2,slot=$3,value=$4,notes=$5,tags=$6,updated_at=now() where patient=$1 and id=$7 returning " +
              fields,
            ...args,
            id,
          )
        : await rows(
            "insert into readings(patient,day,slot,value,notes,tags) values($1,$2,$3,$4,$5,$6) returning " +
              fields,
            ...args,
          );
      if (!result) throw missing();
      res.json(result);
    } catch (e) {
      if (e.code !== "23505") throw e;
      throw problem(
        409,
        "You already have an " + slots[slot] + " reading for this date.",
        "DUPLICATE_SLOT",
      );
    }
  }
  api.post("/readings", check(s.read), save);
  api.put("/readings/:id", check(s.read), save);
  api.delete("/readings/:id", check(), async (req, res) => {
    const result = await rows(
      "delete from readings where patient=$1 and id=$2 returning id",
      req.uid,
      req.params.id,
    );
    if (!result.length) throw missing();
    res.json({});
  });
  api.use(() => {
    throw problem(404, "Route not found.", "NOT_FOUND");
  });
  app.use((err, req, res, next) => {
    const status = err.publicCode
      ? err.status
      : err.status === 413
        ? 413
        : err.status === 400
          ? 400
          : 500;
    if (status === 500)
      req.log.error({ kind: err.name, code: err.code }, "Request failed");
    res.status(status).json({
      error: {
        code:
          err.publicCode || (status === 500 ? "INTERNAL" : "INVALID_REQUEST"),
        message: err.publicCode
          ? err.message
          : status === 500
            ? "Unable to process request."
            : "Invalid JSON body.",
      },
    });
  });
  return app;
}
