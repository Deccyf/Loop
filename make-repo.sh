#!/bin/sh
# Makes loop-repo.zip: this folder as a Git repository, ready to push to GitHub (README.md, "On GitHub, and on your phone").
# Unlike save.sh it keeps vendor/ and icons/, so that GitHub can build the installable version by itself, and it leaves out
# the working history's names and private links, so that the repository can be public.
set -e
cd /home/claude/app
R=/home/claude/loop-repo/loop
rm -rf /home/claude/loop-repo && mkdir -p "$R"
SHOTS=$(for f in ./*.png; do [ -e "$f" ] && printf -- '--exclude=%s ' "$f"; done)      # screenshots at the top only: icons/ keeps its pictures
tar cf - --exclude=./node_modules --exclude=./archive --exclude=__pycache__ --exclude=./logs --exclude='./test*.html' --exclude='./snap*.html' \
  --exclude='*.bak.js' --exclude='*.bak.css' --exclude=./package-lock.json --exclude='*.log' $SHOTS --exclude=./dist . | (cd "$R" && tar xf -)
sed -i -e 's/Declan/the owner/g' -e 's#https://claude\.ai/[A-Za-z0-9/_-]*#(link not shared)#g' "$R/NOTES.md"
cd /home/claude/loop-repo && rm -f /mnt/user-data/outputs/loop-repo.zip && zip -q -r /mnt/user-data/outputs/loop-repo.zip loop
ls -la /mnt/user-data/outputs/loop-repo.zip | awk '{print "made loop-repo.zip,", $5, "bytes"}'
