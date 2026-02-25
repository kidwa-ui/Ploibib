-- =============================================
-- PloiBib Migration: Email Auth Support
-- Run this in Supabase SQL Editor
-- =============================================

-- 1. Make phone nullable (we use email auth for MVP)
ALTER TABLE users ALTER COLUMN phone DROP NOT NULL;

-- 2. Add email column
ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR(255) UNIQUE;

-- 3. Auto-create public.users row when auth.users signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, display_name, is_verified)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    TRUE
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop if exists then recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Add INSERT policy for users (needed for the trigger)
DROP POLICY IF EXISTS "Service role can insert users" ON users;
CREATE POLICY "Service role can insert users" ON users FOR INSERT WITH CHECK (true);

-- 5. Add bib_gender column to listings
ALTER TABLE listings ADD COLUMN IF NOT EXISTS bib_gender VARCHAR(10);

-- 6. Add shirt_size and finisher_size columns to listings  
ALTER TABLE listings ADD COLUMN IF NOT EXISTS shirt_size VARCHAR(10);
ALTER TABLE listings ADD COLUMN IF NOT EXISTS finisher_shirt_size VARCHAR(10);

-- 7. Allow events to be read by everyone (even not logged in)
DROP POLICY IF EXISTS "Events are viewable by everyone" ON events;
CREATE POLICY "Events are viewable by everyone" ON events FOR SELECT USING (true);

-- Enable RLS on events if not already
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

-- =============================================
-- Migration 2: Stats, Expiry, Auto-match
-- Run this in Supabase SQL Editor
-- =============================================

-- 8. Allow authenticated users to read all user profile data
--    (required for matches page to show email/phone of counterparty)
DROP POLICY IF EXISTS "Users are readable by authenticated users" ON users;
CREATE POLICY "Users are readable by authenticated users" ON users
  FOR SELECT TO authenticated USING (true);

-- Allow public read of display_name / avatar (for search page)
DROP POLICY IF EXISTS "Users public fields readable by all" ON users;
CREATE POLICY "Users public fields readable by all" ON users
  FOR SELECT USING (true);

-- Enable RLS on users if not already
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- 9. Trigger: when an offer is accepted →
--    • set listing status = 'matched'
--    • increment completed_deals for both seller and buyer
CREATE OR REPLACE FUNCTION handle_offer_accepted()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'accepted' AND OLD.status != 'accepted' THEN
    -- Mark the listing as matched
    UPDATE listings
      SET status = 'matched'
      WHERE id = NEW.listing_id AND status = 'waiting';

    -- Increment completed_deals for seller
    INSERT INTO user_stats (user_id, completed_deals)
      VALUES (NEW.seller_id, 1)
      ON CONFLICT (user_id) DO UPDATE
        SET completed_deals = user_stats.completed_deals + 1;

    -- Increment completed_deals for buyer
    INSERT INTO user_stats (user_id, completed_deals)
      VALUES (NEW.buyer_id, 1)
      ON CONFLICT (user_id) DO UPDATE
        SET completed_deals = user_stats.completed_deals + 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_offer_accepted ON offers;
CREATE TRIGGER on_offer_accepted
  AFTER UPDATE ON offers
  FOR EACH ROW EXECUTE FUNCTION handle_offer_accepted();

-- 10. RPC: expire listings whose event has already passed
DROP FUNCTION IF EXISTS expire_old_listings();
CREATE OR REPLACE FUNCTION expire_old_listings()
RETURNS integer AS $$
DECLARE
  expired_count integer;
BEGIN
  UPDATE listings l
    SET status = 'expired'
    FROM events e
    WHERE l.event_id = e.id
      AND e.event_date < CURRENT_DATE
      AND l.status = 'waiting';
  GET DIAGNOSTICS expired_count = ROW_COUNT;
  RETURN expired_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION expire_old_listings() TO authenticated;
GRANT EXECUTE ON FUNCTION expire_old_listings() TO anon;

-- 11. RPC: auto-match hidden-price listings when a new listing is posted
--     • new sell (hidden) → find compatible buy listing → create pending offer
--     • new buy (hidden)  → find compatible sell listing → create pending offer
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
      WHERE l.event_id   = listing.event_id
        AND l.distance   = listing.distance
        AND l.type       = 'buy'
        AND l.status     = 'waiting'
        AND l.price_mode = 'hidden'
        AND l.max_price IS NOT NULL
        AND l.max_price >= listing.min_price
        AND l.user_id   != listing.user_id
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
      WHERE l.event_id   = listing.event_id
        AND l.distance   = listing.distance
        AND l.type       = 'sell'
        AND l.status     = 'waiting'
        AND l.price_mode = 'hidden'
        AND l.min_price IS NOT NULL
        AND l.min_price <= listing.max_price
        AND l.user_id   != listing.user_id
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
