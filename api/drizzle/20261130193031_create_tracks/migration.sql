CREATE TABLE "tracks" (
	"track_id" text PRIMARY KEY,
	"track_name" text NOT NULL,
	"artists" text[] NOT NULL,
	"album_name" text NOT NULL,
	"genres" text[] NOT NULL,
	"popularity" smallint NOT NULL,
	"explicit" boolean NOT NULL,
	"duration_ms" integer NOT NULL,
	"key" smallint NOT NULL,
	"mode" smallint NOT NULL,
	"time_signature" smallint NOT NULL,
	"danceability" real NOT NULL,
	"energy" real NOT NULL,
	"loudness" real NOT NULL,
	"speechiness" real NOT NULL,
	"acousticness" real NOT NULL,
	"instrumentalness" real NOT NULL,
	"liveness" real NOT NULL,
	"valence" real NOT NULL,
	"tempo" real NOT NULL,
	"features" vector(9) NOT NULL
);
--> statement-breakpoint
CREATE INDEX "tracks_genres_idx" ON "tracks" USING gin ("genres");