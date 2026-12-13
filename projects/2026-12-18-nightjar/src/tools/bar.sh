#!/usr/bin/env bash
# bash src/tools/bar.sh <session> <script.js> '<params json>'  -> prints result or error compactly
P="$(cd "$(dirname "$0")/../.." && pwd)"
ba --session "$1" script.run --timeout_ms 1500000 --path "$P/src/$2" --root "$P/src" --module_paths "[\"$P/src\"]" --params "${3:-{\}}" 2>&1 | python3 -I -c "
import json,sys
raw=sys.stdin.read()
try: d=json.loads(raw)
except Exception: print(raw[:2000]); sys.exit(1)
e=d.get('error')
if e: print('ERR', e.get('message'), json.dumps(e.get('details',{}).get('stack'))[:500]); sys.exit(1)
r=d.get('result')
if r is None and d.get('result_file'): r=json.load(open(d['result_file']))
print(json.dumps(r)[:${4:-3000}]); w=d.get('warnings')
if w: print('WARN', str(w)[:600])
"
