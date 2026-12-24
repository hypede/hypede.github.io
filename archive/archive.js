const REPO = "hypede/alpha-hypede";
const INSTALL = "curl -fsSL https://hypede.xyz/install.sh | bash -s --";
const TAG = /^v(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta))?$/;

const STRINGS = {
  en: {
    archive: "Archive", title: "Every HypeDE and HypeOS version",
    lede: "Releases, betas and alphas. Take the HypeOS image for a fresh install. On Arch Linux, one command installs any HypeDE version or switches to it.",
    copy: "Copy", copied: "Copied", all: "All", release: "Release", beta: "Beta", alpha: "Alpha",
    loading: "Loading…", none: "No versions in this channel yet.", failed: "Could not load the list of versions.",
    newest: "Newest", iso: "HypeOS image", pkg: "HypeDE package", sums: "SHA256SUMS", check: "Checksums", notes: "Release notes",
    switch: "Install this version or switch to it",
    foot: "Files are served from GitHub Releases. Check them against SHA256SUMS before installing.", other: "Русский",
  },
  ru: {
    archive: "Архив", title: "Все версии HypeDE и HypeOS",
    lede: "Релизы, беты и альфы. Образ HypeOS — для чистой установки. На Arch Linux любую версию HypeDE поставит одна команда, она же переключит на другую.",
    copy: "Копировать", copied: "Скопировано", all: "Все", release: "Релиз", beta: "Бета", alpha: "Альфа",
    loading: "Загрузка…", none: "В этом канале пока нет версий.", failed: "Не удалось загрузить список версий.",
    newest: "Новейшая", iso: "Образ HypeOS", pkg: "Пакет HypeDE", sums: "SHA256SUMS", check: "Контрольные суммы", notes: "Что нового",
    switch: "Поставить эту версию или перейти на неё",
    foot: "Файлы раздаёт GitHub Releases. Перед установкой сверьте их с SHA256SUMS.", other: "English",
  },
};

let lang = new URLSearchParams(location.search).get("lang") || (navigator.language.startsWith("ru") ? "ru" : "en");
let channel = "all";
let releases;
const t = (k) => STRINGS[lang][k];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const size = (b) => b > 1e9 ? `${(b / 2 ** 30).toFixed(1)} GB` : `${(b / 2 ** 20).toFixed(1)} MB`;

function parse(r) {
  const m = TAG.exec(r.tag_name);
  if (!m || r.draft) return null;
  const [, a, b, c, kind] = m, v = `${a}.${b}.${c}`, ch = kind || "release";
  const find = (re) => r.assets.find((x) => re.test(x.name));
  return {
    ch, v, key: [+a, +b, +c, ch === "release" ? 1 : 0], date: r.published_at, url: r.html_url,
    title: { alpha: `HypeDE_${v}ALPHA`, beta: `HypeDE ${v} Beta`, release: `HypeDE ${v} Release` }[ch],
    iso: find(/^HypeOS-.*\.iso$/), pkg: find(/^hypede-git-.*-x86_64\.pkg\.tar\./), sums: find(/^SHA256SUMS$/),
  };
}

const cmp = (x, y) => y.key.reduce((d, n, i) => d || n - x.key[i], 0);

function card(r, newest) {
  const link = (a, label) => a && el("a", { className: "file", href: a.browser_download_url },
    el("strong", { textContent: label }), el("span", { textContent: a.size > 1e3 ? size(a.size) : t("check") }));
  const cmd = `${INSTALL} --version ${r.v}${r.ch === "release" ? "" : `-${r.ch}`}`;
  const code = el("code", { textContent: cmd });
  const copy = el("button", { type: "button", textContent: t("copy"), onclick: () => copyText(cmd, copy) });
  return el("article", { className: `card ${r.ch}` },
    el("header", {},
      el("h2", { textContent: r.title }),
      el("span", { className: `pill ${r.ch}`, textContent: t(r.ch) }),
      newest ? el("span", { className: "pill newest", textContent: t("newest") }) : "",
      el("time", { dateTime: r.date, textContent: new Date(r.date).toLocaleDateString(lang, { dateStyle: "long" }) })),
    el("div", { className: "files" }, ...[link(r.iso, t("iso")), link(r.pkg, t("pkg")), link(r.sums, t("sums"))].filter(Boolean)),
    el("p", { className: "hint", textContent: t("switch") }),
    el("div", { className: "install small" }, code, copy),
    el("a", { className: "notes", href: r.url, textContent: t("notes") }));
}

function render() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-t]").forEach((n) => { n.textContent = t(n.dataset.t); });
  document.getElementById("lang").textContent = t("other");
  document.querySelectorAll("#chips button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.ch === channel));
  const list = document.getElementById("list");
  if (!releases) return list.replaceChildren(el("p", { className: "empty", textContent: t(releases === null ? "failed" : "loading") }));
  const seen = new Set();
  const cards = releases.map((r) => [r, !seen.has(r.ch) && seen.add(r.ch)])
    .filter(([r]) => channel === "all" || r.ch === channel).map(([r, n]) => card(r, n));
  list.replaceChildren(...(cards.length ? cards : [el("p", { className: "empty", textContent: t("none") })]));
}

async function copyText(text, button) {
  await navigator.clipboard.writeText(text);
  button.textContent = t("copied");
  setTimeout(() => { button.textContent = t("copy"); }, 1500);
}

async function load() {
  for (const url of [`https://api.github.com/repos/${REPO}/releases?per_page=100`, "releases.json"]) {
    try {
      const r = await fetch(url);
      if (r.ok) return (await r.json()).map(parse).filter(Boolean).sort(cmp);
    } catch {}
  }
  return null;
}

document.getElementById("chips").addEventListener("click", (e) => {
  if (e.target.dataset.ch) { channel = e.target.dataset.ch; render(); }
});
document.getElementById("lang").addEventListener("click", () => { lang = lang === "ru" ? "en" : "ru"; render(); });
document.querySelector("[data-copy]").addEventListener("click", (e) =>
  copyText(document.getElementById("cmd").textContent, e.currentTarget));
render();
releases = await load();
render();
