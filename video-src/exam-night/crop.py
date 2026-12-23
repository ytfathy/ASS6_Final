# cuts the pictures used in the video out of the site's own infographics and maps -> art/<name>.png  (run in the work folder: python crop.py <site root>)
import json,os,sys
from PIL import Image,ImageDraw
root=sys.argv[1];C=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'crops.json'),encoding='utf8'));os.makedirs('art',exist_ok=True)
S=Image.new('RGB',(1680,2400),'white');D=ImageDraw.Draw(S);x=y=0
for f,d in C.items():
    im=Image.open(f'{root}/assets/{f}').convert('RGB')
    for n,b in d.items():
        a,t,w,h=b or (0,0)+im.size;c=im.crop((a,t,a+w,t+h))
        if w<500:c=c.resize((w*2,h*2),Image.LANCZOS)
        c.save(f'art/{n}.png');c.thumbnail((200,150));S.paste(c,(x,y+14));D.text((x,y),n,fill='red');x+=210
        if x>1500:x=0;y+=170
Image.open(f'{root}/assets/logo-512.png').save('art/logo.png');S.crop((0,0,1680,y+170)).save('sheet.jpg')
