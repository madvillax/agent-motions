import json, re, sys, os, urllib.request
from wiki import info
OUT = sys.argv[1]; names = [l.strip() for l in open(sys.argv[2]) if l.strip()]
titles = ["File:" + n for n in names]; inf = info(titles)
man_path = os.path.join(OUT, "sources.json"); man = json.load(open(man_path)) if os.path.exists(man_path) else {}
for t in titles:
    if t not in inf: print("MISSING", t); continue
    w, h, url = inf[t]
    fn = re.sub(r"[^a-z0-9]+", "-", t[5:].rsplit(".", 1)[0].lower()).strip("-")[:70] + "." + t.rsplit(".", 1)[1].lower()
    dst = os.path.join(OUT, fn)
    if not os.path.exists(dst):
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (fan-edit research script)"})
        data = urllib.request.urlopen(req, timeout=60).read(); open(dst, "wb").write(data)
    man[fn] = {"title": t, "source": "https://marvel.fandom.com/wiki/" + t.replace(" ", "_"), "width": w, "height": h, "rights": "Marvel artwork, copyright Marvel; used in a personal fan edit, not licensed"}
    print(f"{os.path.getsize(dst)//1024:5d} KB {w}x{h} {fn}")
json.dump(man, open(man_path, "w"), indent=1)
