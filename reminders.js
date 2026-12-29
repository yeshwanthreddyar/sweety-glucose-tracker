import { iso } from "./domain.js";
export async function logReminders(db, day = iso()) {
  const { rows } = await db.query(
    `insert into reminder_logs(patient,day,reading_count)
select u.id,$1::date,count(r.id) from users u left join readings r on u.id=r.patient and r.day=$1::date
group by u.id having count(r.id)<4 on conflict(patient,day) do nothing returning patient,reading_count`,
    [day],
  );
  for (const row of rows)
    console.info("Reminder logged", day, row.patient, row.reading_count);
  return rows.length;
}
export async function schedule(
  db,
  redis = process.env.REDIS_URL,
  queueName = "sweety-daily",
) {
  if (!redis) return;
  const { Queue, Worker } = await import("bullmq");
  const url = new URL(redis);
  const connection = {
    host: url.hostname,
    port: Number(url.port || 6379),
    username: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    db: Number(url.pathname.slice(1) || 0),
    ...(url.protocol === "rediss:" ? { tls: {} } : {}),
  };
  const queue = new Queue(queueName, { connection });
  const worker = new Worker(queueName, () => logReminders(db), { connection });
  for (const source of [queue, worker])
    source.on("error", () => console.error("Reminder queue unavailable"));
  worker.on("failed", () => console.error("Reminder job failed"));
  await queue.upsertJobScheduler(
    "evening",
    { pattern: "0 21 * * *", tz: process.env.TZ || "UTC" },
    {
      name: "daily",
      opts: { removeOnComplete: 30, attempts: 3, backoff: 5000 },
    },
  );
  return { queue, worker };
}
