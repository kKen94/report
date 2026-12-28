ALTER TABLE "notice_subscriptions" ADD COLUMN "told" jsonb DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE "notice_subscriptions" DROP COLUMN "told_start";