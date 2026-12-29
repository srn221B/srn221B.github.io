// giscus は読み込み時の data-theme で描画されるので、現在のテーマを入れてから script を差し込む
const container = document.getElementById("giscus");
if (container) {
  const script = document.createElement("script");
  script.src = "https://giscus.app/client.js";
  script.crossOrigin = "anonymous";
  script.async = true;
  for (const [key, value] of Object.entries(container.dataset)) {
    script.dataset[key] = value;
  }
  script.dataset.theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  container.append(script);
}
