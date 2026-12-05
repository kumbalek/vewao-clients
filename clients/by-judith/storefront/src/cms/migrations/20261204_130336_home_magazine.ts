import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_home_magazine_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__home_magazine_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "home_magazine" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"article_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"label" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_home_magazine_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_home_magazine_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_article_id" integer,
  	"version_title" varchar,
  	"version_text" varchar,
  	"version_label" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__home_magazine_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "home_magazine_id" integer;
  ALTER TABLE "home_magazine" ADD CONSTRAINT "home_magazine_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_magazine_v" ADD CONSTRAINT "_home_magazine_v_parent_id_home_magazine_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."home_magazine"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_magazine_v" ADD CONSTRAINT "_home_magazine_v_version_article_id_articles_id_fk" FOREIGN KEY ("version_article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "home_magazine__order_idx" ON "home_magazine" USING btree ("_order");
  CREATE INDEX "home_magazine_article_idx" ON "home_magazine" USING btree ("article_id");
  CREATE INDEX "home_magazine_updated_at_idx" ON "home_magazine" USING btree ("updated_at");
  CREATE INDEX "home_magazine_created_at_idx" ON "home_magazine" USING btree ("created_at");
  CREATE INDEX "home_magazine__status_idx" ON "home_magazine" USING btree ("_status");
  CREATE INDEX "_home_magazine_v_parent_idx" ON "_home_magazine_v" USING btree ("parent_id");
  CREATE INDEX "_home_magazine_v_version_version__order_idx" ON "_home_magazine_v" USING btree ("version__order");
  CREATE INDEX "_home_magazine_v_version_version_article_idx" ON "_home_magazine_v" USING btree ("version_article_id");
  CREATE INDEX "_home_magazine_v_version_version_updated_at_idx" ON "_home_magazine_v" USING btree ("version_updated_at");
  CREATE INDEX "_home_magazine_v_version_version_created_at_idx" ON "_home_magazine_v" USING btree ("version_created_at");
  CREATE INDEX "_home_magazine_v_version_version__status_idx" ON "_home_magazine_v" USING btree ("version__status");
  CREATE INDEX "_home_magazine_v_created_at_idx" ON "_home_magazine_v" USING btree ("created_at");
  CREATE INDEX "_home_magazine_v_updated_at_idx" ON "_home_magazine_v" USING btree ("updated_at");
  CREATE INDEX "_home_magazine_v_latest_idx" ON "_home_magazine_v" USING btree ("latest");
  CREATE INDEX "_home_magazine_v_autosave_idx" ON "_home_magazine_v" USING btree ("autosave");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_home_magazine_fk" FOREIGN KEY ("home_magazine_id") REFERENCES "public"."home_magazine"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_home_magazine_id_idx" ON "payload_locked_documents_rels" USING btree ("home_magazine_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_magazine" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_home_magazine_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "home_magazine" CASCADE;
  DROP TABLE "_home_magazine_v" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_home_magazine_fk";
  
  DROP INDEX "payload_locked_documents_rels_home_magazine_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "home_magazine_id";
  DROP TYPE "public"."enum_home_magazine_status";
  DROP TYPE "public"."enum__home_magazine_v_version_status";`)
}
