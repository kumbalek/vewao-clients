import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "procedures_blocks_quote" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"text" varchar,
  	"author" varchar,
  	"role" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "procedures_blocks_comparison_table_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar
  );
  
  CREATE TABLE "procedures_blocks_comparison_table_rows_cells" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "procedures_blocks_comparison_table_rows" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "procedures_blocks_comparison_table" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"intro" varchar,
  	"highlight_column" numeric,
  	"block_name" varchar
  );
  
  CREATE TABLE "procedures_blocks_product_feature" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"product_id" integer,
  	"note" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "procedures_blocks_product_rail" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"category" varchar,
  	"limit" numeric DEFAULT 8,
  	"link_label" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_procedures_v_blocks_quote" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"text" varchar,
  	"author" varchar,
  	"role" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_procedures_v_blocks_comparison_table_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_procedures_v_blocks_comparison_table_rows_cells" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_procedures_v_blocks_comparison_table_rows" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_procedures_v_blocks_comparison_table" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"intro" varchar,
  	"highlight_column" numeric,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_procedures_v_blocks_product_feature" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"product_id" integer,
  	"note" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_procedures_v_blocks_product_rail" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"category" varchar,
  	"limit" numeric DEFAULT 8,
  	"link_label" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "procedures_blocks_quote" ADD CONSTRAINT "procedures_blocks_quote_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures_blocks_comparison_table_columns" ADD CONSTRAINT "procedures_blocks_comparison_table_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures_blocks_comparison_table"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures_blocks_comparison_table_rows_cells" ADD CONSTRAINT "procedures_blocks_comparison_table_rows_cells_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures_blocks_comparison_table_rows"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures_blocks_comparison_table_rows" ADD CONSTRAINT "procedures_blocks_comparison_table_rows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures_blocks_comparison_table"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures_blocks_comparison_table" ADD CONSTRAINT "procedures_blocks_comparison_table_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures_blocks_product_feature" ADD CONSTRAINT "procedures_blocks_product_feature_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "procedures_blocks_product_feature" ADD CONSTRAINT "procedures_blocks_product_feature_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures_blocks_product_rail" ADD CONSTRAINT "procedures_blocks_product_rail_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_blocks_quote" ADD CONSTRAINT "_procedures_v_blocks_quote_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_blocks_comparison_table_columns" ADD CONSTRAINT "_procedures_v_blocks_comparison_table_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v_blocks_comparison_table"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_blocks_comparison_table_rows_cells" ADD CONSTRAINT "_procedures_v_blocks_comparison_table_rows_cells_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v_blocks_comparison_table_rows"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_blocks_comparison_table_rows" ADD CONSTRAINT "_procedures_v_blocks_comparison_table_rows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v_blocks_comparison_table"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_blocks_comparison_table" ADD CONSTRAINT "_procedures_v_blocks_comparison_table_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_blocks_product_feature" ADD CONSTRAINT "_procedures_v_blocks_product_feature_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_procedures_v_blocks_product_feature" ADD CONSTRAINT "_procedures_v_blocks_product_feature_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_blocks_product_rail" ADD CONSTRAINT "_procedures_v_blocks_product_rail_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "procedures_blocks_quote_order_idx" ON "procedures_blocks_quote" USING btree ("_order");
  CREATE INDEX "procedures_blocks_quote_parent_id_idx" ON "procedures_blocks_quote" USING btree ("_parent_id");
  CREATE INDEX "procedures_blocks_quote_path_idx" ON "procedures_blocks_quote" USING btree ("_path");
  CREATE INDEX "procedures_blocks_comparison_table_columns_order_idx" ON "procedures_blocks_comparison_table_columns" USING btree ("_order");
  CREATE INDEX "procedures_blocks_comparison_table_columns_parent_id_idx" ON "procedures_blocks_comparison_table_columns" USING btree ("_parent_id");
  CREATE INDEX "procedures_blocks_comparison_table_rows_cells_order_idx" ON "procedures_blocks_comparison_table_rows_cells" USING btree ("_order");
  CREATE INDEX "procedures_blocks_comparison_table_rows_cells_parent_id_idx" ON "procedures_blocks_comparison_table_rows_cells" USING btree ("_parent_id");
  CREATE INDEX "procedures_blocks_comparison_table_rows_order_idx" ON "procedures_blocks_comparison_table_rows" USING btree ("_order");
  CREATE INDEX "procedures_blocks_comparison_table_rows_parent_id_idx" ON "procedures_blocks_comparison_table_rows" USING btree ("_parent_id");
  CREATE INDEX "procedures_blocks_comparison_table_order_idx" ON "procedures_blocks_comparison_table" USING btree ("_order");
  CREATE INDEX "procedures_blocks_comparison_table_parent_id_idx" ON "procedures_blocks_comparison_table" USING btree ("_parent_id");
  CREATE INDEX "procedures_blocks_comparison_table_path_idx" ON "procedures_blocks_comparison_table" USING btree ("_path");
  CREATE INDEX "procedures_blocks_product_feature_order_idx" ON "procedures_blocks_product_feature" USING btree ("_order");
  CREATE INDEX "procedures_blocks_product_feature_parent_id_idx" ON "procedures_blocks_product_feature" USING btree ("_parent_id");
  CREATE INDEX "procedures_blocks_product_feature_path_idx" ON "procedures_blocks_product_feature" USING btree ("_path");
  CREATE INDEX "procedures_blocks_product_feature_product_idx" ON "procedures_blocks_product_feature" USING btree ("product_id");
  CREATE INDEX "procedures_blocks_product_rail_order_idx" ON "procedures_blocks_product_rail" USING btree ("_order");
  CREATE INDEX "procedures_blocks_product_rail_parent_id_idx" ON "procedures_blocks_product_rail" USING btree ("_parent_id");
  CREATE INDEX "procedures_blocks_product_rail_path_idx" ON "procedures_blocks_product_rail" USING btree ("_path");
  CREATE INDEX "_procedures_v_blocks_quote_order_idx" ON "_procedures_v_blocks_quote" USING btree ("_order");
  CREATE INDEX "_procedures_v_blocks_quote_parent_id_idx" ON "_procedures_v_blocks_quote" USING btree ("_parent_id");
  CREATE INDEX "_procedures_v_blocks_quote_path_idx" ON "_procedures_v_blocks_quote" USING btree ("_path");
  CREATE INDEX "_procedures_v_blocks_comparison_table_columns_order_idx" ON "_procedures_v_blocks_comparison_table_columns" USING btree ("_order");
  CREATE INDEX "_procedures_v_blocks_comparison_table_columns_parent_id_idx" ON "_procedures_v_blocks_comparison_table_columns" USING btree ("_parent_id");
  CREATE INDEX "_procedures_v_blocks_comparison_table_rows_cells_order_idx" ON "_procedures_v_blocks_comparison_table_rows_cells" USING btree ("_order");
  CREATE INDEX "_procedures_v_blocks_comparison_table_rows_cells_parent_id_idx" ON "_procedures_v_blocks_comparison_table_rows_cells" USING btree ("_parent_id");
  CREATE INDEX "_procedures_v_blocks_comparison_table_rows_order_idx" ON "_procedures_v_blocks_comparison_table_rows" USING btree ("_order");
  CREATE INDEX "_procedures_v_blocks_comparison_table_rows_parent_id_idx" ON "_procedures_v_blocks_comparison_table_rows" USING btree ("_parent_id");
  CREATE INDEX "_procedures_v_blocks_comparison_table_order_idx" ON "_procedures_v_blocks_comparison_table" USING btree ("_order");
  CREATE INDEX "_procedures_v_blocks_comparison_table_parent_id_idx" ON "_procedures_v_blocks_comparison_table" USING btree ("_parent_id");
  CREATE INDEX "_procedures_v_blocks_comparison_table_path_idx" ON "_procedures_v_blocks_comparison_table" USING btree ("_path");
  CREATE INDEX "_procedures_v_blocks_product_feature_order_idx" ON "_procedures_v_blocks_product_feature" USING btree ("_order");
  CREATE INDEX "_procedures_v_blocks_product_feature_parent_id_idx" ON "_procedures_v_blocks_product_feature" USING btree ("_parent_id");
  CREATE INDEX "_procedures_v_blocks_product_feature_path_idx" ON "_procedures_v_blocks_product_feature" USING btree ("_path");
  CREATE INDEX "_procedures_v_blocks_product_feature_product_idx" ON "_procedures_v_blocks_product_feature" USING btree ("product_id");
  CREATE INDEX "_procedures_v_blocks_product_rail_order_idx" ON "_procedures_v_blocks_product_rail" USING btree ("_order");
  CREATE INDEX "_procedures_v_blocks_product_rail_parent_id_idx" ON "_procedures_v_blocks_product_rail" USING btree ("_parent_id");
  CREATE INDEX "_procedures_v_blocks_product_rail_path_idx" ON "_procedures_v_blocks_product_rail" USING btree ("_path");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "procedures_blocks_quote" CASCADE;
  DROP TABLE "procedures_blocks_comparison_table_columns" CASCADE;
  DROP TABLE "procedures_blocks_comparison_table_rows_cells" CASCADE;
  DROP TABLE "procedures_blocks_comparison_table_rows" CASCADE;
  DROP TABLE "procedures_blocks_comparison_table" CASCADE;
  DROP TABLE "procedures_blocks_product_feature" CASCADE;
  DROP TABLE "procedures_blocks_product_rail" CASCADE;
  DROP TABLE "_procedures_v_blocks_quote" CASCADE;
  DROP TABLE "_procedures_v_blocks_comparison_table_columns" CASCADE;
  DROP TABLE "_procedures_v_blocks_comparison_table_rows_cells" CASCADE;
  DROP TABLE "_procedures_v_blocks_comparison_table_rows" CASCADE;
  DROP TABLE "_procedures_v_blocks_comparison_table" CASCADE;
  DROP TABLE "_procedures_v_blocks_product_feature" CASCADE;
  DROP TABLE "_procedures_v_blocks_product_rail" CASCADE;`)
}
