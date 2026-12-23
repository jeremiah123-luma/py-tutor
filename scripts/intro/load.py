import subprocess,numpy as np,glob,os
SR=48000
def load(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout; return np.frombuffer(r,np.float32).copy()
N=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
def info(x):
    if len(x)<200: return None
    pk=np.abs(x).max(); on=np.argmax(np.abs(x)>pk*.1); e=np.nonzero(np.abs(x)>pk*.03)[0][-1]; s=np.abs(np.fft.rfft(x*np.hanning(len(x)),1<<17)); f=np.fft.rfftfreq(1<<17,1/SR); c=(s*f).sum()/s.sum(); b=(f>80)&(f<5000); k=np.argmax(s*b); m=69+12*np.log2(f[k]/440); flat=s[k]/np.sqrt((s[b]**2).mean())
    return f'len {e/SR:.2f} onset {on/SR:.3f} peak {pk:.2f} bright {c:5.0f} pitch {f[k]:6.0f} {N[int(round(m))%12]}{int(round(m))//12-1}{(m-round(m))*100:+.0f} tonal {flat:.0f}'
