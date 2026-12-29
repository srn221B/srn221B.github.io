const MERMAID_ESM = "https://cdn.jsdelivr.net/npm/mermaid@13.0.0/dist/mermaid.esm.min.mjs";

const nodes = [...document.querySelectorAll("pre.mermaid")];

if (nodes.length > 0) {
  const { default: mermaid } = await import(MERMAID_ESM);
  // run() が中身を SVG に置き換えるので、テーマ切り替えで描き直せるよう元のソースを取っておく
  const sources = nodes.map((node) => node.textContent);

  const render = async () => {
    const dark = document.documentElement.dataset.theme !== "light";
    mermaid.initialize({ startOnLoad: false, theme: dark ? "dark" : "default" });
    nodes.forEach((node, i) => {
      node.removeAttribute("data-processed");
      node.textContent = sources[i];
    });
    await mermaid.run({ nodes });
  };

  await render();
  new MutationObserver(render).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
}
