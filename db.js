import "dotenv/config";
import pg from "pg";
import { PGlite } from "@electric-sql/pglite";

export async function connect(test = false) {
  const db = test
    ? new PGlite()
    : process.env.DATABASE_URL
      ? new pg.Pool({ connectionString: process.env.DATABASE_URL })
      : new PGlite("./.data");
  await db.query(`CREATE TABLE IF NOT EXISTS users(
id serial primary key, name text not null, email text unique not null, hash text not null)`);
  await db.query(`CREATE TABLE IF NOT EXISTS readings(
id serial primary key, patient integer not null references users(id),
day date not null, slot integer not null check(slot between 0 and 3),
value integer not null check(value between 40 and 600), unique(patient,day,slot))`);
  return db;
}
