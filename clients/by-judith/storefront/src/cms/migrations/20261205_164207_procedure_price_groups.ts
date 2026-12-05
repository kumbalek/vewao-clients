import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "procedures_price_rows" ADD COLUMN "group" varchar;
  ALTER TABLE "_procedures_v_version_price_rows" ADD COLUMN "group" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "procedures_price_rows" DROP COLUMN "group";
  ALTER TABLE "_procedures_v_version_price_rows" DROP COLUMN "group";`)
}
