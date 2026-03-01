-- Migration V5: Web Push, Delivery, Trust Display, Auto-expire

-- 1. Push subscriptions (if not already created)
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Users manage own subscription" ON push_subscriptions
    FOR ALL USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 4. Delivery/meetup columns on offers
ALTER TABLE offers ADD COLUMN IF NOT EXISTS delivery_method VARCHAR(20) DEFAULT 'meetup'
  CHECK (delivery_method IN ('meetup', 'shipping'));
ALTER TABLE offers ADD COLUMN IF NOT EXISTS meeting_date TIMESTAMPTZ;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS meeting_location TEXT;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS shipping_provider TEXT;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS tracking_number TEXT;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS shipping_cost INT DEFAULT 0;

-- 7. Trust display columns
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS deals_with_unique_users INT DEFAULT 0;

-- 8. Auto-expire function (if not already created)
CREATE OR REPLACE FUNCTION expire_old_listings() RETURNS void AS $$
BEGIN
  UPDATE listings SET status = 'expired'
  WHERE status = 'waiting'
  AND event_id IN (SELECT id FROM events WHERE event_date < CURRENT_DATE);
END;
$$ LANGUAGE plpgsql;
