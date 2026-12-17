"""Fail closed on anything except the pinned official Windows x64 release.
Run without --extract first, review the inventory and Defender results separately.
"""
from pathlib import Path,PureWindowsPath
import io, hashlib, json, re, stat, struct, sys, unicodedata, zipfile
NAME='blender-4.5.18-windows-x64'
SHA='a30713554b8fe83e92114d7792a75cbc5204333b6edd886852c82195572a6c34'
def require(ok,why):
    if not ok: raise ValueError(why)

def check(z,nested=False):
    entries=z.infolist()
    require(len(entries)<10000 and sum(f.file_size for f in entries)<(32 if nested else 1024)*1024**2,'size')
    seen=set()
    table=[]
    end=0
    for member in entries:
        key=member.orig_filename
        path=PureWindowsPath(key)
        require(key==member.filename and '\\' not in key and not path.drive and not path.root,key)
        require(nested or key.startswith(NAME+'/'),key)
        parts=key.rstrip('/').split('/')
        for part in parts:
            require(part and part not in ('.','..') and part==part.rstrip('. ') and not re.search(r'[:<>?*|"]',part),key)
            require(not re.match(r'(?i)^(?:aux|prn|nul|con|lpt\d|com\d)(\.|$)',part),key)
        require(all(unicodedata.category(c) not in ('Cc','Cf') for c in key),key)
        canon=unicodedata.normalize('NFKC',key.rstrip('/')).casefold()
        require(canon not in seen and key.isascii(),key)
        seen.add(canon)
        require(not member.flag_bits&1 and member.compress_type in (0,8),key)
        require(stat.S_IFMT(member.external_attr>>16) in (0,stat.S_IFREG,stat.S_IFDIR) and not member.external_attr&1024,key)
        require(member.file_size<=128*1024**2 and (member.file_size<=max(member.compress_size,1)*200 or
                (key.endswith('/AgX_False_Color.spi1d') and member.file_size==131142)),key)
        if not nested:
            require(end==member.header_offset,key)
            z.fp.seek(end)
            header=z.fp.read(30)
            require(header[:4]==b'PK\x03\x04',key)
            n,k=struct.unpack_from('<HH',header,26)
            require(z.fp.read(n)==key.encode('ascii'),key)
            end+=30+n+k+member.compress_size
        buf=z.read(member)
        require(len(buf)==member.file_size,key)
        ext=path.suffix.lower()
        pe=buf.startswith(b'MZ')
        require(pe==(ext in ('.exe','.dll','.pyd')),key)
        if pe:
            i=int.from_bytes(buf[60:64],'little')
            require(buf[i:i+4]==b'PE\x00\x00',key)
        record=dict(name=key,size=member.file_size,compressed=member.compress_size,sha256=hashlib.sha256(buf).hexdigest())
        if buf.startswith(b'PK\x03\x04'):
            require((not nested and ext in ('.whl','.npz')) or key in (
                'pkg_resources/tests/data/my-test-package-zip/my-test-package.zip',
                'pkg_resources/tests/data/my-test-package_zipped-egg/my_test_package-1.0-py3.7.egg'),key)
            with zipfile.ZipFile(io.BytesIO(buf)) as inner: record['members']=check(inner,True)
        table.append(record)
    require(nested or z.start_dir==end,'Unexpected gap before central directory')
    return table

if __name__=='__main__':
    with Path(sys.argv[1]).open('rb') as raw:
        require(hashlib.file_digest(raw,'sha256').hexdigest()==SHA,'Official digest mismatch')
        raw.seek(0)
        with zipfile.ZipFile(raw) as z:
            table=check(z)
            print('Verified',len(table),'entries,',sum(i['size'] for i in table),'bytes,',
                  sum(len(i.get('members',[])) for i in table),'nested members',flush=True)
            if len(sys.argv)==2:
                with Path('out/phase34-3/private/portable-inventory.json').open('x') as f:json.dump(table,f)
            elif sys.argv[2]=='--extract':
                base=Path(sys.argv[3]).absolute()
                require(not any((parent/'.git').exists() for parent in (base,*base.parents)),'Outside Git only')
                require(base.resolve()==base and not (base/NAME).exists(),'Require new path without redirection')
                (base/NAME).mkdir(parents=True,exist_ok=False)
                for record in table:
                    dest=base/record['name']
                    require(dest.resolve().is_relative_to(base/NAME),'Path violation')
                    if record['name'].endswith('/'):
                        dest.mkdir(parents=True,exist_ok=True)
                        continue
                    dest.parent.mkdir(parents=True,exist_ok=True)
                    data=z.read(record['name'])
                    require(hashlib.sha256(data).hexdigest()==record['sha256'],'Changed member')
                    with dest.open('xb') as f:f.write(data)
                print(base/NAME)
