DROP POLICY IF EXISTS "public log popular" ON public.popular_searches;

CREATE POLICY "public log popular"
ON public.popular_searches
FOR INSERT
TO anon, authenticated
WITH CHECK (
  query IS NOT NULL
  AND btrim(query) <> ''
  AND char_length(query) BETWEEN 1 AND 120
  AND hits = 1
);