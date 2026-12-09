"""Crop, shrink and compress the photographs taken from Wikimedia Commons (see LOOP_PHOTO_CREDITS in ext-zzphotos.js).
Run with: python3 -I make_commons.py SOURCE_FOLDER [contact]
SOURCE_FOLDER holds each picture under the name given below, downloaded from its Commons page at 1280 pixels wide.
Each entry: id, source file, crop box as fractions (left, top, right, bottom), output width."""
import os, sys
from PIL import Image
SRC = sys.argv[1].rstrip('/') + '/'
OUT = os.path.dirname(os.path.abspath(__file__)) + '/'
P = [
    ('ph-socket',  'socket-5.img',  (0.00, 0.00, 1.00, 1.00), 760),
    ('ph-dimm',    'dimm-2.img',    (0.00, 0.00, 1.00, 1.00), 800),
    ('ph-boxcool', 'paste-2.img',   (0.10, 0.00, 0.92, 1.00), 560),
    ('ph-gpu',     'gpu-6.img',     (0.00, 0.10, 1.00, 0.92), 800),
    ('ph-psu',     'psu-3.img',     (0.00, 0.00, 1.00, 1.00), 760),
    ('ph-tray',    'tray-1.img',    (0.00, 0.00, 1.00, 1.00), 760),
    ('ph-itx',     'itx-4.img',     (0.08, 0.05, 0.97, 0.95), 760),
    ('ph-12v',     '12v-4.img',     (0.00, 0.00, 1.00, 1.00), 760),
    ('ph-minipc',  'minipc-6.img',  (0.00, 0.00, 1.00, 1.00), 640),
    ('ph-mesh',    'mesh-2.img',    (0.00, 0.00, 1.00, 0.72), 560),
    ('ph-cmos',    'cmos-3.img',    (0.18, 0.25, 0.62, 0.70), 620),
]
only = [a for a in sys.argv[2:] if a.startswith('ph-')]
for pid, f, box, w in P:
    if only and pid not in only: continue
    im = Image.open(SRC + f).convert('RGB')
    W, H = im.size
    im = im.crop((int(box[0] * W), int(box[1] * H), int(box[2] * W), int(box[3] * H)))
    cw, ch = im.size
    if cw > w: im = im.resize((w, round(ch * w / cw)), Image.LANCZOS)
    im.save(OUT + pid + '.webp', 'WEBP', quality=66, method=6)
    print(pid, im.size, round(os.path.getsize(OUT + pid + '.webp') / 1024, 1), 'KB')
if 'contact' in sys.argv:
    ims = [Image.open(OUT + p[0] + '.webp') for p in P]
    cols, cell = 4, 420
    sheet = Image.new('RGB', (cols * cell, ((len(ims) + cols - 1) // cols) * cell), 'white')
    for i, im in enumerate(ims):
        t = im.copy(); t.thumbnail((cell - 10, cell - 10)); sheet.paste(t, ((i % cols) * cell + 5, (i // cols) * cell + 5))
    sheet.save('/tmp/claude-0/s/488481012555/scratchpad/big/made.png')
