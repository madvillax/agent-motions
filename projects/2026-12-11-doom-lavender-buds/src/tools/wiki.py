import json, sys, urllib.request, urllib.parse
API = "https://marvel.fandom.com/api.php"
def get(params):
    params["format"] = "json"
    req = urllib.request.Request(API + "?" + urllib.parse.urlencode(params), headers={"User-Agent": "Mozilla/5.0 (fan-edit research script)"})
    return json.load(urllib.request.urlopen(req, timeout=30))
def search(q, n=12):
    d = get({"action": "query", "list": "search", "srnamespace": 6, "srsearch": q, "srlimit": n})
    return [h["title"] for h in d["query"]["search"]]
def info(titles):
    out = {}
    for i in range(0, len(titles), 40):
        d = get({"action": "query", "titles": "|".join(titles[i:i+40]), "prop": "imageinfo", "iiprop": "url|size"})
        for p in d["query"]["pages"].values():
            if "imageinfo" in p: ii = p["imageinfo"][0]; out[p["title"]] = (ii["width"], ii["height"], ii["url"])
    return out
if __name__ == "__main__":
    for q in sys.argv[1:]:
        ts = search(q); inf = info(ts)
        print("##", q)
        for t in ts:
            if t in inf: print(f"  {inf[t][0]}x{inf[t][1]}  {t}")
