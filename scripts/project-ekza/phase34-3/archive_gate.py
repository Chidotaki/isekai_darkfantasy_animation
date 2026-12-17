"""Offline ZIP preflight, CPython -I -S. No file extraction or code execution.
The caller must run the local AV scan separately on the same immutable bytes.
A clean preflight never authorizes opening a blend file.
"""
from pathlib import Path, PureWindowsPath
import hashlib
import io
import json
import re
import stat
import sys
import unicodedata
import zipfile

MB=1024*1024
def suffix(path):
    # Blender stores numbered file backups and an editor backup of its catalog.
    ext=PureWindowsPath(path).suffix.lower()
    return {'.blend1':'.blend','.txt~':'.txt'}.get(ext,ext)

def preflight(data):
    # Compute before parsing any archive-level metadata.
    result={'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'inventory':[],
            'findings':[], 'classification':'INSUFFICIENT_EVIDENCE'}
    findings=result['findings']
    seen=set()
    total=0
    if len(data)>256*MB:
        findings.append('Input exceeds inspection budget')
        return result
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            if len(archive.filelist)>4096:
                findings.append('Too many entries for this preflight')
                return result
            for i,m in enumerate(archive.infolist()):
                raw=m.orig_filename
                mode=m.external_attr>>16
                name=unicodedata.normalize('NFKC',raw).replace('\\','/')
                parts=name.rstrip('/').split('/')
                win=PureWindowsPath(name)
                total+=m.file_size
                info=dict(name=raw,bytes=m.file_size,compressed=m.compress_size,
                          flags=m.flag_bits,mode=oct(mode),method=m.compress_type)
                result['inventory'].append(info)
                def flag(reason): findings.append([i,reason])
                if win.drive or win.root or name.startswith('/') or ':' in name:
                    flag('absolute, UNC, drive or alternate stream path')
                if any(unicodedata.category(c) in ('Cc','Cf') for c in name):
                    flag('control character or visual reordering')
                for part in parts:
                    if not part or part in ('.','..') or part.rstrip(' .')!=part or re.search(r'[<>|?*"]',part):
                        flag('unsafe or ambiguous component')
                    if re.fullmatch(r'(?i)(con|prn|aux|nul|com[0-9]|lpt[0-9]|conin\$|conout\$)',part.split('.')[0].rstrip()):
                        flag('Windows device name')
                folded=name.rstrip('/').casefold()
                if folded in seen: flag('duplicate destination')
                seen.add(folded)
                if stat.S_IFMT(mode) not in (0,stat.S_IFREG,stat.S_IFDIR) or m.external_attr&0x400:
                    flag('link, reparse point or special file')
                if m.flag_bits&1: flag('encrypted')
                if m.compress_type not in (zipfile.ZIP_STORED,zipfile.ZIP_DEFLATED):
                    flag('unapproved codec')
                if m.file_size>128*MB or m.file_size>200*max(1,m.compress_size):
                    flag('size or expansion limit')
                if m.is_dir():
                    if m.file_size: flag('directory with payload')
                    continue
                if re.search(r'(?i)\.(exe|scr|com|lnk|cmd|bat|vbs|js|ps1|hta|msi|dll|pyd|py|jar|zip|rar|7z|tar|gz)(?:\.|$)',parts[-1]):
                    flag('executable or nested extension')
                if suffix(name) not in ('.blend','.txt','.md','.pdf','.png','.jpg','.jpeg'):
                    flag('unexpected extension')
            if total>256*MB or not seen: findings.append('total expansion or empty archive')
            if findings:
                result['classification']='SUSPICIOUS_CONTENT_REQUIRES_REVIEW'
                return result
            # Stream bounded content to memory only, verify CRC and inspect magic.
            for i,m in enumerate(archive.infolist()):
                if m.is_dir(): continue
                with archive.open(m) as stream:
                    buf=stream.read(m.file_size+1)
                    if len(buf)!=m.file_size or stream.read(1): raise ValueError('Size mismatch')
                result['inventory'][i]['sha256']=hashlib.sha256(buf).hexdigest()
                ext=suffix(m.filename)
                expected={'.png':b'\x89PNG\r\n\x1a\n','.jpg':b'\xff\xd8\xff','.jpeg':b'\xff\xd8\xff','.pdf':b'%PDF-',
                          '.blend':b'BLENDER'}
                if ext in expected and not buf.startswith(expected[ext]):
                    findings.append([i,'signature mismatch or compressed blend not supported'])
                if ext in ('.md','.txt') and (b'\x00' in buf or buf.startswith(b'#!')):
                    findings.append([i,'binary or script-like text'])
                if any(sig in buf for sig in (b'PK\x03\x04',b'7z\xbc\xaf\x27\x1c',b'Rar!\x1a\x07',b'\x7fELF')) or buf.startswith((b'MZ',b'\x1f\x8b',b'BZh',b'\xfd7zXZ')):
                    findings.append([i,'executable or archive signature'])
                if ext=='.pdf' and re.search(rb'/(?:JS|JavaScript|OpenAction|Launch|EmbeddedFile)\b',buf):
                    findings.append([i,'PDF active content marker'])
    except (ValueError,RuntimeError,NotImplementedError,zipfile.BadZipFile,EOFError,OSError) as exc:
        findings.append(type(exc).__name__)
    if findings: result['classification']='SUSPICIOUS_CONTENT_REQUIRES_REVIEW'
    return result

if __name__=='__main__':
    source=Path(sys.argv[1])
    if source.is_symlink() or not source.is_file() or source.stat().st_size>256*MB:
        raise ValueError('Refused link, missing file or oversize input')
    print(json.dumps(preflight(source.read_bytes()),ensure_ascii=True,indent=2))
