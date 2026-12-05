// ===== BotAI: 4 difficultés, poursuite, jetpack, ramassage =====
import { BOT_DIFF } from "./config.js";
export class BotAI {
  constructor(player){ this.p=player; this.think=0; this.target=null; this.pickT=0; }
  update(dt,players,platforms,map,game){
    const d=BOT_DIFF[this.p.botDiff]||BOT_DIFF[1]; this.think-=dt;
    if(this.think<=0){ this.think=0.12+(1-d.react)*0.55+Math.random()*0.15; this.target=null; let best=1e9;
      for(const o of players){ if(o===this.p||!o.alive) continue; if(game && game.mode==="tdm" && o.team===this.p.team) continue; const dist=Math.hypot(o.cx-this.p.cx,o.cy-this.p.cy); if(dist<best){best=dist;this.target=o;} }
      // ramassage arme proche
      this.pickT-=0.2; if(this.pickT<=0){ this.pickT=1; for(const ws of (game?.weaponSpawns||[])){ if(ws.taken) continue; if(Math.hypot(ws.x-this.p.cx,ws.y-this.p.cy)<60){ this.p.giveWeapon(ws.id); ws.taken=true; ws.respawn=8; break; } } }
    }
    const inp={x:0,y:0,fire:false,jump:false,grenade:false,aimX:1,aimY:0,dash:false};
    if(this.p.burnT>0){ inp.x=(Math.random()-0.5)*2; inp.jump=Math.random()<0.8; inp.aimX=(Math.random()-0.5); inp.aimY=-Math.random(); this.p.input=inp; return; }
    if(this.target && this.target.alive){
      let dx=this.target.cx-this.p.cx, dy=this.target.cy-this.p.cy; let dist=Math.hypot(dx,dy); if(dist<1){ dist=1; dx=1; }
      const wantX=dist>220?Math.sign(dx):(dist<120?-Math.sign(dx):0);
      inp.x=wantX*d.speed;
      // jetpack si cible au-dessus ou obstacle
      if(dy<-60 && Math.random()<d.jet) inp.jump=true;
      if(this.p.onGround && dy<-40) inp.jump=true;
      if(dist<640){ const err=Math.min(0.5,(1-d.aim)*0.5*(dist/350+0.5)); inp.aimX=dx/dist+(Math.random()-0.5)*err; inp.aimY=dy/dist+(Math.random()-0.5)*err; const al=Math.hypot(inp.aimX,inp.aimY)||1; inp.aimX/=al; inp.aimY/=al; if(Math.random()<0.1+d.aim*0.55) inp.fire=true; if(dist<180 && Math.random()<0.015) inp.grenade=true; }
      // dash occasionnel
      if(Math.random()<0.005*d.speed) inp.dash=Math.sign(dx)||1;
    } else {
      inp.x=Math.sin(performance.now()/1000+this.p.id)*d.speed; inp.jump=Math.random()<0.3; inp.aimX=this.p.face; inp.aimY=0;
    }
    // éviter lave
    if(map?.hazards) for(const hz of map.hazards){ if(this.p.y+this.p.h>hz.y-80 && this.p.x>hz.x && this.p.x<hz.x+hz.w) inp.jump=true; }
    this.p.input=inp;
  }
}
