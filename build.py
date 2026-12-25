#!/usr/bin/env python3
"""Assemble index.html from the parts in src/. Run: python3 build.py (or: python3 build.py test, for a local copy with the development controls)"""
import os, sys
d = os.path.dirname(os.path.abspath(__file__))
s = lambda n: open(os.path.join(d, 'src', n), encoding='utf-8').read()
head = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<style>body{margin:0}[hidden]{display:none!important}</style>\n</head>\n<body>\n')
# the chapters carry every unit's notes (units-data.json, made by src/gen-units.py from the staging repo)
# and the string instruments (strings-data.json: open strings and each level's notes; their fingerboard is worked out in realm-play.js)
# the piano build (PIANO in src/config.js): the piano lessons and their own course (src/piano-link.js) in place of the backend
import re
piano = bool(re.search(r'^const PIANO = true', s('config.js'), re.M))
units = s('units-data.json').strip()[:-1].rstrip() + ',\n' + s('strings-data.json').strip()[1:]
chapters = s('chapters.js').replace('/*UNITS_DATA*/[]', units)
# the Dragon theme's clay look (src/chapters.js): 3D letters, the clay material, the dragon and the five clay worlds
clay = ''.join(s(n) + '\n' for n in ['text3d.js', 'clay.js', 'clay-cast.js', 'clay-worlds.js'])
page = head + s('realm-head.html') + s('config.js') + '\n' + (s('piano-curriculum.js') + '\n' if piano else '') + s('kits.js') + clay + chapters + '\n' + ''.join(s(f) + '\n' for f in sorted(os.listdir(os.path.join(d, 'src'))) if f.startswith('scene-') and f.endswith('.js')) + s('finale.js') + '\n' + (s('piano-link.js') if piano else s('backend.js')) + '\nif (await courseGate()) {\n' + s('stages.js') + '\n' + s('instruments.js') + '\n' + s('charts.js') + '\n' + s('realm-game.js') + '\n' + s('piano.js') + '\n' + s('realm-play.js') + '\n' + s('realm-map.js') + '\n' + s('realm-tail.js').replace('</script>', '}\n</script>') + '\n</body>\n</html>\n'
if piano: page = page.replace('Music Adventures', 'Piano Adventures')
if sys.argv[1:] == ['test']:
    # for checking a change on this computer before a release (it is never published): the same game plus the development
    # controls (src/dev-students.html), with its own saved progress
    name = 'local-test.html'
    page = page.replace('be-realm-l1', 'be-realm-test').replace("'adv-c'", "'adv-test-c'").replace('\n</body>', '\n' + s('dev-students.html') + '</body>')
else:
    name = 'index.html'
open(os.path.join(d, name), 'w', encoding='utf-8').write(page)
print('wrote', name, len(page), 'bytes')
