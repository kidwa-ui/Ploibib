-- =============================================
-- PloiBib Migration V3: Chat, Reviews, Deal Confirmation
-- Run this in Supabase SQL Editor
-- =============================================

-- 1. Add confirmation columns to offers
ALTER TABLE offers ADD COLUMN IF NOT EXISTS buyer_confirmed BOOLEAN DEFAULT FALSE;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS seller_confirmed BOOLEAN DEFAULT FALSE;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- 2. Create messages table (chat per offer)
CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  offer_id UUID REFERENCES offers(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES users(id) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Messages: only buyer/seller of the offer can read/write
DROP POLICY IF EXISTS "Messages readable by offer parties" ON messages;
CREATE POLICY "Messages readable by offer parties" ON messages
  FOR SELECT TO authenticated
  USING (
    sender_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM offers o
      WHERE o.id = offer_id
      AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Messages insertable by offer parties" ON messages;
CREATE POLICY "Messages insertable by offer parties" ON messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM offers o
      WHERE o.id = offer_id
      AND o.status IN ('accepted', 'completed')
      AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid())
      -- Chat expires 2 days after completion
      AND (o.completed_at IS NULL OR o.completed_at > NOW() - INTERVAL '2 days')
    )
  );

-- 3. Create reviews table
CREATE TABLE IF NOT EXISTS reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  offer_id UUID REFERENCES offers(id) ON DELETE CASCADE NOT NULL,
  reviewer_id UUID REFERENCES users(id) NOT NULL,
  reviewed_id UUID REFERENCES users(id) NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(offer_id, reviewer_id)
);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Reviews: readable by everyone
DROP POLICY IF EXISTS "Reviews readable by all" ON reviews;
CREATE POLICY "Reviews readable by all" ON reviews
  FOR SELECT USING (true);

-- Reviews: insertable by offer parties only
DROP POLICY IF EXISTS "Reviews insertable by offer parties" ON reviews;
CREATE POLICY "Reviews insertable by offer parties" ON reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    reviewer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM offers o
      WHERE o.id = offer_id
      AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid())
      AND o.status IN ('accepted', 'completed')
    )
  );

-- 4. Fix handle_offer_accepted: only mark listing matched, DO NOT increment completed_deals
--    (completed_deals should only increment when both parties confirm delivery)
CREATE OR REPLACE FUNCTION handle_offer_accepted()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'accepted' AND OLD.status != 'accepted' THEN
    -- Mark the listing as matched
    UPDATE listings
      SET status = 'matched'
      WHERE id = NEW.listing_id AND status = 'waiting';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. New trigger: when both buyer AND seller confirm → complete the deal
CREATE OR REPLACE FUNCTION handle_deal_completed()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.buyer_confirmed = TRUE AND NEW.seller_confirmed = TRUE
     AND (OLD.buyer_confirmed = FALSE OR OLD.seller_confirmed = FALSE)
     AND OLD.completed_at IS NULL THEN

    -- Set completion timestamp and status
    NEW.completed_at = NOW();
    NEW.status = 'completed';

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

DROP TRIGGER IF EXISTS on_deal_completed ON offers;
CREATE TRIGGER on_deal_completed
  BEFORE UPDATE ON offers
  FOR EACH ROW EXECUTE FUNCTION handle_deal_completed();

-- 6. Trigger: when a review is created → update user_stats rating
CREATE OR REPLACE FUNCTION handle_new_review()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_stats (user_id, rating_count, total_rating_sum)
    VALUES (NEW.reviewed_id, 1, NEW.rating)
    ON CONFLICT (user_id) DO UPDATE
      SET rating_count = user_stats.rating_count + 1,
          total_rating_sum = user_stats.total_rating_sum + NEW.rating;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_review_created ON reviews;
CREATE TRIGGER on_review_created
  AFTER INSERT ON reviews
  FOR EACH ROW EXECUTE FUNCTION handle_new_review();

-- 7. Function to report no-show → increment no_response_count for reported user
CREATE OR REPLACE FUNCTION report_no_show(offer_id_param UUID, reported_user_id UUID)
RETURNS void AS $$
BEGIN
  -- Verify caller is part of this offer
  IF NOT EXISTS (
    SELECT 1 FROM offers o
    WHERE o.id = offer_id_param
    AND o.status = 'accepted'
    AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid())
    AND reported_user_id IN (o.buyer_id, o.seller_id)
    AND reported_user_id != auth.uid()
  ) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Increment no_response_count for reported user
  INSERT INTO user_stats (user_id, no_response_count)
    VALUES (reported_user_id, 1)
    ON CONFLICT (user_id) DO UPDATE
      SET no_response_count = user_stats.no_response_count + 1;

  -- Increment cancelled_deals for reported user
  INSERT INTO user_stats (user_id, cancelled_deals)
    VALUES (reported_user_id, 1)
    ON CONFLICT (user_id) DO UPDATE
      SET cancelled_deals = user_stats.cancelled_deals + 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION report_no_show(UUID, UUID) TO authenticated;

-- 8. Allow authenticated users to update their own offers confirmations
DROP POLICY IF EXISTS "Users can update offer confirmations" ON offers;
CREATE POLICY "Users can update offer confirmations" ON offers
  FOR UPDATE TO authenticated
  USING (buyer_id = auth.uid() OR seller_id = auth.uid());
