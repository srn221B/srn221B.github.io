import { openDb, searchPosts } from "./db.js";
import { renderResults } from "./render.js";
import { SEARCH_SQL } from "./sql.js";

const status = document.getElementById("search-status");
const input = document.getElementById("search-input");
const results = document.getElementById("search-results");
const postList = document.getElementById("post-list");

const READY = "⊂( o ^ᴗ^ o)⊃ ";

let statementPromise;
let ready = false;

function prepareSearch() {
  statementPromise ??= (async () => {
    status.textContent = "⊂( o・ᴗ・)⊃ ...";
    const conn = await openDb();
    const statement = await conn.prepare(SEARCH_SQL);
    ready = true;
    status.textContent = READY;
    return statement;
  })().catch((e) => {
    statementPromise = undefined;
    status.textContent = e.message;
    throw e;
  });
  return statementPromise;
}

function showList() {
  results.hidden = true;
  results.innerHTML = "";
  postList.hidden = false;
}

function showResults(html) {
  results.innerHTML = html;
  results.hidden = false;
  postList.hidden = true;
}

let latestRun = 0;

async function run() {
  // posts.json は Rust 側で NFKC 正規化してあるので、入力もそろえないと全角英数が一致しない
  const query = input.value.normalize("NFKC").trim();
  const thisRun = ++latestRun;

  const url = new URL(location.href);
  query ? url.searchParams.set("q", query) : url.searchParams.delete("q");
  history.replaceState(null, "", url);

  if (query === "") {
    showList();
    if (ready) status.textContent = READY;
    return;
  }
  let statement;
  try {
    statement = await prepareSearch();
  } catch {
    return;
  }
  const started = performance.now();
  const posts = await searchPosts(statement, query);
  // 先に打った文字の検索が後から返ってくることがあるので、最新の入力以外は捨てる
  if (thisRun !== latestRun) return;
  showResults(renderResults(posts, query.split(/\s+/)));
  const candy = "🍭".repeat(posts.length);
  status.textContent = `${READY}${candy} (${(performance.now() - started).toFixed(1)} ms)`;
}

input.addEventListener("focus", () => prepareSearch().catch(() => {}), { once: true });
input.addEventListener("input", run);

const initialQuery = new URLSearchParams(location.search).get("q");
if (initialQuery) {
  input.value = initialQuery;
  run();
}
