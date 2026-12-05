// ===== AudioEngine: synthèse Web Audio 100% procédurale + spatialisation =====
export class AudioEngine {
  constructor(){ this.ctx=null; this.master=null; this.jetOsc=null; this.jetGain=null; this.volume=0.7; this.enabled=true; }
  init(){ if(this.ctx) return; const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return; this.ctx=new AC(); this.master=this.ctx.createGain(); this.master.gain.value=this.volume; this.master.connect(this.ctx.destination); this.startJet(); }
  resume(){ if(this.ctx && this.ctx.state==="suspended") this.ctx.resume(); }
  setVolume(v){ this.volume=v; if(this.master) this.master.gain.value=v; }
  startJet(){ if(!this.ctx) return; this.jetOsc=this.ctx.createOscillator(); this.jetGain=this.ctx.createGain(); const f=this.ctx.createBiquadFilter(); f.type="lowpass"; f.frequency.value=400; this.jetOsc.type="sawtooth"; this.jetOsc.frequency.value=80; this.jetGain.gain.value=0; this.jetOsc.connect(f); f.connect(this.jetGain); this.jetGain.connect(this.master); this.jetOsc.start(); }
  setJet(on,pan=0){ if(!this.ctx) return; const t=this.ctx.currentTime; this.jetGain.gain.setTargetAtTime(on?0.08:0,t,0.05); this.jetOsc.frequency.setTargetAtTime(on?90+Math.random()*20:80,t,0.05); }
  panNode(pan,dist){ const g=this.ctx.createGain(); const p=this.ctx.createStereoPanner?this.ctx.createStereoPanner():null; const vol=Math.max(0,1-dist/900); g.gain.value=vol*0.9; if(p){ p.pan.value=Math.max(-1,Math.min(1,pan)); g.connect(p); p.connect(this.master);} else g.connect(this.master); return g; }
  beep(freq,dur,type="square",vol=0.2,pan=0,dist=0,slide=0){ if(!this.ctx||!this.enabled) return; const t=this.ctx.currentTime; const o=this.ctx.createOscillator(); const g=this.panNode(pan,dist); o.type=type; o.frequency.setValueAtTime(freq,t); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(20,freq+slide),t+dur); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur); o.connect(g); o.start(t); o.stop(t+dur+0.02); }
  noise(dur,vol=0.3,pan=0,dist=0,freq=1000){ if(!this.ctx||!this.enabled) return; const t=this.ctx.currentTime; const len=this.ctx.sampleRate*dur; const buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate); const d=buf.getChannelData(0); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len); const s=this.ctx.createBufferSource(); s.buffer=buf; const f=this.ctx.createBiquadFilter(); f.type="lowpass"; f.frequency.value=freq; const g=this.panNode(pan,dist); g.gain.value=vol; s.connect(f); f.connect(g); s.start(t); }
  shoot(kind,pan=0,dist=0){ if(!this.ctx) return; switch(kind){
    case "deagle": this.noise(0.18,0.5,pan,dist,1800); this.beep(180,0.15,"square",0.3,pan,dist,-120); break;
    case "uzi": this.noise(0.07,0.25,pan,dist,2500); this.beep(300,0.05,"square",0.15,pan,dist,-100); break;
    case "taser": this.beep(1200,0.12,"sawtooth",0.2,pan,dist,-600); this.noise(0.1,0.15,pan,dist,4000); break;
    case "m4": this.noise(0.12,0.35,pan,dist,2000); this.beep(220,0.1,"square",0.2,pan,dist,-140); break;
    case "spas": this.noise(0.3,0.6,pan,dist,1200); this.beep(120,0.25,"square",0.35,pan,dist,-80); break;
    case "barrett": this.noise(0.45,0.7,pan,dist,900); this.beep(90,0.4,"square",0.4,pan,dist,-50); break;
    case "flame": this.noise(0.15,0.2,pan,dist,600); break;
    case "minigun": this.noise(0.06,0.2,pan,dist,2200); this.beep(280,0.04,"square",0.12,pan,dist,-80); break;
    case "rpg": this.noise(0.5,0.5,pan,dist,500); this.beep(400,0.4,"sawtooth",0.2,pan,dist,600); break;
    case "ripper": this.beep(800,0.15,"sawtooth",0.2,pan,dist,400); this.noise(0.1,0.2,pan,dist,3000); break;
    case "grenade": this.beep(600,0.1,"square",0.2,pan,dist,-200); break;
    default: this.noise(0.1,0.3,pan,dist,1500);
  }}
  explosion(pan=0,dist=0){ this.noise(0.7,0.8,pan,dist,300); this.beep(60,0.6,"sine",0.6,pan,dist,-30); }
  hit(pan=0,dist=0){ this.beep(500,0.06,"square",0.15,pan,dist,-200); }
  kill(){ this.beep(660,0.1,"square",0.2); setTimeout(()=>this.beep(880,0.15,"square",0.2),80); }
  pickup(){ this.beep(880,0.08,"sine",0.2); setTimeout(()=>this.beep(1320,0.1,"sine",0.2),60); }
  jump(){ this.beep(300,0.12,"sine",0.12,0,0,300); }
  hurt(){ this.beep(200,0.15,"sawtooth",0.2,0,0,-100); }
  nearMiss(){ this.noise(0.12,0.25,0,0,3500); }
  laugh(){ [0,120,240].forEach(d=>setTimeout(()=>this.beep(400+Math.random()*200,0.12,"square",0.15,0,0,-100),d)); }
  announce(text){ try{ const u=new SpeechSynthesisUtterance(text); u.lang="fr-FR"; u.rate=1.05; u.pitch=0.7; u.volume=this.volume; speechSynthesis.cancel(); speechSynthesis.speak(u);}catch(e){} this.beep(523,0.15,"square",0.2); setTimeout(()=>this.beep(784,0.2,"square",0.2),150); }
  ui(){ this.beep(700,0.05,"sine",0.12); }
}
export const audio = new AudioEngine();
