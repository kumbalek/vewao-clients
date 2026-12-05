import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "procedures_details_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"text" jsonb
  );
  
  CREATE TABLE "_procedures_v_version_details_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"text" jsonb,
  	"_uuid" varchar
  );
  
  ALTER TABLE "procedures" ADD COLUMN "details_name" varchar;
  ALTER TABLE "procedures" ADD COLUMN "details_tagline" varchar;
  ALTER TABLE "_procedures_v" ADD COLUMN "version_details_name" varchar;
  ALTER TABLE "_procedures_v" ADD COLUMN "version_details_tagline" varchar;
  ALTER TABLE "procedures_details_points" ADD CONSTRAINT "procedures_details_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_version_details_points" ADD CONSTRAINT "_procedures_v_version_details_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "procedures_details_points_order_idx" ON "procedures_details_points" USING btree ("_order");
  CREATE INDEX "procedures_details_points_parent_id_idx" ON "procedures_details_points" USING btree ("_parent_id");
  CREATE INDEX "_procedures_v_version_details_points_order_idx" ON "_procedures_v_version_details_points" USING btree ("_order");
  CREATE INDEX "_procedures_v_version_details_points_parent_id_idx" ON "_procedures_v_version_details_points" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "procedures_details_points" CASCADE;
  DROP TABLE "_procedures_v_version_details_points" CASCADE;
  ALTER TABLE "procedures" DROP COLUMN "details_name";
  ALTER TABLE "procedures" DROP COLUMN "details_tagline";
  ALTER TABLE "_procedures_v" DROP COLUMN "version_details_name";
  ALTER TABLE "_procedures_v" DROP COLUMN "version_details_tagline";`)
}
