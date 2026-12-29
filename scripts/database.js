import { connect } from "../db.js";
const reset = process.argv.includes("--reset");
if (
  reset &&
  (process.env.NODE_ENV !== "development" ||
    !process.argv.includes("--confirm") ||
    (process.env.DATABASE_URL &&
      !["localhost", "127.0.0.1", "[::1]"].includes(
        new URL(process.env.DATABASE_URL).hostname,
      )))
)
  throw Error("Reset needs development mode, a local database and --confirm.");
const db = await connect();
try {
  if (reset)
    await db.query("truncate reminder_logs, readings, users restart identity");
  console.log(reset ? "Local Sweety data cleared" : "Migrations complete");
} finally {
  await db.close();
}
