"""Stage from an intact 6.0.2 public HUD without touching the source."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import tempfile

here = Path(__file__).resolve().parent
def verify(tree, hashes):
    for name, digest in hashes.items():
        file = tree / 'web' / name
        if file.resolve().parent != tree / 'web' or hashlib.sha256(file.read_bytes()).hexdigest() != digest:
            raise ValueError('Unknown or edited file ' + name)

def stage(src, out):
    if src.is_symlink() or out.exists() or out.is_symlink() or src.resolve() in out.resolve().parents:
        raise ValueError('Choose a fresh destination outside the source')
    if any(p.is_symlink() or not (p.is_file() or p.is_dir()) for p in src.rglob('*')):
        raise ValueError('Only regular files and directories are supported')
    src = src.resolve()
    cfg = json.loads((src / 'manifest.json').read_text())
    if cfg.get('id') != 'hud-suite' or cfg.get('version') not in ('6.0.2','6.1.0-beta.21'):
        raise ValueError('Expected public 6.0.2 or 6.1.0-beta.21 HUD')
    hashes = json.loads((here / 'web.json').read_text())
    verify(src, hashes[cfg['version']])
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        tree = Path(tmp).resolve() / 'hud-suite'
        shutil.copytree(src, tree)
        verify(tree, hashes[cfg['version']])
        for name in hashes['6.1.2']:
            shutil.copyfile(here/'web'/name, tree/'web'/name)
        verify(tree, hashes['6.1.2'])
        cfg.update(version='6.1.2', description='暮景九幅画与操作音、工作台与会话目标同步')
        (tree / 'manifest.json').write_text(json.dumps(cfg,ensure_ascii=False,indent=2)+'\n')
        if out.exists() or out.is_symlink():
            raise FileExistsError(out)
        tree.rename(out)
    print('Verified',out)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('destination',type=Path)
    args=parser.parse_args()
    stage(args.source,args.destination)
