CREATE TABLE "saved_stories" (
	"id" text PRIMARY KEY,
	"story" jsonb NOT NULL,
	"saved_at" timestamp with time zone NOT NULL,
	"removed_at" timestamp with time zone
);
