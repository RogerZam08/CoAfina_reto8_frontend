import json,urllib.request,os,sys
from PIL import Image,ImageDraw,ImageFilter,ImageChops
rows={r['id']:r for r in json.load(open('/tmp/t070/cat.json'))}
ids=sys.argv[1:]
for i in ids:
    r=rows[i];u=r['image_full']
    if 'cloudinary' in u: u=u.replace('/upload/','/upload/h_960,q_90/')
    fn=f"/tmp/t070/dl/{i}-hi.jpg"
    if not os.path.exists(fn):
        open(fn,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'amatohtli-asset-prep/1.0'}),timeout=30).read())
    im=Image.open(fn).convert('RGB')
    if im.height>960: im=im.resize((round(im.width*960/im.height),960),Image.LANCZOS)
    w,h=im.size
    ff=im.copy(); MAG=(255,0,255)
    seeds=[(x,0) for x in range(0,w,max(1,w//20))]+[(x,h-1) for x in range(0,w,max(1,w//20))]+[(0,y) for y in range(0,h,max(1,h//20))]+[(w-1,y) for y in range(0,h,max(1,h//20))]
    for s in seeds:
        if ff.getpixel(s)!=MAG: ImageDraw.floodfill(ff,s,MAG,thresh=int(os.environ.get('TH','38')))
    # mask: not magenta
    r_,g_,b_=ff.split()
    m=Image.eval(ImageChops.difference(ff,Image.new('RGB',ff.size,MAG)).convert('L'),lambda v:255 if v>8 else 0)
    m=m.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    out=im.copy(); out.putalpha(m)
    bb=m.point(lambda v:255 if v>128 else 0).getbbox(); out=out.crop(bb)
    out.save(f'/tmp/t070/cut/{i}.png')
    print(i,out.size)
