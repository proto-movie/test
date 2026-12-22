"""Build the people pool for The Slate (Team A's fantasy-film game in superapp.html).

For every film bundled in superapp.html it reads the cast & crew and the festival record
from MUBI's public v4 API, credits each win to the role it rewards (Best Actor -> the leads,
Best Screenplay -> the writer, a Palme d'Or or Golden Lion -> everyone on the film), and
writes tools/slate.json: for each of six roles, the people with the most award points,
a price in credits, and their points per festival (for the daily "festival in focus").

Usage:  python3 tools/build_slate.py
"""
import gzip, json, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, '..', 'superapp.html')
OUT = os.path.join(HERE, 'slate.json')
API = 'https://api.mubi.com/v4'
HEAD = {'CLIENT': 'web', 'CLIENT-COUNTRY': 'GB', 'Accept-Language': 'en', 'User-Agent': 'superapp-slate-builder'}

ROLES = {   # slate role -> MUBI credit type
    'director': 'director', 'lead': 'cast', 'writer': 'screenplay',
    'dop': 'cinematography', 'composer': 'music', 'editor': 'editing',
}
TOP = re.compile(r"palme d.or|golden lion|golden bear|grand prix|grand jury prize|best (motion )?picture|best film|golden leopard|leone d.oro|golden shell|people.s choice", re.I)
KEY = {
    'director': re.compile(r"direct|silver lion|silver bear|cam[eé]ra d.or|mise en sc", re.I),
    'lead': re.compile(r"actor|actress|performance|volpi|interpretation|acting", re.I),
    'writer': re.compile(r"screenplay|writing|script", re.I),
    'dop': re.compile(r"cinematograph|photography", re.I),
    'composer': re.compile(r"score|music|composer|soundtrack", re.I),
    'editor': re.compile(r"editing|\bedit", re.I),
}
FESTS = {'cannes': 'Cannes', 'venice': 'Venice', 'berlin': 'Berlin', 'sundance': 'Sundance', 'academy-awards': 'Oscars', 'tiff': 'Toronto'}


CACHE = os.path.join(HERE, '.slate_cache')   # raw API answers, so a rerun resumes instead of asking again


def get(path, tries=6):
    os.makedirs(CACHE, exist_ok=True)
    fn = os.path.join(CACHE, re.sub(r'[^A-Za-z0-9]+', '_', path) + '.json')
    if os.path.exists(fn):
        return json.load(open(fn, encoding='utf-8'))
    for k in range(tries):
        try:
            req = urllib.request.Request(API + path, headers=HEAD)
            with urllib.request.urlopen(req, timeout=20) as r:
                raw = r.read()
            if raw[:2] == b'\x1f\x8b':   # the API sometimes gzips without being asked
                raw = gzip.decompress(raw)
            data = json.loads(raw)
            json.dump(data, open(fn, 'w', encoding='utf-8'))
            time.sleep(.25)   # be gentle: the API answers "Retry later" when pushed
            return data
        except Exception as e:
            if k == tries - 1:
                print('  failed', path, e, file=sys.stderr)
                return None
            time.sleep(5 * (k + 1))


def bundled_films():
    s = open(APP, encoding='utf-8').read()
    i = s.index('const DATA = ')
    j = s.index('\n', i)
    return json.loads(s[i + len('const DATA = '):j].rstrip().rstrip(';'))['films']


def fest_key(ev):
    slug = (ev.get('slug') or '').lower()
    for k in FESTS:
        if k in slug:
            return k
    name = (ev.get('name') or '').lower()
    if 'berlin' in name:
        return 'berlin'
    if 'academy award' in name or 'oscar' in name:
        return 'academy-awards'
    if 'toronto' in name:
        return 'tiff'
    return 'other'


def score_film(events, role):
    """Points this film's festival record gives a person in `role`, by festival."""
    pts = {}
    best = None
    for ev in events or []:
        fk = fest_key(ev)
        for e in ev.get('entries') or []:
            win = 'winner' in e.lower()
            prize = e.split(':', 1)[-1].strip()
            if TOP.search(prize):
                p = 30 if win else 2
            elif KEY[role].search(prize):
                p = 20 if win else 4
            elif win and role == 'director':
                p = 5
            else:
                continue
            pts[fk] = pts.get(fk, 0) + p
            if win and (best is None or p > best[0]):
                best = (p, f"{ev.get('name')}: {prize}")
    return pts, (best[1] if best else None)


def main():
    films = bundled_films()
    print(len(films), 'films')

    def fetch(f):
        cm = get(f"/films/{f['id']}/cast_members?per_page=80") or {}
        ev = get(f"/films/{f['id']}/industry_events") or []
        return f, cm.get('cast_members') or [], ev

    with ThreadPoolExecutor(2) as ex:
        rows = list(ex.map(fetch, films))

    people = {}   # (role, person id) -> record
    for f, cast, events in rows:
        lead_ids = [c['id'] for c in cast if any(x['type'] == 'cast' for x in c['credits'])][:2]
        for c in cast:
            types = {x['type'] for x in c['credits']}
            for role, t in ROLES.items():
                if t not in types or (role == 'lead' and c['id'] not in lead_ids):
                    continue
                pts, best = score_film(events, role)
                p = people.setdefault((role, c['id']), {
                    'id': c['id'], 'n': c['name'], 'img': c.get('image_url') or '', 'pts': {}, 'films': [], 'aw': []})
                for k, v in pts.items():
                    p['pts'][k] = p['pts'].get(k, 0) + v
                p['films'].append((sum(pts.values()), f.get('r') or 0, f['t'], f['y']))
                if best and best not in p['aw']:
                    p['aw'].append(best)

    out = {}
    for role in ROLES:
        ps = [p for (r, _), p in people.items() if r == role and sum(p['pts'].values()) > 0]
        ps.sort(key=lambda p: -sum(p['pts'].values()))
        ps = ps[:36]
        if not ps:
            continue
        hi = sum(ps[0]['pts'].values())
        lo = sum(ps[-1]['pts'].values())
        res = []
        for p in ps:
            tot = sum(p['pts'].values())
            price = round(8 + 38 * ((tot - lo) / (hi - lo) if hi > lo else 1) ** .6)
            top = max(p['films'])
            res.append({'id': p['id'], 'n': p['n'], 'img': p['img'], 'f': top[2], 'y': top[3],
                        'c': price, 'pts': p['pts'], 'aw': p['aw'][:3]})
        out[role] = res
        print(role, len(res), 'people; top', res[0]['n'], sum(res[0]['pts'].values()))

    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('wrote', OUT, os.path.getsize(OUT), 'bytes')


if __name__ == '__main__':
    main()
