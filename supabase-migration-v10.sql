-- Migration v10: Server-side rate limit on listings
-- Enforces max 3 listings per user per day at the database level.
-- The client-side check in src/app/create/page.tsx is convenience only;
-- this trigger is the real defense (RLS bypass / direct API calls also blocked).

CREATE OR REPLACE FUNCTION enforce_listing_rate_limit()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  today_count integer;
  daily_limit constant integer := 3;
BEGIN
  SELECT count(*)
    INTO today_count
    FROM listings
   WHERE user_id = NEW.user_id
     AND created_at >= date_trunc('day', now());

  IF today_count >= daily_limit THEN
    RAISE EXCEPTION 'rate_limit_exceeded: max % listings per day', daily_limit
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_listing_rate_limit ON listings;
CREATE TRIGGER trg_enforce_listing_rate_limit
  BEFORE INSERT ON listings
  FOR EACH ROW EXECUTE FUNCTION enforce_listing_rate_limit();
