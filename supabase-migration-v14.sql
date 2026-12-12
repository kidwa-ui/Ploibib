-- =============================================
-- PloiBib Migration V14: Allow non-bib listings (hotel / gear / shoes)
-- Run this in Supabase SQL Editor
--
-- Problem: the base schema was bib-only, so listings.distance is NOT NULL.
-- V4 added hotel/gear/shoes and made event_id nullable, but not distance —
-- every non-bib listing failed with:
--   null value in column "distance" of relation "listings"
--   violates not-null constraint
-- =============================================

-- ─── 1. Relax NOT NULL on bib-only columns ───────────────────────────────────
-- Dynamic: the base schema isn't in the repo, so only touch columns that
-- actually exist and are actually NOT NULL. Dropping NOT NULL only relaxes
-- a rule — it cannot break existing rows, and column defaults still apply.
DO $$
DECLARE c text;
BEGIN
  FOREACH c IN ARRAY ARRAY[
    'distance', 'includes_bib', 'includes_shirt', 'includes_finisher_shirt',
    'includes_medal', 'includes_other', 'bib_gender', 'shirt_size',
    'finisher_shirt_size', 'bib_number',
    -- hidden prices now live in listing_private (v12), the app no longer
    -- writes these on insert
    'min_price', 'max_price'
  ] LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'listings'
        AND column_name = c AND is_nullable = 'NO'
    ) THEN
      EXECUTE format('ALTER TABLE public.listings ALTER COLUMN %I DROP NOT NULL', c);
      RAISE NOTICE 'Dropped NOT NULL on listings.%', c;
    END IF;
  END LOOP;
END $$;

-- ─── 2. Keep the rule where it still matters: bibs must have a distance ──────
-- NOT VALID: only new/updated rows are checked, so this cannot fail on
-- existing data.
DO $$ BEGIN
  ALTER TABLE listings ADD CONSTRAINT listings_bib_requires_distance
    CHECK (category NOT IN ('bib_road', 'bib_trail') OR distance IS NOT NULL) NOT VALID;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ─── 3. Check: remaining NOT NULL columns with no default ────────────────────
-- Every column listed here must be filled by the app on every insert.
-- Expected: user_id, type, category, price_mode, asking_price, status
-- (or a subset). Anything else → send the result to the developer.
SELECT column_name
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'listings'
  AND is_nullable = 'NO' AND column_default IS NULL
ORDER BY column_name;
