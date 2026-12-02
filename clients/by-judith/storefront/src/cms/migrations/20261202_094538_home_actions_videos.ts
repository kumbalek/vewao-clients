import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_home_actions_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__home_actions_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "home_actions_offers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"tag" varchar,
  	"text" varchar,
  	"detail" varchar,
  	"was" varchar,
  	"now" varchar
  );
  
  CREATE TABLE "home_actions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"brand" varchar,
  	"title" varchar,
  	"lead" varchar,
  	"offers_title" varchar,
  	"note" varchar,
  	"cta_label" varchar,
  	"cta_href" varchar,
  	"image_id" integer,
  	"video_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_home_actions_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "home_actions_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "_home_actions_v_version_offers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"tag" varchar,
  	"text" varchar,
  	"detail" varchar,
  	"was" varchar,
  	"now" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_home_actions_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_brand" varchar,
  	"version_title" varchar,
  	"version_lead" varchar,
  	"version_offers_title" varchar,
  	"version_note" varchar,
  	"version_cta_label" varchar,
  	"version_cta_href" varchar,
  	"version_image_id" integer,
  	"version_video_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__home_actions_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_home_actions_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "videos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"poster_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "home_actions_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "videos_id" integer;
  ALTER TABLE "home_actions_offers" ADD CONSTRAINT "home_actions_offers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_actions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_actions" ADD CONSTRAINT "home_actions_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_actions" ADD CONSTRAINT "home_actions_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_actions_texts" ADD CONSTRAINT "home_actions_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."home_actions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_actions_v_version_offers" ADD CONSTRAINT "_home_actions_v_version_offers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_actions_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_actions_v" ADD CONSTRAINT "_home_actions_v_parent_id_home_actions_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."home_actions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_actions_v" ADD CONSTRAINT "_home_actions_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_actions_v" ADD CONSTRAINT "_home_actions_v_version_video_id_videos_id_fk" FOREIGN KEY ("version_video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_actions_v_texts" ADD CONSTRAINT "_home_actions_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_home_actions_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "videos" ADD CONSTRAINT "videos_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "home_actions_offers_order_idx" ON "home_actions_offers" USING btree ("_order");
  CREATE INDEX "home_actions_offers_parent_id_idx" ON "home_actions_offers" USING btree ("_parent_id");
  CREATE INDEX "home_actions__order_idx" ON "home_actions" USING btree ("_order");
  CREATE INDEX "home_actions_image_idx" ON "home_actions" USING btree ("image_id");
  CREATE INDEX "home_actions_video_idx" ON "home_actions" USING btree ("video_id");
  CREATE INDEX "home_actions_updated_at_idx" ON "home_actions" USING btree ("updated_at");
  CREATE INDEX "home_actions_created_at_idx" ON "home_actions" USING btree ("created_at");
  CREATE INDEX "home_actions__status_idx" ON "home_actions" USING btree ("_status");
  CREATE INDEX "home_actions_texts_order_parent" ON "home_actions_texts" USING btree ("order","parent_id");
  CREATE INDEX "_home_actions_v_version_offers_order_idx" ON "_home_actions_v_version_offers" USING btree ("_order");
  CREATE INDEX "_home_actions_v_version_offers_parent_id_idx" ON "_home_actions_v_version_offers" USING btree ("_parent_id");
  CREATE INDEX "_home_actions_v_parent_idx" ON "_home_actions_v" USING btree ("parent_id");
  CREATE INDEX "_home_actions_v_version_version__order_idx" ON "_home_actions_v" USING btree ("version__order");
  CREATE INDEX "_home_actions_v_version_version_image_idx" ON "_home_actions_v" USING btree ("version_image_id");
  CREATE INDEX "_home_actions_v_version_version_video_idx" ON "_home_actions_v" USING btree ("version_video_id");
  CREATE INDEX "_home_actions_v_version_version_updated_at_idx" ON "_home_actions_v" USING btree ("version_updated_at");
  CREATE INDEX "_home_actions_v_version_version_created_at_idx" ON "_home_actions_v" USING btree ("version_created_at");
  CREATE INDEX "_home_actions_v_version_version__status_idx" ON "_home_actions_v" USING btree ("version__status");
  CREATE INDEX "_home_actions_v_created_at_idx" ON "_home_actions_v" USING btree ("created_at");
  CREATE INDEX "_home_actions_v_updated_at_idx" ON "_home_actions_v" USING btree ("updated_at");
  CREATE INDEX "_home_actions_v_latest_idx" ON "_home_actions_v" USING btree ("latest");
  CREATE INDEX "_home_actions_v_autosave_idx" ON "_home_actions_v" USING btree ("autosave");
  CREATE INDEX "_home_actions_v_texts_order_parent" ON "_home_actions_v_texts" USING btree ("order","parent_id");
  CREATE INDEX "videos_poster_idx" ON "videos" USING btree ("poster_id");
  CREATE INDEX "videos_updated_at_idx" ON "videos" USING btree ("updated_at");
  CREATE INDEX "videos_created_at_idx" ON "videos" USING btree ("created_at");
  CREATE UNIQUE INDEX "videos_filename_idx" ON "videos" USING btree ("filename");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_home_actions_fk" FOREIGN KEY ("home_actions_id") REFERENCES "public"."home_actions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_videos_fk" FOREIGN KEY ("videos_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_home_actions_id_idx" ON "payload_locked_documents_rels" USING btree ("home_actions_id");
  CREATE INDEX "payload_locked_documents_rels_videos_id_idx" ON "payload_locked_documents_rels" USING btree ("videos_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_actions_offers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_actions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_actions_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_home_actions_v_version_offers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_home_actions_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_home_actions_v_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "videos" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "home_actions_offers" CASCADE;
  DROP TABLE "home_actions" CASCADE;
  DROP TABLE "home_actions_texts" CASCADE;
  DROP TABLE "_home_actions_v_version_offers" CASCADE;
  DROP TABLE "_home_actions_v" CASCADE;
  DROP TABLE "_home_actions_v_texts" CASCADE;
  DROP TABLE "videos" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_home_actions_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_videos_fk";
  
  DROP INDEX "payload_locked_documents_rels_home_actions_id_idx";
  DROP INDEX "payload_locked_documents_rels_videos_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "home_actions_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "videos_id";
  DROP TYPE "public"."enum_home_actions_status";
  DROP TYPE "public"."enum__home_actions_v_version_status";`)
}
