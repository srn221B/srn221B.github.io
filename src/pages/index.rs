use leptos::prelude::*;

use crate::{
    components::{
        layout::Layout,
        post_card::{TagCounts, YearGroups},
    },
    post::Summary,
    site::index_href,
};

#[component]
pub fn PostListPage(
    groups: Vec<(String, Vec<Summary>)>,
    tags: Vec<(String, usize)>,
) -> impl IntoView {
    view! {
        <Layout title="Posts" description="" path=index_href() og_type="website">
            <main class="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-8">
                <h1 class="text-2xl font-bold">"Posts"</h1>
                <div class="flex flex-col gap-2">
                    <input
                        id="search-input"
                        type="search"
                        class="input w-full focus:outline-none"
                        placeholder="キーワード（スペース区切りで AND）"
                        autocomplete="off"
                    />
                    <p id="search-status" class="text-sm">"⊂( o -ᴗ- )⊃ ..."</p>
                </div>
                <ul id="search-results" class="grid grid-cols-1 gap-4 sm:grid-cols-2" hidden></ul>
                <div id="post-list" class="flex flex-col gap-10">
                    <TagCounts tags=tags />
                    <YearGroups groups=groups />
                </div>
            </main>
            <script type="module" src="/js/search/main.js"></script>
        </Layout>
    }
}
