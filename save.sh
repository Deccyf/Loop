#!/bin/sh
# Keeps a copy of the sources and test scripts where it survives between sessions (the working folder does not).
# To restore: unzip into /home/claude/app, copy vendor and icons from /mnt/user-data/outputs/loop-app into it, run "npm install axe-core", then "node build.js --check".
cd /home/claude/app && rm -f /mnt/user-data/outputs/loop-source.zip && zip -q -r /mnt/user-data/outputs/loop-source.zip . -x "node_modules/*" "vendor/*" "*.png" "logs/*" "test*.html" "snap*.html" "*.bak.js" "*.bak.css" "__pycache__/*" "package-lock.json" "*.log" && ls -la /mnt/user-data/outputs/loop-source.zip | awk '{print "saved", $5, "bytes"}'
