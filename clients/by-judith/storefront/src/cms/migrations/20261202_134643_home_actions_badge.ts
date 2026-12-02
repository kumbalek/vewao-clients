import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_home_actions_badge_icon" AS ENUM('gift', 'none');
  CREATE TYPE "public"."enum__home_actions_v_version_badge_icon" AS ENUM('gift', 'none');
  ALTER TABLE "home_actions" ADD COLUMN "badge" varchar;
  ALTER TABLE "home_actions" ADD COLUMN "badge_icon" "enum_home_actions_badge_icon" DEFAULT 'gift';
  ALTER TABLE "_home_actions_v" ADD COLUMN "version_badge" varchar;
  ALTER TABLE "_home_actions_v" ADD COLUMN "version_badge_icon" "enum__home_actions_v_version_badge_icon" DEFAULT 'gift';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_actions" DROP COLUMN "badge";
  ALTER TABLE "home_actions" DROP COLUMN "badge_icon";
  ALTER TABLE "_home_actions_v" DROP COLUMN "version_badge";
  ALTER TABLE "_home_actions_v" DROP COLUMN "version_badge_icon";
  DROP TYPE "public"."enum_home_actions_badge_icon";
  DROP TYPE "public"."enum__home_actions_v_version_badge_icon";`)
}
