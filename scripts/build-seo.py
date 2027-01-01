#!/usr/bin/env python3
"""يولّد robots.txt و sitemap.xml ويضيف وسوم المشاركة والـcanonical لكل صفحة.

التشغيل: python3 scripts/build-seo.py   (بعد build-version.py وقبل النشر)
"""
import json, pathlib, re, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = 'https://bunyan-edu.github.io/bidaya/'
SITE = 'مكتبة بنيان'
books = json.load(open(ROOT / 'books.json', encoding='utf-8'))['books']

def page_url(rel):
    return BASE + rel

# ---------- robots.txt ----------
(ROOT / 'robots.txt').write_text(
    'User-agent: *\nAllow: /\n\nSitemap: ' + BASE + 'sitemap.xml\n', encoding='utf-8')

# ---------- sitemap.xml ----------
entries = []
def add(rel, priority='0.6', freq='monthly'):
    entries.append((page_url(rel), priority, freq))

for rel in ['', 'about.html', 'credits.html', 'my-library.html', 'highlights.html',
            'bookmarks.html', 'statistics.html']:
    add(rel, '1.0' if rel == '' else '0.5')

for b in books:
    slug = b['slug']
    if (ROOT / f'books/{slug}/index.html').exists():
        add(f'books/{slug}/index.html', '0.8')
    if (ROOT / f'books/{slug}/read.html').exists():
        add(f'books/{slug}/read.html', '0.7')

lines = ['<?xml version="1.0" encoding="UTF-8"?>',
         '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for u, p, f in entries:
    lines.append(f'  <url><loc>{html.escape(u)}</loc><changefreq>{f}</changefreq><priority>{p}</priority></url>')
lines.append('</urlset>')
(ROOT / 'sitemap.xml').write_text('\n'.join(lines) + '\n', encoding='utf-8')

# ---------- meta على كل صفحة ----------
def ensure(head, tag, pattern):
    """يحط الوسم لو مش موجود، أو يحدّثه لو موجود."""
    head2, n = re.subn(pattern, tag, head, count=1)
    if n:
        return head2
    return head + '  ' + tag + '\n'

changed = 0
for page in sorted(ROOT.rglob('*.html')):
    rel = page.relative_to(ROOT).as_posix()
    if rel.startswith('preview/'):
        continue
    s = page.read_text(encoding='utf-8')
    m = re.search(r'<head>(.*?)</head>', s, re.S)
    if not m:
        continue
    head = m.group(1)
    url = page_url(rel)
    slug = None
    mm = re.match(r'books/([^/]+)/', rel)
    if mm:
        slug = mm.group(1)
    b = next((x for x in books if x['slug'] == slug), None) if slug else None

    if b:
        title = f"{b['title']} — {SITE}"
        desc = (b.get('description') or '').strip()
        cover = BASE + f"assets/img/covers/{slug}.webp"
    else:
        t = re.search(r'<title>(.*?)</title>', head, re.S)
        title = (t.group(1).strip() if t else SITE)
        d = re.search(r'<meta name="description" content="([^"]*)"', head)
        desc = d.group(1).strip() if d else 'مكتبة بنيان: كتب إسلامية بنصّها الأصلي وشرح ميسّر وقارئ مريح.'
        cover = BASE + 'assets/img/covers/bidaya.webp'

    tags = [
        (f'<link rel="canonical" href="{html.escape(url)}">', r'<link rel="canonical"[^>]*>'),
        (f'<meta property="og:type" content="{"book" if b else "website"}">', r'<meta property="og:type"[^>]*>'),
        (f'<meta property="og:site_name" content="{SITE}">', r'<meta property="og:site_name"[^>]*>'),
        (f'<meta property="og:title" content="{html.escape(title)}">', r'<meta property="og:title"[^>]*>'),
        (f'<meta property="og:description" content="{html.escape(desc)}">', r'<meta property="og:description"[^>]*>'),
        (f'<meta property="og:url" content="{html.escape(url)}">', r'<meta property="og:url"[^>]*>'),
        (f'<meta property="og:image" content="{html.escape(cover)}">', r'<meta property="og:image"[^>]*>'),
        (f'<meta property="og:locale" content="ar_SA">', r'<meta property="og:locale"[^>]*>'),
        ('<meta name="twitter:card" content="summary_large_image">', r'<meta name="twitter:card"[^>]*>'),
        (f'<meta name="twitter:title" content="{html.escape(title)}">', r'<meta name="twitter:title"[^>]*>'),
        (f'<meta name="twitter:description" content="{html.escape(desc)}">', r'<meta name="twitter:description"[^>]*>'),
        (f'<meta name="twitter:image" content="{html.escape(cover)}">', r'<meta name="twitter:image"[^>]*>'),
    ]
    for tag, pat in tags:
        head = ensure(head, tag, pat)
    new = s[:m.start(1)] + head + s[m.end(1):]
    if new != s:
        page.write_text(new, encoding='utf-8')
        changed += 1

print(f'sitemap urls: {len(entries)}')
print(f'robots.txt + sitemap.xml written; pages updated: {changed}')
