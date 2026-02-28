-- =============================================
-- PloiBib Migration V4: Categories, GPS, Multi-product Marketplace
-- Run this in Supabase SQL Editor
-- =============================================

-- 1. Add category column to listings (default 'bib_road' for backward compat)
ALTER TABLE listings ADD COLUMN IF NOT EXISTS category VARCHAR(20) DEFAULT 'bib_road';

-- 2. Make event_id nullable (gear/shoes don't require events)
ALTER TABLE listings ALTER COLUMN event_id DROP NOT NULL;

-- 3. Add listing_mode for gear rental vs sale
ALTER TABLE listings ADD COLUMN IF NOT EXISTS listing_mode VARCHAR(10) DEFAULT 'sell';
-- Values: 'sell', 'rent'

-- 4. Hotel-specific columns
ALTER TABLE listings ADD COLUMN IF NOT EXISTS hotel_name VARCHAR(255);
ALTER TABLE listings ADD COLUMN IF NOT EXISTS room_type VARCHAR(255);
ALTER TABLE listings ADD COLUMN IF NOT EXISTS max_guests INTEGER;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS hotel_includes JSONB;
-- hotel_includes: ["breakfast", "spa", "early_checkin", "late_checkout", {"other": "ฟรีรถรับส่ง"}]

-- 5. Gear-specific columns
ALTER TABLE listings ADD COLUMN IF NOT EXISTS gear_type VARCHAR(100);

-- 6. Shoe-specific columns
ALTER TABLE listings ADD COLUMN IF NOT EXISTS shoe_brand VARCHAR(100);
ALTER TABLE listings ADD COLUMN IF NOT EXISTS shoe_model VARCHAR(255);
ALTER TABLE listings ADD COLUMN IF NOT EXISTS shoe_size VARCHAR(20);
ALTER TABLE listings ADD COLUMN IF NOT EXISTS sell_reason TEXT;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS shoe_includes JSONB;
-- shoe_includes: ["box", "receipt", {"other": "เชือกรองเท้าเพิ่ม"}]

-- 7. GPS coordinates for nearby feature
ALTER TABLE listings ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- 8. Increase photo limit support (additional_images already supports arrays)
--    We just need to allow more photos in the UI; DB already stores JSONB array

-- 9. Index on category for filtering
CREATE INDEX IF NOT EXISTS idx_listings_category ON listings(category);

-- 10. Index on coordinates for nearby queries
CREATE INDEX IF NOT EXISTS idx_listings_coords ON listings(latitude, longitude)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- 11. Update auto_match_listing to consider category
CREATE OR REPLACE FUNCTION auto_match_listing(new_listing_id uuid)
RETURNS void AS $$
DECLARE
  listing  listings%ROWTYPE;
  matched  listings%ROWTYPE;
  mid_price integer;
BEGIN
  SELECT * INTO listing FROM listings WHERE id = new_listing_id;
  IF NOT FOUND OR listing.status != 'waiting' OR listing.price_mode != 'hidden' THEN
    RETURN;
  END IF;

  -- New SELL listing: find best BUY where max_price >= seller's min_price
  IF listing.type = 'sell' AND listing.min_price IS NOT NULL THEN
    SELECT l.* INTO matched
      FROM listings l
      WHERE l.category   = listing.category
        AND l.type       = 'buy'
        AND l.status     = 'waiting'
        AND l.price_mode = 'hidden'
        AND l.max_price IS NOT NULL
        AND l.max_price >= listing.min_price
        AND l.user_id   != listing.user_id
        -- Match on event for event-based categories
        AND (listing.event_id IS NULL OR l.event_id = listing.event_id)
        -- Match on distance for bib categories
        AND (listing.category NOT IN ('bib_road','bib_trail') OR l.distance = listing.distance)
        -- Match on gear_type for gear category
        AND (listing.category != 'gear' OR l.gear_type = listing.gear_type)
        -- Match on shoe specs for shoes category
        AND (listing.category != 'shoes' OR (l.shoe_brand = listing.shoe_brand AND l.shoe_size = listing.shoe_size))
      ORDER BY l.max_price DESC
      LIMIT 1;

    IF FOUND THEN
      mid_price := ROUND((listing.min_price + matched.max_price) / 2.0);
      INSERT INTO offers (listing_id, buyer_id, seller_id, offer_price, status, message)
        VALUES (listing.id, matched.user_id, listing.user_id, mid_price, 'pending', 'จับคู่อัตโนมัติ 🤖')
        ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- New BUY listing: find best SELL where min_price <= buyer's max_price
  IF listing.type = 'buy' AND listing.max_price IS NOT NULL THEN
    SELECT l.* INTO matched
      FROM listings l
      WHERE l.category   = listing.category
        AND l.type       = 'sell'
        AND l.status     = 'waiting'
        AND l.price_mode = 'hidden'
        AND l.min_price IS NOT NULL
        AND l.min_price <= listing.max_price
        AND l.user_id   != listing.user_id
        AND (listing.event_id IS NULL OR l.event_id = listing.event_id)
        AND (listing.category NOT IN ('bib_road','bib_trail') OR l.distance = listing.distance)
        AND (listing.category != 'gear' OR l.gear_type = listing.gear_type)
        AND (listing.category != 'shoes' OR (l.shoe_brand = listing.shoe_brand AND l.shoe_size = listing.shoe_size))
      ORDER BY l.min_price ASC
      LIMIT 1;

    IF FOUND THEN
      mid_price := ROUND((matched.min_price + listing.max_price) / 2.0);
      INSERT INTO offers (listing_id, buyer_id, seller_id, offer_price, status, message)
        VALUES (matched.id, listing.user_id, matched.user_id, mid_price, 'pending', 'จับคู่อัตโนมัติ 🤖')
        ON CONFLICT DO NOTHING;
    END IF;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION auto_match_listing(uuid) TO authenticated;
