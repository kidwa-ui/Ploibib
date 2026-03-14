-- Migration v9: event slug + listing expiration + pg_cron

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
  IF NEW.slug IS NOT NULL THEN RETURN NEW; END IF;
  IF NEW.name_en IS NULL OR NEW.name_en = '' THEN RETURN NEW; END IF;

  base_slug := slugify(NEW.name_en);
  final_slug := base_slug;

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

-- expires_at:
--   • listing WITH event_id  → expires the day after the event (event_date + 1)
--   • listing WITHOUT event_id (gear/shoes) → expires 60 days from creation
ALTER TABLE listings ADD COLUMN IF NOT EXISTS expires_at timestamptz;

-- Trigger: set expires_at automatically on INSERT
CREATE OR REPLACE FUNCTION listings_set_expires_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.event_id IS NOT NULL THEN
    -- Expire day after the event so listings don't vanish on race day itself
    SELECT (event_date + interval '1 day')::timestamptz
    INTO NEW.expires_at
    FROM events WHERE id = NEW.event_id;
  END IF;

  -- Fallback: no event (gear/shoes) or event not found → 60 days
  IF NEW.expires_at IS NULL THEN
    NEW.expires_at := NEW.created_at + interval '60 days';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_listings_set_expires_at ON listings;
CREATE TRIGGER trg_listings_set_expires_at
  BEFORE INSERT ON listings
  FOR EACH ROW EXECUTE FUNCTION listings_set_expires_at();

-- Backfill existing listings
UPDATE listings l
SET expires_at = COALESCE(
  -- Event-linked: use event_date + 1
  (SELECT (e.event_date + interval '1 day')::timestamptz FROM events e WHERE e.id = l.event_id),
  -- Non-event: 60 days from creation
  l.created_at + interval '60 days'
)
WHERE l.expires_at IS NULL;

-- Updated expire function: single condition — just check expires_at
DROP FUNCTION IF EXISTS expire_old_listings();
CREATE OR REPLACE FUNCTION expire_old_listings()
RETURNS integer AS $$
DECLARE
  expired_count integer;
BEGIN
  UPDATE listings
  SET status = 'expired'
  WHERE status = 'waiting'
    AND expires_at < now();
  GET DIAGNOSTICS expired_count = ROW_COUNT;
  RETURN expired_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION expire_old_listings() TO authenticated;
GRANT EXECUTE ON FUNCTION expire_old_listings() TO anon;

-- ─── 3. PG_CRON — run expire_old_listings every day at 03:00 ─────────────────
-- NOTE: pg_cron must be enabled in Supabase Dashboard first:
--   Database → Extensions → pg_cron → Enable
--
-- If already scheduled, unschedule first to avoid duplicates
SELECT cron.unschedule('expire-listings-daily')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'expire-listings-daily');

SELECT cron.schedule(
  'expire-listings-daily',
  '0 3 * * *',
  $$SELECT expire_old_listings();$$
);
