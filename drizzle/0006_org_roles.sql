ALTER TYPE "public"."member_role" RENAME VALUE 'lead' TO 'admin';--> statement-breakpoint
ALTER TYPE "public"."member_role" RENAME VALUE 'office' TO 'member';--> statement-breakpoint
ALTER TYPE "public"."member_role" RENAME VALUE 'subcontractor' TO 'viewer';--> statement-breakpoint
ALTER TABLE "members" ALTER COLUMN "role" SET DEFAULT 'member';--> statement-breakpoint
ALTER TABLE "invitations" ALTER COLUMN "role" SET DEFAULT 'member';
