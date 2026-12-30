"""Build a staging copy from the public 5.3.0 desktop web delta or its 6.0.1 update."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import tempfile

here = Path(__file__).resolve().parent
version = '6.0.2'


def verify(root, hashes):
    for name, sha in hashes.items():
        f = Path(name)
        if f.parts[:1] != ('web',) or '..' in f.parts or not (root / f).is_file():
            raise ValueError('Missing or invalid asset ' + name)
        if hashlib.sha256((root / f).read_bytes()).hexdigest() != sha:
            raise ValueError('Unknown or edited file ' + name)


def stage(src, out):
    if src.is_symlink() or out.is_symlink() or out.exists() or src.resolve() in out.resolve().parents:
        raise ValueError('Choose a new destination outside the source')
    if any(p.is_symlink() or not (p.is_file() or p.is_dir()) for p in src.rglob('*')):
        raise ValueError('Only regular files and directories are supported')
    cfg = json.loads((src / 'manifest.json').read_text(encoding='utf8'))
    if cfg.get('id') != 'hud-suite' or cfg.get('version') not in ('5.3.0', '6.0.1'):
        raise ValueError('Use a public 5.3.0 desktop source delta or its 6.0.1 update')
    hashes = json.loads((here / 'inputs.json').read_text(encoding='utf8'))
    verify(src, hashes[cfg['version']])
    verify(here, hashes[version])
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        tree = Path(tmp) / 'hud-suite'
        shutil.copytree(src, tree)
        verify(tree, hashes[cfg['version']])
        for name in hashes[version]:
            shutil.copyfile(here / name, tree / name)
        cfg.update(version=version, description='Atelier 6.0 · 目标随会话更新，星图四视图与原位对读')
        (tree / 'manifest.json').write_text(json.dumps(cfg, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
        verify(tree, hashes[version])
        if out.exists() or out.is_symlink():
            raise FileExistsError(out)
        tree.rename(out)
    print('Verified', version, out)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    stage(args.source, args.destination)
