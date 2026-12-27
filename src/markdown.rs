use std::sync::LazyLock;

use comrak::{
    Anchorizer, Arena, Options, format_html_with_plugins,
    nodes::{AstNode, NodeValue},
    options::Plugins,
    parse_document,
    plugins::syntect::SyntectAdapter,
};

static HIGHLIGHTER: LazyLock<SyntectAdapter> =
    LazyLock::new(|| SyntectAdapter::new(Some("base16-ocean.dark")));

pub struct Rendered {
    pub html: String,
    pub toc: Vec<TocEntry>,
    /// 検索インデックス用の平文。ブロックの境目は改行にする
    pub text: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TocEntry {
    pub level: u8,
    pub id: String,
    pub text: String,
}

pub fn render_markdown(md: &str) -> Rendered {
    let options = options();
    let arena = Arena::new();
    let root = parse_document(&arena, md, &options);

    Rendered {
        html: to_html(root, &options),
        toc: toc(root),
        text: plain_text(root),
    }
}

fn options() -> Options<'static> {
    let mut options = Options::default();
    options.extension.table = true;
    options.extension.strikethrough = true;
    options.extension.autolink = true;
    options.extension.tasklist = true;
    options.extension.header_id_prefix = Some(String::new());
    options.render.r#unsafe = true; // 記事中の生 HTML をそのまま通す
    options
}

fn to_html<'a>(root: &'a AstNode<'a>, options: &Options) -> String {
    let mut plugins = Plugins::default();
    plugins.render.codefence_syntax_highlighter = Some(&*HIGHLIGHTER);
    let mut html = String::new();
    format_html_with_plugins(root, options, &mut html, &plugins)
        .expect("String への書き込みは失敗しない");
    html
}

fn toc<'a>(root: &'a AstNode<'a>) -> Vec<TocEntry> {
    let mut anchorizer = Anchorizer::new();
    root.descendants()
        .filter_map(|node| {
            let NodeValue::Heading(heading) = &node.data.borrow().value else {
                return None;
            };
            let text = node.collect_text();
            Some(TocEntry {
                level: heading.level,
                id: anchorizer.anchorize(&text),
                text,
            })
        })
        .collect()
}

fn plain_text<'a>(root: &'a AstNode<'a>) -> String {
    let mut text = String::new();
    for node in root.descendants() {
        match &node.data.borrow().value {
            NodeValue::Text(t) => text.push_str(t),
            NodeValue::Code(code) => text.push_str(&code.literal),
            NodeValue::CodeBlock(block) => {
                text.push('\n');
                text.push_str(&block.literal);
            }
            NodeValue::SoftBreak | NodeValue::LineBreak => text.push(' '),
            NodeValue::Paragraph | NodeValue::Heading(_) | NodeValue::TableCell => text.push('\n'),
            _ => {}
        }
    }
    text.trim().to_string()
}
