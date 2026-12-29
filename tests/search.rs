use leptos_post::{post::Post, search::index_json};

#[test]
fn index_is_nfkc_normalized_json() {
    let src = "---\ntitle: ＤｕｃｋＤＢ\npublishedAt: 2026-12-26\nisPublish: true\ntags: [Ｒｕｓｔ]\n---\n全角の１２３\n";
    let post = Post::parse("s", src).unwrap();
    let json: serde_json::Value = serde_json::from_str(&index_json(&[post]).unwrap()).unwrap();
    assert_eq!(json[0]["slug"], "s");
    assert_eq!(json[0]["title"], "DuckDB");
    assert_eq!(json[0]["published_at"], "2026-12-26");
    assert_eq!(json[0]["tags"][0], "Rust");
    assert_eq!(json[0]["body"], "全角の123");
}
