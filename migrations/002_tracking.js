export const statements = [
  `ALTER TABLE users ADD COLUMN version integer not null default 0, ADD COLUMN reset_hash text unique, ADD COLUMN reset_expires timestamptz`,
  `ALTER TABLE readings ADD COLUMN created_at timestamptz not null default now(), ADD COLUMN updated_at timestamptz not null default now(), ADD COLUMN notes varchar(200) not null default '', ADD COLUMN tags text[] not null default '{}'`,
  `CREATE TABLE reminder_logs(id serial primary key,patient integer not null references users(id),day date not null, reading_count integer not null,created_at timestamptz not null default now(),unique(patient,day))`,
];
export async function up(knex) {
  for (const sql of statements) await knex.raw(sql);
}
export async function down(knex) {
  await knex.schema.dropTable("reminder_logs");
  await knex.schema.alterTable("readings", (t) =>
    t.dropColumns("notes", "tags", "created_at", "updated_at"),
  );
  await knex.schema.alterTable("users", (t) =>
    t.dropColumns("version", "reset_hash", "reset_expires"),
  );
}
