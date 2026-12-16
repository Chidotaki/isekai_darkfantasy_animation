"""Read-only audit of little-endian, uncompressed, 64-bit pre-5 Blender files.
Use python -I -S. Never imports bpy, evaluates expressions or resolves asset paths.
"""
import ast
import collections
import hashlib
import json
import math
from pathlib import Path
import re
import struct
import sys

def sha(data):
    return hashlib.sha256(data).hexdigest()

def cstring(data):
    return data.split(b'\0',1)[0].decode('utf-8','replace')

class Blocks:
    def __init__(self, data):
        if data[:9] != b'BLENDER-v' or not data[9:12].isdigit() or int(data[9:12])>=500:
            raise ValueError('Unsupported container. Keep isolated for further static inspection.')
        self.version=data[9:12].decode()
        self.blocks=[]
        self.lookup={}
        off=12
        while off+24<=len(data):
            code,size,addr,idx,count=struct.unpack_from('<4sIQII',data,off)
            off+=24
            if off+size>len(data) or len(self.blocks)>300000:
                raise ValueError('Invalid block size or count')
            raw=data[off:off+size]
            off+=size
            if code==b'ENDB':
                if off!=len(data): raise ValueError('Trailing bytes')
                break
            if code==b'DNA1': self.schema(raw)
            else:
                self.blocks.append((code,addr,idx,count,raw))
                if addr: self.lookup[addr]=raw
        else: raise ValueError('No ENDB')

    def schema(self,data):
        off=0
        def take(n):
            nonlocal off
            if off+n>len(data): raise ValueError('Truncated DNA')
            off+=n
            return data[off-n:off]
        def align():
            take((-off)%4)
        def word(): return struct.unpack('<H',take(2))[0]
        def count():
            n=struct.unpack('<I',take(4))[0]
            if n>100000: raise ValueError('Excessive schema')
            return n
        def expect(tag):
            if take(len(tag))!=tag: raise ValueError('Invalid DNA tag')
        def table(tag):
            expect(tag)
            result=[]
            for _ in range(count()):
                result.append(take(data.index(0,off)-off+1)[:-1].decode('ascii'))
            align()
            return result
        expect(b'SDNA')
        names=table(b'NAME')
        types=table(b'TYPE')
        expect(b'TLEN')
        lengths=[word() for _ in types]
        align()
        expect(b'STRC')
        self.types=[]
        for _ in range(count()):
            typ=word()
            fields={}
            offset=0
            for _ in range(word()):
                t,n=word(),word()
                name=names[n]
                size=(8 if '*' in name else lengths[t])*math.prod(map(int,re.findall(r'\[(\d+)\]',name)))
                fields[name.split('[')[0].lstrip('*')]=slice(offset,offset+size)
                offset+=size
            if offset!=lengths[typ]: raise ValueError('Unrecognized layout '+types[typ])
            self.types.append((types[typ],lengths[typ],fields))

    def items(self,typ):
        for code,addr,idx,count,raw in self.blocks:
            name,size,fields=self.types[idx]
            if not idx or typ!=name: continue
            if not size or count*size!=len(raw): raise ValueError('Incorrect '+typ+' stride')
            for n in range(count):
                item=raw[n*size:(n+1)*size]
                yield {k:item[v] for k,v in fields.items()}

def number(b):
    return int.from_bytes(b,'little')

def audit(data):
    db=Blocks(data)
    inventory=collections.Counter(db.types[i][0] for _,_,i,_,_ in db.blocks if i)
    scripts=[]
    name_field=next(f['name'] for t,s,f in db.types if t=='ID')
    for row in db.items('Text'):
        line=number(row['lines'][:8])
        seen=set()
        source=[]
        fields=next(f for t,s,f in db.types if t=='TextLine')
        while line:
            if line in seen or len(seen)>100000: raise ValueError('Invalid TextLine list')
            seen.add(line)
            record=db.lookup[line]
            pointer=number(record[fields['line']])
            source.append(cstring(db.lookup[pointer]) if pointer else '')
            line=number(record[fields['next']])
        scripts.append(dict(name=cstring(row['id'][name_field])[2:],flags=number(row['flags']),
                            registered=bool(number(row['flags'])&16),contents='\n'.join(source)))
    drivers=collections.Counter()
    calls=set()
    for row in db.items('ChannelDriver'):
        expr=cstring(row['expression'])
        drivers[(number(row['type']),expr)]+=1
        if expr:
            try:
                tree=ast.parse(expr,mode='eval')
                for n in ast.walk(tree):
                    if isinstance(n,(ast.Call,ast.Attribute,ast.Subscript,ast.Lambda)):
                        calls.add(ast.unparse(n))
            except (ValueError,SyntaxError,RecursionError): calls.add('Unparsed driver')
    strings=set()
    for _,_,_,_,block in db.blocks:
        strings.update(s.decode('ascii') for s in re.findall(rb'[\x20-\x7e]{5,}',block))
    paths=sorted(s for s in strings if re.search(r'^(?:/|[A-Za-z]:[\\/]|\\\\|\.\.[\\/])|(?:https?|file|ftp)://|\.(?:py|png|jpg|jpeg|exr|tga|blend|dll|exe|bat|cmd|ps1|sh|zip|pyd|so|abc|vdb|ttf|otf|hdr)$',s,re.I))
    indicators=sorted(s for s in strings if re.search(r'(?:__\w+__|(?:eval|exec|compile|open|getattr|globals|locals|vars|chr|bytes|input)\s*\(|subprocess|powershell|cmd\.exe|os\.|sys\.|socket\.|requests\.|urllib|winreg|ctypes|base64|marshal|pickle|environ|getenv|webbrowser|keyring|password|cookies|credential|\.ssh|github_token|bpy\.|importlib|install_addon|schtasks|site-packages|https?://|[A-Za-z0-9+/]{180,}={0,2})',s,re.I))
    props=[]
    for row in db.items('IDProperty'):
        if number(row['type'])==0:
            pointer=number(row['data'][:8])
            props.append([cstring(row['name']),cstring(db.lookup.get(pointer,b'')) if pointer else ''])
    packed=[]
    for row in db.items('PackedFile'):
        raw=db.lookup[number(row['data'])][:number(row['size'])]
        packed.append(dict(size=len(raw),signature=raw[:12].hex(),sha256=sha(raw)))
    pe=[]
    for m in re.finditer(b'MZ',data):
        start=m.start()
        pos=start+int.from_bytes(data[start+60:start+64],'little')
        if data[pos:pos+4]==b'PE\0\0': pe.append(start)
    return dict(sha256=sha(data),version=db.version,bytes=len(data),blocks=inventory,
                embeddedTexts=scripts,drivers=[dict(type=k[0],expression=k[1],count=n) for k,n in sorted(drivers.items())],
                driverCalls=sorted(calls),libraries=inventory['Library'],images=inventory['Image'],
                paths=paths,indicators=indicators,properties=props,packed=packed,PE=pe,
                signatures={tag:data.count(sig) for tag,sig in [('ELF',b'\x7fELF'),('zip',b'PK\x03\x04'),('shebang',b'#!')]})

if __name__=='__main__':
    for arg in sys.argv[1:]:
        path=Path(arg)
        if path.is_symlink() or path.stat().st_size>128*1024**2: raise ValueError('Input refused')
        result=audit(path.read_bytes())
        target=path.with_suffix('.static.json')
        with target.open('x',encoding='utf-8') as out: json.dump(result,out,indent=2)
        print(path.name,result['sha256'],len(result['embeddedTexts']),len(result['drivers']),len(result['paths']))
