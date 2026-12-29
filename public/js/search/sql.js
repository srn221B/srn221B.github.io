export const CREATE_TABLES = [
  `CREATE TABLE posts AS
   SELECT * FROM read_json('posts.json', format = 'array', columns = {
     slug: 'VARCHAR', title: 'VARCHAR', published_at: 'DATE',
     description: 'VARCHAR', tags: 'VARCHAR[]', body: 'VARCHAR'
   })`,

  `CREATE TABLE docs AS
   SELECT slug, lower(concat_ws(' ', title, description, array_to_string(tags, ' '), body)) AS text
   FROM posts`,

  `CREATE TABLE grams AS
   WITH positions AS (
     SELECT slug, text, unnest(range(1, length(text))) AS i FROM docs
   )
   SELECT slug, substr(text, i, 2) AS gram, count(*) AS tf
   FROM positions
   WHERE NOT regexp_matches(substr(text, i, 2), '\\s')
   GROUP BY ALL`,
];

export const SEARCH_SQL = `
WITH
params AS (SELECT 1.2 AS k1, 0.75 AS b),
query_terms AS (
  SELECT DISTINCT term
  FROM (SELECT unnest(string_split_regex(lower(trim($1)), '\\s+')) AS term)
  WHERE term <> ''
),
query_grams AS (
  SELECT DISTINCT substr(term, i, 2) AS gram
  FROM (SELECT term, unnest(range(1, length(term))) AS i FROM query_terms)
),
matched AS (
  SELECT d.slug
  FROM docs d, query_terms t
  GROUP BY d.slug
  HAVING bool_and(contains(d.text, t.term))
),
corpus AS (SELECT count(*) AS n, avg(length(text)) AS avg_len FROM docs),
gram_df AS (
  SELECT gram, count(*) AS df
  FROM grams
  WHERE gram IN (SELECT gram FROM query_grams)
  GROUP BY gram
),
bm25 AS (
  SELECT g.slug,
    sum(
      ln(1 + (c.n - f.df + 0.5) / (f.df + 0.5))
      * g.tf * (p.k1 + 1)
      / (g.tf + p.k1 * (1 - p.b + p.b * length(d.text) / c.avg_len))
    ) AS score
  FROM grams g
  JOIN gram_df f USING (gram)
  JOIN docs d USING (slug), corpus c, params p
  GROUP BY g.slug
),
snippet_term AS (SELECT term FROM query_terms ORDER BY length(term) DESC LIMIT 1)
SELECT
  p.slug,
  p.title,
  p.description,
  p.published_at::VARCHAR AS published_at,
  p.tags,
  round(coalesce(b.score, 0), 2) AS score,
  substr(p.body, greatest(instr(lower(p.body), s.term) - 40, 1), 140) AS snippet
FROM matched m
JOIN posts p USING (slug)
LEFT JOIN bm25 b USING (slug), snippet_term s
ORDER BY score DESC, p.published_at DESC
`;
