import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('users', (table) => {
    table.string('id', 32).primary();
    table.string('username', 64).notNullable().unique();
    table.string('email', 255).notNullable().unique();
    table.string('password_hash', 255).notNullable();
    table
      .enum('global_role', ['admin', 'manager', 'user'], {
        useNative: true,
        enumName: 'global_role_enum',
      })
      .notNullable()
      .defaultTo('user');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('projects', (table) => {
    table.string('id', 32).primary();
    table.string('slug', 128).notNullable().unique();
    table.string('title', 255).notNullable();
    table
      .enum('status', ['draft', 'active', 'on_hold', 'done', 'archived'], {
        useNative: true,
        enumName: 'project_status_enum',
      })
      .notNullable()
      .defaultTo('draft');
    table.string('repo_path', 512).notNullable();
    table.integer('latest_version').notNullable().defaultTo(0);
    table
      .string('created_by', 32)
      .notNullable()
      .references('id')
      .inTable('users');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('projects');
  await knex.schema.dropTableIfExists('users');
  await knex.raw('DROP TYPE IF EXISTS project_status_enum');
  await knex.raw('DROP TYPE IF EXISTS global_role_enum');
}
