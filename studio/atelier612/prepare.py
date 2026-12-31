"""Recreate the 6.1.2 desktop source in a fresh source directory."""
import argparse
import hashlib
from pathlib import Path
import subprocess
import tempfile
import zipfile

BASE = "6b8cff3e9278e1ecef111f7945ca4fe11cd253f3"
TIP = "6cfdd3ed5e8d4f9bdc3d8f66b63d8a2ac68d1265"
ARCHIVE = "95c15a13df6e5164218f3c7109a16ed1b49f0c413ca5795613a0cfca506ac5e7"
ORIGINAL = "b748a312b36cd0e082691afbc06eac23534134d6"
MERGED = "bda02953df274b052d3811ce13e112d2a2b36cf9"


def prepare(args):
    out = args.output.absolute()
    if out.exists() or out.is_symlink():
        raise SystemExit("Choose a new output path.")
    if hashlib.sha256(args.delta.read_bytes()).hexdigest() != ARCHIVE:
        raise SystemExit("Expected the original 5.3.0 Source Delta ZIP.")
    with zipfile.ZipFile(args.delta) as z:
        patch = z.read("native/530-native-upstream.patch")
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        root = Path(tmp) / 'src'
        root.mkdir()
        def git(*cmd, data=None):
            return subprocess.check_output(['git', '-C', str(root), *cmd], input=data).decode().strip()

        def verify(tree):
            actual = git('rev-parse', git('write-tree') + ':desktop-native')
            if actual != tree:
                raise SystemExit('Unexpected desktop-native tree ' + actual)

        git('init', '-q')
        git('remote', 'add', 'origin', 'https://github.com/yetone/alma.git')
        source = str(args.local.resolve()) if args.local else 'origin'
        git('fetch', '-q', '--depth=1', '--no-tags', source, BASE, TIP)
        git('checkout', '-q', '--detach', TIP)
        git('restore', '--source', BASE, '--staged', '--worktree', '--', 'desktop-native')
        git('apply', '--index', '--whitespace=nowarn', '--directory=desktop-native', '-', data=patch)
        verify(ORIGINAL)
        git('apply', '--index', '--whitespace=nowarn', '-', data=(Path(__file__).resolve().parents[1]/'platforms/3207/native.patch').read_bytes())
        verify(MERGED)
        git('apply', '--index', '--whitespace=nowarn', '-', data=(Path(__file__).resolve().parents[1]/'atelier610/native.patch').read_bytes())
        verify('3b91f00f5c2cec4dbcbf70a4fd27114a16c50dbe')
        git('apply','--index','--whitespace=nowarn','--directory=desktop-native','-',data=Path(__file__).with_name('native.patch').read_bytes())
        verify('e247d9dc9add1157eca798f14d2a4bb42c2b9e65')
        git('diff', '--cached', '--quiet', TIP, '--', '.', ':(exclude)desktop-native')
        git('reset', '-q', '--mixed', 'HEAD')
        if out.exists() or out.is_symlink():
            raise SystemExit("Output path was created during preparation.")
        root.rename(out)
        print('Verified desktop-native', 'e247d9dc9add1157eca798f14d2a4bb42c2b9e65', 'in', out)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('delta', type=Path, help='Alma-HUD-5.3.0-Source-Delta.zip')
    parser.add_argument('output', type=Path)
    parser.add_argument('--local', type=Path, help='Optional trusted upstream Git checkout containing both commits')
    prepare(parser.parse_args())
