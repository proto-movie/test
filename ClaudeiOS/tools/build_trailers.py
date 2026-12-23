"""Trailer links (720p), title treatments and still focal points for the bundled films, for the Discover board and feed.
Reads DATA.films from superapp.html, asks api.mubi.com for each film, writes tools/trailers.json:
[{"id":..,"u":..,"tt":..}, ...] for films that have a trailer. Answers are cached in tools/.slate_cache/."""
import json, re, os, time, gzip, urllib.request, concurrent.futures as cf
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HERE, '..', 'superapp.html'); CACHE = os.path.join(HERE, '.slate_cache')
src = open(APP, encoding='utf-8').read()
films = json.loads(re.search(r'^const DATA = (\{.*\});?\s*$', src, re.M).group(1))['films']
def get(fid):
    p = os.path.join(CACHE, f'film_{fid}.json')
    if os.path.exists(p): return json.load(open(p))
    for a in range(4):
        try:
            r = urllib.request.urlopen(urllib.request.Request(f'https://api.mubi.com/v4/films/{fid}', headers={'CLIENT':'web','CLIENT-COUNTRY':'GB','Accept-Language':'en'}), timeout=20).read()
            if r[:2] == b'\x1f\x8b': r = gzip.decompress(r)
            d = json.loads(r); json.dump(d, open(p, 'w')); time.sleep(.25); return d
        except Exception as e:
            time.sleep(2 * (a + 1))
    return None
out, focal = [], {}
with cf.ThreadPoolExecutor(2) as ex:
    for f, d in zip(films, ex.map(lambda f: get(f['id']), films)):
        if not d: continue
        fp = d.get('still_focal_point')
        if fp and fp.get('x') is not None: focal[f['id']] = [round(fp['x'], 2), round(fp['y'], 2)]
        tr = next((x for x in d.get('optimised_trailers') or [] if x.get('profile') == '720p'), None) or ((d.get('optimised_trailers') or [None])[0])
        u = (tr or {}).get('url') or ''
        if u: out.append({'id': f['id'], 'u': u, 'tt': d.get('title_treatment_url') or ''})
json.dump(out, open(os.path.join(HERE, 'trailers.json'), 'w'), separators=(',', ':'))
json.dump(focal, open(os.path.join(HERE, 'focal.json'), 'w'), separators=(',', ':'))   # film id: [x, y] of the still's point of interest
print(len(films), 'films,', len(out), 'with trailers')
