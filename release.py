#!/usr/bin/env python3
"""Release the game to both addresses in one step.

    python3 release.py "What changed for the player" ["extra commit message paragraph" ...]

Takes the edits in this folder, adds one to VERSION, rebuilds index.html, checks the script parses, commits, pushes to
main, waits until johnshawler.github.io and johnshawler.com/adventures both serve the new version, then adds the change to the
project board.
"""
import os, re, subprocess, sys, tempfile, time
import board

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.join(HERE, 'src', 'realm-game.js')
LIVE = ['https://johnshawler.github.io/music-adventures/', 'https://johnshawler.com/adventures/']
VERSION = re.compile(r'const VERSION = (\d+);')


def git(*args):
    return subprocess.run(['git', '-C', HERE, *args], check=True, capture_output=True, text=True).stdout.strip()


def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def build(page='index.html', *args):
    subprocess.run([sys.executable, os.path.join(HERE, 'build.py'), *args], check=True)
    script = re.search(r'<script type="module">([\s\S]*?)\n</script>', read(os.path.join(HERE, page))).group(1)
    with tempfile.NamedTemporaryFile('w', suffix='.mjs', encoding='utf-8') as f:
        f.write(script); f.flush()
        subprocess.run(['node', '--check', f.name], check=True)


def fetch(url):
    # curl, because a Python from python.org may have no certificates to check the address with
    return subprocess.run(['curl', '-sf', '-m', '20', f'{url}?n={time.time_ns()}'], capture_output=True).stdout.decode('utf-8', 'replace')


def live_version(url):
    m = VERSION.search(fetch(url))
    return int(m.group(1)) if m else 0


def main():
    if len(sys.argv) < 2 or not sys.argv[1].strip():
        sys.exit(__doc__)
    if git('branch', '--show-current') != 'main':
        sys.exit('Switch to the main branch first.')
    git('fetch', '-q', 'origin', 'main')
    if int(git('rev-list', '--count', 'HEAD..origin/main')):
        sys.exit('GitHub has newer work than this folder. Run "git pull" first, then release again.')
    build()                                                    # a broken script stops here, before anything is numbered
    if not git('status', '--porcelain'):                       # (source may be pushed before a release, so the built page decides)
        sys.exit('Nothing has changed since the last release.')
    source = read(GAME); ver = int(VERSION.search(source).group(1)) + 1
    page = fetch(LIVE[0])
    match = VERSION.search(page)
    if not match or int(match.group(1)) != ver - 1:
        sys.exit('The published version does not match the source; snapshot not made.')
    archive = os.path.join(HERE, f'index-v{ver - 1}.html')
    if os.path.exists(archive) and read(archive) != page:
        sys.exit(f'{archive} already exists with different content; refusing to overwrite.')
    if not os.path.exists(archive):
        with open(archive, 'w', encoding='utf-8', newline='') as f:
            f.write(page)
    with open(GAME, 'w', encoding='utf-8') as f:
        f.write(VERSION.sub(f'const VERSION = {ver};', source, count=1))
    build()
    git('add', '-A')
    git('commit', '-q', '-m', f'{sys.argv[1].strip()} (v{ver})', *[a for p in sys.argv[2:] for a in ('-m', p)])
    git('push', '-q', 'origin', 'HEAD:main')
    print(f'Pushed v{ver}. Waiting for both addresses...', flush=True)
    waiting, start = list(LIVE), time.time()
    while waiting and time.time() - start < 600:
        for url in list(waiting):
            if live_version(url) >= ver:
                waiting.remove(url); print(f'  v{ver} is live at {url} ({time.time() - start:.0f}s)', flush=True)
        if waiting:
            time.sleep(5)
    if waiting:
        sys.exit(f'Pushed, but still on the old version after 10 minutes: {", ".join(waiting)}')
    board.add(sys.argv[1].strip(), git('rev-parse', 'HEAD'), 'Done', f'Live in v{ver}')


if __name__ == '__main__':
    main()
