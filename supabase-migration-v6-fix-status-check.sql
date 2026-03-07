-- =============================================
-- PloiBib Migration V6: Fix offers_status_check constraint
--
-- Problem: The CHECK constraint on offers.status doesn't include 'completed',
-- causing "new row for relation 'offers' violates check constraint 'offers_status_check'"
-- when the second party confirms delivery (trigger sets status='completed').
--
-- Run this in Supabase SQL Editor
-- =============================================

-- Drop the old constraint that doesn't include 'completed'
ALTER TABLE offers DROP CONSTRAINT IF EXISTS offers_status_check;

-- Re-create with 'completed' included
ALTER TABLE offers ADD CONSTRAINT offers_status_check
  CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled', 'completed'));
