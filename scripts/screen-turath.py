#!/usr/bin/env python3
"""List import candidates from the Turath catalog for a given site section."""
import argparse, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SECTIONS = {
    "تزكية وسلوك": [23],          # الرقائق والآداب والأذكار
    "حديث": [6, 7, 10],           # كتب السنة، شروح الحديث، علوم الحديث
    "فقه": [18, 14, 15, 16, 17, 12],
}
MAX_DEATH = 1374  # AH; older = public domain

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--catalog", default=os.path.join(ROOT, "scripts/import/catalog.json"))
    ap.add_argument("--section", required=True, choices=list(SECTIONS))
    ap.add_argument("--min-pages", type=int, default=60)
    ap.add_argument("--max-pages", type=int, default=600)
    ap.add_argument("--limit", type=int, default=40)
    a = ap.parse_args()
    cat = json.load(open(a.catalog, encoding="utf-8"))
    books, authors, cats = cat["books"], cat["authors"], cat["cats"]
    want = set(SECTIONS[a.section])
    rows = []
    for b in books.values():
        if b.get("cat_id") not in want:
            continue
        au = authors.get(str(b.get("author_id"))) or {}
        death = au.get("death")
        if not death or death > MAX_DEATH:
            continue
        pages = b.get("page_count") or 0
        if not (a.min_pages <= pages <= a.max_pages):
            continue
        rows.append((pages, b["id"], b["name"], au.get("name"), death, cats.get(str(b["cat_id"]), {}).get("name")))
    rows.sort(key=lambda r: (-r[0],))
    print(f"# {a.section}: {len(rows)} candidates (author died <= {MAX_DEATH} AH, {a.min_pages}-{a.max_pages} pages)")
    for pages, bid, name, au, death, cat in rows[:a.limit]:
        print(json.dumps({"turath_id": bid, "pages": pages, "title": name, "author": au, "death": death, "cat": cat}, ensure_ascii=False))

if __name__ == "__main__":
    main()
