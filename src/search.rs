use serde::Serialize;
use unicode_normalization::UnicodeNormalization;

use crate::post::Post;

/// ブラウザの DuckDB が `read_json` で読む 1 記事分の行。
/// 文字列は NFKC で正規化しておき、検索語も JS 側で同じ正規化をかけて照合する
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
