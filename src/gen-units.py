# Builds units-data.json: for every instrument, the notes each course unit (level 1-12) adds.
# (The fingerings are not built in: the game reads them from the backend, LINK.fingerings in backend.js.)
# Notes come from each instrument's fingering data (staging-tools/fingerings/<key>.json, playNoteNames); family and clef are
# kept from level1-data.json so Chapter 1 is unchanged. Usage: python3 -I gen-units.py <staging repo> <out.json>
import json, os, re, sys

repo, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
old = {i['key']: i for i in json.load(open(os.path.join(here, 'level1-data.json')))}

res = []
for key, o in old.items():
    d = json.load(open(f'{repo}/staging-tools/fingerings/{key}.json'))
    levels = []
    for lv in sorted(d['playNoteNames'], key=int):
        if int(lv) > 12: continue
        m = re.search(r'\(([^)]*)\)', d['playNoteNames'][lv])
        levels.append([x.strip() for x in m.group(1).split(',')])
    assert levels[0] == o['notes'], (key, levels[0], o['notes'])
    res.append({'key': key, 'name': o['name'], 'clef': o['clef'], 'family': o['family'], 'units': levels})

json.dump(res, open(out, 'w'), separators=(',', ':'))
print('wrote', out, os.path.getsize(out), 'bytes')
