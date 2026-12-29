import { once } from "node:events";
import { logReminders, schedule } from "./reminders.js";
import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { connect } from "./db.js";
import { createApp } from "./api.js";
import { range, validate, currentSlot, slotError, iso } from "./domain.js";
test("time boundaries, corrections and backfills", () => {
  for (const [h, m, expected] of [
    [0, 0, -1],
    [4, 59, -1],
    [5, 0, 0],
    [8, 59, 0],
    [9, 0, 1],
    [12, 59, 1],
    [13, 0, 2],
    [18, 59, 2],
    [19, 0, 3],
    [23, 59, 3],
  ]) {
    const now = new Date(2026, 5, 8, h, m),
      day = iso(now);
    assert.equal(currentSlot(now), expected);
    for (let slot = 0; slot < 4; slot++) {
      assert.equal(!slotError(day, slot, null, now), slot <= expected);
      assert.equal(slotError(day, slot, { day, slot }, now), undefined);
      assert.equal(slotError("2026-06-07", slot, null, now), undefined);
    }
  }
});
test("calendar boundaries and input errors", () => {
  assert.deepEqual(range("2024-03-10", "monthly"), [
    "2024-02-01",
    "2024-02-29",
  ]);
  assert.deepEqual(range("2024-01-10", "monthly"), [
    "2023-12-01",
    "2023-12-31",
  ]);
  for (const value of ["", null, 39, 601, 40.5, true])
    assert.ok(validate("2024-01-01", 0, value));
  assert.ok(validate("2999-01-01", 0, 50));
});
test("private reading lifecycle and aggregation", async (t) => {
  const db = await connect(true);
  t.after(() => db.close());
  if (process.env.TEST_DATABASE_URL) {
    if (!new URL(process.env.TEST_DATABASE_URL).pathname.endsWith("_test"))
      throw Error("Use a dedicated database ending in _test");
    await db.query("truncate reminder_logs, readings, users restart identity");
  }
  const app = createApp(db, "test"),
    a = request.agent(app),
    b = request.agent(app);
  const account = { name: "A", email: "a@example.org", password: "testing123" };
  const data = { day: "2024-02-10", slot: 0, value: 40 };
  await a.get("/api/readings").expect(401);
  await a.post("/api/register").send(account).expect(200);
  const {
    rows: [stored],
  } = await db.query("select hash from users");
  assert.match(stored.hash, /^\$2/);
  await a.post("/api/logout").send({}).expect(200);
  await a.get("/api/readings").expect(401);
  await a
    .post("/api/login")
    .send({ ...account, password: "wrong-password" })
    .expect(401);
  await a.post("/api/login").send(account).expect(200);
  await b
    .post("/api/register")
    .send({ ...account, email: "b@example.org" })
    .expect(200);
  await t.test(
    "at 14:00 missed fasting is allowed but dinner is locked",
    async (clock) => {
      clock.mock.method(Date.prototype, "getHours", () => 14);
      const morning = { day: iso(), value: 103, slot: 0 };
      const dinner = { ...morning, slot: 3 };
      const { body } = await a.post("/api/readings").send(morning).expect(200);
      assert.equal(body.slot, 0);
      await a
        .post("/api/readings")
        .send(dinner)
        .expect(409)
        .expect((r) => assert.equal(r.body.error.code, "SLOT_CLOSED"));
      await a
        .put("/api/readings/" + body.id)
        .send(dinner)
        .expect(409);
      await a
        .delete("/api/readings/" + body.id)
        .send({})
        .expect(200);
    },
  );
  const {
    body: { id },
  } = await a.post("/api/readings").send(data).expect(200);
  await b
    .delete("/api/readings/" + id)
    .send({})
    .expect(404);
  await b
    .put("/api/readings/" + id)
    .send(data)
    .expect(404);
  await b.get("/api/readings").expect(200, []);
  await b.get("/api/readings/" + id).expect(404);
  await a
    .post("/api/readings")
    .send({ ...data, day: "2999-01-01" })
    .expect(400, /Date cannot be in the future/);
  for (const value of [39, 601])
    await a
      .post("/api/readings")
      .send({ ...data, value })
      .expect(400, /between/);
  await a
    .post("/api/readings")
    .send({ slot: 0, day: data.day })
    .expect(400, /Please enter a glucose value/);
  await a
    .put("/api/readings/" + id)
    .send({ ...data, notes: 'rest, "walk"', tags: ["after exercise"] })
    .expect(200);
  const csv = await a
    .get("/api/reports/export?from=2024-02-01&to=2024-02-29")
    .expect(200)
    .expect("Content-Type", /text\/csv/)
    .expect("Content-Disposition", /attachment/);
  assert.match(csv.text, /^date,slot,value_mgdl,notes,tags\r\n/);
  assert.match(csv.text, /"rest, ""walk"""/);
  assert.equal(
    (await b.get("/api/reports/export?from=2024-02-01&to=2024-02-29")).text
      .trim()
      .split("\n").length,
    1,
  );
  const tagged = await a.get("/api/readings?tag=after%20exercise").expect(200);
  assert.ok(tagged.body[0].updated_at);
  await a.get("/api/reports/weekly").expect(200);

  const empty = await b.get("/api/reports?day=" + data.day).expect(200);
  assert.equal(empty.body.count, 0);
  assert.equal(empty.body.average, null);
  await a
    .post("/api/readings")
    .send({ ...data, value: 40.2 })
    .expect(400, /between/);
  await a
    .post("/api/readings")
    .send(data)
    .expect(409, /already/);
  for (let slot = 1; slot < 4; slot++)
    await a
      .post("/api/readings")
      .send({ ...data, slot, value: 100 + slot })
      .expect(200);
  await a
    .post("/api/readings")
    .send(data)
    .expect(409, /only 4/);
  assert.equal(await logReminders(db, data.day), 1);
  assert.equal(await logReminders(db, data.day), 0);
  const page = await a.get("/api/readings?page=2&limit=2").expect(200);
  assert.deepEqual(
    page.body.map((r) => r.slot),
    [2, 3],
  );
  await a
    .put("/api/readings/" + id)
    .send({ ...data, value: 600 })
    .expect(200);
  for (const query of [
    "daily&day=2024-02-10",
    "monthly&day=2024-03-01",
    "mtd&day=2024-02-11",
  ]) {
    const { body: r } = await a.get("/api/reports?period=" + query).expect(200);
    assert.deepEqual(
      [r.count, r.lowest, r.highest, r.average],
      [4, 101, 600, "226.5"],
    );
  }
  await a
    .delete("/api/readings/" + id)
    .send({})
    .expect(200);
  await a
    .post("/api/change-password")
    .send({ currentPassword: account.password, password: "updated123" })
    .expect(200);
  await a.get("/api/me").expect(200);
  const previous = process.env.NODE_ENV;
  const log = console.info;
  let token;
  try {
    process.env.NODE_ENV = "development";
    console.info = (label, link) => {
      if (label === "Development reset link:") token = link.split("#reset=")[1];
    };
    await a
      .post("/api/forgot-password")
      .send({ email: account.email })
      .expect(200);
  } finally {
    console.info = log;
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
  assert.equal(token.length, 64);
  const {
    rows: [reset],
  } = await db.query("select reset_hash from users where email=$1", [
    account.email,
  ]);
  assert.notEqual(reset.reset_hash, token);
  await a
    .post("/api/reset-password")
    .send({ token, password: "new-password" })
    .expect(200);
  await b
    .post("/api/reset-password")
    .send({ token, password: "new-password" })
    .expect(400);
  await db.query(
    "insert into readings(patient,day,slot,value) select 1,date '2024-01-01'+i,0,100 from generate_series(0,29) i",
  );
  const estimate = await a
    .post("/api/login")
    .send({ ...account, password: "new-password" })
    .expect(200);
  assert.ok(estimate.body.name);
  const monthly = await a
    .get("/api/reports?period=monthly&day=2024-02-02")
    .expect(200);
  assert.equal(monthly.body.estimatedHbA1c, "5.1");
  if (process.env.TEST_REDIS_URL) {
    const { worker, queue } = await schedule(
      db,
      process.env.TEST_REDIS_URL,
      "sweety-test-" + Date.now(),
    );
    try {
      const ready = once(worker, "completed", {
        signal: AbortSignal.timeout(12000),
      });
      await queue.add("check", {});
      await ready;
      const {
        rows: [logs],
      } = await db.query(
        "select count(*) as n from reminder_logs where day<>date '2024-02-10'",
      );
      assert.equal(Number(logs.n), 2);
    } finally {
      await worker.close();
      await queue.removeJobScheduler("evening");
      await queue.close();
    }
  }
  const blocked = request(createApp(db, "test"));
  for (let i = 0; i < 10; i++)
    await blocked.post("/api/login").send({}).expect(400);
  await blocked
    .post("/api/register")
    .send(account)
    .expect(429)
    .expect((r) => assert.equal(r.body.error.code, "RATE_LIMIT"));
});
