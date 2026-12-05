import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "pages_blocks_selected_products" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"products_id" integer
  );
  
  CREATE TABLE "_pages_v_blocks_selected_products" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"products_id" integer
  );
  
  CREATE TABLE "procedures_card_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "procedures_blocks_selected_products" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "procedures_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"products_id" integer
  );
  
  CREATE TABLE "_procedures_v_version_card_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_procedures_v_blocks_selected_products" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_procedures_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"products_id" integer
  );
  
  ALTER TABLE "pages_blocks_quote" ADD COLUMN "portrait_id" integer;
  ALTER TABLE "_pages_v_blocks_quote" ADD COLUMN "portrait_id" integer;
  ALTER TABLE "procedures_blocks_quote" ADD COLUMN "portrait_id" integer;
  ALTER TABLE "procedures" ADD COLUMN "card_heading" varchar;
  ALTER TABLE "procedures" ADD COLUMN "card_video_id" integer;
  ALTER TABLE "_procedures_v_blocks_quote" ADD COLUMN "portrait_id" integer;
  ALTER TABLE "_procedures_v" ADD COLUMN "version_card_heading" varchar;
  ALTER TABLE "_procedures_v" ADD COLUMN "version_card_video_id" integer;
  ALTER TABLE "pages_blocks_selected_products" ADD CONSTRAINT "pages_blocks_selected_products_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_selected_products" ADD CONSTRAINT "_pages_v_blocks_selected_products_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures_card_points" ADD CONSTRAINT "procedures_card_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures_blocks_selected_products" ADD CONSTRAINT "procedures_blocks_selected_products_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures_rels" ADD CONSTRAINT "procedures_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures_rels" ADD CONSTRAINT "procedures_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_version_card_points" ADD CONSTRAINT "_procedures_v_version_card_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_blocks_selected_products" ADD CONSTRAINT "_procedures_v_blocks_selected_products_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_rels" ADD CONSTRAINT "_procedures_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_procedures_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_rels" ADD CONSTRAINT "_procedures_v_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_selected_products_order_idx" ON "pages_blocks_selected_products" USING btree ("_order");
  CREATE INDEX "pages_blocks_selected_products_parent_id_idx" ON "pages_blocks_selected_products" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_selected_products_path_idx" ON "pages_blocks_selected_products" USING btree ("_path");
  CREATE INDEX "pages_rels_order_idx" ON "pages_rels" USING btree ("order");
  CREATE INDEX "pages_rels_parent_idx" ON "pages_rels" USING btree ("parent_id");
  CREATE INDEX "pages_rels_path_idx" ON "pages_rels" USING btree ("path");
  CREATE INDEX "pages_rels_products_id_idx" ON "pages_rels" USING btree ("products_id");
  CREATE INDEX "_pages_v_blocks_selected_products_order_idx" ON "_pages_v_blocks_selected_products" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_selected_products_parent_id_idx" ON "_pages_v_blocks_selected_products" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_selected_products_path_idx" ON "_pages_v_blocks_selected_products" USING btree ("_path");
  CREATE INDEX "_pages_v_rels_order_idx" ON "_pages_v_rels" USING btree ("order");
  CREATE INDEX "_pages_v_rels_parent_idx" ON "_pages_v_rels" USING btree ("parent_id");
  CREATE INDEX "_pages_v_rels_path_idx" ON "_pages_v_rels" USING btree ("path");
  CREATE INDEX "_pages_v_rels_products_id_idx" ON "_pages_v_rels" USING btree ("products_id");
  CREATE INDEX "procedures_card_points_order_idx" ON "procedures_card_points" USING btree ("_order");
  CREATE INDEX "procedures_card_points_parent_id_idx" ON "procedures_card_points" USING btree ("_parent_id");
  CREATE INDEX "procedures_blocks_selected_products_order_idx" ON "procedures_blocks_selected_products" USING btree ("_order");
  CREATE INDEX "procedures_blocks_selected_products_parent_id_idx" ON "procedures_blocks_selected_products" USING btree ("_parent_id");
  CREATE INDEX "procedures_blocks_selected_products_path_idx" ON "procedures_blocks_selected_products" USING btree ("_path");
  CREATE INDEX "procedures_rels_order_idx" ON "procedures_rels" USING btree ("order");
  CREATE INDEX "procedures_rels_parent_idx" ON "procedures_rels" USING btree ("parent_id");
  CREATE INDEX "procedures_rels_path_idx" ON "procedures_rels" USING btree ("path");
  CREATE INDEX "procedures_rels_products_id_idx" ON "procedures_rels" USING btree ("products_id");
  CREATE INDEX "_procedures_v_version_card_points_order_idx" ON "_procedures_v_version_card_points" USING btree ("_order");
  CREATE INDEX "_procedures_v_version_card_points_parent_id_idx" ON "_procedures_v_version_card_points" USING btree ("_parent_id");
  CREATE INDEX "_procedures_v_blocks_selected_products_order_idx" ON "_procedures_v_blocks_selected_products" USING btree ("_order");
  CREATE INDEX "_procedures_v_blocks_selected_products_parent_id_idx" ON "_procedures_v_blocks_selected_products" USING btree ("_parent_id");
  CREATE INDEX "_procedures_v_blocks_selected_products_path_idx" ON "_procedures_v_blocks_selected_products" USING btree ("_path");
  CREATE INDEX "_procedures_v_rels_order_idx" ON "_procedures_v_rels" USING btree ("order");
  CREATE INDEX "_procedures_v_rels_parent_idx" ON "_procedures_v_rels" USING btree ("parent_id");
  CREATE INDEX "_procedures_v_rels_path_idx" ON "_procedures_v_rels" USING btree ("path");
  CREATE INDEX "_procedures_v_rels_products_id_idx" ON "_procedures_v_rels" USING btree ("products_id");
  ALTER TABLE "pages_blocks_quote" ADD CONSTRAINT "pages_blocks_quote_portrait_id_media_id_fk" FOREIGN KEY ("portrait_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_quote" ADD CONSTRAINT "_pages_v_blocks_quote_portrait_id_media_id_fk" FOREIGN KEY ("portrait_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "procedures_blocks_quote" ADD CONSTRAINT "procedures_blocks_quote_portrait_id_media_id_fk" FOREIGN KEY ("portrait_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "procedures" ADD CONSTRAINT "procedures_card_video_id_videos_id_fk" FOREIGN KEY ("card_video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_procedures_v_blocks_quote" ADD CONSTRAINT "_procedures_v_blocks_quote_portrait_id_media_id_fk" FOREIGN KEY ("portrait_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_procedures_v" ADD CONSTRAINT "_procedures_v_version_card_video_id_videos_id_fk" FOREIGN KEY ("version_card_video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_blocks_quote_portrait_idx" ON "pages_blocks_quote" USING btree ("portrait_id");
  CREATE INDEX "_pages_v_blocks_quote_portrait_idx" ON "_pages_v_blocks_quote" USING btree ("portrait_id");
  CREATE INDEX "procedures_blocks_quote_portrait_idx" ON "procedures_blocks_quote" USING btree ("portrait_id");
  CREATE INDEX "procedures_card_card_video_idx" ON "procedures" USING btree ("card_video_id");
  CREATE INDEX "_procedures_v_blocks_quote_portrait_idx" ON "_procedures_v_blocks_quote" USING btree ("portrait_id");
  CREATE INDEX "_procedures_v_version_card_version_card_video_idx" ON "_procedures_v" USING btree ("version_card_video_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_selected_products" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_selected_products" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "procedures_card_points" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "procedures_blocks_selected_products" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "procedures_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_procedures_v_version_card_points" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_procedures_v_blocks_selected_products" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_procedures_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "pages_blocks_selected_products" CASCADE;
  DROP TABLE "pages_rels" CASCADE;
  DROP TABLE "_pages_v_blocks_selected_products" CASCADE;
  DROP TABLE "_pages_v_rels" CASCADE;
  DROP TABLE "procedures_card_points" CASCADE;
  DROP TABLE "procedures_blocks_selected_products" CASCADE;
  DROP TABLE "procedures_rels" CASCADE;
  DROP TABLE "_procedures_v_version_card_points" CASCADE;
  DROP TABLE "_procedures_v_blocks_selected_products" CASCADE;
  DROP TABLE "_procedures_v_rels" CASCADE;
  ALTER TABLE "pages_blocks_quote" DROP CONSTRAINT "pages_blocks_quote_portrait_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_quote" DROP CONSTRAINT "_pages_v_blocks_quote_portrait_id_media_id_fk";
  
  ALTER TABLE "procedures_blocks_quote" DROP CONSTRAINT "procedures_blocks_quote_portrait_id_media_id_fk";
  
  ALTER TABLE "procedures" DROP CONSTRAINT "procedures_card_video_id_videos_id_fk";
  
  ALTER TABLE "_procedures_v_blocks_quote" DROP CONSTRAINT "_procedures_v_blocks_quote_portrait_id_media_id_fk";
  
  ALTER TABLE "_procedures_v" DROP CONSTRAINT "_procedures_v_version_card_video_id_videos_id_fk";
  
  DROP INDEX "pages_blocks_quote_portrait_idx";
  DROP INDEX "_pages_v_blocks_quote_portrait_idx";
  DROP INDEX "procedures_blocks_quote_portrait_idx";
  DROP INDEX "procedures_card_card_video_idx";
  DROP INDEX "_procedures_v_blocks_quote_portrait_idx";
  DROP INDEX "_procedures_v_version_card_version_card_video_idx";
  ALTER TABLE "pages_blocks_quote" DROP COLUMN "portrait_id";
  ALTER TABLE "_pages_v_blocks_quote" DROP COLUMN "portrait_id";
  ALTER TABLE "procedures_blocks_quote" DROP COLUMN "portrait_id";
  ALTER TABLE "procedures" DROP COLUMN "card_heading";
  ALTER TABLE "procedures" DROP COLUMN "card_video_id";
  ALTER TABLE "_procedures_v_blocks_quote" DROP COLUMN "portrait_id";
  ALTER TABLE "_procedures_v" DROP COLUMN "version_card_heading";
  ALTER TABLE "_procedures_v" DROP COLUMN "version_card_video_id";`)
}
