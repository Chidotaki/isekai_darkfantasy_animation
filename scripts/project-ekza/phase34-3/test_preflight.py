"""Synthetic tests only. No Blender or external input."""
import io
import runpy
import stat
import unittest
import zipfile
from pathlib import Path
gate=runpy.run_path(str(Path(__file__).with_name('archive_gate.py')))['preflight']

def archive(entries):
    buf=io.BytesIO()
    with zipfile.ZipFile(buf,'w') as z:
        for name,payload in entries:
            m=zipfile.ZipInfo(name)
            if name=='link.txt': m.external_attr=(stat.S_IFLNK|0o777)<<16
            z.writestr(m,payload,compress_type=zipfile.ZIP_DEFLATED)
    return buf.getvalue()

class Preflight(unittest.TestCase):
    def test_names(self):
        for name in ('../a.txt','C:/demo.txt','a.txt:run','con.txt','a.exe.txt',
                     'link.txt','mirror\u202e.txt','//share/a.txt','a. /b.txt'):
            with self.subTest(name=name):
                self.assertTrue(gate(archive([(name,b'x')]))['findings'])
        self.assertTrue(gate(archive([('a.txt',b'1'),('A.txt',b'2')]))['findings'])
    def test_payloads(self):
        for name,payload in [('a.blend',b'MZ'),('inner.txt',b'PK\x03\x04'),
                             ('bomb.txt',b'0'*1000000),('fake.pdf',b'%PDF-/OpenAction')]:
            self.assertTrue(gate(archive([(name,payload)]))['findings'])
    def test_never_grants_execution(self):
        r=gate(archive([('guide.txt',b'plain')]))
        self.assertEqual(r['findings'],[])
        self.assertEqual(r['classification'],'INSUFFICIENT_EVIDENCE')
if __name__=='__main__': unittest.main()
