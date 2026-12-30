DROP INDEX "recent_recommendations_created_at_idx";--> statement-breakpoint
ALTER TABLE "recent_recommendations" ADD COLUMN "language" text DEFAULT 'en' NOT NULL;--> statement-breakpoint
CREATE INDEX "recent_recommendations_language_created_at_idx" ON "recent_recommendations" ("language","created_at" DESC NULLS LAST);