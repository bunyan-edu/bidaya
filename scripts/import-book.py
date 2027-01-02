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

def arabic(n):
    return str(n).translate(str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩"))

TAG = re.compile(r"<[^>]+>")
TITLE_SPAN = re.compile(r'<span[^>]*data-type="title"[^>]*>(.*?)</span>', re.S)

def clean(s):
    s = re.sub(r"<br\s*/?>", "\n", s, flags=re.I)
    s = TITLE_SPAN.sub(lambda m: "\n\n@@H@@ " + re.sub(r"\s*\n\s*", " ", TAG.sub("", m.group(1))) + "\n\n", s)
    s = TAG.sub("", s)
    s = html.unescape(s)
    s = s.replace("\u200b", "").replace("\ufeff", "")
    return s

HEAD_RE = re.compile(r"^\s*(باب|الباب|كتاب|الكتاب|فصل|الفصل|مقدمة|المقدمة|مقدمات|الربع|ربع|القسم|خاتمة|الخاتمة|تنبيه|خطبة|العبادات|العادات|المهلكات|المنجيات)\b")

DIAC = re.compile(r"[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]")

CONNECT_OPEN = re.compile(r"^\s*(قال |وأما |الصنف |ثم |وقد |فقال |قلت |انظر |وقال )")

DUA_OPEN = re.compile(r"^\s*[«\"']?\s*(اللَّهُمَّ|اللهم|سُبْحَانَ|سبحان|الْحَمْدُ|الحمد|رَبَّنَا|ربنا|أَعُوذُ|أعوذ|يَا |يا )")

def is_heading(t):
    """A title span is a heading when it reads like a title, not like a du'a fragment."""
    t = t.strip()
    if not t:
        return False
    core = re.sub(r"^[\s\d\u0660-\u0669\-–—\.\(\)\[\]«»،:;]+", "", DIAC.sub("", t))
    if HEAD_RE.match(core) and len(t) <= 300:
        return True   # long but genuine chapter heading
    if len(t) > 140:
        return False
    plain = DIAC.sub("", t)
    if DUA_OPEN.match(plain) or CONNECT_OPEN.match(plain):
        return False
    if t.endswith(("،", ",")):
        return False
    return True

def split_page(text, page_label=None):
    """-> list of ('h'|'p', text, page_label)"""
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
                cand = line[5:].strip()
                out.append(("h" if is_heading(cand) else "p", cand, page_label))
            else:
                out.append(("p", line, page_label))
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

    QUARTER = re.compile(r"الربع\s+(الأول|الثاني|الثالث|الرابع)")
    marks = []  # (page, part name) in document order
    for pg in pages:
        blob = DIAC.sub("", TAG.sub(" ", pg.get("text", "")))
        m = QUARTER.search(blob)
        if m:
            tail = blob[m.start():m.start() + 90]
            nm = re.search(r"ربع\s+(العبادات|العادات|المهلكات|المنجيات)", tail)
            marks.append((pg.get("page"), ("ربع " + nm.group(1)) if nm else tail.split(":")[0].strip()))

    items = []
    for pg in pages:
        items.extend(split_page(pg.get("text", ""), pg.get("page")))

    # numbering policy: in books whose headings are numbered (باب ١، ٢، ...), a heading
    # without a number is body text, not a chapter (keeps du'a fragments out of the titles)
    NUM_HEAD = re.compile(r"^[\s\(\[]*[\d\u0660-\u0669]+\s*[-–—.)]\s*(باب|كتاب|فصل|الربع|مقدمة|خاتمة)")
    heads = [t for k, t, _ in items if k == "h"]
    numbered = [t for t in heads if NUM_HEAD.match(DIAC.sub("", t))]
    KEEP_HEAD = re.compile(r"^[\s\(\[]*(كتاب|مقدمة|خاتمة|الربع|مقدمات)")
    if heads and len(numbered) / len(heads) >= 0.6:
        items = [(("h" if (NUM_HEAD.match(DIAC.sub("", t)) or KEEP_HEAD.match(DIAC.sub("", t))) else "p"), t, lab) for k, t, lab in items]

    chapters, cur = [], None
    if True:
        for kind, txt, lab in items:
            if kind == "h":
                if cur and (cur["blocks"] or cur["title"]):
                    chapters.append(cur)
                cur = {"title": txt, "page": lab, "blocks": []}
            else:
                if cur is None:
                    cur = {"title": title, "page": lab, "blocks": []}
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
    if chapters and chapters[0]["title"].strip() == title.strip():
        head = " ".join(chapters[0]["blocks"][:6])
        if re.search(r"تأليف|تحقيق|طبع|الناشر|حقوق", head):
            chapters = chapters[1:]
    if len(chapters) < 5:
        raise SystemExit(f"REJECT {entry['slug']}: only {len(chapters)} chapters parsed for turath id {tid} (text is unstructured or truncated)")

    # parts: real quarters when the source names them, else balanced fallback
    def part_of(page):
        name = None
        for mpage, mname in marks:
            try:
                if page is not None and mpage is not None and int(page) >= int(mpage):
                    name = mname
            except Exception:
                pass
        return name

    if len(marks) >= 2:
        groups = []
        for c in chapters:
            nm = part_of(c.get("page")) or "المقدمات"
            if groups and groups[-1][0] == nm:
                groups[-1][1].append(c)
            else:
                groups.append((nm, [c]))
    else:
        n = len(chapters)
        nparts = 1 if n < 6 else (2 if n < 15 else 3)
        size = -(-n // nparts)
        groups = [(f"القسم {['الأول','الثاني','الثالث'][pi]}", chapters[pi * size:(pi + 1) * size]) for pi in range(nparts)]

    parts, out_chs = [], []
    for pid_i, (ptitle, chunk) in enumerate([g for g in groups if g[1]], 1):
        pid = f"p{pid_i}"
        ids = []
        for ch in chunk:
            number = len(out_chs) + 1
            cid = f"ch{number}"
            ids.append(cid)
            page = ch.get("page")
            title_txt = ch["title"][:120] + (f" · ص {arabic(page)}" if page else "")
            blocks = [{"id": f"{cid}-b{bi+1:03d}", "type": "t", "text": tx} for bi, tx in enumerate(ch["blocks"])]
            out_chs.append({"id": cid, "number": number, "title": title_txt, "kicker": "",
                            "subtitle": "", "partId": pid, "partTitle": ptitle, "blocks": blocks})
        parts.append({"id": pid, "title": ptitle, "chapterIds": ids})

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
