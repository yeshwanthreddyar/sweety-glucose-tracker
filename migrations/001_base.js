export const statements = [
  `CREATE TABLE IF NOT EXISTS users(id serial primary key, name text not null, email text unique not null, hash text not null)`,
  `CREATE TABLE IF NOT EXISTS readings(id serial primary key, patient integer not null references users(id),
day date not null, slot integer not null check(slot between 0 and 3),value integer not null check(value between 40 and 600),unique(patient,day,slot))`,
];
export async function up(knex) {
  for (const sql of statements) await knex.raw(sql);
}
export async function down(knex) {
  await knex.schema.dropTable("readings").dropTable("users");
}
