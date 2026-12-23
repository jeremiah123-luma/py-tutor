# Music and sound for the intro. Every time comes from the film's own cues (film.ts AT); 120 bpm, D major.
import numpy as np, json, os, subprocess, wave
from load import load, SR
HERE=os.path.dirname(os.path.abspath(__file__))+'/'  # recordings go in snd/ beside this file: see README.md
A=dict(on=.25,py=.4,ver=.9,line=1.1,enter=2.39,pip=2.98,duck=4.55,app=4.75,guess=5.0,tap=6.0,write=6.75,wrong=8.25,hint=8.45,fix=9.75,check=10.25,path=11.25,front=13.25)
TICK=json.load(open(HERE+'keys.json')); LEN=15.5; N=int(LEN*SR); rng=np.random.default_rng(7); LAND=2.75
hz=lambda m:440*2**((m-69)/12)
bus={k:np.zeros((N+SR*4,2)) for k in('pad','keys','bass','drum','lead','sfx','air')}
def put(b,t,x,g=1,pan=0):
    i=int(t*SR); x=np.asarray(x)
    if x.ndim==1: a=(pan+1)*np.pi/4; x=np.stack([x*np.cos(a),x*np.sin(a)],1)*1.2
    if i<0: x=x[-i:]; i=0
    n=min(len(x),len(bus[b])-i); bus[b][i:i+n]+=x[:n]*g
def filt(x,lo=None,hi=None,o=2):
    ax=0; n=len(x); f=np.fft.rfftfreq(n+4096,1/SR); H=np.ones_like(f)
    if hi: H=H/np.sqrt(1+(f/hi)**(2*o))
    if lo: H=H*np.sqrt((f/lo)**(2*o)/(1+(f/lo)**(2*o)))
    X=np.fft.rfft(x,n+4096,axis=0); return np.fft.irfft(X*(H[:,None] if x.ndim>1 else H),axis=0)[:n]
def env(n,a,r,curve=None):
    t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4)); q=(n/SR-t)/max(r,1e-4); return e*np.clip(q,0,1)
T=lambda d:np.arange(int(d*SR))/SR
# ---------- instruments ----------
def pad(notes,t,d,g):
    n=int((d+.9)*SR); tt=np.arange(n)/SR; out=np.zeros((n,2))
    for m in notes:
        for det,p in((-9,-.8),(-4,.5),(3,-.4),(8,.8)):
            ph=rng.random(); f=hz(m)*2**(det/1200); s=np.zeros(n)
            for h in range(1,9): s+=np.sin(2*np.pi*(f*h*tt+ph*h))/h**1.5
            out[:,0]+=s*np.sqrt((1-p)/2); out[:,1]+=s*np.sqrt((1+p)/2)
    out=filt(out,140,2100,1); put('pad',t,out*env(n,.18,.9)[:,None],g/len(notes))
def ep(m,t,d,g,pan=0,bright=1.6):  # a soft electric piano
    tt=T(d); f=hz(m); x=np.sin(2*np.pi*f*tt+bright*np.exp(-tt*7)*np.sin(2*np.pi*f*tt))+.25*np.exp(-tt*16)*np.sin(2*np.pi*f*7*tt); put('keys',t,x*np.exp(-tt*2.6)*env(len(tt),.004,.08),g,pan)
def bell(m,t,g,pan=0,d=1.6,b='lead'):
    tt=T(d); f=hz(m); x=np.sin(2*np.pi*f*tt+1.1*np.exp(-tt*9)*np.sin(2*np.pi*f*3.5*tt))*np.exp(-tt*4.2)+.3*np.sin(2*np.pi*2*f*tt)*np.exp(-tt*8); put(b,t,x*env(len(tt),.002,.1),g,pan)
def bass(m,t,d,g=.3):
    tt=T(d); f=hz(m); x=np.sin(2*np.pi*f*tt)+.35*np.sin(4*np.pi*f*tt)*np.exp(-tt*5)+.12*np.sin(6*np.pi*f*tt)*np.exp(-tt*9); put('bass',t,x*env(len(tt),.006,.05),g)
kicks=[]
def kick(t,g=.75):
    tt=T(.3); ph=2*np.pi*np.cumsum(48+110*np.exp(-tt*38))/SR; put('drum',t,np.sin(ph)*np.exp(-tt*11)*env(len(tt),.001,.05)+.12*rng.normal(size=len(tt))*np.exp(-tt*260),g); kicks.append((t,g))
def snap(t,g=.2):
    tt=T(.22); x=filt(rng.normal(size=len(tt)),1100,5200)*(np.exp(-tt*34)+.6*np.exp(-np.abs(tt-.011)*420)); put('drum',t,np.stack([x,np.roll(x,190)],1),g)
def hat(t,g=.05,o=70,pan=.25):
    tt=T(.12); put('drum',t,filt(rng.normal(size=len(tt)),7500,15000)*np.exp(-tt*o),g,pan)
# ---------- the music ----------
CH={'A7':([57,62,64,69],33),'D':([54,57,61,64,69],38),'Bm':([54,57,61,62,66],35),'G':([55,59,62,66,69],31),'As':([57,59,62,64,69],33)}
pad([38,45,52],0,LAND-.1,.055)                       # dusk: one low open chord under the wind
pad(CH['As'][0],LAND,2.0,.2)
for i,m in enumerate([62,66,69,74,78,81]): bell(m,LAND+i*.035,.085,-.5+i*.2)   # the logo blooms
bass(33,LAND,1.7,.22)
for i in range(4): ep([69,74,76,81][i],LAND+.5+i*.25+.5,.7,.05,-.3+i*.2)
tt=T(.95); put('drum',A['app']-.95,filt(rng.normal(size=len(tt)),1800,11000)*(tt/.95)**3,.075)   # one riser, into the drop
plan=[('D',4.75,2),('Bm',6.75,1.5),('G',8.25,1.5),('As',9.75,1.5),('D',11.25,1.0),('G',12.25,1.0)]
ARP=[0,2,4,1,3,2,4,3]
for name,t,d in plan:
    notes,root=CH[name]; low=name=='G' and t<9; pad(notes,t,d,.22)
    for b in np.arange(0,d-.01,.5):
        if not low: kick(t+b)
        if not low and round((t+b-4.75)*2)%2==1: snap(t+b)
        bass(root+(12 if round(b*2)%4==3 else 0),t+b,.24,.3 if not low else .2); bass(root+12,t+b+.25,.2,.16)
        if not low:
            hat(t+b+.25,.075,38); [hat(t+b+q,.03,90,-.2) for q in(.125,.375)]
    for b in((0,.75) if d<1.4 else (0,.75,1.25)):
        for i,m in enumerate(notes[1:]): ep(m+0,t+b+i*.006,.8,.075,-.4+i*.25)
    for i,b in enumerate(np.arange(0,d-.01,.125)):
        m=notes[ARP[i%8]%len(notes)]+12; bell(m,t+b,.026*(1.25 if i%4==0 else .8),.55*np.sin(i*1.3),.5)
# home: the last chord rings under the front page
pad([50,57,61,64,66,69],A['front'],1.3,.27); bass(38,A['front'],1.9,.34); kick(A['front'],.85)
for i,m in enumerate([62,66,69,73,76,78]): ep(m,A['front']+i*.022,2.0,.085,-.5+i*.2)
for i,m in enumerate([74,78,81,86]): bell(m,A['front']+.12+i*.09,.07,-.4+i*.27)
# ---------- the sounds: real recordings (all CC0) ----------
def rec(p,to=None,frm=None,trim=True,n=None):
    x=load(p).astype(float); x/=np.abs(x).max()
    if trim: x=x[max(0,np.argmax(np.abs(x)>.08)-60):]
    if to: r=hz(to)/frm; x=np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x)
    if n: x=x[:int(n*SR)]*env(min(len(x),int(n*SR)),.0005,.03)
    return x
G2={os.path.basename(p):p for p in subprocess.run(['find',HERE+'snd/gh2','-type','f'],capture_output=True,text=True).stdout.split('\n') if p}
find=lambda n:subprocess.run(['find',HERE+'snd/gh1','-name',n],capture_output=True,text=True).stdout.split('\n')[0]
raw=load(HERE+'snd/raw/keys.mp3').astype(float); e=np.convolve(np.abs(raw),np.ones(240)/240,'same'); strokes=[]; i=0
while i<len(raw)-SR//5:
    if e[i]>.10*e.max()*2.2:
        s=raw[i-300:i+int(.13*SR)].copy(); s*=env(len(s),.001,.04); strokes.append(s/np.abs(s).max()); i+=int(.2*SR)
    else: i+=60
print('key strokes cut from the recording:',len(strokes))
def key(t,g=.3,pan=0,deep=1): s=strokes[rng.integers(len(strokes))]; r=deep*rng.uniform(.95,1.05); put('sfx',t-.004,np.interp(np.arange(0,len(s)-1,r),np.arange(len(s)),s),g*rng.uniform(.8,1.1),pan)
# wind on the flat, gone as we pass through the glass
n=int(4.7*SR); w=filt(rng.normal(size=(n,2)),160,620,2); q=np.arange(n)/SR; w*=(.7+.3*np.sin(2*np.pi*.23*q+1))[:,None]*(np.clip(q/.5,0,1)*np.clip((4.5-q)/1.6,0,1))[:,None]; put('air',0,w/np.abs(w).max(),.11)
sw=rec(HERE+'snd/raw/switch.wav'); put('sfx',A['on']-.09,sw,.3)
tt=T(.5); put('sfx',A['on']-.02,(np.sin(2*np.pi*np.cumsum(60+500*np.exp(-tt*16))/SR)*.7+.2*filt(rng.normal(size=len(tt)),2000,9000))*np.exp(-tt*12),.16)   # the tube waking
for k in range(6): key(A['py']+(k+1)/6*.38,.26,-.1+k*.03)
key(A['ver']-.03,.34,.1,.85)
for i,t in enumerate(TICK): key(t,.30+.006*i,-.18+i*.025)
key(A['enter'],.6,.1,.78)
wh=rec(HERE+'snd/raw/whoosh.wav',50,133,False); whip=rec(HERE+'snd/raw/whip.wav',66,579)
def whoosh(t,g,up=True,d=.42,pan=0):  # air moving past, loudest just before t+d
    tt=T(d); x=filt(rng.normal(size=(len(tt),2)),350,2600,1)*(np.sin(np.pi*(tt/d)**1.5)**2)[:,None]; put('sfx',t,x if up else x[::-1],g,pan)
put('sfx',A['enter']+.06,whip,.3); whoosh(A['enter']+.02,.12,d=.36)
imp=rec(find('impactMetal_001.ogg') or G2['impactMetal_001.ogg']); C=lambda i,m,f:rec(find(f'confirmation_00{i}.wav'),m,f)
put('sfx',LAND,imp,.42); put('sfx',LAND,C(1,74,587.3),.26)
D=lambda m:rec(find('drop_003.wav'),m,738)
put('sfx',A['pip'],rec(find('maximize_008.wav'),66,352),.26,.45); put('sfx',A['pip']+.57,D(81),.2,.45); put('sfx',A['pip']+.68,D(86),.2,.45)
put('sfx',A['duck'],rec(find('minimize_008.wav'),62,351),.16,.45)
whoosh(A['app']-.2,.2,d=.5); put('sfx',A['app'],imp,.25)
P=lambda m:rec(find('pluck_001.wav'),m,1320)
for i,m in enumerate([74,78,81]): put('sfx',A['guess']+.34+i*.07,P(m),.13,-.5+i*.5)
clk=rec(HERE+'snd/raw/mouse-click.wav'); put('sfx',A['tap']-.03,clk,.34); put('sfx',A['tap']+.03,C(1,81,587.3),.2)
whoosh(A['write']-.2,.09)
n=32
for k in range(0,n,2): key(A['write']+.12+1.02*(k+1)/n,.36,-.35+.5*k/n)
put('sfx',A['wrong'],rec(find('error_006.wav'),45,118),.42); put('sfx',A['wrong']+.02,rec(find('error_005.wav')),.15)
put('sfx',A['hint'],rec(find('maximize_008.wav'),69,352),.24,.6); put('sfx',A['hint']+.24,D(78),.2,.4)
key(A['fix']+.1,.6,0,.9); put('sfx',A['fix']+.12,C(2,93,3518),.09)
put('sfx',A['check']-.03,clk,.85,-.3)
for i,m in enumerate([78,81,86]): put('sfx',A['check']+.23+i*.11,D(m),.24,-.5+i*.5); bell(m+12,A['check']+.23+i*.11,.05,-.5+i*.5,.9,'sfx')
put('sfx',A['check']+.5,rec(find('confirmation_004.wav'),88,1318.5),.1)
whoosh(A['path'],.17,d=.5); put('sfx',A['path']+.48,D(74),.3); put('sfx',A['path']+.48,imp,.18)
io=lambda x:np.where(x<.5,8*x**4,1-(-2*x+2)**4/2); ts=np.linspace(0,1.55,4000); climb=io(ts/1.55)*4.15
for i,m in zip(range(1,5),[76,78,81,83]):
    t=A['path']+.35+ts[np.argmax(climb>i-.2)]; put('sfx',t,D(m),.24,.3*np.sin(i)); bell(m+12,t,.03,.3*np.sin(i),.7,'sfx')
c=A['path']+1.55; put('sfx',c-.02,rec(G2['metalLatch.ogg']),.5,-.1); put('sfx',c+.12,rec(G2['handleCoins.ogg']),.45,-.1)
for i in range(9): bell([86,90,93,98,88,95,91,97,102][i],c+.16+i*.045,.028,rng.uniform(-.7,.7),.8,'sfx')
whoosh(A['front']-.1,.2,d=.55); put('sfx',A['front'],imp,.3)
# ---------- the room, the ducking, and the muffled moment ----------
def verb(x,d,wet,hi=5200):
    n=int(d*SR); t=np.arange(n)/SR; ir=filt(rng.normal(size=(n,2)),220,hi,1)*np.exp(-t*6.2/d)[:,None]; ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum(0)); m=len(x)+n
    return x+wet*np.fft.irfft(np.fft.rfft(x,m,axis=0)*np.fft.rfft(ir,m,axis=0),axis=0)[:len(x)]
tt=np.arange(N+SR*4)/SR; duck=np.ones_like(tt)
for t,g in kicks: duck*=1-.55*np.exp(-np.maximum(tt-t,0)*9)*(tt>=t)
music=verb(bus['pad'],1.8,.35)*duck[:,None]+verb(bus['keys'],1.4,.28)*(.4+.6*duck[:,None])+bus['bass']*(.35+.65*duck[:,None])+verb(bus['lead'],2.0,.5)*(.5+.5*duck[:,None])+verb(bus['drum'],.5,.08)
dark=filt(music,None,420,2)*1.15                       # it breaks: the music goes under water until the fix
m=np.clip((tt-(A['wrong']-.02))/.1,0,1)*(1-np.clip((tt-(A['fix']-.05))/.17,0,1)); music=music*(1-m)[:,None]+dark*m[:,None]
sfx=verb(bus['sfx'],.9,.16)
def master(x,lufs):
    x=filt(x,28)[:N]; fade=np.clip((LEN-np.arange(N)/SR)/1.0,0,1)**1.5; x=x*fade[:,None]; g=1
    for _ in range(6):
        y=np.tanh(x*g*1.0/.9)*.8; w=(y*32767).astype('<i2'); f=wave.open('tmp.wav','wb'); f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(w.tobytes()); f.close()
        r=subprocess.run(['ffmpeg','-hide_banner','-i','tmp.wav','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; L=float(r.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0]); tp=float(r.split('True peak:')[1].split('Peak:')[1].split('dBFS')[0]); g*=10**((lufs-L)/20)
        if abs(lufs-L)<.2: break
    return y,L,tp
MU,FX=.62,1.75; music=music*MU; sfx=sfx*FX; mix=music+sfx+bus['air']*1.3
y,L,tp=master(mix,-15); os.replace('tmp.wav','intro.wav'); print('loudness',L,'true peak',tp)
r=lambda x,a,b:20*np.log10(np.sqrt((x[int(a*SR):int(b*SR)]**2).mean())+1e-9)
for a,b in((0,1),(1,2.4),(2.75,4.7),(4.75,6.7),(6.75,8.2),(8.3,9.7),(9.8,11.2),(11.3,13.2),(13.3,15)): print(f'{a:5}-{b:5} music {r(music,a,b):6.1f}  sounds {r(sfx,a,b):6.1f}  mix {r(y,a,b):6.1f}')

print('cue            effect vs music under it (dB), and how late it peaks (ms)')
big=lambda x:np.abs(x).max(1)
cues=dict(screen_on=A['on'],first_key=A['py']+.063,first_letter=TICK[0],enter=A['enter'],logo=LAND,pip=A['pip'],app=A['app'],answer=A['tap'],type=A['write']+.18,breaks=A['wrong'],hint=A['hint'],fix=A['fix']+.1,check=A['check'],tick1=A['check']+.23,tick2=A['check']+.34,tick3=A['check']+.45,stone=A['path']+.48,chest=A['path']+1.55,coins=A['path']+1.69,home=A['front'])
for k,t in cues.items():
    i=int((t-.02)*SR); w=sfx[i:i+int(.12*SR)]; e=np.convolve(big(w),np.ones(96)/96,'same'); on=np.argmax(e>e.max()*.35)/SR*1000-20
    print(f'{k:14}{20*np.log10(np.sqrt((w**2).mean())/np.sqrt((music[i:i+int(.12*SR)]**2).mean()+1e-9)):6.1f}  {on:5.0f}')
