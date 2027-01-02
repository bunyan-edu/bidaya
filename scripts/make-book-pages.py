#!/usr/bin/env python3
"""Create books/<slug>/index.html and read.html from the reference book's pages.

One template, no per-book special casing: text substitutions only.
"""
import argparse, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = "bidaya"
SITE = "https://bunyan-edu.github.io/bidaya"

def render(tpl, ref_title, book):
    slug, title, desc = book["slug"], book["title"], (book.get("description") or "").strip()
    out = tpl
    out = out.replace(f'data-slug="{REF}"', f'data-slug="{slug}"')
    out = out.replace(f"{SITE}/books/{REF}/", f"{SITE}/books/{slug}/")
    out = out.replace(f"assets/img/covers/{REF}.webp", f"assets/img/covers/{slug}.webp")
    # titles: "قارئ <ref> | مكتبة بنيان" / "<ref> — مكتبة بنيان"
    out = re.sub(r"قارئ [^<|]+(\s*\|)", f"قارئ {title}\\1", out)
    out = re.sub(r"<title>[^<]*</title>", f"<title>{title} | مكتبة بنيان</title>", out)
    out = re.sub(r'content="[^"]*— مكتبة بنيان"', f'content="{title} — مكتبة بنيان"', out)
    out = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{desc[:150]}">', out)
    out = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{desc[:150]}">', out)
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--slugs", nargs="*", required=True)
    a = ap.parse_args()
    ref_book = json.load(open(os.path.join(ROOT, "books", REF, "book.json"), encoding="utf-8"))
    for name in ("index.html", "read.html"):
        tpl = open(os.path.join(ROOT, "books", REF, name), encoding="utf-8").read()
        for slug in a.slugs:
            d = os.path.join(ROOT, "books", slug)
            book = json.load(open(os.path.join(d, "book.json"), encoding="utf-8"))
            open(os.path.join(d, name), "w", encoding="utf-8").write(render(tpl, ref_book["title"], book))
            print("wrote", os.path.join(d, name))

if __name__ == "__main__":
    main()
