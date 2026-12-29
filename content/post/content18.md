---
title: "記事検索の機能を追加"
publishedAt: 2026-12-29
description: ""
slug: "content18"
isPublish: true
tags: ["Rust", "DuckDB", "JavaScript"]
---

## 概要

タイトル通り、なんとなく記事検索できる機能をPostページに足してみました。

[https://srn221b.github.io/post/](https://srn221b.github.io/post/)

入力欄に文字を入れると記事検索が動きます。🍭はhitした数で、順番はScoreが高い順になっています。

![image](https://github.com/user-attachments/assets/c9aeac3d-af9d-4bb8-ad1d-9301e6ab3d26)

## 仕組み

```mermaid
flowchart LR
    subgraph build["ビルド時（Rust / cargo run）"]
        subgraph search_rs["search.rs"]
            index["NFKC 正規化 and JSON 配列出力"]
        end
        write["main.rs<br/>fs::write"]
    end

    json["dist/data/posts.json生成"]

    subgraph browser["ブラウザ（DuckDB-Wasm）"]
        table["posts.jsonの型入れ"]
        query["検索クエリの NFKC 正規化"]
        search["検索 and レンダリング"]
    end

    index --> write --> json
    json --> table --> search
    query --> search
```

### ビルド時

[unicode_normalization](https://github.com/unicode-rs/unicode-normalization)の`UnicodeNormalization`トレイトを使って、ブログ記事のmdファイルをNFKC正規化し、ブログ記事のJSONファイルを作っています。

* [search.rs](https://github.com/srn221B/srn221B.github.io/blob/master/src/search.rs)

```rs
use serde::Serialize;
use unicode_normalization::UnicodeNormalization;

use crate::post::Post;

#[derive(Debug, Serialize)]
pub struct SearchDoc {
    pub slug: String,
    pub title: String,
    pub published_at: String,
    pub description: String,
    pub tags: Vec<String>,
    pub body: String,
}

impl From<&Post> for SearchDoc {
    fn from(post: &Post) -> Self {
        Self {
            slug: post.slug.clone(),
            title: nfkc(&post.meta.title),
            published_at: post.meta.published_at.clone(),
            description: nfkc(&post.meta.description),
            tags: post.meta.tags.iter().map(|tag| nfkc(tag)).collect(),
            body: nfkc(&post.body_text),
        }
    }
}

pub fn index_json(posts: &[Post]) -> serde_json::Result<String> {
    let docs: Vec<SearchDoc> = posts.iter().map(SearchDoc::from).collect();
    serde_json::to_string(&docs)
}

fn nfkc(s: &str) -> String {
    s.nfkc().collect()
}
```

出力されるJSONデータは以下のような形です。

```json
[{
    "slug": "xxx",
    "title": "xxx",
    "published_at": "xxx",
    "description": "xxx",
    "tags": "xxx",
    "body": "xxx",
},
・・・
]
```

### ブラウザ（DuckDB-Wasm）

duckdb-wasmを起動しビルド時に生成されたJSONファイルを読み込み、記事検索クエリのSQL検索や結果のレンダリングを行う、簡単なJavaScriptを書いています。

* ファイル構造([public/js/search](https://github.com/srn221B/srn221B.github.io/tree/master/public/js/search))

```
.
├── db.js # duckdb-wasmを起動し、JSONファイルの初期作成・検索の実行周りを担う
├── main.js
├── render.js # HighLightつけたり, HTML周りのことを担う
└── sql.js # SQL
```

* 検索SQL

記事数がそんな大きくないため、単に`contains`で検索クエリと記事(title, description, tags, bodyのconcat)の部分一致を確認しているのみです。

```sql
matching_posts AS (
  SELECT d.slug
  FROM docs d -- 記事のテーブル
  CROSS JOIN query_terms t -- 検索クエリ
  GROUP BY d.slug
  -- d.text=記事のtitle, description, tags, bodyなどをconcatしたもの
  HAVING bool_and(contains(d.text, t.term))
)
```

scoreの出し方は`BM25`をClaudeにSQL実装してもらいました。

```sql
corpus AS (SELECT count(*) AS n, avg(length(text)) AS avg_len FROM docs),
gram_idf AS (
  SELECT gram, ln(1 + (n - df + 0.5) / (df + 0.5)) AS idf
  FROM (
    SELECT gram, count(*) AS df
    FROM grams
    WHERE gram IN (SELECT gram FROM query_grams)
    GROUP BY gram
  )
  CROSS JOIN corpus
),
gram_scores AS (
  SELECT g.slug,
    i.idf * (g.tf * (p.k1 + 1)) / (g.tf + p.k1 * (1 - p.b + p.b * length(d.text) / c.avg_len)) AS score
  FROM grams g
  JOIN gram_idf i USING (gram)
  JOIN docs d USING (slug)
  CROSS JOIN corpus c
  CROSS JOIN params p
),
scores AS (
  SELECT slug, sum(score) AS score
  FROM gram_scores
  GROUP BY slug
),
```

* そのほか

そのほかのJavaScriptの実装は以下の公式ドキュメント通りです。

[https://duckdb.org/docs/1.5/clients/wasm/overview#basic-api-usage](https://duckdb.org/docs/1.5/clients/wasm/overview#basic-api-usage)

特筆するとすれば、検索クエリも記事の正規化と方式を揃えたことぐらいです。

```js
  const query = input.value.normalize("NFKC").trim();
```

## 最後に

ライトモードに対応したり、mermaidの図をレンダリングできるようにしたりということも、同時に行ってみました。

AIに任せると爆速で行いたいことができて本当に神。
