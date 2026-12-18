#!/usr/bin/env python3
"""Publish this folder to johnshawler.com/adventures/test/ (the real game at /adventures/ is not touched).

    python3 publish-test.py "What changed" ["extra commit message paragraph" ...]

Builds the test page, checks the script parses, commits and pushes to main (the real game's index.html only changes in
release.py), deploys the test page's Worker, then waits until the address serves exactly this build and adds the change to the project board.
"""
import os, re, subprocess, sys, time
import board
from release import HERE, build, fetch, git, read

URL, PAGE = 'https://johnshawler.com/adventures/test/', os.path.join('deploy', 'test-page', 'src', 'page.html')


def main():
    if len(sys.argv) < 2 or not sys.argv[1].strip():
        sys.exit(__doc__)
    if git('branch', '--show-current') != 'main':
        sys.exit('Switch to the main branch first: git switch main')
    git('fetch', '-q', 'origin', 'main')
    if int(git('rev-list', '--count', 'HEAD..origin/main')):
        sys.exit('GitHub has newer work than this folder. Run "git pull" first, then publish again.')
    if git('status', '--porcelain', 'index.html'):
        sys.exit('index.html has changed, and pushing it would change the real game. Run "git restore index.html" first, or release instead.')
    build(PAGE, 'test')
    changed = bool(git('status', '--porcelain'))
    if changed:
        git('add', '-A')
        git('commit', '-q', '-m', sys.argv[1].strip(), *[a for p in sys.argv[2:] for a in ('-m', p)])
    git('push', '-q', 'origin', 'HEAD:main')
    subprocess.run(['npx', '-y', 'wrangler@latest', 'deploy'], cwd=os.path.join(HERE, 'deploy', 'test-page'), check=True, stdout=subprocess.DEVNULL)
    want, start = read(os.path.join(HERE, PAGE)), time.time()
    while fetch(URL) != want:
        if time.time() - start > 120:
            sys.exit('Deployed, but the address still serves an older build after 2 minutes.')
        time.sleep(3)
    print(f'Live at {URL} ({time.time() - start:.0f}s)')
    if changed:
        board.add(sys.argv[1].strip(), git('rev-parse', 'HEAD'), 'In Progress', board.ON_TEST)


if __name__ == '__main__':
    main()
