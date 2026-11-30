import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "procedures" ADD COLUMN "cta_href" varchar;
  ALTER TABLE "_procedures_v" ADD COLUMN "version_cta_href" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "procedures" DROP COLUMN "cta_href";
  ALTER TABLE "_procedures_v" DROP COLUMN "version_cta_href";`)
}
