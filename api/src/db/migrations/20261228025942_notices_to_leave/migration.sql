ALTER TABLE "notice_subscriptions" ADD COLUMN "departures" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "notice_subscriptions" ADD COLUMN "told_start" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "notice_subscriptions" ALTER COLUMN "time" DROP NOT NULL;