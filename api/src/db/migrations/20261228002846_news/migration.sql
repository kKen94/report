CREATE TABLE "news" (
	"day" date PRIMARY KEY,
	"gathered_at" timestamp with time zone NOT NULL,
	"sites" text NOT NULL,
	"stories" jsonb NOT NULL,
	"chosen" jsonb NOT NULL
);
