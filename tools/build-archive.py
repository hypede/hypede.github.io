#!/usr/bin/env python3
"""Собирает archive/releases.json — запасной список выпусков для archive.hypede.xyz и update.sh."""
import json, pathlib, re, urllib.request

REPO = "hypede/alpha-hypede"
OUT = pathlib.Path(__file__).resolve().parent.parent / "archive" / "releases.json"


def main():
    with urllib.request.urlopen(f"https://api.github.com/repos/{REPO}/releases?per_page=100") as r:
        data = json.load(r)
    keep = [{"tag_name": x["tag_name"], "name": x["name"], "prerelease": x["prerelease"], "draft": False,
             "published_at": x["published_at"], "html_url": x["html_url"],
             "assets": [{k: a[k] for k in ("name", "size", "browser_download_url")} for a in x["assets"]]}
            for x in data if not x["draft"] and re.fullmatch(r"v\d+\.\d+\.\d+(-alpha|-beta)?", x["tag_name"])]
    OUT.write_text(json.dumps(keep, indent=1, ensure_ascii=False) + "\n")
    print(f"{OUT}: {len(keep)}")


if __name__ == "__main__":
    main()
