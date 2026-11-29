import sys,glob,os,random
from PIL import Image,ImageFilter,ImageOps,ImageChops
INK=(20,20,19);PAPER=(247,246,242)
for f in sorted([p for p in glob.glob('/tmp/t070/cut/*.png') if '/ink-' not in p]):
    i=os.path.basename(f)[:-4]
    im=Image.open(f); H=480
    im=im.resize((round(im.width*H/im.height),H),Image.LANCZOS)
    a=im.getchannel('A'); g=ImageOps.grayscale(im.convert('RGB'))
    g=ImageOps.autocontrast(g,cutoff=2)
    for v in range(3):
        random.seed(v*7+len(i))
        # interior: dark crevices and edges -> ink
        gb=g.filter(ImageFilter.GaussianBlur(2.0+0.3*v))
        loc=gb.filter(ImageFilter.GaussianBlur(14))
        # local darkness = loc - gb  (positive where darker than surroundings)
        d=ImageChops.subtract(loc,gb,scale=1,offset=0)
        th=38+v*2
        inner=d.point(lambda x:255 if x>th else 0).filter(ImageFilter.MedianFilter(7))
        # outline: dilate alpha minus eroded alpha, width ~4-5px with wobble
        am=a.point(lambda x:255 if x>128 else 0)
        dil=am.filter(ImageFilter.MaxFilter(5 if v!=1 else 7)).filter(ImageFilter.GaussianBlur(1.1)).point(lambda x:255 if x>110+v*15 else 0)
        ero=am.filter(ImageFilter.MinFilter(3))
        outline=ImageChops.subtract(dil,ero)
        inkm=ImageChops.lighter(outline,ImageChops.multiply(inner,ero))
        inkm=inkm.filter(ImageFilter.GaussianBlur(0.6)).point(lambda x:255 if x>100 else 0).filter(ImageFilter.GaussianBlur(0.5))
        W,Hh=im.size
        out=Image.new('RGBA',(W+8,Hh+8),(0,0,0,0))
        paper=Image.new('RGBA',(W,Hh),PAPER+(255,)); paper.putalpha(ero)
        out.alpha_composite(paper,(4,4))
        inkl=Image.new('RGBA',(W,Hh),INK+(255,)); full=Image.new('L',(W+8,Hh+8),0); full.paste(inkm,(4,4))
        inkimg=Image.new('RGBA',(W+8,Hh+8),INK+(255,)); inkimg.putalpha(full)
        out.alpha_composite(inkimg)
        out.save(f'/tmp/t070/cut/ink-{i}-{v}.png')
