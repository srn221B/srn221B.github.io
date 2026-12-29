(() => {
  const KEY = "theme";
  const root = document.documentElement;

  const stored = () => {
    try {
      const v = localStorage.getItem(KEY);
      return v === "light" || v === "dark" ? v : null;
    } catch {
      return null;
    }
  };

  const preferred = () =>
    stored() ?? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");

  const syncGiscus = (theme) => {
    const frame = document.querySelector("iframe.giscus-frame");
    frame?.contentWindow?.postMessage({ giscus: { setConfig: { theme } } }, "https://giscus.app");
  };

  const apply = (theme) => {
    root.dataset.theme = theme;
    syncGiscus(theme);
  };

  apply(preferred());

  // 明示的に選んでいない間は OS の切り替えに追従する
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
    if (!stored()) apply(preferred());
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-theme-toggle]")) return;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    apply(next);
  });
})();
