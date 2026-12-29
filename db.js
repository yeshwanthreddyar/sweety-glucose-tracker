import "dotenv/config";
import pg from "pg";
import knex from "knex";
import { PGlite } from "@electric-sql/pglite";
import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const directory = fileURLToPath(new URL("./migrations/", import.meta.url));
export async function connect(test = false) {
  const connection = test
    ? process.env.TEST_DATABASE_URL
    : process.env.DATABASE_URL;
  if (connection) {
    const client = knex({ client: "pg", connection });
    try {
      await client.migrate.latest({ directory, loadExtensions: [".js"] });
    } finally {
      await client.destroy();
    }
    const pool = new pg.Pool({ connectionString: connection });
    return { query: pool.query.bind(pool), close: () => pool.end() };
  }
  // Embedded PostgreSQL has no network driver. Apply the same ordered SQL in transactions.
  const db = test ? new PGlite() : new PGlite("./.data");
  await db.query(
    "create table if not exists local_migrations(name text primary key)",
  );
  for (const name of (await readdir(directory))
    .filter((n) => n.endsWith(".js"))
    .sort()) {
    if (
      (await db.query("select 1 from local_migrations where name=$1", [name]))
        .rows.length
    )
      continue;
    const { statements } = await import("./migrations/" + name);
    await db.transaction(async (tx) => {
      for (const sql of statements) await tx.query(sql);
      await tx.query("insert into local_migrations values($1)", [name]);
    });
  }
  return db;
}
