-- =============================================
-- PloiBib Migration V13: Chat hub — read receipts + unread counts
-- Run this in Supabase SQL Editor AFTER v12
-- =============================================

-- ─── 1. Per-user read cursor for each chat ───────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_reads (
  offer_id uuid REFERENCES offers(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  last_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (offer_id, user_id)
);

ALTER TABLE chat_reads ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users manage own chat reads" ON chat_reads
    FOR ALL TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ─── 2. Unread message counts per chat for the current user ──────────────────
CREATE OR REPLACE FUNCTION get_unread_message_counts()
RETURNS TABLE (offer_id uuid, unread bigint)
LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT m.offer_id, count(*) AS unread
  FROM messages m
  JOIN offers o ON o.id = m.offer_id
  LEFT JOIN chat_reads r ON r.offer_id = m.offer_id AND r.user_id = auth.uid()
  WHERE (o.buyer_id = auth.uid() OR o.seller_id = auth.uid())
    AND m.sender_id <> auth.uid()
    AND m.created_at > COALESCE(r.last_read_at, 'epoch'::timestamptz)
  GROUP BY m.offer_id;
$$;

GRANT EXECUTE ON FUNCTION get_unread_message_counts() TO authenticated;
