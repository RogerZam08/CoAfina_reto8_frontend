import sys, time, torch, soundfile as sf
from omnivoice import OmniVoice
torch.set_num_threads(24)
T="/home/valak/Desktop/Coafina/video/public/voz/textos/"
m=OmniVoice.from_pretrained("k2-fsa/OmniVoice",device_map="cpu",dtype=torch.float32,asr_device="cpu")
p=m.create_voice_clone_prompt(ref_audio="ref.wav")
for n in sys.argv[1:]:
    t=time.time()
    a=m.generate(text=open(T+n+".txt",encoding="utf-8").read().strip(),voice_clone_prompt=p,num_step=20)
    sf.write(f"out/{n}.wav",a[0],24000)
    print("HECHO",n,round(time.time()-t),"s dur",round(len(a[0])/24000,1),flush=True)
