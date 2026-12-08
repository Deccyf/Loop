"""Crop, shrink and compress the attached pictures. Run with: python3 -I make.py [contact]
Each entry: id, source file stem, crop box as fractions (left, top, right, bottom), output width, areas to blur (polygons in fractions of the CROPPED picture)."""
import os, sys, json, base64
from PIL import Image, ImageFilter, ImageDraw

SRC = '/mnt/user-data/attachments/8804c063-92ad-50b8-9381-1fbf168b539a/'
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'
os.makedirs(OUT, exist_ok=True)

P = [
    ('ph-dust',     '639d7b9d', (0.00, 0.17, 1.00, 0.96), 760, []),
    ('ph-laptop',   '5bf4b829', (0.00, 0.00, 1.00, 1.00), 840, [[(0.00, 0.54), (0.135, 0.54), (0.135, 0.68), (0.00, 0.68)]]),
    ('ph-sodimm',   '6de04eeb', (0.03, 0.31, 0.97, 0.65), 840, []),
    ('ph-pair',     '14d3c061', (0.03, 0.385, 0.97, 0.745), 800, []),
    ('ph-video',    '945a06ae', (0.00, 0.14, 1.00, 0.60), 760, []),
    ('ph-cabinet',  '6bc0c8dc', (0.03, 0.02, 1.00, 0.98), 840, []),
    ('ph-router',   '28190153', (0.10, 0.05, 0.97, 0.95), 840, [[(0.31, 0.50), (0.50, 0.50), (0.83, 0.62), (0.84, 0.70), (0.62, 0.78), (0.30, 0.75)]]),
    ('ph-rack',     'ac2b2a0c', (0.00, 0.035, 1.00, 0.60), 760, []),
    ('ph-tangle',   'e664e853', (0.00, 0.10, 1.00, 0.74), 800, []),
    ('ph-m2',       '7b39b035', (0.00, 0.00, 1.00, 1.00), 680, []),
    ('ph-plug',     '267ce6cb', (0.00, 0.00, 1.00, 1.00), 800, []),
    ('ph-fibre',    'dbb84cb5', (0.00, 0.00, 1.00, 1.00), 800, []),
    ('ph-board',    '7260f812', (0.02, 0.06, 0.98, 0.97), 760, []),
    ('ph-tidy',     '5f96289e', (0.00, 0.00, 1.00, 1.00), 800, []),
]
TURN = {'ph-m2'}
only = [a for a in sys.argv[1:] if a.startswith('ph-')]
rep = {}
for pid, stem, box, w, blurs in P:
    if only and pid not in only: continue
    im = Image.open(SRC + stem + '-image.png').convert('RGB')
    W, H = im.size
    im = im.crop((int(box[0] * W), int(box[1] * H), int(box[2] * W), int(box[3] * H)))
    cw, ch = im.size
    if blurs:
        soft = im.filter(ImageFilter.GaussianBlur(max(cw, ch) / 45))
        mask = Image.new('L', im.size, 0)
        d = ImageDraw.Draw(mask)
        for poly in blurs: d.polygon([(x * cw, y * ch) for x, y in poly], fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(max(cw, ch) / 200))
        im = Image.composite(soft, im, mask)
    if pid in TURN: im = im.rotate(90, expand=True); cw, ch = im.size      # a tall, narrow picture is laid on its side, so that it fits a phone screen
    if cw > w: im = im.resize((w, round(ch * w / cw)), Image.LANCZOS)
    path = OUT + pid + '.webp'
    im.save(path, 'WEBP', quality=66, method=6)
    rep[pid] = {'w': im.size[0], 'h': im.size[1], 'kb': round(os.path.getsize(path) / 1024, 1)}
    print(pid, im.size, rep[pid]['kb'], 'KB')
print('total', round(sum(v['kb'] for v in rep.values())), 'KB')
if 'contact' in sys.argv:
    ims = [Image.open(OUT + p[0] + '.webp') for p in P if os.path.exists(OUT + p[0] + '.webp')]
    cols = 4; cell = 420
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * cell, rows * cell), 'white')
    for i, im in enumerate(ims):
        t = im.copy(); t.thumbnail((cell - 10, cell - 10))
        sheet.paste(t, ((i % cols) * cell + 5, (i // cols) * cell + 5))
    sheet.save(OUT + 'contact.png')
