#!/bin/bash
# ترقية نسخة الأصول: ./deploy.sh 20270103x "رسالة الكوميت"
set -e
NEW="$1"; MSG="$2"
OLD=$(grep -ho '?v=[0-9a-z]*' --include=*.html -r . | sort -u | head -1 | cut -c4-)
sed -i "s/?v=$OLD/?v=$NEW/g" $(grep -rl "?v=$OLD" --include=*.html .)
sed -i "s/const V = '[^']*'/const V = '$NEW'/" sw.js
cp assets/app.js /tmp/app.mjs && node --check /tmp/app.mjs
git add -A && git commit -qm "$MSG" && git push "https://x-access-token:$(cat /tmp/gh_token)@github.com/bunyan-edu/bidaya.git" HEAD:main
echo "deployed $NEW"
