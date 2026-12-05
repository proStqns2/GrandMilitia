// ===== ParticleSystem + dégâts flottants + ragdoll =====
export class ParticleSystem {
  constructor(){ this.p=[]; this.texts=[]; this.ragdolls=[]; this.shells=[]; this.low=false; this.gore=true; }
  q(n){ return this.low?Math.max(1,Math.ceil(n*0.45)):n; }
  burst(x,y,n,color,spd=300,life=0.6,size=4){ if(this.p.length>520) return; n=this.q(n); for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2, s=spd*(0.3+Math.random()); this.p.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-100,life:life*(0.5+Math.random()),max:life,color,size:size*(0.5+Math.random()),grav:600}); } }
  smoke(x,y,n=8){ if(this.p.length>520) return; n=this.q(n); for(let i=0;i<n;i++) this.p.push({x:x+(Math.random()-0.5)*24,y,vx:(Math.random()-0.5)*70,vy:-70-Math.random()*70,life:0.9+Math.random()*0.6,max:1.4,color:"rgba(190,190,190,0.35)",size:12+Math.random()*16,grav:-45}); }
  flame(x,y,n=6,color="#ff6b35"){ n=this.q(n); for(let i=0;i<n;i++) this.p.push({x,y,vx:(Math.random()-0.5)*120,vy:-100-Math.random()*120,life:0.4,max:0.4,color,size:6+Math.random()*8,grav:-200}); }
  shell(x,y,vx,vy){ this.shells.push({x,y,vx,vy,life:1.2,rot:Math.random()*6}); }
  text(x,y,str,color="#fff",size=18){ this.texts.push({x,y,str,color,size,vy:-80,life:1.1,max:1.1}); }
  ragdoll(x,y,color,hatColor,vx,vy){ if(!this.gore) return; this.ragdolls.push({x,y,vx,vy,rot:0,vr:(Math.random()-0.5)*12,life:3,color,hatColor,hat:{x,y,vx:vx*0.6,vy:vy*0.6-200,rot:0,vr:8}}); }
  update(dt,platforms=[]){ 
    for(let i=this.p.length-1;i>=0;i--){ const p=this.p[i]; p.life-=dt; if(p.life<=0){this.p.splice(i,1);continue;} p.vy+=(p.grav||0)*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; }
    for(let i=this.texts.length-1;i>=0;i--){ const t=this.texts[i]; t.life-=dt; t.y+=t.vy*dt; t.vy+=300*dt; if(t.life<=0) this.texts.splice(i,1); }
    for(let i=this.shells.length-1;i>=0;i--){ const s=this.shells[i]; s.life-=dt; s.vy+=900*dt; s.x+=s.vx*dt; s.y+=s.vy*dt; s.rot+=dt*10; for(const pl of platforms){ if(s.x>pl.x&&s.x<pl.x+pl.w&&s.y>pl.y&&s.y<pl.y+pl.h){ s.y=pl.y-4; s.vy*=-0.4; s.vx*=0.7; if(Math.abs(s.vy)<50) s.vy=0; } } if(s.life<=0) this.shells.splice(i,1); }
    for(let i=this.ragdolls.length-1;i>=0;i--){ const r=this.ragdolls[i]; r.life-=dt; r.vy+=900*dt; r.x+=r.vx*dt; r.y+=r.vy*dt; r.rot+=r.vr*dt; r.hat.vy+=900*dt; r.hat.x+=r.hat.vx*dt; r.hat.y+=r.hat.vy*dt; r.hat.rot+=r.hat.vr*dt; for(const pl of platforms){ if(r.x>pl.x&&r.x<pl.x+pl.w&&r.y>pl.y&&r.y<pl.y+pl.h){ r.y=pl.y-10; r.vy*=-0.35; r.vx*=0.6; r.vr*=0.5; } if(r.hat.x>pl.x&&r.hat.x<pl.x+pl.w&&r.hat.y>pl.y&&r.hat.y<pl.y+pl.h){ r.hat.y=pl.y-6; r.hat.vy*=-0.4; r.hat.vx*=0.6; } } if(r.life<=0) this.ragdolls.splice(i,1); }
  }
  draw(ctx,cam){ ctx.save(); for(const p of this.p){ if(cam&&cam.cull&&(p.x<cam.x||p.x>cam.x+cam.w)) continue; ctx.globalAlpha=Math.max(0,p.life/p.max); ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2); ctx.fill(); } ctx.globalAlpha=1;
    for(const s of this.shells){ ctx.save(); ctx.translate(s.x,s.y); ctx.rotate(s.rot); ctx.fillStyle="#d4af37"; ctx.fillRect(-3,-1.5,6,3); ctx.restore(); }
    for(const r of this.ragdolls){ ctx.save(); ctx.translate(r.x,r.y); ctx.rotate(r.rot); ctx.strokeStyle="#15181d"; ctx.lineWidth=2.5; ctx.fillStyle=r.color; ctx.beginPath(); ctx.roundRect(-13,-6,26,20,6); ctx.fill(); ctx.stroke(); ctx.fillStyle="#2b3440"; ctx.beginPath(); ctx.roundRect(-12,12,9,13,3); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(3,12,9,13,3); ctx.fill(); ctx.stroke(); ctx.fillStyle="#f3c99a"; ctx.beginPath(); ctx.arc(0,-14,10,0,Math.PI*2); ctx.fill(); ctx.stroke(); ctx.fillStyle="#12100e"; ctx.font="bold 11px Arial"; ctx.textAlign="center"; ctx.fillText("X_X",0,-10); ctx.restore(); ctx.save(); ctx.translate(r.hat.x,r.hat.y); ctx.rotate(r.hat.rot); ctx.strokeStyle="#15181d"; ctx.lineWidth=2.5; ctx.fillStyle=r.hatColor; ctx.beginPath(); ctx.roundRect(-12,-6,24,10,4); ctx.fill(); ctx.stroke(); ctx.restore(); }
    for(const t of this.texts){ ctx.globalAlpha=Math.max(0,t.life/t.max); ctx.font=`bold ${t.size}px Arial`; ctx.textAlign="center"; ctx.strokeStyle="#000"; ctx.lineWidth=3; ctx.strokeText(t.str,t.x,t.y); ctx.fillStyle=t.color; ctx.fillText(t.str,t.x,t.y); } ctx.globalAlpha=1; ctx.restore(); }
  clear(){ this.p=[]; this.texts=[]; this.ragdolls=[]; this.shells=[]; }
}
export const particles = new ParticleSystem();
