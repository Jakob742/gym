"""Puts the app together: src/ + anim/out/ -> app/"""
import hashlib,json,os,shutil
R=os.path.dirname(os.path.abspath(__file__))+'/'
rd=lambda p:open(R+p,encoding='utf-8').read()
h=lambda b:hashlib.sha1(b).hexdigest()[:8]
js=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
src,fonts=rd('src/app.html'),rd('app/fonts/fonts.css')
SEED={}
for x in json.loads(rd('src/seed.json')):
    c,i=x['path'].split('/'); SEED.setdefault(c,{})[i]=x['data']
# 3D: files that carry a hash in their address, and the list of movements (id, name, working muscles, helpers)
os.makedirs(R+'app/3d',exist_ok=True)
D3={}
for key,frm,to in [('js','anim/out/view3d.js','view3d.js'),('data','anim/out/figure.json','figure.json'),('model','anim/model/human-muscle-rig.meshopt.glb','figure.glb'),('thumbs','anim/out/thumbs.webp','thumbs.webp'),('body','anim/out/body.webp','body.webp')]:
    b=open(R+frm,'rb').read(); shutil.copyfile(R+frm,R+'app/3d/'+to); D3[key]=['3d/'+to+'?v='+h(b),len(b)]
BODY=json.loads(rd('anim/out/body.json')); USE={i:m['use'] for i,m in json.loads(rd('anim/out/moves.json')).items()}
def parts(i,lead): # layers of the standing figure (anim/body.mjs) that a movement lights up
    return list(dict.fromkeys(BODY['where'][m[:-2]] for m,k in USE[i] if (k>.75)==lead and m[:-2] in BODY['where']))
MOVES=[]
for i,n,lead,helps in json.loads(rd('anim/out/index.json')):
    a=parts(i,True); assert a,i
    MOVES.append([i,n,lead,[m for m in helps if m not in lead],a,[x for x in parts(i,False) if x not in a]])
out=src
for mark,val in {'/*FONTS*/':fonts,'__SEED__':js(SEED),'__MOVES__':js(MOVES),'__D3__':js(D3),'__BODY__':js({k:BODY[k] for k in('w','h','parts')})}.items():
    assert src.count(mark)==1,mark
    out=out.replace(mark,val)
open(R+'app/index.html','w',encoding='utf-8').write(out)
sw=rd('src/sw.js').replace('__PICS__',js([D3['thumbs'][0],D3['body'][0]]))
V='pplul-'+h((out+sw).encode())
open(R+'app/sw.js','w',encoding='utf-8').write(sw.replace('__V__',V))
print('built',V,len(out),D3)
