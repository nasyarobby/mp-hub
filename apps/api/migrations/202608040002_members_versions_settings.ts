import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('project_members', (table) => {
    table
      .string('project_id', 32)
      .notNullable()
      .references('id')
      .inTable('projects')
      .onDelete('CASCADE');
    table
      .string('user_id', 32)
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');
    table
      .enum('role', ['staff', 'member'], {
        useNative: true,
        enumName: 'project_role_enum',
      })
      .notNullable()
      .defaultTo('member');
    table.primary(['project_id', 'user_id']);
  });

  await knex.schema.createTable('project_versions', (table) => {
    table.string('id', 32).primary();
    table
      .string('project_id', 32)
      .notNullable()
      .references('id')
      .inTable('projects')
      .onDelete('CASCADE');
    table.integer('version').notNullable();
    table.string('git_tag', 32).notNullable();
    table.string('commit_sha', 64).notNullable();
    table
      .string('published_by', 32)
      .notNullable()
      .references('id')
      .inTable('users');
    table.timestamp('published_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.text('message').nullable();
    table.unique(['project_id', 'version']);
  });

  await knex.schema.createTable('app_settings', (table) => {
    table.string('key', 128).primary();
    table.text('value').notNullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('app_settings');
  await knex.schema.dropTableIfExists('project_versions');
  await knex.schema.dropTableIfExists('project_members');
  await knex.raw('DROP TYPE IF EXISTS project_role_enum');
}
