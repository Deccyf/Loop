# Puts screenshots side by side:  python3 montage.py out.png a.png b.png ...
import sys
from PIL import Image
ims = [Image.open(f).convert('RGB') for f in sys.argv[2:]]
h = max(i.height for i in ims); gap = 8
out = Image.new('RGB', (sum(i.width for i in ims) + gap * (len(ims) - 1), h), (120, 120, 120)); x = 0
for i in ims: out.paste(i, (x, 0)); x += i.width + gap
out.save(sys.argv[1]); print(sys.argv[1], out.size)
