import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import release

PAGE = '<html><script>const VERSION = 48;</script></html>'
SOURCE = 'const VERSION = 48;'

from contextlib import ExitStack

def scenario(page, existing=None):
  with tempfile.TemporaryDirectory() as tmp, ExitStack() as stack:
    game = Path(tmp) / 'game.js'
    archive = Path(tmp) / 'index-v48.html'
    game.write_text(SOURCE, encoding='utf-8')
    if existing is not None: archive.write_text(existing, encoding='utf-8')
    stack.enter_context(patch.multiple(release, HERE=tmp, GAME=str(game)))
    git = stack.enter_context(patch.object(release, 'git'))
    git.side_effect = lambda *a: {'branch': 'main', 'rev-list': '0', 'status': 'changed', 'rev-parse': 'sha'}.get(a[0], '')
    stack.enter_context(patch.object(release, 'build'))
    stack.enter_context(patch.object(release, 'fetch', return_value=page))
    stack.enter_context(patch.object(release, 'live_version', return_value=49))
    stack.enter_context(patch.object(release.board, 'add'))
    stack.enter_context(patch.object(sys, 'argv', ['release.py', 'Test']))
    error = None
    try:
      release.main()
    except SystemExit as exc: error = str(exc)
    result = archive.read_text(encoding='utf-8') if archive.exists() else None
    return error, game.read_text(encoding='utf-8'), result, [c.args[0] for c in git.call_args_list]

error, game, archive, calls = scenario(PAGE)
assert error is None and game == 'const VERSION = 49;' and archive == PAGE
assert 'commit' in calls and 'push' in calls
error, game, archive, calls = scenario(PAGE, PAGE)
assert error is None and archive == PAGE and game == 'const VERSION = 49;' and 'push' in calls
error, game, archive, calls = scenario(PAGE, 'different')
assert 'refusing to overwrite' in error and archive == 'different' and game == SOURCE
assert 'commit' not in calls and 'push' not in calls
error, game, archive, calls = scenario('invalid')
assert 'does not match' in error and archive is None and game == SOURCE
assert 'commit' not in calls and 'push' not in calls
error, game, archive, calls = scenario(PAGE.replace('48', '47'))
assert 'does not match' in error and archive is None and game == SOURCE and 'push' not in calls
print('release snapshot tests passed')
