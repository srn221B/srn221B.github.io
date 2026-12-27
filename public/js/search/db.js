import { CREATE_TABLES } from "./sql.js";

const DUCKDB_ESM = "https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@1.32.0/+esm";

export async function openDb() {
  const duckdb = await import(DUCKDB_ESM);
  const bundle = await duckdb.selectBundle(duckdb.getJsDelivrBundles());
  // Worker は別オリジンのスクリプトを直接起動できないので、importScripts するだけの Blob を挟む
  const workerUrl = URL.createObjectURL(
    new Blob([`importScripts("${bundle.mainWorker}");`], { type: "text/javascript" }),
  );
  const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), new Worker(workerUrl));
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
  URL.revokeObjectURL(workerUrl);

  const res = await fetch("/data/posts.json");
  if (!res.ok) throw new Error(`/data/posts.json: ${res.status}`);
  await db.registerFileText("posts.json", await res.text());

  const conn = await db.connect();
  for (const sql of CREATE_TABLES) {
    await conn.query(sql);
  }
  return conn;
}

export async function searchPosts(statement, query) {
  const table = await statement.query(query);
  return table.toArray().map((row) => {
    const post = row.toJSON();
    return { ...post, tags: Array.from(post.tags?.toArray() ?? []) };
  });
}
