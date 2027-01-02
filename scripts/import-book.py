#!/usr/bin/env python3
"""Import a classical text from the Turath static files into books/<slug>/book.json.

A new book is one manifest line. No per-book special casing.
Manifest line fields:
  turath_id  int   id in files.turath.io catalog (required)
  slug       str   target folder under books/ (required)
  section    str   one of: تزكية وسلوك | حديث | فقه (required)
  title      str   optional override (default: catalog name)
  author     str   optional override (default: catalog author name)
  edition    str   optional note about the printed edition
"""
import argparse, json, os, re, sys, urllib.request, html

BASE = "https://files.turath.io"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def fetch(url, timeout=60):
    req = urllib.request.Request(url, headers={"User-Agent": "bunyan-importer/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()

def load_catalog(path):
    return json.loads(open(path, "rb").read())

TAG = re.compile(r"<[^>]+>")
TITLE_SPAN = re.compile(r'<span[^>]*data-type="title"[^>]*>(.*?)</span>', re.S)

def clean(s):
    s = re.sub(r"<br\s*/?>", "\n", s, flags=re.I)
    s = TITLE_SPAN.sub(lambda m: "\n\n@@H@@ " + TAG.sub("", m.group(1)) + "\n\n", s)
    s = TAG.sub("", s)
    s = html.unescape(s)
    s = s.replace("\u200b", "").replace("\ufeff", "")
    return s

def split_page(text):
    """-> list of ('h'|'p', text)"""
    out = []
    for chunk in re.split(r"\n{2,}", clean(text)):
        chunk = chunk.strip()
        if not chunk:
            continue
        for line in chunk.split("\n"):
            line = line.strip()
            if not line:
                continue
            if line.startswith("@@H@@"):
                out.append(("h", line[5:].strip()))
            else:
                out.append(("p", line))
    return out

def build(entry, catalog):
    tid = entry["turath_id"]
    meta = catalog["books"][str(tid)]
    author = catalog["authors"].get(str(meta["author_id"]), {})
    title = entry.get("title") or meta["name"]
    author_name = entry.get("author") or author.get("name") or "مؤلف مجهول"
    death = author.get("death")
    raw = json.loads(fetch(f"{BASE}/books-v3/{tid}.json"))
    pages = raw.get("pages") or []
    if not pages:
        raise SystemExit(f"no pages for {tid}")

    chapters, cur = [], None
    for pg in pages:
        for kind, txt in split_page(pg.get("text", "")):
            if kind == "h":
                if cur and (cur["blocks"] or cur["title"]):
                    chapters.append(cur)
                cur = {"title": txt, "blocks": []}
            else:
                if cur is None:
                    cur = {"title": title, "blocks": []}
                cur["blocks"].append(txt)
    if cur:
        chapters.append(cur)

    chapters = [c for c in chapters if c["blocks"]]
    # drop front-matter chapter (title page: author/editor/publisher lines)
    if chapters and len(chapters) > 1:
        head = " ".join(chapters[0]["blocks"][:4])
        if re.search(r"تأليف|تحقيق|طبع|الناشر", head) and len(chapters[0]["blocks"]) < 12:
            chapters = chapters[1:]
    # author's text only: drop printed back-matter indexes
    INDEX_RE = re.compile(r"^\s*(\[?\s*)?(الفهارس|فهرس|كشف|المحتويات)")
    dropped_idx = [c["title"][:60] for c in chapters if INDEX_RE.match(c["title"])]
    chapters = [c for c in chapters if not INDEX_RE.match(c["title"])]
    # page-break debris: fragments shorter than two characters
    debris = 0
    for c in chapters:
        keep = []
        for t in c["blocks"]:
            if len(t.strip()) < 2:
                debris += 1
            else:
                keep.append(t)
        c["blocks"] = keep
    chapters = [c for c in chapters if c["blocks"]]
    if len(chapters) < 5:
        raise SystemExit(f"REJECT {entry['slug']}: only {len(chapters)} chapters parsed for turath id {tid} (text is unstructured or truncated)")

    # parts: split chapters into up to 3 balanced parts
    n = len(chapters)
    nparts = 1 if n < 6 else (2 if n < 15 else 3)
    size = -(-n // nparts)
    parts, out_chs = [], []
    for pi in range(nparts):
        chunk = chapters[pi * size:(pi + 1) * size]
        if not chunk:
            continue
        pid = f"p{pi+1}"
        first = out_chs and len(out_chs) or 0
        ids = []
        for ci, ch in enumerate(chunk):
            number = len(out_chs) + 1
            cid = f"ch{number}"
            ids.append(cid)
            blocks = []
            for bi, text in enumerate(ch["blocks"]):
                blocks.append({"id": f"{cid}-b{bi+1:03d}", "type": "t", "text": text})
            out_chs.append({
                "id": cid, "number": number, "title": ch["title"][:120],
                "kicker": "", "subtitle": "", "partId": pid,
                "partTitle": f"القسم {['الأول','الثاني','الثالث'][pi]}", "blocks": blocks,
            })
        parts.append({"id": pid, "title": f"القسم {['الأول','الثاني','الثالث'][pi]}", "chapterIds": ids})

    words = sum(len(b["text"].split()) for c in out_chs for b in c["blocks"])
    desc_src = out_chs[0]["blocks"][0]["text"] if out_chs[0]["blocks"] else ""
    book = {
        "schemaVersion": 1, "kind": "نص", "slug": entry["slug"], "title": title, "author": author_name,
        "language": "ar", "direction": "rtl", "category": entry["section"],
        "description": desc_src[:180],
        "editionNote": entry.get("edition") or ("نص رقمي منقول عن نسخة " + ("مؤلفها توفي سنة %d هـ" % death if death else "غير محددة")),
        "chapterCount": len(out_chs), "wordCount": words,
        "estimatedListenMinutes": 0,
        "audio": {"root": "audio", "availableSegments": 0,
                  "timingFormat": "per-paragraph JSON array: [{\"w\":\"word\",\"s\":0.0,\"e\":0.4}]",
                  "noDeviceSpeechFallback": True},
        "parts": parts, "chapters": out_chs, "pdf": "",
        "omitted": {"indexChapters": dropped_idx, "debrisBlocks": debris},
    }
    return book

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--catalog", default=os.path.join(ROOT, "scripts/import/catalog.json"))
    ap.add_argument("--out-root", default=os.path.join(ROOT, "books"))
    ap.add_argument("--only", default=None)
    a = ap.parse_args()
    cat = load_catalog(a.catalog)
    done = []
    for line in open(a.manifest, encoding="utf-8"):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        e = json.loads(line)
        if a.only and e["slug"] != a.only:
            continue
        book = build(e, cat)
        d = os.path.join(a.out_root, e["slug"])
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "book.json"), "w", encoding="utf-8") as f:
            json.dump(book, f, ensure_ascii=False, indent=1)
        done.append((e["slug"], book["chapterCount"], book["wordCount"]))
        print(f'{e["slug"]}: {book["chapterCount"]} فصلًا · {book["wordCount"]} كلمة')
    print(json.dumps(done, ensure_ascii=False))

if __name__ == "__main__":
    main()
