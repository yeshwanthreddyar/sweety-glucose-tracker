// Run only on the disposable Compose stack created by CI.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";

assert.equal(process.env.GITHUB_ACTIONS, "true");
const origin = "http://127.0.0.1:8080";
let cookie = "";
async function request(path, method = "GET", data) {
  const response = await fetch(origin + path, {
    method,
    headers: { cookie, "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(5000),
  });
  assert.ok(response.ok, method + " " + path + " returned " + response.status);
  return response;
}
async function ready() {
  for (let attempt = 0; attempt < 30; attempt++) {
    const res = await fetch(origin + "/api/me").catch(() => null);
    if (res?.status === 401) return;
    await wait(1000);
  }
  throw Error("API did not become ready through Nginx");
}
await ready();
const html = await (await request("/")).text();
assert.match(html, /Sweety/);
const script = html.match(/src="(\/assets\/[^"]+\.js)"/)[1];
assert.match((await request(script)).headers.get("content-type"), /javascript/);
const login = await request("/api/login", "POST", {
  email: "demo@example.com",
  password: process.env.DEMO_PASSWORD,
});
cookie = login.headers.get("set-cookie").split(";")[0];
const report = await (await request("/api/reports?period=monthly")).json();
assert.ok(report.count >= 112);
const reading = { day: "2020-01-01", slot: 0, value: 102 };
const created = await (await request("/api/readings", "POST", reading)).json();
const path = "/api/readings/" + created.id;
await request(path, "PUT", { ...reading, value: 112 });
execFileSync("docker", ["compose", "restart", "api"], { stdio: "inherit" });
await ready();
assert.equal((await (await request(path)).json()).value, 112);
const csv = await request("/api/reports/export?from=2020-01-01&to=2020-01-01");
assert.match(await csv.text(), /112/);
await request(path, "DELETE", {});
const daily = await (await request("/api/reports?day=2020-01-01")).json();
assert.equal(daily.count, 0);
console.log("UI, login, reports, CRUD, API restart and CSV passed");
