-- Migration v9: event slug + listing expiration

-- ─── 1. SLUG ON EVENTS ───────────────────────────────────────────────────────

ALTER TABLE events ADD COLUMN IF NOT EXISTS slug varchar(255) UNIQUE;

-- Helper: generate a URL-safe slug from text
-- e.g. "Pattaya Marathon 2026" → "pattaya-marathon-2026"
CREATE OR REPLACE FUNCTION slugify(input text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT trim(both '-' FROM regexp_replace(lower(trim(input)), '[^a-z0-9]+', '-', 'g'))
$$;

-- Backfill slugs for existing events that have name_en set
-- Thai-only events are skipped (slug stays NULL; URL falls back to UUID)
UPDATE events
SET slug = slugify(name_en)
WHERE slug IS NULL
  AND name_en IS NOT NULL
  AND name_en <> '';

-- Auto-set slug on INSERT if name_en is provided and slug is not given
CREATE OR REPLACE FUNCTION events_set_slug()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  base_slug text;
  final_slug text;
  counter int := 0;
BEGIN
  -- Only auto-generate if slug not already supplied
  IF NEW.slug IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- Prefer name_en; skip if neither is set
  IF NEW.name_en IS NULL OR NEW.name_en = '' THEN
    RETURN NEW;
  END IF;

  base_slug := slugify(NEW.name_en);
  final_slug := base_slug;

  -- Handle collisions by appending -2, -3, ...
  LOOP
    EXIT WHEN NOT EXISTS (SELECT 1 FROM events WHERE slug = final_slug AND id <> NEW.id);
    counter := counter + 1;
    final_slug := base_slug || '-' || counter;
  END LOOP;

  NEW.slug := final_slug;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_events_set_slug ON events;
CREATE TRIGGER trg_events_set_slug
  BEFORE INSERT ON events
  FOR EACH ROW EXECUTE FUNCTION events_set_slug();

-- ─── 2. LISTING EXPIRATION ───────────────────────────────────────────────────

-- Add expires_at column: defaults to 60 days from creation
ALTER TABLE listings ADD COLUMN IF NOT EXISTS expires_at timestamptz
  DEFAULT (now() + interval '60 days');

-- Backfill existing rows that have no expires_at
UPDATE listings
SET expires_at = created_at + interval '60 days'
WHERE expires_at IS NULL;

-- Update expire_old_listings() to also catch time-expired listings
CREATE OR REPLACE FUNCTION expire_old_listings()
RETURNS integer AS $$
DECLARE
  expired_count integer;
BEGIN
  UPDATE listings l
  SET status = 'expired'
  WHERE l.status = 'waiting'
    AND (
      -- Event has already passed
      EXISTS (
        SELECT 1 FROM events e
        WHERE e.id = l.event_id AND e.event_date < CURRENT_DATE
      )
      -- OR listing lifetime exceeded 60 days
      OR l.expires_at < now()
    );
  GET DIAGNOSTICS expired_count = ROW_COUNT;
  RETURN expired_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION expire_old_listings() TO authenticated;
GRANT EXECUTE ON FUNCTION expire_old_listings() TO anon;
