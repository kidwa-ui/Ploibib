-- Migration v8: pg_trgm fuzzy search + series_name on events

-- Enable trigram extension for fuzzy text search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- GIN index on event name (Thai) for fast trigram similarity queries
CREATE INDEX IF NOT EXISTS events_name_trgm_idx ON events USING GIN (name gin_trgm_ops);

-- GIN index on event name (English) as well
CREATE INDEX IF NOT EXISTS events_name_en_trgm_idx ON events USING GIN (name_en gin_trgm_ops);

-- RPC function: fuzzy search events by name using trigram similarity
-- Usage: SELECT * FROM search_events_fuzzy('เชียงใหม่ มาร', 0.15, 20)
CREATE OR REPLACE FUNCTION search_events_fuzzy(
  query text,
  similarity_threshold float DEFAULT 0.15,
  result_limit int DEFAULT 20
)
RETURNS TABLE (
  id uuid,
  name text,
  name_en text,
  event_date date,
  province text,
  available_distances jsonb,
  series_name text,
  similarity float
)
LANGUAGE sql STABLE AS $$
  SELECT
    e.id,
    e.name,
    e.name_en,
    e.event_date,
    e.province,
    e.available_distances,
    e.series_name,
    GREATEST(
      similarity(e.name, query),
      similarity(COALESCE(e.name_en, ''), query)
    ) AS similarity
  FROM events e
  WHERE
    e.is_active = true
    AND e.event_date >= CURRENT_DATE
    AND (
      similarity(e.name, query) > similarity_threshold
      OR similarity(COALESCE(e.name_en, ''), query) > similarity_threshold
      OR e.name ILIKE '%' || query || '%'
      OR e.name_en ILIKE '%' || query || '%'
      OR e.province ILIKE '%' || query || '%'
    )
  ORDER BY similarity DESC, e.event_date ASC
  LIMIT result_limit;
$$;

-- series_name: optional grouping field for recurring race series
-- e.g. "Laguna Phuket Marathon" groups 2023/2024/2025 editions together
ALTER TABLE events ADD COLUMN IF NOT EXISTS series_name varchar(255);

-- Index on series_name for filtering/grouping queries
CREATE INDEX IF NOT EXISTS events_series_name_idx ON events (series_name) WHERE series_name IS NOT NULL;
