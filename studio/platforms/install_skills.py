"""Install the five community skills into a staging server before signing."""
from pathlib import Path
import shutil,sys
source=Path(__file__).resolve().parents[1]/'skills'
server=Path(sys.argv[1]).resolve()
if not (server/'resources/bundled-skills').is_dir():raise SystemExit('Expected staged alma-server')
for d in (server/'resources/bundled-skills',server/'electron/skills/bundled'):
    if not d.resolve().is_relative_to(server):raise SystemExit('Unexpected destination')
    for file in sorted(source.glob('*/SKILL.md')):
        shutil.copytree(file.parent,d/file.parent.name,dirs_exist_ok=True,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
