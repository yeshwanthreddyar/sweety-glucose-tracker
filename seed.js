import { connect } from "./db.js";
import bcrypt from "bcryptjs";
import { iso, currentSlot } from "./domain.js";
const password = process.env.DEMO_PASSWORD;
if (!password || password.length < 8 || Buffer.byteLength(password) > 72)
  throw Error("Set DEMO_PASSWORD (8 characters minimum, 72 bytes maximum)");
const db = await connect();
try {
  const {
    rows: [user],
  } = await db.query(
    "insert into users(name,email,hash) values('Yeshwanth Reddy','demo@example.com',$1) on conflict do nothing returning id",
    [await bcrypt.hash(password, 12)],
  );
  if (!user) throw Error("Demo account already exists");
  const params = [user.id],
    tuples = [];
  for (let i = 0; i < 62; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    for (
      let slot = 0;
      slot < (i ? 4 : Math.max(0, currentSlot(date)));
      slot++
    ) {
      const n = params.length;
      params.push(
        iso(date),
        slot,
        [94, 138, 122, 130][slot] +
          Math.round(13 * Math.sin(i * 3.7 + slot) * Math.min(i, 1)),
      );
      tuples.push(`($1,$${n + 1},$${n + 2},$${n + 3})`);
    }
  }
  await db.query(
    "insert into readings(patient,day,slot,value) values " + tuples.join(","),
    params,
  );
} finally {
  await (db.close ? db.close() : db.end());
}
