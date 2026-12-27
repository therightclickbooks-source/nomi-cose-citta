#!/bin/sh
# Tutte le prove insieme: regole e telefoni, ognuna con il suo server. Uso: sh prove.sh [cartella foto]
F="${1:--}"; D="$(mktemp -d)"
node --test regole.test.mjs > "$D/0" 2>&1 & 
for i in 1 2 3 4 5 6 7 8 9 10 11; do timeout 170 node telefoni.mjs "$F" $i > "$D/$i" 2>&1 & done
wait; grep -E '^(not ok|# (pass|fail))' "$D/0"; cat "$D/1" "$D/2" "$D/3" "$D/4" "$D/5" "$D/6" "$D/7" "$D/8" "$D/9" "$D/10" "$D/11"
