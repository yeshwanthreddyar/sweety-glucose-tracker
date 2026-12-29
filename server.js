import { connect } from "./db.js";
import { createApp } from "./api.js";
import { schedule } from "./reminders.js";
import { randomBytes } from "node:crypto";
if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET)
  throw Error("Set JWT_SECRET");
process.env.NODE_ENV ??= "development";
const port = process.env.PORT || 3000,
  db = await connect();
createApp(db, process.env.JWT_SECRET || randomBytes(32)).listen(port, () =>
  console.log("Sweety running on port", port),
);
schedule(db).catch(() => console.error("Reminder scheduler unavailable"));
