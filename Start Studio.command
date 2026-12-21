#!/bin/zsh
cd "${0:A:h}"
if curl -fsS http://127.0.0.1:8742/ | grep -q 'Kosmos Studios'; then
 open http://127.0.0.1:8742
else
 (sleep 1; open http://127.0.0.1:8742) &
 python3 studio.py
fi
