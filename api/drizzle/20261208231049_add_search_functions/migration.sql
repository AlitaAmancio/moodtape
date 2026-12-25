-- Text search on track name and artists: typo-tolerant (pg_trgm) and accent-insensitive (unaccent).
CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS unaccent;
--> statement-breakpoint
-- unaccent() is marked STABLE, so it can't be used in a generated column or an index directly.
-- With its dictionary fixed explicitly, the result never changes, so this wrapper is safe as IMMUTABLE.
-- The same function normalizes the stored text and the user's query, keeping both sides consistent.
CREATE FUNCTION search_normalize(value text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
  RETURN lower(public.unaccent('public.unaccent'::regdictionary, value));
--> statement-breakpoint
-- array_to_string() is STABLE for the same reason; for text[] it is deterministic.
CREATE FUNCTION track_search_text(name text, artists text[]) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
  RETURN search_normalize(name || ' ' || array_to_string(artists, ' '));
