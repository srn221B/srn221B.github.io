const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function highlight(text, terms) {
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "gi");
  return text
    .replace(/\s+/g, " ")
    .split(pattern)
    .map((part, i) =>
      i % 2 === 1 ? `<mark class="rounded-sm bg-secondary/30 text-base-content">${escapeHtml(part)}</mark>` : escapeHtml(part),
    )
    .join("");
}

function renderCard(post, terms) {
  const tags = post.tags
    .map(
      (tag) =>
        `<a href="/post/tags/${encodeURIComponent(tag)}/" class="badge badge-dash badge-secondary badge-sm">${escapeHtml(tag)}</a>`,
    )
    .join("");
  const description = post.description ? `<p class="text-sm">${highlight(post.description, terms)}</p>` : "";
  return `<li class="card relative min-w-0 border border-sky-400/60 transition wrap-anywhere hover:border-sky-400 hover:bg-base-200">
  <div class="card-body gap-2 p-4">
    <h3 class="card-title text-base">
      <a href="/post/${encodeURIComponent(post.slug)}/" class="link link-hover after:absolute after:inset-0">${highlight(post.title, terms)}</a>
    </h3>
    <p class="text-xs opacity-70">${escapeHtml(post.published_at)}</p>
    ${description}
    <p class="text-xs opacity-70">${highlight(post.snippet, terms)}</p>
    ${tags ? `<div class="relative z-10 flex flex-wrap gap-2">${tags}</div>` : ""}
  </div>
</li>`;
}

export function renderResults(posts, terms) {
  if (posts.length === 0) return `<li class="col-span-full">not found</li>`;
  return posts.map((post) => renderCard(post, terms)).join("");
}
