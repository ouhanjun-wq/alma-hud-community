"""Read isolated accounts only. This test does not start any model or GUI."""
import json, os, sys, subprocess, tempfile, unittest, uuid
from pathlib import Path
BRIDGE=Path(__file__).resolve().parents[1]/'hud-suite/bridge'
class Bootstrap(unittest.TestCase):
    def test_blank(self):
        with tempfile.TemporaryDirectory() as tmp:
            env=dict(os.environ, HOME=tmp)
            for key in ['HUD_RESOURCES_DIR','ALMA_DATA_DIR','ALMA_PLUGINS_DIR']:
                env.pop(key,None)
            def call(script,*args,body=None):
                output=subprocess.check_output([sys.executable,'-IB',str(BRIDGE/script),*args],
                    cwd=tmp,env=env,input=json.dumps(body).encode() if body else None)
                res=json.loads(output)
                self.assertNotIn('error',res)
                return res
            self.assertEqual(call('hudchat_full.py','list')['rows'],[])
            self.assertEqual(call('hudchat_full.py','task:list')['tasks'],[])
            self.assertTrue(call('reader_data.py','task:list')['tasks'][0]['local'])
            k=call('public_rooms.py',body=dict(action='create',title='Synthetic test'))['id']
            call('public_rooms.py',body=dict(action='append',id=k,body='hello',nonce=str(uuid.uuid4())))
            self.assertEqual(call('reader_data.py',k)['messages'][0]['body'],'hello')
            self.assertEqual(call('reader_data.py','task:list')['tasks'][0]['id'],k)
if __name__=='__main__':unittest.main()
