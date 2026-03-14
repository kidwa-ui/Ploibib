-- Migration v7: Bib Alert (event subscriptions) + Bib Number field

-- Event subscriptions for Bib Alert feature
CREATE TABLE IF NOT EXISTS event_subscriptions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  event_id uuid REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, event_id)
);

ALTER TABLE event_subscriptions ENABLE ROW LEVEL SECURITY;

-- Users can manage their own subscriptions
CREATE POLICY "Users can manage own event subscriptions"
  ON event_subscriptions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Authenticated users can read all subscriptions (needed for server-side notification sending)
CREATE POLICY "Authenticated users can read event subscriptions"
  ON event_subscriptions FOR SELECT
  TO authenticated
  USING (true);

-- Bib Number field on listings (optional, for duplicate detection)
ALTER TABLE listings ADD COLUMN IF NOT EXISTS bib_number text;
