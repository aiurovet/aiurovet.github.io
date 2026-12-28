"""Moves the index (moov) of an MP4 to the end, where phones put it."""
import struct
def atoms(b,o,e):
    while o<e:
        s,t=struct.unpack('>I4s',b[o:o+8]); h=8
        if s==1: s=struct.unpack('>Q',b[o+8:o+16])[0]; h=16
        yield o,h,s,t; o+=s
def fix(m,o,e,d):
    for a,h,s,t in atoms(m,o,e):
        if t in(b'moov',b'trak',b'mdia',b'minf',b'stbl'): fix(m,a+h,a+s,d)
        elif t in(b'stco',b'co64'):
            f='>I' if t==b'stco' else '>Q'; w=struct.calcsize(f); n=struct.unpack('>I',m[a+12:a+16])[0]
            for i in range(n):
                p=a+16+i*w; struct.pack_into(f,m,p,struct.unpack_from(f,m,p)[0]-d)
def move(src,dst):
    with open(src,'rb') as f, open(dst,'wb') as g:
        f.seek(0,2); n=f.tell(); o=0; moov=None
        while o<n:
            f.seek(o); h=f.read(16); s,t=struct.unpack('>I4s',h[:8]); s=struct.unpack('>Q',h[8:])[0] if s==1 else s
            f.seek(o)
            if t==b'moov': moov=bytearray(f.read(s))
            else:
                left=s
                while left: b=f.read(min(left,1<<22)); g.write(b); left-=len(b)
            o+=s
        fix(moov,0,len(moov),len(moov)); g.write(moov)
