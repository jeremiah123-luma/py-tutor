#!/usr/bin/env python3
"""Pip, Jeremiah's snake, in plain purple: one drawing rig, one pose per feeling. Each pose is its own SVG with its own
small movement inside, so the app only shows a picture. Both eyes always blink together, the same way.
    python3 scripts/art/pip.py [folder]     writes <pose>.svg (moves) and <pose>-still.svg, default public/pip"""
import math, os, sys
B='#8B5CF6'; S='#6D3FD9'; SP='#7A4BE8'; H='#B79CFB'; BE='#E9E0FF'; BS='#C6B4F5'; K='#1E1038'; T='#F472B6'; TD='#DB4C97'; W='#fff'; GO='#FBBF24'; SK='#93C5FD'
def st(d,w,f='none',c=K,x=''): return f'<path d="{d}" fill="{f}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {x}/>'
def fl(d,f,x=''): return f'<path d="{d}" fill="{f}" {x}/>'
def ell(x,y,rx,ry,f,r=0,x2=''): return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{f}" {x2}'+(f' transform="rotate({r} {x} {y})"' if r else '')+'/>'
def g(c,s,x=''): return f'<g class="{c}" {x}>{s}</g>'

# ---------- a bendy length of body ----------
def spline(P,n=12):
    Q=[tuple(2*a-b for a,b in zip(P[0],P[1]))]+P+[tuple(2*a-b for a,b in zip(P[-1],P[-2]))]; out=[]
    for i in range(1,len(Q)-2):
        p0,p1,p2,p3=Q[i-1:i+3]
        for k in range(n):
            t=k/n; out.append(tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3) for a,b,c,d in zip(p0,p1,p2,p3)))
    return out+[P[-1]]
def tube(P,belly=(-.62,.62),gap=62,shade=True,tip=False,line=12,first=.5,flip=False):
    """P: (x, y, half width) along the body. belly: which part of its width is the pale belly, -1 left to 1 right."""
    C=spline(P); N=[]
    if tip and P[-1][2]<20: C=[(x,y,max(1.5,w)) for x,y,w in C[:-1]]+[(*C[-1][:2],1.5)]
    for i in range(len(C)):
        a,b=C[max(0,i-1)],C[min(len(C)-1,i+1)]; dx,dy=b[0]-a[0],b[1]-a[1]; m=math.hypot(dx,dy) or 1; N.append((dy/m,-dx/m) if flip else (-dy/m,dx/m))
    at=lambda i,f:(C[i][0]+N[i][0]*C[i][2]*f, C[i][1]+N[i][1]*C[i][2]*f)
    line_=lambda f,r=False:[at(i,f) for i in (range(len(C)-1,-1,-1) if r else range(len(C)))]
    L=lambda pts:'L'.join(f'{x:.1f},{y:.1f}' for x,y in pts)
    strip=lambda a,b:'M'+L(line_(a)+line_(b,True))+'Z'
    o=fl(strip(-1,1),B)
    if shade: o+=fl(strip(.5,1),S)
    lo,hi=belly; o+=fl(strip(lo,hi),BE)
    if shade: o+=fl(strip(max(lo,hi-.34),hi),BS)
    if not shade or lo<=-.6: o+=fl(strip(-.93,-.8),H) if lo>-.79 else ''
    d=0; nxt=gap*first
    for i in range(1,len(C)):
        d+=math.dist(C[i][:2],C[i-1][:2])
        if d>=nxt and C[i][2]>13:
            a,b=at(i,lo),at(i,hi); q=(C[i][0]+(C[i][0]-C[max(0,i-2)][0])*-.35*(1 if C[i][2]>40 else 0),C[i][1]+(C[i][1]-C[max(0,i-2)][1])*-.35*(1 if C[i][2]>40 else 0))
            m=((a[0]+b[0])/2,(a[1]+b[1])/2); q=(m[0]+(q[0]-C[i][0]),m[1]+(q[1]-C[i][1]))
            o+=st(f'M{a[0]:.1f},{a[1]:.1f} Q{q[0]:.1f},{q[1]:.1f} {b[0]:.1f},{b[1]:.1f}',3.5); nxt+=gap*max(.45,min(1,C[i][2]/60))
    for f in (lo,hi):
        if abs(f)<.98: o+=st('M'+L(line_(f)),4)
    edge='M'+L(line_(-1))+('L' if tip else 'M')+L(line_(1,True))
    return o+st(edge,line)

# ---------- the coil he sits in ----------
UP='M452,560 C300,556 222,606 222,662 C222,736 330,778 452,778 C582,778 680,734 680,664 C680,606 604,564 452,560 Z'
UB='M222,672 C250,720 340,745 452,745 C570,745 655,716 681,672 V790 H222 Z'
LO='M450,640 C270,650 182,716 182,785 C182,860 300,903 450,903 C602,903 716,856 716,780 C716,712 630,650 450,640 Z'
LB='M182,796 C214,841 320,867 450,867 C590,867 686,837 717,786 V910 H182 Z'
def ticks(pts): return ''.join(st(f'M{a},{b} L{c},{d}',3.5) for a,b,c,d in pts)
def lower():
    o=f'<clipPath id="lo"><path d="{LO}"/></clipPath>'+fl(LO,B)+'<g clip-path="url(#lo)">'
    o+=fl('M716,650 V800 C680,845 600,868 500,876 C590,850 640,800 620,740 Z',S)+fl('M205,690 C270,775 400,800 500,796 C600,790 670,760 700,720 V640 H205 Z',S,'opacity=".75"')
    o+=st('M282,756 C276,792 306,806 330,804 C352,802 366,790 368,776',4,SP)+st('M498,784 C504,806 528,816 552,814 C580,812 600,796 598,766',4,SP)+st('M668,712 C660,740 676,774 716,774',4,S)
    o+=ell(228,786,16,12,H,35)+ell(256,803,8,6.5,H,20)+fl(LB,BE)+fl('M540,863 C630,851 690,824 717,787 V910 H480 Z',BS)+st('M182,796 C214,841 320,867 450,867 C590,867 686,837 717,786',4)
    return o+ticks(((206,824,202,842),(264,848,260,878),(333,861,332,894),(409,867,408,902),(484,868,486,902),(558,860,563,896),(626,844,634,880),(686,816,698,846)))+'</g>'+st(LO,13)
def upper(hole=True):
    o=f'<clipPath id="up"><path d="{UP}"/></clipPath>'+fl(UP,B)+'<g clip-path="url(#up)">'+fl('M690,570 C700,740 600,770 500,752 C590,730 616,680 586,628 C574,600 560,580 548,560 Z',S)
    if hole: o+=fl('M316,612 C336,590 350,576 372,566 L540,566 C566,580 580,600 590,616 C560,642 510,650 450,650 C400,650 345,640 316,612 Z',S)
    o+=st('M262,590 C290,600 296,632 270,640 C254,644 240,640 230,634',4,SP)+st('M337,634 C334,664 356,682 380,682 C404,682 420,668 419,650',4,SP)+st('M511,650 C514,668 530,674 552,673 C576,672 590,654 584,628',4,SP)+st('M632,600 C610,616 610,664 642,672 C658,676 672,672 682,666',4,S)
    o+=ell(292,674,18,13,H,35)+ell(325,690,8,7,H)+fl(UB,BE)+fl('M560,736 C630,722 666,700 681,672 V790 H500 Z',BS)+st('M222,672 C250,720 340,745 452,745 C570,745 655,716 681,672',4)
    return o+ticks(((262,708,260,730),(331,735,329,764),(413,745,412,780),(495,745,497,780),(572,735,577,768),(639,712,646,744)))+'</g>'+st(UP,13)
LIP=st('M316,612 C345,640 400,650 450,650 C510,650 560,642 590,616',7)
def neck(P): return '<clipPath id="nk"><path d="M-300,-500 H1200 V604 H594 C560,642 510,650 450,650 C400,650 345,640 312,604 H-300 Z"/></clipPath><g clip-path="url(#nk)">'+tube(P)+'</g>'+LIP
def tail(P,**k): return tube(P,belly=(.12,1),gap=34,tip=True,shade=False,**k)
TAIL=[(668,812,40),(738,786,38),(768,722,29),(748,664,14),(733,650,3)]

# ---------- the face ----------
HEAD='M410,109 C426,120 476,120 492,109 C505,99 518,96 531,97 C560,98 571,122 577,150 C584,190 598,214 614,236 C626,252 631,263 630,277 C627,312 588,350 526,386 C502,402 477,411 451,411 C425,411 400,402 376,386 C314,350 275,312 272,277 C271,263 276,252 288,236 C304,214 318,190 325,150 C331,122 342,98 371,97 C384,96 397,99 410,109 Z'
def eye(x,kind,look,s):
    cy=212; dx,dy=look; i='l' if s==1 else 'r'
    if kind=='happy': return st(f'M{x-32},228 Q{x},166 {x+32},228',15)
    if kind=='shut': return st(f'M{x-32},212 Q{x},244 {x+32},212',14)
    o=f'<clipPath id="e{i}">{ell(x,cy,31,47,W)}</clipPath>'+ell(x,cy,36,54,K)+f'<g clip-path="url(#e{i})">'+ell(x,cy,31,47,W)
    if kind=='star':
        pts=' '.join(f'{x+(27 if k%2==0 else 12.5)*math.sin(k*math.pi/5):.1f},{cy+2-(27 if k%2==0 else 12.5)*math.cos(k*math.pi/5):.1f}' for k in range(10))
        o+=ell(x,cy,31,47,'#3B1F86')+f'<polygon points="{pts}" fill="{GO}" stroke="{GO}" stroke-width="5" stroke-linejoin="round"/>'
    else:
        big=1.06 if kind=='wide' else 1
        o+=ell(x+5*s+dx,cy+9+dy,28*big,45*big,K)+ell(x+8*s+dx,202+dy,10*big,14*big,W,14*s)+f'<circle cx="{x+3*s+dx}" cy="{241+dy}" r="{6 if kind=="wide" else 5}" fill="{W}"/>'
    if kind=='soft': o+=f'<rect x="{x-44}" y="140" width="88" height="42" fill="{B}"/>'+st(f'M{x-40},184 Q{x},172 {x+40},184',9)
    if kind=='droop': o+=fl(f'M{x-44*s},150 H{x+44*s} V178 L{x-44*s},208 Z',B)+st(f'M{x+40*s},180 L{x-40*s},207',9)
    if kind=='tear': o+=ell(x,258,40,15,SK)
    return o+'</g>'
def brow(x,s,up): return st(f'M{x-26*s},{140-up} Q{x+2*s},{126-up} {x+28*s},{138-up}',8)
MO='M402,352 C420,350 440,348 451,338 C462,348 482,350 500,352 C492,378 474,391 451,391 C428,391 410,378 402,352 Z'
SM='M330,298 C346,334 384,352 418,350 C434,349 443,344 451,338 C459,344 468,349 484,350 C518,352 556,334 572,298'
CORN=st('M318,302 Q328,290 342,291',6)+st('M584,302 Q574,290 560,291',6)
TONGUE=st('M443,362 C446,392 440,420 429,454 Q444,446 452,432 Q460,446 475,454 C464,420 458,392 461,362 Z',5,T)
def mouth(k):
    if k=='smile': return f'<clipPath id="m"><path d="{MO}"/></clipPath>'+st(MO,8,K)+f'<g clip-path="url(#m)">{ell(451,386,38,24,TD)}</g>'+st(SM,8)+CORN+g('tongue',TONGUE)
    if k=='grin': return st(SM,8)+CORN
    if k=='big':
        d='M346,304 C388,332 514,332 556,304 C550,352 508,380 451,380 C394,380 352,352 346,304 Z'
        return f'<clipPath id="m"><path d="{d}"/></clipPath>'+fl(d,K)+f'<g clip-path="url(#m)">{ell(451,380,62,32,T)}</g>'+st(d,9)+CORN
    if k=='side': return st('M396,346 Q458,356 516,326',9)+st('M508,316 Q520,320 522,332',6)
    if k=='sad': return st('M404,358 Q451,326 498,358',9)
    if k=='o': return ell(451,350,20,24,K)+ell(451,362,12,10,T)
    if k=='sleep': return st('M414,342 Q451,362 488,342',9)
    return ''
def head(eyes,look=(0,0),m='smile',brows=None,over=''):
    o=f'<clipPath id="hd"><path d="{HEAD}"/></clipPath>'+fl(HEAD,B)+'<g clip-path="url(#hd)">'+fl('M578,130 C574,200 612,250 600,290 C585,335 520,365 470,412 H660 V130 Z',S)
    o+=st('M288,268 C290,250 306,226 318,206 C332,180 336,140 346,122 C352,112 364,108 378,110',7,'none',H)+st('M428,124 Q451,128 474,124',6,'none',H)+st('M498,112 C510,106 526,106 536,110',6,'none',H)+'</g>'+st(HEAD,13)
    o+=st('M410,109 Q424,120 428,140',6)+st('M492,109 Q478,120 474,140',6)+st('M398,268 Q451,242 506,268',5)+ell(417,298,7,13,K,-28)+ell(485,298,7,13,K,28)
    blinks=eyes in('open','wide','soft','droop','tear')
    o+=g('eyes' if blinks else 'eyes-set',eye(370,eyes,look,1)+eye(532,eyes,look,-1))
    if blinks: o+=g('lids',st('M338,218 Q370,240 402,218',13)+st('M500,218 Q532,240 564,218',13))
    if brows is not None: o+=brow(370,-1,brows)+brow(532,1,brows)
    return o+mouth(m)+over
def put(h,x,y,r=0,s=1): return f'<g transform="translate({x},{y}) rotate({r}) scale({s}) translate(-451,-392)">{g("head",h)}</g>'

# ---------- things he holds, and little marks round him ----------
def heart(x,y,s,c=T,r=0,line=0): return f'<path transform="translate({x},{y}) rotate({r}) scale({s})" d="M0,30 C-46,0 -30,-34 -8,-26 C-3,-24 0,-18 0,-14 C0,-18 3,-24 8,-26 C30,-34 46,0 0,30 Z" fill="{c}"'+(f' stroke="{K}" stroke-width="{line/s}" stroke-linejoin="round"' if line else '')+'/>'
def dia(x,y,s,c): return f'<rect x="{x-s}" y="{y-s}" width="{2*s}" height="{2*s}" rx="{s*.3}" transform="rotate(45 {x} {y})" fill="{c}"/>'
def note(x,y,s,c): return f'<g transform="translate({x},{y}) scale({s})" fill="{c}"><ellipse cx="0" cy="30" rx="12" ry="9" transform="rotate(-18 0 30)"/><ellipse cx="38" cy="22" rx="12" ry="9" transform="rotate(-18 38 22)"/><path d="M6,-22 L50,-32 V22 H43 V-14 L13,-7 V30 H6 Z"/></g>'
def flame(x,y,s): return f'<g transform="translate({x},{y}) scale({s})">'+g('flame','<path d="M0,-108 C46,-62 54,-28 36,0 C24,22 -22,22 -34,-2 C-46,-28 -30,-48 -20,-64 C-14,-54 -10,-48 -8,-46 C2,-66 4,-86 0,-108 Z" fill="#FBBF24" stroke="'+K+'" stroke-width="9" stroke-linejoin="round"/><path d="M0,-46 C20,-22 20,-6 10,6 C2,14 -8,14 -14,4 C-20,-10 -10,-24 0,-46 Z" fill="#F97316"/>')+'</g>'
def trophy(x,y,s,r=0):
    a=st('M-46,-86 C-92,-92 -88,-30 -34,-34',12,'none',K)+st('M46,-86 C92,-92 88,-30 34,-34',12,'none',K)+st('M-46,-86 C-92,-92 -88,-30 -34,-34',4,'none',GO)+st('M46,-86 C92,-92 88,-30 34,-34',4,'none',GO)
    a+=st('M-52,-104 H52 C52,-40 34,-14 0,-12 C-34,-14 -52,-40 -52,-104 Z',9,GO)+fl('M20,-99 H47 C46,-44 32,-20 6,-17 C22,-40 24,-70 20,-99 Z','#F59E0B')+st('M-10,-12 H10 V14 H-10 Z',8,GO)+st('M-36,14 H36 V34 H-36 Z',9,'#F59E0B')
    return f'<g transform="translate({x},{y}) rotate({r}) scale({s})">{a}</g>'
def laptop():
    return st('M262,700 H640 L664,898 H238 Z',13,'#2A2140')+fl('M276,713 H626 L629,738 H272 Z','#3A2E5C')+st('M394,772 L440,806 L394,840',17,'none',W)+st('M460,846 H518',17,'none',W)+st('M206,900 H696',22,'none',K)+st('M214,898 H688',10,'none','#6B5CA5')
PHONES=st('M306,190 C300,20 602,20 596,190',30,'none',K)+st('M306,190 C300,20 602,20 596,190',14,'none',SK)+st('M282,172 C262,176 256,262 284,270 C304,274 318,262 318,222 C318,182 304,168 282,172 Z',10,T)+st('M620,172 C640,176 646,262 618,270 C598,274 584,262 584,222 C584,182 598,168 620,172 Z',10,T)
ZZ=g('zz',f'<g fill="none" stroke="{H}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M640,392 h42 l-42,48 h42"/><path d="M714,300 h32 l-32,36 h32"/></g>')
GND=lambda x=452,w=300,y=908: f'<ellipse class="ground" cx="{x}" cy="{y}" rx="{w}" ry="17" fill="#000" opacity=".16"/>'

# ---------- the poses ----------
def sit(h,neckP,tailP=TAIL,front='',tail_front=''):
    return GND()+g('tail',tail(tailP) if tailP else '')+lower()+upper()+neck(neckP)+h+front+tail_front
def poses():
    N=[(452,690,92),(452,600,88),(452,500,68),(452,384,63)]
    P={}
    P['hello']=sit(put(head('open'),446,392,-5),[(452,690,92),(453,600,88),(455,500,68),(449,384,63)],[(660,816,42),(748,792,44),(806,712,40),(794,616,32),(806,536,20),(826,496,3)],front=g('wave',st('M744,486 Q766,452 800,440',10,'none',H)+st('M868,560 Q884,522 872,482',10,'none',H)))
    # off the ground, stretched right out
    body=tube([(440,372,60),(430,462,62),(478,548,62),(532,630,60),(524,722,56),(446,796,46),(346,832,32),(262,826,17),(222,800,3)],belly=(-.62,.62),gap=60,tip=True,flip=True)
    P['cheer']=GND(440,170,934)+g('jump',body+put(head('happy',m='big'),440,384,7)+dia(170,250,20,GO)+dia(120,350,12,SK)+dia(724,300,16,T)+dia(772,410,11,GO)+dia(226,560,11,T)+dia(716,600,13,SK))
    P['think']=sit(put(head('open',(11,-13),'side',brows=6),478,404,11),[(452,690,92),(440,600,88),(428,510,70),(466,396,62)],[(650,824,44),(752,800,46),(806,706,42),(776,590,34),(690,508,26),(612,462,18),(566,430,3)],front=g('dots',f'<g fill="{H}"><circle cx="690" cy="222" r="12"/><circle cx="730" cy="170" r="18"/><circle cx="788" cy="100" r="28"/></g>'))
    P['think']=P['think']
    # peeking over his own coil
    P['oops']=GND()+g('tail',tail(TAIL))+lower()+g('peek',put(head('wide',(0,-4),None,brows=10),452,664,0,.96))+upper(False)+st('M676,430 C694,456 700,474 688,486 C678,496 660,492 656,478 C654,464 664,448 676,430 Z',7,SK)
    # a big heart, hugged by the tail
    P['love']=sit(put(head('happy',m='grin'),430,400,-9),[(452,690,92),(462,600,88),(468,500,68),(436,388,62)],[(640,838,42),(738,800,42),(758,716,38),(700,650,32)],front=g('beat',heart(470,640,3.4,T,-6,12)+st('M404,596 C410,574 428,568 444,574',11,'none','#FBCFE8')),tail_front='<clipPath id="tf"><path d="M722,-100 H1200 V1000 H722 V764 H300 V500 H722 Z"/></clipPath><g clip-path="url(#tf)">'+tail([(640,838,42),(738,800,42),(758,716,38),(690,664,33),(608,680,26),(540,712,16),(492,724,3)])+'</g>'+heart(176,330,1.1,T,-16)+heart(720,300,.85,'#F9A8D4',14))
    P['music']=sit(g('sway',put(head('shut',m='smile',over=PHONES),500,398,13)),[(452,690,92),(434,600,84),(420,512,66),(450,436,61),(494,384,60)],[(664,814,42),(750,800,42),(796,732,36),(752,664,28),(778,596,18),(806,566,3)])+g('notes',note(716,196,1.6,SK)+note(196,300,1.3,T)+note(150,470,.95,GO))
    # proud, a torch in his tail: bright eyes, never a glare
    P['proud']=sit(put(head('open',(0,-3),'big',brows=8),440,362,-4),[(452,690,92),(456,594,88),(452,480,72),(442,356,64)],[(660,816,42),(752,796,44),(800,714,40),(778,620,32),(770,548,22),(772,512,13)],front=flame(772,500,1.35))
    # folded right over
    P['sad']=GND()+g('tail',tail([(668,820,40),(752,830,36),(812,862,26),(858,890,13),(874,894,3)]))+lower()+upper()+'<clipPath id="nk"><path d="M-300,-500 H1200 V604 H594 C560,642 510,650 450,650 C400,650 345,640 312,604 H-300 Z"/></clipPath><g clip-path="url(#nk)">'+tube([(452,690,92),(474,600,86),(484,500,72),(420,424,64),(330,450,58),(296,520,54)])+'</g>'+LIP+put(head('tear',(2,3),'sad',brows=0),300,634,-13,.92)
    P['sleep']=GND()+g('tail',tail([(668,820,40),(752,830,36),(812,862,26),(858,890,13),(874,894,3)]))+g('breathe',lower()+upper(False)+put(head('shut',m='sleep'),430,690,-7,.96))+ZZ
    P['code']=GND()+g('tail',tail([(660,816,42),(748,792,44),(800,706,38),(790,628,26),(800,580,12)]))+lower()+upper()+neck([(452,690,92),(448,600,88),(446,520,72),(450,420,64)])+put(head('soft',(0,10),'grin'),450,470,3)+laptop()
    P['win']=sit(put(head('star',m='big'),424,392,-8),[(452,690,92),(460,600,88),(460,500,68),(430,384,62)],[(660,816,42),(752,794,44),(796,712,40),(776,610,32),(770,540,22),(772,506,13)],front=g('lift',trophy(772,470,1.25,6)))+dia(190,200,17,GO)+dia(140,306,11,T)+dia(640,90,13,SK)
    P['look']=sit(put(head('open',(-12,2),'grin'),462,392,-3),N)
    return P
CSS='''<style>
.head,.eyes,.lids,.tail,.jump,.flame,.beat,.sway,.notes,.zz,.dots,.breathe,.wave,.lift,.peek,.ground{transform-box:view-box}
.lids{opacity:0}
@media (prefers-reduced-motion:no-preference){
.eyes{animation:b 5.2s infinite}.lids{animation:l 5.2s infinite}
.head{transform-origin:451px 392px;animation:n 3.6s ease-in-out infinite}
.tail{transform-origin:690px 820px;animation:t 3.6s ease-in-out infinite}
.jump{animation:j 1.1s cubic-bezier(.3,0,.4,1) infinite alternate}
.flame{transform-origin:0 10px;animation:f .5s ease-in-out infinite alternate}
.beat{transform-origin:470px 640px;animation:h 1.1s ease-in-out infinite}
.sway{transform-origin:452px 640px;animation:s 1.2s ease-in-out infinite alternate}
.notes,.zz,.dots{animation:u 2.4s ease-in-out infinite alternate}
.breathe{transform-origin:452px 905px;animation:r 3.4s ease-in-out infinite}
.wave{animation:w 1.2s ease-in-out infinite}
.lift{transform-origin:772px 510px;animation:s 1.2s ease-in-out infinite alternate}
.peek{animation:p 4.4s ease-in-out infinite}
.breathe .head,.sway .head,.peek .head{animation:none}
}
@keyframes b{0%,94%,99%,100%{opacity:1}95%,98%{opacity:0}}
@keyframes l{0%,94%,99%,100%{opacity:0}95%,98%{opacity:1}}
@keyframes n{50%{transform:rotate(1.8deg) translateY(4px)}}
@keyframes t{50%{transform:rotate(4deg)}}
@keyframes j{from{transform:translateY(26px)}to{transform:translateY(-34px)}}
@keyframes f{to{transform:scale(1.07,.93) skewX(3deg)}}
@keyframes h{20%{transform:scale(1.07)}40%{transform:scale(1)}}
@keyframes s{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
@keyframes u{to{transform:translateY(-16px)}}
@keyframes r{50%{transform:scale(1.015,.975)}}
@keyframes w{0%,100%{opacity:.25}50%{opacity:1}}
@keyframes p{0%,55%,100%{transform:none}65%,85%{transform:translateY(26px)}}
</style>'''
BOX='60 20 860 930'
def svg(body,still=False,box=BOX): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}">{"<style>.lids{opacity:0}</style>" if still else CSS}{body}</svg>'
def face(): return head('open')
def icon(bg='#D9CCFF'): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><style>.lids{{opacity:0}}</style><rect width="512" height="512" fill="{bg}"/><g transform="translate(256,268) scale(1.1) translate(-451,-262)">{tube([(451,760,80),(451,600,72),(451,384,63)])}{face()}</g></svg>'
if __name__=='__main__':
    out=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/pip')
    os.makedirs(out,exist_ok=True)
    for k,v in poses().items():
        open(f'{out}/{k}.svg','w').write(svg(v)); open(f'{out}/{k}-still.svg','w').write(svg(v,True))
    open(f'{out}/face.svg','w').write(svg(face(),True,'252 70 398 398'))
    open(f'{out}/icon.svg','w').write(icon())
