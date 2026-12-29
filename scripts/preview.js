// Exercise the production build against a disposable database. No user files are read.
import { chromium } from "playwright-core";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import assert from "node:assert/strict";
import { connect } from "../db.js";
import { createApp } from "../api.js";
import { iso, currentSlot } from "../domain.js";
import { mkdirSync } from "node:fs";
delete process.env.TEST_DATABASE_URL;
const db = await connect(true);
const server = createApp(db, randomBytes(32)).listen(0, "127.0.0.1");
await once(server, "listening");
let browser;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1040 },
  });
  const problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("401"))
      console.log(m.text().slice(0, 140));
  });
  page.setDefaultTimeout(6500);
  const url = "http://127.0.0.1:" + server.address().port;
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const scene = async (name) => {
    await page.getByLabel("Scene", { exact: true }).selectOption(name);
    await page.waitForFunction(
      (n) => document.documentElement.dataset.scene === n,
      name,
    );
    await new Promise((resolve) => setTimeout(resolve, 1050));
  };
  mkdirSync("screenshots", { recursive: true });
  async function shot(name) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(0, 0);
    await page.evaluate(() =>
      document.dispatchEvent(new PointerEvent("pointerleave")),
    );
    await new Promise((resolve) => setTimeout(resolve, 800));
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      "Horizontal overflow on " + name,
    );
    await page.screenshot({ path: "screenshots/" + name + ".png" });
  }
  await page.goto(url);
  await scene("Day");
  await shot("login");
  await click("Create account");
  await page.fill("[name=name]", "Yeshwanth Reddy");
  await page.fill("[name=email]", "demo@example.com");
  await page.fill("[name=password]", randomBytes(12).toString("hex"));
  await page.click("form .primary");
  await page.waitForSelector(".tile");
  for (let i = 1; i <= 62; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    await db.query(
      "insert into readings(patient,day,slot,value) values (1,$1,0,$2),(1,$1,1,$3),(1,$1,2,$4),(1,$1,3,$5)",
      [iso(date), 95 + (i % 8), 132 + (i % 19), 110 + (i % 15), 124 - (i % 13)],
    );
  }
  const active = currentSlot();
  for (let slot = 0; slot < active; slot++)
    await db.query(
      "insert into readings(patient,day,slot,value) values(1,$1,$2,$3)",
      [iso(), slot, [94, 138, 122][slot]],
    );
  await page.reload();
  await page.waitForSelector(".tile");
  await scene("Morning");
  await page.locator(".toast").waitFor({ state: "hidden" });
  await shot("daily");
  await page.mouse.move(300, 300);
  assert.ok(await page.locator(".blob").count(), "glass cursor missing");
  if (active < 0) {
    await click("Reports");
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    await page.fill(".picker", iso(yesterday));
    await click("Add reading");
  } else {
    assert.equal(await page.locator(".empty:enabled").count(), 1);
    await page.locator(".empty:enabled").click();
    assert.equal(
      await page.locator("input[name=slot]:enabled").count(),
      active + 1,
    );
  }
  await click("Save reading");
  await page.getByText("Please enter a glucose value.").first().waitFor();
  await shot("validation");
  if (active >= 0) {
    await page.fill("[name=value]", "113");
    await click("Save reading");
    await page.locator(".tile").filter({ hasText: "113" }).waitFor();
  } else {
    await page.keyboard.press("Escape");
    await click("Dashboard");
  }
  await scene("Sunset");
  await page.setViewportSize({ width: 1280, height: 740 });
  await page.mouse.wheel(0, 800);
  await page.waitForFunction(
    () =>
      Number(getComputedStyle(document.querySelector(".next")).opacity) > 0.1,
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await scene("Night");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.mouse.move(175, 200);
  await page.locator(".blob").waitFor({ state: "hidden" });
  await page.mouse.wheel(0, 700);
  assert.equal(
    await page.locator(".next").evaluate((el) => getComputedStyle(el).opacity),
    "0",
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await click("Reports");
  await click("Monthly");
  await page.waitForSelector(".recharts-line");
  await shot("mobile-reports");
  await page.setViewportSize({ width: 1440, height: 960 });
  await scene("Night");
  await shot("monthly");
  assert.deepEqual(problems, []);
  console.log(
    "Desktop, mobile, scene, scroll and reduced motion checks passed",
  );
} finally {
  await browser?.close();
  server.close();
  await db.close();
}
