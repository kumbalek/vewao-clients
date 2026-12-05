import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "procedures_price_rows" ADD COLUMN "product_id" integer;
  ALTER TABLE "procedures_price_rows" ADD COLUMN "variant" varchar;
  ALTER TABLE "procedures" ADD COLUMN "price_product_id" integer;
  ALTER TABLE "procedures" ADD COLUMN "price_variant" varchar;
  ALTER TABLE "_procedures_v_version_price_rows" ADD COLUMN "product_id" integer;
  ALTER TABLE "_procedures_v_version_price_rows" ADD COLUMN "variant" varchar;
  ALTER TABLE "_procedures_v" ADD COLUMN "version_price_product_id" integer;
  ALTER TABLE "_procedures_v" ADD COLUMN "version_price_variant" varchar;
  ALTER TABLE "procedures_price_rows" ADD CONSTRAINT "procedures_price_rows_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "procedures" ADD CONSTRAINT "procedures_price_product_id_products_id_fk" FOREIGN KEY ("price_product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_procedures_v_version_price_rows" ADD CONSTRAINT "_procedures_v_version_price_rows_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_procedures_v" ADD CONSTRAINT "_procedures_v_version_price_product_id_products_id_fk" FOREIGN KEY ("version_price_product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "procedures_price_rows_product_idx" ON "procedures_price_rows" USING btree ("product_id");
  CREATE INDEX "procedures_price_product_idx" ON "procedures" USING btree ("price_product_id");
  CREATE INDEX "_procedures_v_version_price_rows_product_idx" ON "_procedures_v_version_price_rows" USING btree ("product_id");
  CREATE INDEX "_procedures_v_version_version_price_product_idx" ON "_procedures_v" USING btree ("version_price_product_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "procedures_price_rows" DROP CONSTRAINT "procedures_price_rows_product_id_products_id_fk";
  
  ALTER TABLE "procedures" DROP CONSTRAINT "procedures_price_product_id_products_id_fk";
  
  ALTER TABLE "_procedures_v_version_price_rows" DROP CONSTRAINT "_procedures_v_version_price_rows_product_id_products_id_fk";
  
  ALTER TABLE "_procedures_v" DROP CONSTRAINT "_procedures_v_version_price_product_id_products_id_fk";
  
  DROP INDEX "procedures_price_rows_product_idx";
  DROP INDEX "procedures_price_product_idx";
  DROP INDEX "_procedures_v_version_price_rows_product_idx";
  DROP INDEX "_procedures_v_version_version_price_product_idx";
  ALTER TABLE "procedures_price_rows" DROP COLUMN "product_id";
  ALTER TABLE "procedures_price_rows" DROP COLUMN "variant";
  ALTER TABLE "procedures" DROP COLUMN "price_product_id";
  ALTER TABLE "procedures" DROP COLUMN "price_variant";
  ALTER TABLE "_procedures_v_version_price_rows" DROP COLUMN "product_id";
  ALTER TABLE "_procedures_v_version_price_rows" DROP COLUMN "variant";
  ALTER TABLE "_procedures_v" DROP COLUMN "version_price_product_id";
  ALTER TABLE "_procedures_v" DROP COLUMN "version_price_variant";`)
}
