#!/usr/bin/env python3
"""Выкладывает archive/ на archive.hypede.xyz как Cloudflare Worker.

Нужны CLOUDFLARE_API_TOKEN (права Workers Scripts и Workers Routes) и, по желанию,
CLOUDFLARE_ACCOUNT_ID и CLOUDFLARE_ZONE_ID.
"""
import json, mimetypes, os, pathlib, urllib.request, uuid

ROOT = pathlib.Path(__file__).resolve().parent.parent / "archive"
ACCOUNT = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "f86d14ecbbe71b88ed9c1eebbcc5a9ea")
ZONE = os.environ.get("CLOUDFLARE_ZONE_ID", "bc3d7be6edaecb8d50a3bfb3ca7803b1")
NAME, HOST = "hypede-archive", "archive.hypede.xyz"
TYPES = {".js": "text/javascript", ".svg": "image/svg+xml", ".json": "application/json"}


def api(method, path, body, ctype="application/json"):
    headers = {"Content-Type": ctype}
    if token := os.environ.get("CLOUDFLARE_API_TOKEN"):
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4{path}", body, headers, method=method)
    with urllib.request.urlopen(req) as r:
        return json.load(r)


def main():
    files = {p.name: [TYPES.get(p.suffix) or mimetypes.guess_type(p.name)[0] + "; charset=utf-8", p.read_text()]
             for p in sorted(ROOT.iterdir()) if p.name != "worker.js"}
    script = (ROOT / "worker.js").read_text().replace("__FILES__", json.dumps(files, ensure_ascii=False))
    meta = {"main_module": "worker.js", "compatibility_date": "2026-12-01"}
    b = uuid.uuid4().hex
    body = "".join(f'--{b}\r\nContent-Disposition: form-data; name="{n}"{f"; filename=\"{n}\"" if n != "metadata" else ""}\r\n'
                   f"Content-Type: {t}\r\n\r\n{v}\r\n" for n, t, v in [
                       ("metadata", "application/json", json.dumps(meta)),
                       ("worker.js", "application/javascript+module", script)]) + f"--{b}--\r\n"
    print("script:", api("PUT", f"/accounts/{ACCOUNT}/workers/scripts/{NAME}", body.encode(), f"multipart/form-data; boundary={b}")["success"])
    domain = {"hostname": HOST, "service": NAME, "zone_id": ZONE, "environment": "production"}
    print("domain:", api("PUT", f"/accounts/{ACCOUNT}/workers/domains", json.dumps(domain).encode())["success"])


if __name__ == "__main__":
    main()
