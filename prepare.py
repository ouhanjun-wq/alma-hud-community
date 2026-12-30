#!/usr/bin/env python3
"""Build a fresh pinned source tree. Never modify the upstream checkout."""
from pathlib import Path
import argparse,hashlib,json,os,shutil,subprocess,tempfile
ROOT=Path(__file__).resolve().parent
BASE='35083d67fe34d9ebcef2f5e641c583896340c670'
URL='https://github.com/yetone/alma.git'
def git(path,*args):
    return subprocess.check_output(['git','-c','core.hooksPath=/dev/null','-C',str(path),*args],
        env=dict(os.environ,GIT_CEILING_DIRECTORIES=str(Path(path).resolve().parent),GIT_TERMINAL_PROMPT='0',GIT_OPTIONAL_LOCKS='0'))
def check(ok,why):
    if not ok:raise SystemExit(why)
def verify():
    for line in (ROOT/'SHA256SUMS').read_text().splitlines():
        digest,name=line.split('  ',1)
        f=ROOT/name
        check(f.resolve()==f and f.is_relative_to(ROOT) and '..' not in f.parts and f.is_file() and hashlib.sha256(f.read_bytes()).hexdigest()==digest,'Unexpected source: '+name)
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('dest',type=Path)
    ap.add_argument('--base',type=Path,help='Existing clean upstream git checkout of v0.4.3045')
    args=ap.parse_args()
    verify()
    dest=args.dest.expanduser().absolute()
    check(not dest.is_symlink() and not dest.exists(),'Choose a new destination.')
    dest=dest.resolve()
    check(not dest.is_relative_to(ROOT),'Choose a destination outside the project.')
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        t=Path(tmp);stage=t/'work';stage.mkdir();tree=stage/'alma'
        if args.base:base=args.base.resolve()
        else:
            base=t/'base'
            git(t,'clone','--depth','1','--branch','v0.4.3045','--single-branch',URL,str(base))
        check(git(base,'rev-parse','HEAD').decode().strip()==BASE,'Upstream revision mismatch')
        check(not git(base,'status','--porcelain','--untracked-files=all'),'Use a clean upstream checkout')
        tree.mkdir()
        git(base,'checkout-index','-a','--prefix='+str(tree)+'/')
        patch=str(ROOT/'patches/f521.patch')
        git(tree,'apply','--check',patch)
        git(tree,'apply','--whitespace=nowarn',patch)
        for name,digest in json.loads((ROOT/'source-hashes.json').read_text()).items():
            f=tree/name
            check(f.resolve()==f and f.is_relative_to(tree) and hashlib.sha256(f.read_bytes()).hexdigest()==digest,'Mismatch after patch: '+name)
        subprocess.run([os.sys.executable,"-IB",str(ROOT/"tools/themes.py"),str(tree/"electron/database-sqlite.ts")],check=True)
        hud=stage/'hud-suite'
        for line in (ROOT/'SHA256SUMS').read_text().splitlines():
            name=line.split('  ',1)[1]
            if not name.startswith('hud-suite/'):continue
            f=stage/name;f.parent.mkdir(exist_ok=True,parents=True);shutil.copyfile(ROOT/name,f)
        subprocess.run([os.sys.executable,'-IB',str(ROOT/'tools/avatars.py'),str(hud)],check=True)
        check(not dest.exists() and not dest.is_symlink(),'Destination changed')
        stage.rename(dest)
    print('Prepared',dest)
if __name__=='__main__':main()
