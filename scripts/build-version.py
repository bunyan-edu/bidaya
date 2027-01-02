#!/usr/bin/env python3
"""بصمة محتوى واحدة للموقع كله.

- كل ملف CSS/JS بياخد بصمة sha256 (٨ حروف) بتتحط في ?v= جوه كل صفحات HTML.
- sw.js بياخد V = بصمة مجمّعة من نفس البصمات، فاسم الكاش بيتغيّر لوحده مع أي تغيير محتوى.
- التشغيل: python3 scripts/build-version.py   (قبل كل نشر)
"""
import hashlib, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSET_GLOBS = ['assets/*.css', 'assets/*.js', 'assets/js/*.js']

def h8(p: pathlib.Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()[:8]

def main():
    assets = sorted({p for g in ASSET_GLOBS for p in ROOT.glob(g) if p.is_file()})
    if not assets:
        sys.exit('no assets found')
    digests = {p.relative_to(ROOT).as_posix(): h8(p) for p in assets}
    for rel, d in digests.items():
        print(f'  {d}  {rel}')

    pages = sorted(ROOT.rglob('*.html'))
    changed = 0
    for page in pages:
        src = page.read_text(encoding='utf-8')
        out = src
        for rel, d in digests.items():
            # أي إشارة للملف، بعلامة استعلام أو بدونها
            pat = re.compile(r'((?:\./)?' + re.escape(rel) + r')(\?v=[^"\'\s>]*)?')
            out = pat.sub(lambda m: f'{m.group(1)}?v={d}', out)
        if out != src:
            page.write_text(out, encoding='utf-8')
            changed += 1

    # البيانات كمان بتدخل في بصمة الكاش (books.json + book.json لكل كتاب + فهرس الصوت)
    data = sorted(list(ROOT.glob('books.json')) + list(ROOT.glob('audio-catalog.json')) + list(ROOT.glob('books/*/book.json')))
    data_digest = hashlib.sha256(b''.join(h8(p).encode() for p in data)).hexdigest()[:8]
    # وصفحات HTML كمان: تغيير عنوان أو وسم وحده لازم يغيّر اسم الكاش (كان بيفضل ثابت قبل كده)
    html = sorted(p for p in ROOT.rglob('*.html') if p.is_file())
    html_digest = hashlib.sha256(b''.join(h8(p).encode() for p in html)).hexdigest()[:8]
    combined = hashlib.sha256(('\n'.join(f'{k}:{v}' for k, v in sorted(digests.items())) + '\ndata:' + data_digest + '\nhtml:' + html_digest + f'\nhtmlCount:{len(html)}').encode()).hexdigest()[:10]
    import json, datetime
    (ROOT / 'assets' / 'version.json').write_text(json.dumps({'v': combined, 'date': datetime.date.today().isoformat()}, ensure_ascii=False), encoding='utf-8')
    sw = ROOT / 'sw.js'
    s = sw.read_text(encoding='utf-8')
    s2, n = re.subn(r"const V = '[^']*';", f"const V = '{combined}';", s, count=1)
    if not n:
        sys.exit('sw.js: V not found')
    sw.write_text(s2, encoding='utf-8')
    print(f'\nversion (sw cache name): {combined}')
    print(f'pages updated: {changed}/{len(pages)}')

if __name__ == '__main__':
    main()
