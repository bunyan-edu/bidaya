#!/usr/bin/env python3
"""يقسّم books/<slug>/book.json إلى manifest + مقاطع فصل لكل فصل.
لا يغيّر book.json ولا صيغته: التقطيع خطوة بناء فقط، والقارئ هو من يقرأ المقاطع."""
import json, sys, os, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def split(slug):
    src = os.path.join(ROOT, 'books', slug, 'book.json')
    out = os.path.join(ROOT, 'books', slug, 'chunks')
    with open(src, encoding='utf-8') as f:
        book = json.load(f)
    os.makedirs(out, exist_ok=True)
    for old in os.listdir(out):
        if old.endswith('.json'):
            os.remove(os.path.join(out, old))
    meta = {k: v for k, v in book.items() if k != 'chapters'}
    chapters, total = [], 0
    for i, ch in enumerate(book.get('chapters', [])):
        cid = ch.get('id') or f'ch{i+1}'
        name = f'{i+1:03d}-{cid}.json'
        payload = {'id': cid, 'index': i, **{k: v for k, v in ch.items() if k != 'id'}}
        blob = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
        with open(os.path.join(out, name), 'w', encoding='utf-8') as f:
            f.write(blob)
        total += len(blob.encode())
        chapters.append({'id': cid, 'index': i, 'title': ch.get('title', ''),
                         'kicker': ch.get('kicker', ''), 'partId': ch.get('partId'),
                         'blocks': len(ch.get('blocks', [])), 'file': name,
                         'bytes': len(blob.encode())})
    manifest = {'slug': slug, 'meta': meta, 'chapterCount': len(chapters),
                'chunkDir': 'chunks/', 'chapters': chapters}
    mpath = os.path.join(out, 'manifest.json')
    with open(mpath, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, separators=(',', ':'))
    msize = os.path.getsize(mpath)
    srcsize = os.path.getsize(src)
    print(f'{slug}: {len(chapters)} chapters, source {srcsize//1024} KB, '
          f'manifest {msize//1024} KB, chunks total {total//1024} KB, '
          f'largest chunk {max(c["bytes"] for c in chapters)//1024} KB')
    return manifest

if __name__ == '__main__':
    slugs = sys.argv[1:] or sorted(d for d in os.listdir(os.path.join(ROOT, 'books'))
                                   if os.path.exists(os.path.join(ROOT, 'books', d, 'book.json')))
    for s in slugs:
        split(s)
