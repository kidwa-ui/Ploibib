-- =============================================
-- PloiBib Migration V15: Chat from the first offer + offer status guard
-- Run this in Supabase SQL Editor AFTER v14
--
-- 1. Chat opens as soon as an offer is made (pending), not only after
--    it's accepted. After a reject / cancel it stays open for 2 days so
--    either side can say a last word (e.g. apologise), then closes —
--    same 2-day window completed deals already had.
-- 2. Server-side guard on offer status changes. Before this, a party
--    could call the API directly and e.g. accept their OWN offer
--    (→ listing marked matched, other offers auto-rejected, seller's
--    contact revealed), insert an offer that is already 'accepted', or
--    cancel an accepted deal without the −15 trust-score penalty.
-- =============================================

-- ─── 1. offers.closed_at: when the offer was rejected / cancelled ────────────
ALTER TABLE offers ADD COLUMN IF NOT EXISTS closed_at timestamptz;

-- Existing rejected/cancelled offers: best-known time (mostly long expired)
UPDATE offers
   SET closed_at = COALESCE(seller_response_at, created_at)
 WHERE status IN ('rejected', 'cancelled') AND closed_at IS NULL;

-- ─── 2. Helper: listing owner + type (bypasses listings RLS) ─────────────────
CREATE OR REPLACE FUNCTION offer_listing_info(listing_id_param uuid)
RETURNS TABLE (owner_id uuid, listing_type text, listing_status text)
LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT user_id, type::text, status::text FROM listings WHERE id = listing_id_param;
$$;
-- (must stay executable by `authenticated`: the guard trigger below runs as
--  the caller. It only returns what the public listings feed already shows.)

-- ─── 3. Guard trigger ────────────────────────────────────────────────────────
-- SECURITY INVOKER on purpose: current_user tells us WHO issued the write.
--   • 'authenticated' / 'anon' → a direct API call from the browser → check it
--   • anything else (postgres, service_role) → our own SECURITY DEFINER
--     functions (cancel_accepted_offer, auto_match_listing, the auto-reject
--     in handle_offer_accepted), the API routes, or the SQL Editor → trusted
CREATE OR REPLACE FUNCTION guard_offer_status()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  uid uuid := auth.uid();
  from_client boolean := current_user IN ('authenticated', 'anon');
  info record;
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.closed_at := CASE WHEN NEW.status IN ('rejected', 'cancelled') THEN now() END;

    IF from_client THEN
      IF NEW.status IS DISTINCT FROM 'pending' THEN
        RAISE EXCEPTION 'offer_protected: new offers must be pending';
      END IF;
      NEW.buyer_confirmed  := false;
      NEW.seller_confirmed := false;
      NEW.completed_at     := NULL;

      SELECT * INTO info FROM offer_listing_info(NEW.listing_id);
      IF info.owner_id IS NULL THEN
        RAISE EXCEPTION 'offer_protected: listing not found';
      END IF;
      IF info.listing_status <> 'waiting' THEN
        RAISE EXCEPTION 'offer_protected: listing is no longer open';
      END IF;
      -- The listing owner is the counterparty; the caller is the other side
      IF info.listing_type = 'sell'
         AND NOT (NEW.seller_id = info.owner_id AND NEW.buyer_id = uid) THEN
        RAISE EXCEPTION 'offer_protected: parties do not match the listing';
      END IF;
      IF info.listing_type = 'buy'
         AND NOT (NEW.buyer_id = info.owner_id AND NEW.seller_id = uid) THEN
        RAISE EXCEPTION 'offer_protected: parties do not match the listing';
      END IF;
    END IF;

    RETURN NEW;
  END IF;

  -- UPDATE
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF from_client THEN
      SELECT * INTO info FROM offer_listing_info(OLD.listing_id);

      IF OLD.status = 'pending' AND NEW.status IN ('accepted', 'rejected') THEN
        -- Only the listing owner answers an offer
        IF uid IS DISTINCT FROM info.owner_id THEN
          RAISE EXCEPTION 'offer_protected: only the listing owner can accept or reject';
        END IF;
      ELSIF OLD.status = 'pending' AND NEW.status = 'cancelled' THEN
        NULL;  -- withdraw: either party (RLS already limits to the parties)
      ELSIF OLD.status = 'accepted' AND NEW.status = 'completed'
            AND NEW.buyer_confirmed AND NEW.seller_confirmed THEN
        NULL;  -- both confirmed delivery
      ELSE
        -- e.g. accepted → cancelled must go through cancel_accepted_offer()
        RAISE EXCEPTION 'offer_protected: status change % → % not allowed', OLD.status, NEW.status;
      END IF;
    END IF;

    NEW.closed_at := CASE WHEN NEW.status IN ('rejected', 'cancelled') THEN now() END;
  ELSIF from_client THEN
    -- Timestamps that drive the chat window can't be edited by hand
    NEW.closed_at    := OLD.closed_at;
    NEW.completed_at := OLD.completed_at;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_offer_status_guard ON offers;
CREATE TRIGGER trg_offer_status_guard
  BEFORE INSERT OR UPDATE ON offers
  FOR EACH ROW EXECUTE FUNCTION guard_offer_status();

-- ─── 4. Messages: who can write, and until when ──────────────────────────────
--   pending / accepted          → open
--   completed                   → open for 2 days after completion
--   rejected / cancelled        → open for 2 days after closing
DROP POLICY IF EXISTS "Messages insertable by offer parties" ON messages;
CREATE POLICY "Messages insertable by offer parties" ON messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM offers o
      WHERE o.id = offer_id
        AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid())
        AND (
          o.status IN ('pending', 'accepted')
          OR (o.status = 'completed'
              AND (o.completed_at IS NULL OR o.completed_at > now() - interval '2 days'))
          OR (o.status IN ('rejected', 'cancelled')
              AND o.closed_at > now() - interval '2 days')
        )
    )
  );

-- Keep messages a sane size (NOT VALID: existing rows aren't checked)
DO $$ BEGIN
  ALTER TABLE messages ADD CONSTRAINT messages_content_length
    CHECK (char_length(content) BETWEEN 1 AND 2000) NOT VALID;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
