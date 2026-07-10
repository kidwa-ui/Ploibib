-- =============================================
-- PloiBib Migration V11: Offer integrity & trust-score hardening
-- Run this in Supabase SQL Editor
--
-- Fixes:
--   1. Block self-dealing (offering on your own listing → free trust score)
--   2. Block tampering with offers via direct PostgREST calls
--      (the RLS UPDATE policy from V3 allows a party to change ANY column,
--       including offer_price and BOTH confirmation flags)
--   3. Auto-reject other pending offers when one offer is accepted
--      (previously other bidders waited forever on a matched listing)
--   4. Actually maintain user_stats.deals_with_unique_users
--      (column added in V5 but never updated — profile always showed 0)
-- =============================================

-- ─── 1. No self-dealing ──────────────────────────────────────────────────────
-- NOT VALID: only new rows are checked, so this cannot fail on existing data
DO $$ BEGIN
  ALTER TABLE offers ADD CONSTRAINT offers_no_self_deal
    CHECK (buyer_id <> seller_id) NOT VALID;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ─── 2. Protect offers from direct-API tampering ─────────────────────────────
CREATE OR REPLACE FUNCTION protect_offer_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  uid uuid := auth.uid();
BEGIN
  -- Server-side (service role / triggers) has no JWT → allow everything
  IF uid IS NULL THEN RETURN NEW; END IF;

  -- Core fields are immutable after creation
  IF NEW.listing_id  IS DISTINCT FROM OLD.listing_id
     OR NEW.buyer_id  IS DISTINCT FROM OLD.buyer_id
     OR NEW.seller_id IS DISTINCT FROM OLD.seller_id
     OR NEW.offer_price IS DISTINCT FROM OLD.offer_price THEN
    RAISE EXCEPTION 'offer_protected: core offer fields cannot be modified';
  END IF;

  -- A party can only flip their OWN confirmation flag
  IF uid = OLD.buyer_id AND NEW.seller_confirmed IS DISTINCT FROM OLD.seller_confirmed THEN
    RAISE EXCEPTION 'offer_protected: cannot set counterparty confirmation';
  END IF;
  IF uid = OLD.seller_id AND NEW.buyer_confirmed IS DISTINCT FROM OLD.buyer_confirmed THEN
    RAISE EXCEPTION 'offer_protected: cannot set counterparty confirmation';
  END IF;

  -- A deal can only become 'completed' when both sides have confirmed
  IF NEW.status = 'completed' AND OLD.status <> 'completed'
     AND NOT (NEW.buyer_confirmed AND NEW.seller_confirmed) THEN
    RAISE EXCEPTION 'offer_protected: completion requires both confirmations';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_offer_update ON offers;
CREATE TRIGGER trg_protect_offer_update
  BEFORE UPDATE ON offers
  FOR EACH ROW EXECUTE FUNCTION protect_offer_update();

-- ─── 3. Auto-reject sibling offers on accept ─────────────────────────────────
CREATE OR REPLACE FUNCTION handle_offer_accepted()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'accepted' AND OLD.status != 'accepted' THEN
    -- Mark the listing as matched
    UPDATE listings
      SET status = 'matched'
      WHERE id = NEW.listing_id AND status = 'waiting';

    -- The item is gone — other pending offers can never succeed
    UPDATE offers
      SET status = 'rejected', seller_response_at = NOW()
      WHERE listing_id = NEW.listing_id
        AND id <> NEW.id
        AND status = 'pending';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- (trigger on_offer_accepted from V1/V3 already points at this function)

-- ─── 4. Maintain deals_with_unique_users ─────────────────────────────────────
CREATE OR REPLACE FUNCTION handle_deal_completed()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.buyer_confirmed = TRUE AND NEW.seller_confirmed = TRUE
     AND (OLD.buyer_confirmed = FALSE OR OLD.seller_confirmed = FALSE)
     AND OLD.completed_at IS NULL THEN

    NEW.completed_at = NOW();
    NEW.status = 'completed';

    INSERT INTO user_stats (user_id, completed_deals)
      VALUES (NEW.seller_id, 1)
      ON CONFLICT (user_id) DO UPDATE
        SET completed_deals = user_stats.completed_deals + 1;

    INSERT INTO user_stats (user_id, completed_deals)
      VALUES (NEW.buyer_id, 1)
      ON CONFLICT (user_id) DO UPDATE
        SET completed_deals = user_stats.completed_deals + 1;

    -- Unique partners for the seller (this row isn't visible as completed
    -- yet — BEFORE trigger — so add the current counterparty via UNION)
    UPDATE user_stats SET deals_with_unique_users = (
      SELECT COUNT(*) FROM (
        SELECT CASE WHEN o.buyer_id = NEW.seller_id THEN o.seller_id ELSE o.buyer_id END AS partner
        FROM offers o
        WHERE o.status = 'completed' AND o.id <> NEW.id
          AND NEW.seller_id IN (o.buyer_id, o.seller_id)
        UNION
        SELECT NEW.buyer_id
      ) t
    ) WHERE user_id = NEW.seller_id;

    -- Unique partners for the buyer
    UPDATE user_stats SET deals_with_unique_users = (
      SELECT COUNT(*) FROM (
        SELECT CASE WHEN o.buyer_id = NEW.buyer_id THEN o.seller_id ELSE o.buyer_id END AS partner
        FROM offers o
        WHERE o.status = 'completed' AND o.id <> NEW.id
          AND NEW.buyer_id IN (o.buyer_id, o.seller_id)
        UNION
        SELECT NEW.seller_id
      ) t
    ) WHERE user_id = NEW.buyer_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- (trigger on_deal_completed from V3 already points at this function)

-- Backfill deals_with_unique_users for existing users
UPDATE user_stats us SET deals_with_unique_users = (
  SELECT COUNT(DISTINCT CASE WHEN o.buyer_id = us.user_id THEN o.seller_id ELSE o.buyer_id END)
  FROM offers o
  WHERE o.status = 'completed'
    AND us.user_id IN (o.buyer_id, o.seller_id)
);
