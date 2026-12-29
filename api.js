import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import cookies from "cookie-parser";
import { slots, validate, range, iso } from "./domain.js";

export function createApp(db, secret) {
  const app = express();
  const api = express.Router();
  app.use("/api", express.json({ limit: "8kb" }), cookies(), api);
  const rows = async (sql, ...args) => (await db.query(sql, args)).rows;
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET" && !req.is("application/json"))
      return res.sendStatus(415);
    req.body ??= {};
    next();
  });
  api.post(["/register", "/login"], async (req, res) => {
    const { name, email, password } = req.body;
    const register = req.path === "/register";
    if (
      typeof email !== "string" ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72 ||
      (register && (typeof name !== "string" || !name.trim()))
    )
      return res
        .status(400)
        .send(
          "Check your details. Passwords need at least 8 characters and at most 72 bytes.",
        );
    const address = email.toLowerCase();
    let user;
    if (register) {
      [user] = await rows(
        "insert into users(name,email,hash) values($1,$2,$3) on conflict do nothing returning id,name",
        name.trim(),
        address,
        await bcrypt.hash(password, 12),
      );
      if (!user) return res.status(409).send("Email already registered.");
    } else {
      [user] = await rows("select * from users where email=$1", address);
      if (!user || !(await bcrypt.compare(password, user.hash)))
        return res.status(401).send("Incorrect email or password.");
    }
    res
      .cookie(
        "session",
        jwt.sign({ id: user.id }, secret, { expiresIn: "12h" }),
        {
          httpOnly: true,
          sameSite: "strict",
          secure: process.env.NODE_ENV === "production",
        },
      )
      .json({ name: user.name });
  });
  api.post("/logout", (req, res) => res.clearCookie("session").json({}));
  api.use((req, res, next) => {
    try {
      req.uid = jwt.verify(req.cookies.session, secret).id;
      next();
    } catch {
      res.status(401).send("Please sign in again.");
    }
  });
  api.get("/me", async (req, res) =>
    res.json(
      (await rows("select name from users where id=$1", req.uid))[0] || null,
    ),
  );
  const fields = "id,day::text as day,slot,value";
  api.get("/readings", async (req, res) => {
    const { page = 1, limit = 20 } = req.query;
    if (
      ![page, limit].every((x) => Number.isSafeInteger(+x) && +x > 0) ||
      limit > 100 ||
      page > 1000000
    )
      return res.status(400).send("Invalid page or limit.");
    res.json(
      await rows(
        "select " +
          fields +
          " from readings where patient=$1 order by day desc,slot limit $2 offset $3",
        req.uid,
        +limit,
        (page - 1) * limit,
      ),
    );
  });
  async function save(req, res) {
    const { day, slot, value } = req.body;
    const error = validate(day, slot, value);
    if (error) return res.status(400).send(error);
    const id = Number(req.params.id || 0);
    const existing = await rows(
      "select slot from readings where patient=$1 and day=$2 and id<>$3",
      req.uid,
      day,
      id,
    );
    if (existing.length === 4)
      return res.status(409).send("You can add only 4 readings per day.");
    try {
      const args = [req.uid, day, slot, +value];
      const result = id
        ? await rows(
            "update readings set day=$2,slot=$3,value=$4 where patient=$1 and id=$5 returning " +
              fields,
            ...args,
            id,
          )
        : await rows(
            "insert into readings(patient,day,slot,value) values($1,$2,$3,$4) returning " +
              fields,
            ...args,
          );
      if (!result.length) return res.sendStatus(404);
      res.json(result[0]);
    } catch (e) {
      if (e.code !== "23505") throw e;
      res
        .status(409)
        .send(
          "You already have " +
            (slot ? "an " : "a ") +
            slots[slot] +
            " reading for this date.",
        );
    }
  }
  api.param("id", (req, res, next, id) =>
    /^[1-9]\d*$/.test(id) && +id <= 2147483647 ? next() : res.sendStatus(404),
  );
  api.post("/readings", save);
  api.put("/readings/:id", save);
  api.delete("/readings/:id", async (req, res) => {
    const result = await rows(
      "delete from readings where patient=$1 and id=$2 returning id",
      req.uid,
      req.params.id,
    );
    if (!result.length) return res.sendStatus(404);
    res.json({});
  });
  api.get("/reports", async (req, res) => {
    const { day = iso(), period = "daily" } = req.query;
    const error = validate(day, 0, 40);
    if (error || !["daily", "mtd", "monthly"].includes(period))
      return res.status(400).send(error || "Invalid period.");
    const [start, end] = range(day, period);
    const readings = await rows(
      "select " +
        fields +
        " from readings where patient=$1 and day between $2 and $3 order by day,slot",
      req.uid,
      start,
      end,
    );
    const values = readings.map((r) => r.value),
      count = values.length;
    res.json({
      start,
      end,
      readings,
      count,
      highest: count ? Math.max(...values) : null,
      lowest: count ? Math.min(...values) : null,
      average: count
        ? (values.reduce((a, b) => a + b, 0) / count).toFixed(1)
        : null,
    });
  });
  app.use(express.static("dist"));
  app.use((err, req, res, next) =>
    res.status(err.status || 500).send("Unable to process request."),
  );
  return app;
}
