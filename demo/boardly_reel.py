"""Render Boardly in an empty working directory.
Requires Python 3.12 and FFmpeg on PATH.
pip install pillow playwright numpy
python -m playwright install chromium
python boardly_reel.py
Captures the live public app with a fresh profile. Its data and labels may change.
"""
from urllib.request import urlretrieve
from pathlib import Path
if not Path("jakarta.ttf").exists():
 urlretrieve("https://raw.githubusercontent.com/google/fonts/main/ofl/plusjakartasans/PlusJakartaSans%5Bwght%5D.ttf","jakarta.ttf")
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from math import pi,sin,cos,exp
from pathlib import Path
import subprocess as sp,io,sys
base="https://syncronygit.github.io/boardly/"
scenes=[]
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page(viewport=dict(width=750,height=720),device_scale_factor=2,color_scheme="light",reduced_motion="reduce")
 p.set_default_timeout(30000)
 def goto(path):
  p.goto(base+path)
  p.wait_for_timeout(950)
 def role(name,kind="button"):
  return p.get_by_role(kind,name=name,exact=True).first
 def shot(t,target=None):
  p.wait_for_timeout(520)
  point=None
  if target is not None:
   target.scroll_into_view_if_needed()
   p.wait_for_timeout(350)
   box=target.bounding_box()
   point=(round(46+(box['x']+box['width']*.6)*1.2),round(634+(box['y']+box['height']*.5)*1.2))
  f=Image.open(io.BytesIO(p.screenshot())).convert('RGB').resize((900,864),Image.Resampling.LANCZOS)
  scenes.append((t,f,point))
  print(t,point,flush=True)
 goto('')
 role('Quick quiz').wait_for()
 shot(0,role('Subject','combobox'))
 role('Subject','combobox').select_option('Mathematics')
 chapter=p.locator('.chapterRow').filter(has_text='Probability').first
 shot(2.6,chapter)
 chapter.click()
 shot(5.1)
 goto('#/chapter/M14')
 shot(6.4,role('Source','combobox'))
 role('Source','combobox').select_option('Boardly originals')
 shot(8.4,role('Question type','combobox'))
 role('Question type','combobox').select_option('MCQ')
 shot(10.5,role('Start 1 question'))
 role('Start 1 question').click()
 shot(12.5,role('Bookmark'))
 role('Bookmark').click()
 choice=p.get_by_role('button').filter(has_text='5/18').first
 shot(15.5,choice)
 choice.click()
 shot(18.4,role('Check answer'))
 role('Check answer').click()
 p.get_by_text('Correct!',exact=True).wait_for()
 shot(20.5,role('Submit'))
 role('Submit').click()
 shot(23.5,role('Submit answers'))
 role('Submit answers').click()
 shot(25)
 goto('#/bookmarks')
 shot(27.5)
 goto('#/cases')
 case=p.locator('a[href="#/cases/S2"]').first
 shot(30.4,case)
 case.click()
 shot(32.5,role('Start 1 question'))
 role('Start 1 question').click()
 p.locator('.casePart textarea').first.wait_for()
 shot(34.4)
 goto('#/progress')
 shot(37.6)
 b.close()

scenes[0]=(0,scenes[0][1],(454,733))
prompts=[(0,'Choose a','subject'),(2.6,'Find your','chapter'),(6.4,'Filter by source','and question type'),(10.5,'Start a','practice set'),(12.5,'Bookmark it','for later'),(15.5,'Pick your','answer'),(18.4,'Check it','instantly'),(23.5,'Submit to see','your score'),(27.5,'Revisit saved','questions'),(30.4,'Explore','case studies'),(34.4,'Read the passage','and answer in parts'),(37.6,'Track your','progress')]
def ease(x):
 x=min(1,max(0,x))
 return x*x*x*(10-15*x+6*x*x)
def pop(q):
 q=min(1,max(0,q))-1
 return 1+q*q*(2.45*q+1.45)
from functools import lru_cache
@lru_cache(None)
def font(s):
 f=ImageFont.truetype('jakarta.ttf',s);f.set_variation_by_axes([790]);return f
ink='#102b28'
jade='#00785f'
bg=Image.new('RGB',(1080,1920),'white')
d=ImageDraw.Draw(bg)
for j in range(19):
 pts=[]
 for a in range(221):
  u=a/100-.2
  r=(109+21*j)*(1+.09*sin(4*u+.14*j)+.046*cos(u*8+.045*j))
  pts.append((r*cos(u)-61,1920-r*sin(u)*1.16+135))
 for path in (pts,[(1080-x,1920-y) for x,y in pts]):d.line(path,(220+j,241+j//2,232+j),2)
mask=Image.new('L',(900,864))
ImageDraw.Draw(mask).rounded_rectangle((0,0,899,863),24,255)
shadow=Image.new('L',bg.size)
shadow.paste(mask,(46,648))
shadow=shadow.filter(ImageFilter.GaussianBlur(24)).point(lambda v:v*.16)
board=bg.copy()
board.paste((5,62,45),(0,0,1080,1920),shadow)
ImageDraw.Draw(board).rounded_rectangle((44,632,947,1499),26,'#dae5e1')
arrow=Image.new('RGBA',(320,400))
d=ImageDraw.Draw(arrow)
pts=[(42,36),(42,298),(110,237),(166,359),(224,332),(167,210),(263,210),(42,36)]
d.line(pts,'white',32,joint='curve')
d.polygon(pts,'black')
targets=[(scenes[i+1][0]-.1,*v[2]) for i,v in enumerate(scenes[:-1]) if v[2]]
def render(t):
 if t>=41.8:
  im=bg.copy()
  d=ImageDraw.Draw(im)
  u=pop((t-41.8)/.54)
  y=round(888+60*(1-u))
  for k in [-1,1]:
   x=258
   d.polygon([(x+k*5,y-38),(x+k*68,y-58),(x+k*68,y+42),(x+k*5,y+62)],jade if k==1 else '#39c992')
  d.text((351,y),'Boardly',ink,font(126),anchor='lm')
  d.text((540,1060+38*(1-pop((t-42)/.52))),'CBSE Class 10 Exam Practice',jade,font(51),anchor='mm')
  return Image.blend(bg,im,ease((t-41.8)/.22))
 im=board.copy()
 i=max(i for i,r in enumerate(scenes) if r[0]<=t)
 a,f,_=scenes[i]
 if i and t<a+.19:f=Image.blend(scenes[i-1][1],f,ease((t-a)/.19))
 im.paste(f,(46,634),mask)
 d=ImageDraw.Draw(im)
 k=max(i for i,r in enumerate(prompts) if r[0]<=t)
 a,s1,s2=prompts[k]
 x,anchor=[(510,'m'),(78,'l'),(933,'r')][k%3]
 z=t-a+(.3 if k==0 else 0)
 px=x+{'m':0,'l':30,'r':-30}[anchor]
 y=308+27*(1-pop(z/.5))
 d.ellipse((px-21,y-20,px+21,y+22),jade)
 d.polygon([(px-18,y+12),(px+18,y+12),(px,y+41)],jade)
 d.ellipse((px-8,y-7,px+8,y+9),'white')
 for j,s in enumerate([s1,s2]):
  v=pop((z-.07*j)/.49)
  size=round(84*(.8+.2*v))
  while font(size).getlength(s)>836:size-=1
  ft=font(size)
  d.text((x,437+104*j+30*(1-v)),s,jade if j else ink,ft,anchor=anchor+'s')
  if j:
   w=ft.getlength(s)
   left=x-w*{'m':.5,'l':0,'r':1}[anchor]
   d.line((left,567,left+w*ease((z-.24)/.42),567),'#63dcae',8)
 x,y=532,1060
 for time,u,v in targets:
  if t<time:
   m=ease((t-time+1.08)/.92)
   x,y=x+(u-x)*m,y+(v-y)*m-46*sin(pi*m)
   break
  x,y=u,v
 q=min([t-a for a,_,_ in targets],key=abs)
 if 0<=q<.41:
  r=10+48*ease(q/.41)
  overlay=Image.new('RGBA',(140,140))
  ImageDraw.Draw(overlay).ellipse((70-r,70-r,70+r,70+r),outline=(10,196,142,round(244*(1-q/.41))),width=4)
  im.paste(overlay,(round(x)-70,round(y)-70),overlay)
 scale=.176*(1-.23*cos(25*q)*exp(-7*q) if q>=0 else 1-.23*ease(1+q/.1))
 y-=10*sin(pi*min(1,max(0,q/.25)))
 cur=arrow.resize((round(320*scale),round(400*scale)),Image.Resampling.LANCZOS)
 opacity=1-ease((t-25.1)/.42)+ease((t-30.4)/.55)-ease((t-34.5)/.5)
 if opacity>0:im.paste(cur,(round(x-42*scale),round(y-36*scale)),cur.getchannel('A').point(lambda a:int(a*opacity)))
 return Image.blend(im,bg,ease((t-41.53)/.27))

import numpy as np,wave
sr=48000
audio=np.zeros(sr*45)
def note(start,hz,duration,gain):
 t=np.arange(round(sr*duration))/sr
 y=gain*np.sin(2*np.pi*hz*t)*(1-np.exp(-340*t))*np.exp(-6*t/duration)
 i=round(start*sr)
 audio[i:i+len(y)]+=y[:len(audio)-i]
for k in range(18):
 for j,n in enumerate([[38,54,57,61,64],[37,52,57,59,64],[35,50,54,57,61],[33,52,56,59,61]][k%4 if k<17 else 0]):
  note(k*2.5+j*.017,440*2**((n-69)/12),2.24,.102 if not j else .047)
rng=np.random.default_rng(42)
for j in range(17):
 t=j*2.5
 for off in [0,1.5625]:
  x=np.arange(14400)/sr
  start=round((t+off)*sr)
  audio[start:start+len(x)]+=.125*np.sin(2*np.pi*(52*x+1.5*(1-np.exp(-53*x))))*np.exp(-16*x)
 for off in [.625,1.875]:
  start=round((t+off)*sr)
  x=np.arange(9500)/sr
  audio[start:start+len(x)]+=.032*rng.standard_normal(len(x))*np.exp(-36*x)
 for off in [.3125,.9375,1.5625,2.1875]:
  start=round((t+off)*sr)
  x=np.arange(4800)/sr
  audio[start:start+len(x)]+=.012*np.diff(rng.standard_normal(len(x)+1))*np.exp(-63*x)
for a,_,_ in targets:
 note(a,980,.075,.21)
 note(a+.045,1610,.053,.088)
for j,n in enumerate([66,69,73,76,81]):note(42.5+j*.078,440*2**((n-69)/12),1.3,.056)
with wave.open('mix.wav','wb') as w:
 w.setparams((1,2,sr,0,'NONE','NONE'))
 w.writeframes((np.tanh(audio*1.4)*32767).astype('<i2').tobytes())
render(44).save('Boardly-Cover.jpg',quality=97,subsampling=0)
proc=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','60','-i','-','-i','mix.wav','-c:v','libx264','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','Boardly-Reel.mp4'],stdin=sp.PIPE)
for j in range(2700):
 proc.stdin.write(render(j/60).tobytes())
 if j%300==0:print(j/60,flush=True)
proc.stdin.close()
assert proc.wait()==0
