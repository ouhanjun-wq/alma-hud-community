"""Project only metering fields, without transcripts, titles or account settings."""
import sqlite3, sys, os
from pathlib import Path
os.umask(0o077)
root=Path.home()
src=root/'Library/Application Support/alma/chat_threads.db'
dest=root/'.meter/Library/Application Support/Alma/chat_threads.db'
if src.resolve()!=src or dest.resolve()!=dest or not src.is_file():
    sys.exit('Unexpected meter profile')
dest.parent.mkdir(parents=True,exist_ok=True)
with sqlite3.connect(dest,uri=True,timeout=3) as c:
    c.execute('ATTACH DATABASE ? AS src',(src.as_uri()+'?mode=ro',))
    c.executescript("""
    CREATE TABLE IF NOT EXISTS main.chat_threads(id TEXT PRIMARY KEY,title TEXT,model TEXT,updated_at TEXT);
    CREATE TABLE IF NOT EXISTS main.usage_records(id TEXT PRIMARY KEY,thread_id TEXT,message_id TEXT,model TEXT,input_tokens INTEGER,output_tokens INTEGER,cached_input_tokens INTEGER,cache_write_input_tokens INTEGER,reasoning_tokens INTEGER,timestamp TEXT);
    CREATE TABLE IF NOT EXISTS main.thread_trash(thread_id TEXT);
    CREATE TABLE IF NOT EXISTS checkpoint(last_id INTEGER);
    BEGIN;
    INSERT OR IGNORE INTO main.usage_records
    SELECT u.id,u.thread_id,u.message_id,u.model,u.input_tokens,u.output_tokens,u.cached_input_tokens,u.cache_write_input_tokens,u.reasoning_tokens,u.timestamp
    FROM src.usage_records u JOIN src.chat_threads t ON u.thread_id=t.id
    WHERE u.rowid>coalesce((SELECT last_id FROM checkpoint),0)
      AND coalesce(t.is_incognito,0)=0
      AND CASE WHEN json_valid(t.metadata) THEN coalesce(json_extract(t.metadata,'$.isolated'),0)=0 ELSE t.metadata IS NULL END
      AND NOT EXISTS (SELECT 1 FROM src.thread_trash x WHERE x.thread_id=t.id)
    ORDER BY u.rowid;
    """)
    n=c.execute('SELECT changes()').fetchone()[0]
    if n:
        c.execute("""INSERT OR REPLACE INTO main.chat_threads
            SELECT thread_id,'Alma',model,max(timestamp) FROM main.usage_records
            WHERE rowid>(SELECT max(rowid) FROM main.usage_records)-? GROUP BY thread_id""",(n,))
    last=c.execute('SELECT max(rowid) FROM src.usage_records').fetchone()[0] or 0
    if c.execute('SELECT last_id FROM checkpoint').fetchone()!=(last,):
        c.execute('DELETE FROM checkpoint')
        c.execute('INSERT INTO checkpoint VALUES(?)',(last,))
    print(n)
