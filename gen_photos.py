"""Writes photos.js from the pictures in photos/: var LOOP_PHOTOS = { id: 'data:image/webp;base64,…' }. The captions are in ext-zzphotos.js.
Nine are from the WordPress Photo Directory (CC0) and sixteen from Wikimedia Commons (see LOOP_PHOTO_CREDITS in ext-zzphotos.js). photos/make.py is the script that cropped and shrank them.
Run: python3 gen_photos.py"""
import base64, glob, os
here = os.path.dirname(os.path.abspath(__file__))
out = ['/* Photographs for lessons, as data. Written by gen_photos.py: change the pictures in photos/, not this file. */', 'var LOOP_PHOTOS = {']
files = sorted(glob.glob(here + '/photos/ph-*.webp'))
for i, f in enumerate(files):
    out.append("  '%s': 'data:image/webp;base64,%s'%s" % (os.path.basename(f)[:-5], base64.b64encode(open(f, 'rb').read()).decode('ascii'), ',' if i < len(files) - 1 else ''))
out.append('};')
open(here + '/photos.js', 'w').write('\n'.join(out) + '\n')
print(len(files), 'photographs,', os.path.getsize(here + '/photos.js') // 1024, 'KB')
