use leptos::prelude::*;

/// data-* は public/js/giscus.js が giscus の script タグへ写す
#[component]
pub fn Giscus() -> impl IntoView {
    view! {
        <section
            id="giscus"
            class="w-full"
            data-repo="srn221B/blog"
            data-repo-id="R_kgDOIBf-Xg"
            data-category="Comments"
            data-category-id="DIC_kwDOIBf-Xs4CTe7o"
            data-mapping="pathname"
            data-strict="0"
            data-reactions-enabled="1"
            data-emit-metadata="0"
            data-input-position="bottom"
        ></section>
        <script type="module" src="/js/giscus.js"></script>
    }
}
