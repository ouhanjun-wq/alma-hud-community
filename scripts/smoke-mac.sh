#!/bin/bash
# Run the native self-test and exercise Alma and HUD on loopback without opening a window.
set -euo pipefail
umask 077
exec /usr/bin/python3 -IB - "$@" <<'PY'
import argparse
import json
import os
from pathlib import Path
import plistlib
import signal
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

parser = argparse.ArgumentParser(description="Test an installed community build against an empty, temporary home.")
parser.add_argument("dest", type=Path)
parser.add_argument("--hold", type=Path, metavar="NEW_DIRECTORY",
                    help="Keep the same test service available for a local browser until Ctrl-C or a STOP file.")
args = parser.parse_args()
root = args.dest.resolve(strict=True)
native = root / "Alma.app/Contents/MacOS/Alma"
base = plistlib.loads((root / "Alma.app/Contents/Info.plist").read_bytes())["LSEnvironment"]
if not Path(base["ALMA_APP_PATH"]).samefile(root / "alma"):
    sys.exit("The installation has moved. Rebuild at its final path.")
if args.hold:
    state = args.hold.absolute()
    state.mkdir(mode=0o700)  # Refuse existing directories, including existing test homes.
    state = state.resolve()
else:
    state = None

def read_json(port, endpoint):
    # Do not inherit proxy settings for local health checks.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(f"http://127.0.0.1:{port}{endpoint}", timeout=2) as response:
        return response.status, json.load(response)

def signal_exit(signum, frame):
    raise KeyboardInterrupt

def run_test(work):
    home = work / "home"
    (home / ".config/alma").mkdir(parents=True)
    (home / ".config/alma/plugins").symlink_to(root / "plugins")
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    env = {**base, "ALMA_HUD_TEST":"1", "HOME": str(home), "ALMA_DATA_DIR": str(home / "Library/Application Support/alma"),
           "ALMA_API_URL": f"http://127.0.0.1:{port}", "ALMA_PORT": str(port),
           "ALMA_SELFTEST_DATA_DIR": str(work / "native-test"), "TMPDIR": str(work),
           "LANG": "en_US.UTF-8", "PYTHONDONTWRITEBYTECODE": "1"}
    # Restrict test children, including optional update checks and installed external helpers.
    profile = '(version 1)(allow default)(deny network-outbound)(allow network-outbound (remote ip "localhost:*"))'
    profile += '(deny process-exec* (subpath "/Applications/Agent HUD.app") (literal "/usr/bin/open") (literal "/usr/bin/security"))'
    profile += f'(deny file-write* (subpath {json.dumps(str(Path.home()), ensure_ascii=False)}))'
    profile += f'(allow file-write* (subpath {json.dumps(str(work), ensure_ascii=False)}))'
    guard = ["/usr/bin/sandbox-exec", "-p", profile]
    with (work / "native.stderr").open("wb") as log:
        native_test = subprocess.run([*guard, native, "--self-test", "--allow-dev"], cwd=home, env=env,
                                     stdout=subprocess.PIPE, stderr=log, timeout=105)
    if native_test.returncode != 0:
        raise RuntimeError("Native self-test failed to start its isolated backend.")
    report = json.loads(native_test.stdout)
    if report.get("ok") is not True or report["health"]["status"] != 200 or report["server"]["source"] != "ALMA_SERVER_CMD":
        raise RuntimeError("Native host did not confirm the configured backend.")
    print("Native host started its backend: HTTP 200", flush=True)
    with (work / "service.log").open("wb") as log:
        proc = subprocess.Popen([*guard, root / "bin/alma-f521-server"], cwd=home, env=env, stdout=log,
                                stderr=subprocess.STDOUT, start_new_session=True)
        try:
            runtime = home / ".config/alma/plugin-runtime/hud-suite.json"
            deadline = time.monotonic() + 75
            while proc.poll() is None and time.monotonic() < deadline:
                try:
                    record = json.loads(runtime.read_bytes())
                    if record["pid"] != proc.pid:
                        raise RuntimeError("The HUD runtime belongs to another process.")
                    code, plugin = read_json(port, "/api/plugins/hud-suite")
                    if code != 200 or plugin["id"] != "hud-suite" or plugin["status"] != "enabled":
                        raise RuntimeError("HUD is not enabled.")
                    if not Path(plugin["sourcePath"]).samefile(root / "plugins/hud-suite"):
                        raise RuntimeError("Unexpected HUD plugin source.")
                    if read_json(port, "/api/health")[0] == 200 and read_json(record["port"], "/api/health")[1].get("ok") is True:
                        break
                except (FileNotFoundError, urllib.error.URLError, TimeoutError, ConnectionError):
                    pass
                time.sleep(0.4)
            else:
                raise RuntimeError("Alma and HUD did not become healthy.")
            print("Alma: HTTP 200. Installed hud-suite: enabled. HUD: HTTP 200.", flush=True)
            if state:
                connection = {"almaURL": env["ALMA_API_URL"], "hudURL": f"http://127.0.0.1:{record['port']}/?"
                              + urllib.parse.urlencode({"token": record["token"]})}
                with (state / "connection.json").open("x") as out:
                    json.dump(connection, out)
                print(f"Browser connection file: {state / 'connection.json'}", flush=True)
                print(f"To stop, create {state / 'STOP'} or press Ctrl-C.", flush=True)
                while not (state / "STOP").exists():
                    if proc.poll() is not None:
                        raise RuntimeError("Isolated backend exited.")
                    time.sleep(0.5)
        finally:
            if state: (state / "connection.json").unlink(missing_ok=True)
            try:
                os.killpg(proc.pid, signal.SIGTERM)
            except ProcessLookupError:
                pass
            try:
                proc.wait(timeout=8)
            except subprocess.TimeoutExpired:
                os.killpg(proc.pid, signal.SIGKILL)
                proc.wait()

signal.signal(signal.SIGTERM, signal_exit)
try:
    with tempfile.TemporaryDirectory(prefix="alma-smoke-") as tmp:
        run_test(Path(tmp).resolve())
except KeyboardInterrupt:
    pass
except (OSError, RuntimeError, ValueError, KeyError, subprocess.TimeoutExpired) as error:
    sys.exit(str(error))
finally:
    if state:
        (state / "STOP").unlink(missing_ok=True)
        try: state.rmdir()
        except OSError: pass  # Retain any other files the tester placed here.
PY
