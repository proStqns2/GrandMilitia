// ===== Player: physique jetpack, armes, expressions =====
import { WEAPONS } from "./config.js";
import { particles } from "./particles.js";
import { audio } from "./audio.js";

let _id=1;
export class Player {
  constructor(name,x,y,opts={}){
    this.id=_id++; this.name=name||("Soldat"+this.id); this.x=x; this.y=y; this.vx=0; this.vy=0; this.w=30; this.h=48;
    this.hp=100; this.maxHp=100; this.alive=true; this.respawn=0; this.team=opts.team||0; this.isBot=!!opts.isBot; this.botDiff=opts.botDiff||1;
    this.suit=opts.suit||"#4a6741"; this.hat=opts.hat||"helmet"; this.hatColor=opts.hatColor||"#4a6741"; this.flame=opts.flame||"#ff6b35"; this.rank=opts.rank||"Recrue"; this.beard=opts.beard||false; this.glasses=opts.glasses||false;
    this.fuel=100; this.onGround=false; this.face=1; this.aim=0; this.weapon=WEAPONS.m4; this.weapon2=null; this.dual=false; this.ammo=this.weapon.mag; this.cool=0; this.reloadT=0; this.warmup=0;
    this.kills=0; this.deaths=0; this.assists=0; this.score=0; this.streak=0; this.bestStreak=0; this.shots=0; this.hits=0; this.jetDist=0; this.fav={};
    this.slowT=0; this.burnT=0; this.empT=0; this.shieldUp=false; this.emote=""; this.emoteT=0; this.expr="normal"; this.exprT=0; this.cook=0; this.cooking=false; this.dashCd=0; this.lastDir=1; this.tapT=0; this.tapDir=0; this.hasFlag=false; this.downT=0; this.down=false; this.spawnGuard=0; this.noHurtT=0;
    this.interp={x,y}; this.target={x,y,vx:0,vy:0}; this.isLocal=false; this.isP2=false; this.input={x:0,y:0,fire:false,grenade:false,jump:false,aimX:0,aimY:0};
  }
  get cx(){ return this.x+this.w/2; } get cy(){ return this.y+this.h/2; }
  takeDamage(dmg,attacker,opts={}){ if(!this.alive) return 0; if(this.spawnGuard>0 && dmg>0){ return 0; } this.noHurtT=0; if(this.shieldUp && attacker){ const ang=Math.atan2(attacker.cy-this.cy,attacker.cx-this.cx); const facing=Math.atan2(Math.sin(this.aim),Math.cos(this.aim)); let diff=Math.abs(((ang-facing+Math.PI*3)%(Math.PI*2))-Math.PI); if(diff<1.2){ particles.text(this.cx,this.y-30,"BLOQUÉ!","#7ed6df",14); audio.hit(); return 0; } }
    this.hp=Math.max(0,Math.min(this.maxHp,this.hp-dmg)); this.expr="hurt"; this.exprT=0.4; if(attacker){ attacker.hits++; attacker.fav[attacker.weapon.id]=(attacker.fav[attacker.weapon.id]||0)+1; }
    particles.text(this.cx,this.y-10,opts.crit?`CRITIQUE -${Math.round(dmg)}!`:`-${Math.round(dmg)}`,opts.crit?"#ff4757":"#fff",opts.crit?22:16);
    if(this.hp<=0){ this.die(attacker); return dmg; } return dmg;
  }
  die(attacker){ this.alive=false; this.deaths++; this.respawn=2.5; this.hp=0; this.expr="dead"; particles.ragdoll(this.cx,this.cy,this.suit,this.hatColor,this.vx*0.5,this.vy*0.5-200); particles.burst(this.cx,this.cy,30,"#e74c3c",400,0.8,5); particles.burst(this.cx,this.cy,15,"#f1c27d",300,0.6,4);
    if(attacker && attacker!==this){ attacker.kills++; attacker.streak++; attacker.bestStreak=Math.max(attacker.bestStreak,attacker.streak); attacker.score+=100; attacker.expr="smug"; attacker.exprT=1.5; }
    this.streak=0; if(this.hasFlag){ this.hasFlag=false; }
  }
  respawnAt(x,y){ this.x=x; this.y=y; this.vx=0; this.vy=0; this.hp=this.maxHp; this.alive=true; this.fuel=100; this.ammo=this.weapon.mag; this.down=false; this.downT=0; this.spawnGuard=1.4; this.noHurtT=0; this.streak=0; this.cool=0; }
  giveWeapon(id){ const w=WEAPONS[id]; if(!w) return; if(this.weapon.id===id){ this.ammo=w.mag; return; } if(w.dual && this.weapon.dual && !this.dual){ this.weapon2=w; this.dual=true; } else { this.weapon=w; this.weapon2=null; this.dual=false; } this.ammo=this.weapon.mag; this.cool=0; this.reloadT=0; this.warmupDone=false; this.warmup=0; }
  switchWeapon(){ if(this.dual && this.weapon2){ const t=this.weapon; this.weapon=this.weapon2; this.weapon2=t; this.ammo=this.weapon.mag; } }
  update(dt,platforms,map,game){
    if(!this.alive){ this.respawn-=dt; if(this.respawn<=0 && game) game.respawnPlayer(this); return; }
    if(this.down){ this.downT-=dt; if(this.downT<=0){ this.die(null); } return; }
    this.spawnGuard=(this.spawnGuard||0)-dt; this.noHurtT=(this.noHurtT||0)+dt;
    if(this.noHurtT>4 && this.hp>0 && this.hp<this.maxHp) this.hp=Math.min(this.maxHp,this.hp+12*dt);
    if(this.hp>this.maxHp) this.hp=this.maxHp;
    this.cool-=dt; this.dashCd-=dt; this.grenadeCd=(this.grenadeCd||0)-dt; this.slowT-=dt; this.burnT-=dt; this.empT-=dt; this.emoteT-=dt; this.exprT-=dt; if(this.exprT<=0) this.expr="normal";
    if(this.burnT>0){ this.hp-=12*dt; particles.flame(this.cx,this.cy,1); if(this.hp<=0) this.die(null); }
    if(this.reloadT>0){ this.reloadT-=dt; if(this.reloadT<=0){ this.ammo=this.weapon.mag; this.warmupDone=false; } }
    if(this.remote){ const k=Math.min(1,dt*14); this.x+=(this.target.x-this.x)*k; this.y+=(this.target.y-this.y)*k; if(this.target.aim!==undefined) this.aim=this.target.aim; this.hp=this.target.hp??this.hp; return; }
    const inp=this.input; const slow=this.slowT>0?0.45:1; const emp=this.empT>0;
    // mouvement
    const speed=260*slow*(this.weapon.weight? (1.15-this.weapon.weight*0.15):1);
    if(Math.abs(inp.x)>0.1){ this.vx+=inp.x*1800*dt*slow; this.face=inp.x>0?1:-1; this.lastDir=this.face; }
    // double-tap dash
    if(inp.dash){ if(this.dashCd<=0 && this.fuel>=25){ this.fuel-=25; this.vx+=inp.dash*650; this.vy-=80; this.dashCd=0.6; particles.burst(this.cx,this.cy,10,this.flame,200,0.4,4); audio.jump(); } }
    // jetpack
    const thrust=inp.jump && !emp && this.fuel>0;
    if(thrust){ this.vy-=1400*dt; this.fuel=Math.max(0,this.fuel-32*dt); if(this.isLocal && this.fuel<25 && performance.now()-(this.lastAlarm||0)>260){ this.lastAlarm=performance.now(); audio.beep(1400,0.05,"square",0.07); } this.jetDist+=Math.abs(this.vy)*dt; particles.flame(this.cx,this.y+this.h,this.isLocal?2:1,this.flame); if(this.isLocal) audio.setJet(true); }
    else if(this.isLocal) audio.setJet(false);
    if(this.onGround && this.fuel<100) this.fuel=Math.min(100,this.fuel+45*dt);
    // gravité
    this.vy+=1100*dt; this.vy=Math.min(this.vy,900);
    // friction air
    this.vx*=Math.pow(0.12,dt); if(this.onGround) this.vx*=Math.pow(0.001,dt);
    this.vx=Math.max(-620,Math.min(620,this.vx));
    // updrafts
    if(map?.updrafts) for(const u of map.updrafts){ if(this.x>u.x&&this.x<u.x+u.w&&this.y>u.y&&this.y<u.y+u.h){ this.vy+=u.force*dt*2; particles.smoke(this.cx,this.y+20,1); } }
    // intégration + collision AABB
    this.x+=this.vx*dt; for(const p of platforms){ if(this.x< p.x+p.w && this.x+this.w>p.x && this.y< p.y+p.h && this.y+this.h>p.y){ if(this.vx>0) this.x=p.x-this.w; else if(this.vx<0) this.x=p.x+p.w; this.vx=0; } }
    this.y+=this.vy*dt; this.onGround=false; for(const p of platforms){ if(this.x< p.x+p.w && this.x+this.w>p.x && this.y< p.y+p.h && this.y+this.h>p.y){ if(this.vy>0){ this.y=p.y-this.h; this.onGround=true; } else if(this.vy<0) this.y=p.y+p.h; this.vy=0; } }
    this.x=Math.max(0,Math.min((map?.w||2400)-this.w,this.x)); this.y=Math.max(0,Math.min((map?.h||1400)-this.h,this.y));
    // hazards lave
    if(map?.hazards) for(const hz of map.hazards){ if(this.x<hz.x+hz.w&&this.x+this.w>hz.x&&this.y<hz.y+hz.h&&this.y+this.h>hz.y){ this.hp-=60*dt; particles.flame(this.cx,this.cy,2); if(this.hp<=0) this.die(null); } }
    // visée
    if(inp.aimX!==undefined) this.aim=Math.atan2(inp.aimY,inp.aimX);
    if(Math.cos(this.aim)>=0) this.face=1; else this.face=-1;
    if(Math.abs(this.vy)>500) this.expr="scream";
  }
  draw(ctx,cam){
    if(!this.alive) return;
    // culling en coordonnées monde
    if(cam && cam.w<1e9 && (this.x+this.w<cam.x-90 || this.x>cam.x+cam.w+90 || this.y+this.h<cam.y-140 || this.y>cam.y+cam.h+140)) return;
    const t=(typeof performance!=="undefined"?performance.now():Date.now())/1000;
    const OL="#15181d", LW=2.6;
    ctx.save();
    ctx.translate(this.x+this.w/2,this.y+this.h/2);
    if(this.spawnGuard>0){ ctx.strokeStyle="rgba(126,214,223,0.75)"; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(0,0,34,0,Math.PI*2); ctx.stroke(); }
    // ombre au sol
    ctx.fillStyle="rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(0,28,18,5,0,0,Math.PI*2); ctx.fill();
    // jauge de carburant circulaire (joueur local)
    if(this.isLocal||this.isP2){
      const col=this.fuel>50?"#2ed573":this.fuel>25?"#ffa502":"#ff4757";
      ctx.strokeStyle="rgba(0,0,0,0.28)"; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(0,0,33,-Math.PI/2,Math.PI*1.5); ctx.stroke();
      ctx.strokeStyle=col; ctx.lineWidth=2.6; ctx.beginPath(); ctx.arc(0,0,33,-Math.PI/2,-Math.PI/2+(this.fuel/100)*Math.PI*2); ctx.stroke();
      if(this.fuel<25 && Math.floor(t*5)%2===0){ ctx.fillStyle="#ff4757"; ctx.font="bold 13px Arial"; ctx.textAlign="center"; ctx.fillText("⚠",0,-44); }
    }
    // jetpack (sac dorsal)
    ctx.fillStyle="#4b5563"; ctx.strokeStyle=OL; ctx.lineWidth=LW;
    ctx.beginPath(); ctx.roundRect(-19,-10,10,26,4); ctx.fill(); ctx.stroke();
    // flammes du jetpack
    const thrust=this.input && this.input.jump && this.fuel>0 && this.empT<=0;
    if(thrust){
      const len=16+Math.random()*16;
      const g=ctx.createLinearGradient(0,16,0,16+len);
      g.addColorStop(0,this.flame); g.addColorStop(1,"rgba(255,255,255,0.1)");
      ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(-16,14); ctx.quadraticCurveTo(-11,16+len,0,16+len*0.85); ctx.quadraticCurveTo(11,16+len,-6,14); ctx.closePath(); ctx.fill();
      ctx.fillStyle="rgba(255,200,80,0.85)"; ctx.beginPath(); ctx.ellipse(-11,18,4,7,0,0,Math.PI*2); ctx.fill();
    }
    // jambes
    const run=(this.onGround && Math.abs(this.vx)>40)?Math.sin(t*14)*5:0;
    const air=!this.onGround;
    ctx.strokeStyle=OL; ctx.lineWidth=LW; ctx.fillStyle="#2b3440";
    ctx.save(); ctx.translate(-6,16); ctx.rotate((air?-0.5:0)+run*0.06);
    ctx.beginPath(); ctx.roundRect(-4,0,8,13,3); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(6,16); ctx.rotate((air?0.5:0)-run*0.06);
    ctx.beginPath(); ctx.roundRect(-4,0,8,14,3); ctx.fill(); ctx.stroke(); ctx.restore();
    // corps
    ctx.fillStyle=this.suit; ctx.strokeStyle=OL; ctx.lineWidth=LW;
    ctx.beginPath(); ctx.roundRect(-13,-6,26,26,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle="rgba(255,255,255,0.16)"; ctx.beginPath(); ctx.roundRect(-10,-3,8,14,4); ctx.fill();
    // ceinture / équipe
    ctx.fillStyle=this.team===1?"#3498db":this.team===2?"#e74c3c":"#f1c40f";
    ctx.fillRect(-13,12,26,4);
    // tête
    const lowHp=this.hp<this.maxHp*0.35;
    ctx.fillStyle="#f3c99a"; ctx.strokeStyle=OL; ctx.lineWidth=LW;
    ctx.beginPath(); ctx.arc(0,-17,13,0,Math.PI*2); ctx.fill(); ctx.stroke();
    if(this.beard){ ctx.fillStyle="#5d4037"; ctx.beginPath(); ctx.arc(0,-13,11,0.1,Math.PI-0.1); ctx.fill(); }
    // visage
    const firing=this.cool>0.04;
    ctx.fillStyle="#12100e"; ctx.strokeStyle="#12100e"; ctx.lineWidth=2;
    const ex=this.face*2;
    if(this.expr==="dead"){ ctx.font="bold 13px Arial"; ctx.textAlign="center"; ctx.fillText("X_X",0,-13); }
    else if(this.expr==="scream" || (this.burnT>0)){ 
      ctx.beginPath(); ctx.arc(-4+ex,-20,2.4,0,Math.PI*2); ctx.arc(4+ex,-20,2.4,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0,-9,5,6,0,0,Math.PI*2); ctx.fill();
    } else if(this.expr==="hurt"){ ctx.beginPath(); ctx.moveTo(-7+ex,-21); ctx.lineTo(-1+ex,-18); ctx.moveTo(-7+ex,-15); ctx.lineTo(-1+ex,-18); ctx.stroke(); ctx.beginPath(); ctx.moveTo(1+ex,-18); ctx.lineTo(7+ex,-21); ctx.moveTo(7+ex,-15); ctx.lineTo(1+ex,-18); ctx.stroke(); }
    else if(this.expr==="smug"){ ctx.beginPath(); ctx.moveTo(-7+ex,-20); ctx.lineTo(-1+ex,-22); ctx.moveTo(1+ex,-22); ctx.lineTo(7+ex,-20); ctx.stroke(); ctx.beginPath(); ctx.arc(2,-12,5,0.15,Math.PI-0.15); ctx.stroke(); }
    else if(firing){ ctx.fillRect(-7+ex,-21,5,2); ctx.fillRect(2+ex,-21,5,2); ctx.beginPath(); ctx.moveTo(-3,-11); ctx.lineTo(4,-11); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(-4+ex,-20,2.6,0,Math.PI*2); ctx.arc(4+ex,-20,2.6,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(2,-12,4,0.2,Math.PI-0.2); ctx.stroke(); }
    if(lowHp){ ctx.fillStyle="rgba(255,80,80,0.35)"; ctx.beginPath(); ctx.arc(0,-17,13,0,Math.PI*2); ctx.fill(); }
    if(this.glasses){ ctx.strokeStyle="#12100e"; ctx.lineWidth=2.4; ctx.strokeRect(-9+ex,-23,7,6); ctx.strokeRect(1+ex,-23,7,6); ctx.beginPath(); ctx.moveTo(-2+ex,-20); ctx.lineTo(1+ex,-20); ctx.stroke(); }
    // couvre-chef
    ctx.strokeStyle=OL; ctx.lineWidth=LW; ctx.fillStyle=this.hatColor;
    if(this.hat==="helmet"){ ctx.beginPath(); ctx.arc(0,-19,14,Math.PI,0); ctx.fill(); ctx.stroke(); ctx.fillStyle="rgba(255,255,255,0.18)"; ctx.beginPath(); ctx.arc(-4,-24,5,Math.PI,0); ctx.fill(); }
    else if(this.hat==="beret"){ ctx.beginPath(); ctx.ellipse(3,-28,14,6,0.32,0,Math.PI*2); ctx.fill(); ctx.stroke(); ctx.fillStyle="#111"; ctx.beginPath(); ctx.arc(-6,-30,2.4,0,Math.PI*2); ctx.fill(); }
    else if(this.hat==="bandana"){ ctx.beginPath(); ctx.roundRect(-13,-29,26,8,4); ctx.fill(); ctx.stroke(); ctx.fillStyle="#fff"; for(let i=0;i<3;i++) ctx.fillRect(-10+i*9,-27,5,3); ctx.fillStyle=this.hatColor; ctx.beginPath(); ctx.moveTo(11,-26); ctx.lineTo(20,-32); ctx.lineTo(17,-22); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if(this.hat==="viking"){ ctx.beginPath(); ctx.arc(0,-19,14,Math.PI,0); ctx.fill(); ctx.stroke(); ctx.fillStyle="#ecf0f1"; ctx.beginPath(); ctx.moveTo(-13,-22); ctx.lineTo(-23,-33); ctx.lineTo(-9,-27); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(13,-22); ctx.lineTo(23,-33); ctx.lineTo(9,-27); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if(this.hat==="crown"){ ctx.fillStyle="#f1c40f"; ctx.beginPath(); ctx.moveTo(-11,-26); ctx.lineTo(-11,-34); ctx.lineTo(-5,-29); ctx.lineTo(0,-37); ctx.lineTo(5,-29); ctx.lineTo(11,-34); ctx.lineTo(11,-26); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle="#e74c3c"; ctx.beginPath(); ctx.arc(0,-29,2,0,Math.PI*2); ctx.fill(); }
    else if(this.hat==="gas"){ ctx.fillStyle="#2c3e50"; ctx.beginPath(); ctx.arc(0,-19,14.5,0,Math.PI*2); ctx.fill(); ctx.stroke(); ctx.fillStyle="#00cec9"; ctx.beginPath(); ctx.arc(-5,-18,4.6,0,Math.PI*2); ctx.arc(5,-18,4.6,0,Math.PI*2); ctx.fill(); ctx.stroke(); ctx.fillStyle="#95a5a6"; ctx.beginPath(); ctx.arc(0,-8,4,0,Math.PI*2); ctx.fill(); }
    // bras + arme
    ctx.save(); ctx.rotate(this.aim); const flip=Math.cos(this.aim)>=0?1:1;
    const wl=this.weapon.id==="rpg"?34:this.weapon.id==="barrett"?38:this.weapon.id==="minigun"?30:24;
    // bras
    ctx.strokeStyle="#f3c99a"; ctx.lineWidth=6; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(6,6); ctx.lineTo(12,2); ctx.moveTo(6,-4); ctx.lineTo(16,-1); ctx.stroke();
    // arme
    ctx.fillStyle="#2f3640"; ctx.strokeStyle=OL; ctx.lineWidth=LW;
    ctx.beginPath(); ctx.roundRect(8,-4,wl,8,2); ctx.fill(); ctx.stroke();
    ctx.fillStyle="#57606f"; ctx.beginPath(); ctx.roundRect(8+wl-8,-2.5,7,5,1); ctx.fill(); ctx.stroke();
    ctx.fillStyle="#1e272e"; ctx.beginPath(); ctx.roundRect(10,2,6,7,2); ctx.fill(); ctx.stroke();
    if(this.weapon.id==="minigun"){ ctx.fillStyle="#57606f"; for(let i=0;i<3;i++){ ctx.beginPath(); ctx.roundRect(8+wl-4,-6+i*4,10,2.6,1); ctx.fill(); } }
    if(this.weapon.id==="rpg"){ ctx.fillStyle="#c0392b"; ctx.beginPath(); ctx.roundRect(8,-2,10,10,2); ctx.fill(); ctx.stroke(); }
    if(this.weapon.id==="shield"){ ctx.fillStyle="#95a5a6"; ctx.beginPath(); ctx.roundRect(12,-20,8,40,3); ctx.fill(); ctx.stroke(); ctx.fillStyle="#2980b9"; ctx.fillRect(13,-20,2.5,40); }
    if(this.weapon.id==="barrett"){ ctx.fillStyle="#111"; ctx.beginPath(); ctx.roundRect(16,-9,16,5,2); ctx.fill(); ctx.stroke(); }
    if(this.weapon.id==="flame"){ ctx.fillStyle="#e67e22"; ctx.beginPath(); ctx.arc(8+wl-2,0,5,0,Math.PI*2); ctx.fill(); ctx.stroke(); }
    if(this.dual && this.weapon2){ ctx.fillStyle="#2f3640"; ctx.beginPath(); ctx.roundRect(8,6,18,6,2); ctx.fill(); ctx.stroke(); }
    // flash de bouche
    if(this.cool>this.weapon.rate*0.62){ const fg=ctx.createRadialGradient(8+wl+4,0,1,8+wl+4,0,18); fg.addColorStop(0,"rgba(255,240,150,0.95)"); fg.addColorStop(1,"rgba(255,150,40,0)"); ctx.fillStyle=fg; ctx.beginPath(); ctx.arc(8+wl+4,0,18,0,Math.PI*2); ctx.fill(); }
    ctx.restore();
    // bouclier levé
    if(this.shieldUp){ ctx.fillStyle="rgba(149,165,166,0.95)"; ctx.strokeStyle=OL; ctx.lineWidth=LW; ctx.beginPath(); ctx.roundRect(this.face*20-5,-24,10,48,4); ctx.fill(); ctx.stroke(); ctx.fillStyle="rgba(41,128,185,0.9)"; ctx.fillRect(this.face*20-5,-24,2.5,48); }
    // bulle d'emote
    if(this.emoteT>0 && this.emote){
      ctx.font="bold 13px Arial"; ctx.textAlign="center";
      const w=Math.max(52,ctx.measureText(this.emote).width+20);
      ctx.fillStyle="#fff"; ctx.strokeStyle=OL; ctx.lineWidth=2.5;
      ctx.beginPath(); ctx.roundRect(-w/2,-84,w,26,11); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6,-58); ctx.lineTo(0,-48); ctx.lineTo(6,-58); ctx.fillStyle="#fff"; ctx.fill(); ctx.stroke();
      ctx.fillStyle="#12100e"; ctx.fillText(this.emote,0,-66);
    }
    // nom + barre de vie
    ctx.font="bold 11px Arial"; ctx.textAlign="center";
    ctx.strokeStyle="rgba(0,0,0,0.85)"; ctx.lineWidth=3.5; ctx.strokeText(this.name,0,-60); ctx.fillStyle="#fff"; ctx.fillText(this.name,0,-60);
    ctx.fillStyle="rgba(0,0,0,0.6)"; ctx.beginPath(); ctx.roundRect(-24,-54,48,7,3.5); ctx.fill();
    ctx.fillStyle=this.hp>60?"#2ed573":this.hp>30?"#ffa502":"#ff4757";
    ctx.beginPath(); ctx.roundRect(-23,-53,46*Math.max(0,this.hp/this.maxHp),5,2.5); ctx.fill();
    if(this.hasFlag){ ctx.font="16px Arial"; ctx.fillText("🚩",0,-74); }
    if(this.down){ ctx.fillStyle="#ff4757"; ctx.font="bold 12px Arial"; ctx.fillText("À TERRE "+Math.ceil(this.downT)+"s",0,-74); }
    ctx.restore();
  }
}
