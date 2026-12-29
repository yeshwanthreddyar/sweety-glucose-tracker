import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { connect } from "./db.js";
import { createApp } from "./api.js";
import { range, validate } from "./domain.js";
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
});
