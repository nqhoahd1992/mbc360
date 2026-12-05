-- The Product Code / SKU of a project is no longer required when the project is created (it is filled in later), so the
-- column accepts NULL. The unique index stays: Postgres treats NULLs as distinct, so any number of projects can wait for a code.
ALTER TABLE "projects" ALTER COLUMN "productCode" DROP NOT NULL;
