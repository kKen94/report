CREATE TABLE "appointments" (
	"calendar_key" text,
	"id" text,
	"title" text NOT NULL,
	"location" text,
	"start_at" timestamp with time zone,
	"end_at" timestamp with time zone,
	"first_day" date,
	"last_day" date,
	CONSTRAINT "appointments_pkey" PRIMARY KEY("calendar_key","id")
);
--> statement-breakpoint
CREATE TABLE "calendars" (
	"key" text PRIMARY KEY,
	"name" text,
	"read_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "deadlines" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "deadlines_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" text NOT NULL,
	"day" date NOT NULL,
	"note" text,
	"done_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "forecasts" (
	"place_id" integer PRIMARY KEY,
	"read_at" timestamp with time zone NOT NULL,
	"forecast" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notice_keys" (
	"only" boolean PRIMARY KEY DEFAULT true,
	"public_key" text NOT NULL,
	"private_key" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notice_subscriptions" (
	"endpoint" text PRIMARY KEY,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"time" text NOT NULL,
	"sent_day" date
);
--> statement-breakpoint
CREATE TABLE "places" (
	"id" integer PRIMARY KEY,
	"name" text NOT NULL,
	"area" text,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"time_zone" text NOT NULL,
	"chosen_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "deadlines_day_index" ON "deadlines" ("day");--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_calendar_key_calendars_key_fkey" FOREIGN KEY ("calendar_key") REFERENCES "calendars"("key") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "forecasts" ADD CONSTRAINT "forecasts_place_id_places_id_fkey" FOREIGN KEY ("place_id") REFERENCES "places"("id") ON DELETE CASCADE;