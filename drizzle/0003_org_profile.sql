ALTER TABLE "organizations" ADD COLUMN "trade" text;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "city" text;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "tax_rate_bps" integer DEFAULT 1300 NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "setup_dismissed_at" timestamp with time zone;