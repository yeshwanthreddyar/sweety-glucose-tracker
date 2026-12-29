import { connect } from "./db.js";
import { createApp } from "./api.js";
import { randomBytes } from "node:crypto";
if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET)
  throw Error("Set JWT_SECRET");
const port = process.env.PORT || 3000;
createApp(await connect(), process.env.JWT_SECRET || randomBytes(32)).listen(
  port,
  () => console.log("Sweety running on port", port),
);
