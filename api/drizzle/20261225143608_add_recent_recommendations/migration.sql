CREATE TABLE "recent_recommendations" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "recent_recommendations_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reference_track_id" text,
	"description" text NOT NULL,
	"genres" text[] NOT NULL,
	"track_ids" text[] NOT NULL
);
--> statement-breakpoint
CREATE INDEX "recent_recommendations_created_at_idx" ON "recent_recommendations" ("created_at" DESC NULLS LAST);