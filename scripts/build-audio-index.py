#!/usr/bin/env python3
"""يبني audio-catalog.json من ملفات الكتب نفسها: أي كتاب عنده مقاطع صوتية فعلية.
books.json لا يحمل حقل audio، فالفهرس مشتق من books/<slug>/audio/index.json + book.json."""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def segments(slug):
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
    bj = os.path.join(ROOT, 'books', slug, 'book.json')
    declared = 0
    if os.path.exists(bj):
        try:
            declared = int((json.load(open(bj, encoding='utf-8')).get('audio') or {}).get('availableSegments') or 0)
        except Exception:
            declared = 0
    return max(n, declared), n, declared

def main():
    cat = json.load(open(os.path.join(ROOT, 'books.json'), encoding='utf-8'))
    out = []
    for b in cat.get('books', []):
        slug = b.get('slug')
        if not slug:
            continue
        total, files, declared = segments(slug)
        if total <= 0:
            continue
        out.append({'slug': slug, 'title': b.get('title', slug), 'segments': total,
                    'files': files, 'declared': declared})
    out.sort(key=lambda x: -x['segments'])
    path = os.path.join(ROOT, 'audio-catalog.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump({'count': len(out), 'segmentsTotal': sum(x['segments'] for x in out),
                   'books': out}, f, ensure_ascii=False, separators=(',', ':'))
    print('audio-catalog.json:', len(out), 'books,', sum(x['segments'] for x in out), 'segments ->',
          [(x['slug'], x['segments']) for x in out])

if __name__ == '__main__':
    main()
