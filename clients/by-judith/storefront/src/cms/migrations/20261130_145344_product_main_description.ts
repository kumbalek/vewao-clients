import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "main_description" jsonb;
  ALTER TABLE "_products_v" ADD COLUMN "version_main_description" jsonb;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" DROP COLUMN "main_description";
  ALTER TABLE "_products_v" DROP COLUMN "version_main_description";`)
}
