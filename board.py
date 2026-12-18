"""Keeps the project board (github.com/users/johnshawler/projects/1) up to date with what has been published.

release.py calls this. Each released change becomes a card in Done. The board's own issues are never touched. Needs the
GitHub CLI signed in with project access: gh auth refresh -s project
"""
import json, subprocess, sys

BOARD, OWNER, REPO = '1', 'johnshawler', 'https://github.com/johnshawler/music-adventures'


def gh(*args):
    r = subprocess.run(['gh', 'project', *args, '--format', 'json'], capture_output=True, text=True, timeout=60)
    if r.returncode:
        raise RuntimeError(r.stderr.strip() or 'gh failed')
    return json.loads(r.stdout)


def mark(item, status, note):
    project = gh('view', BOARD, '--owner', OWNER)['id']
    fields = {f['name']: f for f in gh('field-list', BOARD, '--owner', OWNER, '-L', '50')['fields']}
    option = next(o['id'] for o in fields['Status']['options'] if o['name'] == status)
    edit = ['item-edit', '--id', item, '--project-id', project, '--field-id']
    gh(*edit, fields['Planning note']['id'], '--text', note)
    gh(*edit, fields['Status']['id'], '--single-select-option-id', option)


def safely(step):
    def run(*args):
        try:
            step(*args)
        except Exception as e:      # the change is already published, so a board problem is only worth a warning
            print(f'Published, but the project board was not updated: {e}', file=sys.stderr)
    return run


@safely
def add(title, commit, status, note):
    item = gh('item-create', BOARD, '--owner', OWNER, '--title', title, '--body', f'{REPO}/commit/{commit}')
    mark(item['id'], status, note)
    print(f'Added to the project board: {title}')
