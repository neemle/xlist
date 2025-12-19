import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCountToListItems1700000000001 implements MigrationInterface {
  name = 'AddCountToListItems1700000000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "list_items" ADD COLUMN "count" integer NOT NULL DEFAULT (1)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_list_items_text"`);
    await queryRunner.query(`DROP INDEX "IDX_list_items_list_id"`);

    await queryRunner.query(`
      CREATE TABLE "temporary_list_items" (
        "id" varchar PRIMARY KEY NOT NULL,
        "list_id" varchar NOT NULL,
        "text" varchar NOT NULL,
        "is_checked" boolean NOT NULL DEFAULT (0),
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "FK_list_items_list" FOREIGN KEY ("list_id") REFERENCES "lists" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      INSERT INTO "temporary_list_items" ("id", "list_id", "text", "is_checked", "created_at", "updated_at")
      SELECT "id", "list_id", "text", "is_checked", "created_at", "updated_at" FROM "list_items"
    `);

    await queryRunner.query(`DROP TABLE "list_items"`);
    await queryRunner.query(`ALTER TABLE "temporary_list_items" RENAME TO "list_items"`);

    await queryRunner.query(`CREATE INDEX "IDX_list_items_list_id" ON "list_items" ("list_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_list_items_text" ON "list_items" ("text")`);
  }
}

