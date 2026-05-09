-- =================================================================
-- PloiBib: Pre-launch data cleanup
-- =================================================================
-- ⚠️  DESTRUCTIVE — ลบข้อมูลทั้งหมดถาวร ไม่สามารถ undo ได้
--
-- ลบ: users / listings / offers / messages / reviews / events /
--      user_stats / push_subscriptions / event_subscriptions /
--      auth.users / storage.objects ใน bucket 'listing-images'
--
-- ไม่แตะ: schema, triggers, functions, RLS policies, bucket avatars,
--          extensions, migrations history
--
-- HOW TO RUN:
--   1. Open Supabase Dashboard → SQL Editor
--   2. Paste this entire file
--   3. Click "Run"
--   4. Verify the row counts at the bottom are all 0
-- =================================================================

BEGIN;

-- ─── 1. Public tables (CASCADE handles all FK dependencies) ──────
TRUNCATE TABLE
  public.messages,
  public.reviews,
  public.offers,
  public.listings,
  public.event_subscriptions,
  public.push_subscriptions,
  public.user_stats,
  public.events,
  public.users
RESTART IDENTITY CASCADE;

-- ─── 2. Auth users (cascades to identities/sessions/refresh_tokens) ─
DELETE FROM auth.users;

-- ─── 3. Storage: ลบไฟล์รูปบิบ/อุปกรณ์ใน bucket 'listing-images' ───
-- หมายเหตุ: bucket 'avatars' ไม่ถูกแตะตามที่เลือกไว้
DELETE FROM storage.objects WHERE bucket_id = 'listing-images';

COMMIT;

-- =================================================================
-- VERIFICATION — ทุกแถวควรเป็น 0
-- =================================================================
SELECT 'auth.users'              AS table_name, count(*) FROM auth.users
UNION ALL SELECT 'public.users',                count(*) FROM public.users
UNION ALL SELECT 'events',                      count(*) FROM public.events
UNION ALL SELECT 'listings',                    count(*) FROM public.listings
UNION ALL SELECT 'offers',                      count(*) FROM public.offers
UNION ALL SELECT 'messages',                    count(*) FROM public.messages
UNION ALL SELECT 'reviews',                     count(*) FROM public.reviews
UNION ALL SELECT 'user_stats',                  count(*) FROM public.user_stats
UNION ALL SELECT 'push_subscriptions',          count(*) FROM public.push_subscriptions
UNION ALL SELECT 'event_subscriptions',         count(*) FROM public.event_subscriptions
UNION ALL SELECT 'storage(listing-images)',     count(*) FROM storage.objects WHERE bucket_id = 'listing-images';
