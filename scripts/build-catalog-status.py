#!/usr/bin/env python3
"""يضبط حالة كل كتاب في books.json من الواقع على القرص، لا منclaim:
- installed  = يوجد books/<slug>/book.json (نص فعلي جاهز)
- upcoming   = لا يوجد نص بعد
- audio.availableSegments = عدد المقاطع الصوتية الموجودة فعلًا
يعمل في خط البناء، فلا يستطيع books.json أن يقدّم كتابًا غير جاهز كأنه متاح."""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def audio_segments(slug):
    idx = os.path.join(ROOT, 'books', slug, 'audio', 'index.json')
    n = 0
    if os.path.exists(idx):
        try:
            d = json.load(open(idx, encoding='utf-8'))
            blocks = d.get('blocks') if isinstance(d, dict) and 'blocks' in d else d
            if isinstance(blocks, dict):
                import re as _re
                n = sum(1 for k, v in blocks.items() if v and not _re.search(r'-b\d+$', k))
        except Exception:
            n = 0
    return n

def main():
    path = os.path.join(ROOT, 'books.json')
    cat = json.load(open(path, encoding='utf-8'))
    ready = soon = 0
    for b in cat.get('books', []):
        slug = b.get('slug')
        if not slug:
            continue
        installed = os.path.exists(os.path.join(ROOT, 'books', slug, 'book.json'))
        b['sample'] = not installed
        b['upcoming'] = not installed
        if installed:
            try:
                j = json.load(open(os.path.join(ROOT, 'books', slug, 'book.json'), encoding='utf-8'))
                chs = j.get('chapters', [])
                b['chapterCount'] = len(chs)
                b['wordCount'] = sum(len(x.get('text', '').split()) for c in chs for x in c.get('blocks', []))
                b['data'] = f'books/{slug}/book.json'
                if os.path.exists(os.path.join(ROOT, 'books', slug, 'read.html')):
                    b['reader'] = f'books/{slug}/read.html'
            except Exception:
                pass
        if not installed:
            b['data'] = None
            b['reader'] = None
            d = b.get('description', '') or ''
            d2 = d.replace('النص كامل، ورقم صفحة المطبوع عند كل موضع.',
                           'النص قيد الإعداد الآن، وسيأتي كاملًا مع رقم صفحة المطبوع عند كل موضع.')
            d2 = d2.replace('النص كامل في', 'النص قيد الإعداد الآن في')
            if d2 != d:
                b['description'] = d2
        segs = audio_segments(slug)
        if segs:
            b['audio'] = {'availableSegments': segs}
        elif 'audio' in b:
            b.pop('audio')
        ready += 1 if installed else 0
        soon += 0 if installed else 1
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(cat, f, ensure_ascii=False, indent=1)
    print(f'books.json: {ready} available, {soon} in progress, total {len(cat.get("books", []))}')

if __name__ == '__main__':
    main()
