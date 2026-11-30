import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_articles_image_position" AS ENUM('center', 'top', 'bottom', 'left', 'right');
  CREATE TYPE "public"."enum__articles_v_version_image_position" AS ENUM('center', 'top', 'bottom', 'left', 'right');
  ALTER TABLE "articles" ADD COLUMN "image_position" "enum_articles_image_position" DEFAULT 'center';
  ALTER TABLE "_articles_v" ADD COLUMN "version_image_position" "enum__articles_v_version_image_position" DEFAULT 'center';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "articles" DROP COLUMN "image_position";
  ALTER TABLE "_articles_v" DROP COLUMN "version_image_position";
  DROP TYPE "public"."enum_articles_image_position";
  DROP TYPE "public"."enum__articles_v_version_image_position";`)
}
