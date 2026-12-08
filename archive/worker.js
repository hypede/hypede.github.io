// Worker archive.hypede.xyz: раздаёт страницу архива и свежий releases.json из GitHub.
// FILES подставляет tools/deploy-archive.py.
const FILES = __FILES__;
const API = "https://api.github.com/repos/hypede/alpha-hypede/releases?per_page=100";
const TAG = /^v\d+\.\d+\.\d+(-alpha|-beta)?$/;

export default {
  async fetch(request) {
    const path = new URL(request.url).pathname.replace(/\/$/, "/index.html").slice(1);
    if (path === "releases.json") return releases();
    const file = FILES[path];
    return file
      ? new Response(file[1], { headers: { "content-type": file[0], "cache-control": "public, max-age=300" } })
      : new Response("Not found", { status: 404 });
  },
};

async function releases() {
  const headers = { "cache-control": "public, max-age=600", "access-control-allow-origin": "*" };
  const r = await fetch(API, { headers: { "user-agent": "hypede-archive" }, cf: { cacheTtl: 600, cacheEverything: true } });
  if (!r.ok) return new Response(FILES["releases.json"][1], { headers: { ...headers, "content-type": "application/json" } });
  const keep = (await r.json()).filter((x) => !x.draft && TAG.test(x.tag_name)).map((x) => ({
    tag_name: x.tag_name, name: x.name, prerelease: x.prerelease, draft: false, published_at: x.published_at,
    html_url: x.html_url, assets: x.assets.map(({ name, size, browser_download_url }) => ({ name, size, browser_download_url })),
  }));
  return Response.json(keep, { headers });
}
