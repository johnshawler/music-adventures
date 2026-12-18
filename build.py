#!/usr/bin/env python3
"""Assemble index.html from the parts in src/. Run: python3 build.py (or: python3 build.py test, for the test page)"""
import os, sys
d = os.path.dirname(os.path.abspath(__file__))
s = lambda n: open(os.path.join(d, 'src', n), encoding='utf-8').read()
head = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<style>body{margin:0}[hidden]{display:none!important}</style>\n</head>\n<body>\n')
# the chapters carry every unit's notes and fingerings (units-data.json, made by src/gen-units.py from the staging repo)
# and the string instruments (strings-data.json: open strings and each level's notes; their fingerboard is worked out in realm-play.js)
units = s('units-data.json').strip()[:-1].rstrip() + ',\n' + s('strings-data.json').strip()[1:]
chapters = s('chapters.js').replace('/*UNITS_DATA*/[]', units)
# the Dragon theme's clay look (src/chapters.js): 3D letters, the clay material, the dragon and the five clay worlds
clay = ''.join(s(n) + '\n' for n in ['text3d.js', 'clay.js', 'clay-cast.js', 'clay-worlds.js'])
page = head + s('realm-head.html') + s('config.js') + '\n' + s('kits.js') + clay + chapters + '\n' + ''.join(s(f) + '\n' for f in sorted(os.listdir(os.path.join(d, 'src'))) if f.startswith('scene-') and f.endswith('.js')) + s('finale.js') + '\n' + s('backend.js') + '\n' + s('stages.js') + '\n' + s('realm-game.js') + '\n' + s('realm-play.js') + '\n' + s('realm-map.js') + '\n' + s('realm-tail.js') + '\n</body>\n</html>\n'
if sys.argv[1:] == ['test']:
    # the test page (johnshawler.com/adventures/test/): the same game plus the development controls, with its own saved progress
    name = os.path.join('deploy', 'test-page', 'src', 'page.html')
    page = page.replace('be-realm-l1', 'be-realm-test').replace("'adv-c'", "'adv-test-c'").replace('\n</body>', '\n' + s('dev-students.html') + '</body>')
else:
    name = 'index.html'
open(os.path.join(d, name), 'w', encoding='utf-8').write(page)
print('wrote', name, len(page), 'bytes')
