-- =============================================
-- PloiBib Migration V12: Privacy hardening + cancel flow + offer rate limit
-- Run this in Supabase SQL Editor AFTER v11
-- ⚠️ Deploy the matching app code together with this migration —
--    old code reads columns/policies that this migration locks down.
--
-- Contents:
--   1. users: email/phone no longer readable via the public API
--      (any logged-in user could previously dump every user's contact info)
--   2. get_counterparty_contact(): contact info only for accepted deals
--   3. listing_private: hidden-mode min/max prices move out of listings
--      (they were readable by anyone — "hidden price" was not hidden)
--   4. check_hidden_price_match(): server-side hidden-price matching
--   5. auto_match_listing(): rewritten to read listing_private
--   6. offers: SELECT clamped to buyer/seller only (RESTRICTIVE policy)
--      + offer_market_info view for the order book / price chart / counters
--   7. cancel flow: cancel_accepted_offer() RPC (−trust score, reopen listing)
--   8. offer rate limit: max 10 offers per user per day
-- =============================================

-- ─── 1. users: column-level privacy for email/phone ──────────────────────────
-- Revoke blanket SELECT, then grant back every column EXCEPT email/phone.
-- Dynamic so it works regardless of extra columns in the base schema.
DO $$
DECLARE cols text;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ')
    INTO cols
    FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'users'
     AND column_name NOT IN ('email', 'phone');

  REVOKE SELECT ON public.users FROM anon, authenticated;
  EXECUTE format('GRANT SELECT (%s) ON public.users TO anon, authenticated', cols);
END $$;

-- ─── 2. Contact info via RPC, only between accepted-deal parties ─────────────
CREATE OR REPLACE FUNCTION get_counterparty_contact(offer_id_param uuid)
RETURNS TABLE (email varchar, phone varchar)
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  o offers%ROWTYPE;
  other uuid;
BEGIN
  SELECT * INTO o FROM offers WHERE id = offer_id_param;
  IF NOT FOUND OR auth.uid() IS NULL OR auth.uid() NOT IN (o.buyer_id, o.seller_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  IF o.status NOT IN ('accepted', 'completed') THEN
    RAISE EXCEPTION 'Offer not accepted';
  END IF;
  other := CASE WHEN o.buyer_id = auth.uid() THEN o.seller_id ELSE o.buyer_id END;
  RETURN QUERY SELECT u.email, u.phone FROM users u WHERE u.id = other;
END $$;

GRANT EXECUTE ON FUNCTION get_counterparty_contact(uuid) TO authenticated;

-- ─── 3. listing_private: secret prices live in an owner-only table ───────────
CREATE TABLE IF NOT EXISTS listing_private (
  listing_id uuid PRIMARY KEY REFERENCES listings(id) ON DELETE CASCADE,
  min_price integer,
  max_price integer,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE listing_private ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Owners manage own private prices" ON listing_private
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM listings l WHERE l.id = listing_id AND l.user_id = auth.uid()))
    WITH CHECK (EXISTS (SELECT 1 FROM listings l WHERE l.id = listing_id AND l.user_id = auth.uid()));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Migrate existing secret prices, then blank the public columns
INSERT INTO listing_private (listing_id, min_price, max_price)
  SELECT id, min_price, max_price FROM listings
  WHERE min_price IS NOT NULL OR max_price IS NOT NULL
ON CONFLICT (listing_id) DO NOTHING;

UPDATE listings SET min_price = NULL, max_price = NULL
  WHERE min_price IS NOT NULL OR max_price IS NOT NULL;

-- ─── 4. Server-side hidden-price matching ────────────────────────────────────
CREATE OR REPLACE FUNCTION check_hidden_price_match(listing_id_param uuid, my_price integer)
RETURNS json LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  l listings%ROWTYPE;
  priv listing_private%ROWTYPE;
  threshold integer;
  mid integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  IF my_price IS NULL OR my_price <= 0 THEN
    RETURN json_build_object('matched', false);
  END IF;

  SELECT * INTO l FROM listings WHERE id = listing_id_param;
  IF NOT FOUND OR l.status <> 'waiting' OR l.price_mode <> 'hidden' OR l.user_id = auth.uid() THEN
    RETURN json_build_object('matched', false);
  END IF;

  SELECT * INTO priv FROM listing_private WHERE listing_id = listing_id_param;

  IF l.type = 'sell' THEN
    -- caller is a buyer: match when their max ≥ seller's min
    threshold := COALESCE(priv.min_price, l.asking_price);
    IF my_price < threshold THEN RETURN json_build_object('matched', false); END IF;
  ELSE
    -- caller is a seller: match when their min ≤ buyer's max
    threshold := COALESCE(priv.max_price, l.asking_price);
    IF my_price > threshold THEN RETURN json_build_object('matched', false); END IF;
  END IF;

  mid := ROUND((threshold + my_price) / 2.0);
  RETURN json_build_object('matched', true, 'mid_price', mid);
END $$;

GRANT EXECUTE ON FUNCTION check_hidden_price_match(uuid, integer) TO authenticated;

-- ─── 5. auto_match_listing: read secrets from listing_private ────────────────
CREATE OR REPLACE FUNCTION auto_match_listing(new_listing_id uuid)
RETURNS void AS $$
DECLARE
  listing  listings%ROWTYPE;
  lp       listing_private%ROWTYPE;
  matched  RECORD;
  mid_price integer;
BEGIN
  SELECT * INTO listing FROM listings WHERE id = new_listing_id;
  IF NOT FOUND OR listing.status != 'waiting' OR listing.price_mode != 'hidden' THEN
    RETURN;
  END IF;
  SELECT * INTO lp FROM listing_private WHERE listing_id = new_listing_id;

  -- New SELL listing: find best BUY where max_price >= seller's min_price
  IF listing.type = 'sell' AND lp.min_price IS NOT NULL THEN
    SELECT l.*, p.max_price AS priv_max INTO matched
      FROM listings l
      JOIN listing_private p ON p.listing_id = l.id
      WHERE l.category   = listing.category
        AND l.type       = 'buy'
        AND l.status     = 'waiting'
        AND l.price_mode = 'hidden'
        AND p.max_price IS NOT NULL
        AND p.max_price >= lp.min_price
        AND l.user_id   != listing.user_id
        AND (listing.event_id IS NULL OR l.event_id = listing.event_id)
        AND (listing.category NOT IN ('bib_road','bib_trail') OR l.distance = listing.distance)
        AND (listing.category != 'gear' OR l.gear_type = listing.gear_type)
        AND (listing.category != 'shoes' OR (l.shoe_brand = listing.shoe_brand AND l.shoe_size = listing.shoe_size))
      ORDER BY p.max_price DESC
      LIMIT 1;

    IF FOUND THEN
      mid_price := ROUND((lp.min_price + matched.priv_max) / 2.0);
      INSERT INTO offers (listing_id, buyer_id, seller_id, offer_price, status, message)
        VALUES (listing.id, matched.user_id, listing.user_id, mid_price, 'pending', 'จับคู่อัตโนมัติ 🤖')
        ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- New BUY listing: find best SELL where min_price <= buyer's max_price
  IF listing.type = 'buy' AND lp.max_price IS NOT NULL THEN
    SELECT l.*, p.min_price AS priv_min INTO matched
      FROM listings l
      JOIN listing_private p ON p.listing_id = l.id
      WHERE l.category   = listing.category
        AND l.type       = 'sell'
        AND l.status     = 'waiting'
        AND l.price_mode = 'hidden'
        AND p.min_price IS NOT NULL
        AND p.min_price <= lp.max_price
        AND l.user_id   != listing.user_id
        AND (listing.event_id IS NULL OR l.event_id = listing.event_id)
        AND (listing.category NOT IN ('bib_road','bib_trail') OR l.distance = listing.distance)
        AND (listing.category != 'gear' OR l.gear_type = listing.gear_type)
        AND (listing.category != 'shoes' OR (l.shoe_brand = listing.shoe_brand AND l.shoe_size = listing.shoe_size))
      ORDER BY p.min_price ASC
      LIMIT 1;

    IF FOUND THEN
      mid_price := ROUND((matched.priv_min + lp.max_price) / 2.0);
      INSERT INTO offers (listing_id, buyer_id, seller_id, offer_price, status, message)
        VALUES (matched.id, listing.user_id, matched.user_id, mid_price, 'pending', 'จับคู่อัตโนมัติ 🤖')
        ON CONFLICT DO NOTHING;
    END IF;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION auto_match_listing(uuid) TO authenticated;

-- ─── 6. offers: visible to the two parties only ──────────────────────────────
-- RESTRICTIVE policy ANDs with whatever permissive policies already exist,
-- so this clamps reads without needing to know the base schema's policy names.
-- (meeting locations, tracking numbers and negotiated prices were readable
--  by anyone before this)
DO $$ BEGIN
  CREATE POLICY "Offers visible to parties only" ON offers
    AS RESTRICTIVE FOR SELECT
    USING (auth.uid() = buyer_id OR auth.uid() = seller_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Safe public projection for the order book, price chart and deal counter.
-- View runs with owner privileges → bypasses offers RLS, exposes only
-- non-sensitive columns and rows.
CREATE OR REPLACE VIEW public.offer_market_info AS
  SELECT listing_id, status, offer_price, updated_at
  FROM public.offers
  WHERE status IN ('pending', 'accepted', 'completed');

GRANT SELECT ON public.offer_market_info TO anon, authenticated;

-- ─── 7. Cancel an accepted deal ──────────────────────────────────────────────
CREATE OR REPLACE FUNCTION cancel_accepted_offer(offer_id_param uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  o offers%ROWTYPE;
BEGIN
  SELECT * INTO o FROM offers WHERE id = offer_id_param FOR UPDATE;
  IF NOT FOUND OR auth.uid() IS NULL OR auth.uid() NOT IN (o.buyer_id, o.seller_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  IF o.status <> 'accepted' THEN
    RAISE EXCEPTION 'Offer is not in accepted state';
  END IF;
  IF o.buyer_confirmed AND o.seller_confirmed THEN
    RAISE EXCEPTION 'Deal already completed';
  END IF;

  UPDATE offers SET status = 'cancelled' WHERE id = offer_id_param;

  -- Reopen the listing so it appears in the order book again
  UPDATE listings SET status = 'waiting'
    WHERE id = o.listing_id AND status = 'matched';

  -- Walking away from an agreed deal costs trust score
  INSERT INTO user_stats (user_id, cancelled_deals)
    VALUES (auth.uid(), 1)
    ON CONFLICT (user_id) DO UPDATE
      SET cancelled_deals = user_stats.cancelled_deals + 1;
END $$;

GRANT EXECUTE ON FUNCTION cancel_accepted_offer(uuid) TO authenticated;

-- ─── 8. Offer rate limit: max 10 offers created per user per day ─────────────
-- The offer creator is the non-owner side: buyer on a sell listing,
-- seller on a buy listing.
CREATE OR REPLACE FUNCTION enforce_offer_rate_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  creator uuid;
  today_count integer;
  daily_limit constant integer := 10;
BEGIN
  SELECT CASE WHEN l.type = 'sell' THEN NEW.buyer_id ELSE NEW.seller_id END
    INTO creator FROM listings l WHERE l.id = NEW.listing_id;
  IF creator IS NULL THEN RETURN NEW; END IF;

  SELECT count(*) INTO today_count
    FROM offers o
    JOIN listings l ON l.id = o.listing_id
   WHERE (CASE WHEN l.type = 'sell' THEN o.buyer_id ELSE o.seller_id END) = creator
     AND o.created_at >= date_trunc('day', now());

  IF today_count >= daily_limit THEN
    RAISE EXCEPTION 'rate_limit_exceeded: max % offers per day', daily_limit
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_enforce_offer_rate_limit ON offers;
CREATE TRIGGER trg_enforce_offer_rate_limit
  BEFORE INSERT ON offers
  FOR EACH ROW EXECUTE FUNCTION enforce_offer_rate_limit();
