-- Trigram index support for Coffee Search. pg_trgm is a trusted extension (no superuser needed).
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateEnum
CREATE TYPE "CoffeeFormat" AS ENUM ('INSTANT', 'WHOLE_BEAN', 'GROUND');

-- AlterTable
ALTER TABLE "coffee" ADD COLUMN     "format" "CoffeeFormat",
ADD COLUMN     "searchText" TEXT NOT NULL DEFAULT '';

-- CreateIndex
CREATE INDEX "coffee_searchText_idx" ON "coffee" USING GIN ("searchText" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "coffee_attribute_attributeId_idx" ON "coffee_attribute"("attributeId");

-- Backfill: until now instant coffees were only identifiable from the free-text processing value.
-- Other rows stay NULL (unknown) and are classified by the seed or by admin review.
UPDATE "coffee" SET "format" = 'INSTANT' WHERE "processing" ILIKE '%instant%';
