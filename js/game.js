// ===== GameEngine: boucle, physique projectiles, modes, rendu =====
import { Player } from "./player.js";
import { BotAI } from "./bot.js";
import { getMap } from "./maps.js";
import { WEAPONS, EMOTES } from "./config.js";
import { particles } from "./particles.js";
import { audio } from "./audio.js";
import { net } from "./network.js";

export class GameEngine {
  constructor(canvas, input, ui){
    this.canvas=canvas; this.ctx=canvas.getContext("2d"); this.input=input; this.ui=ui;
    this.players=[]; this.bots=new Map(); this.bullets=[]; this.grenades=[]; this.weaponSpawns=[]; this.barrels=[]; this.destructibles=[]; this.lights=[]; this.platMoving=[];
    this.map=getMap("outpost"); this.mode="ffa"; this.running=false; this.time=0; this.scoreLimit=20; this.timeLimit=300; this.elapsed=0;
    this.cam={x:0,y:0,w:canvas.width,h:canvas.height,shake:0,zoom:1.35}; this.cam2={x:0,y:0,w:canvas.width,h:canvas.height/2,shake:0,zoom:1.35};
    this.hitstop=0; this.flag={x:0,y:0,carrier:null,team:0}; this.hill={x:0,y:0,r:120,t:45,team:0}; this.wave=1; this.waveT=0; this.enemies=[]; this.kothScore={1:0,2:0}; this.teamScore={1:0,2:0};
    this.split=false; this.p2=null; this.demo=false; this.onEnd=null; this.netTick=0; this.lights=[]; this.paused=false;
    this.resize(); window.addEventListener("resize",()=>this.resize());
  }
  resize(){ this.canvas.width=window.innerWidth; this.canvas.height=window.innerHeight; this.layout(); }
  layout(){ const w=this.canvas.width,h=this.canvas.height; this.cam.w=w; this.cam.h=this.split?h/2:h; this.cam2.w=w; this.cam2.h=h/2; }
  setup({mapId="outpost",mode="ffa",numBots=5,botDiff=1,split=false,localName="Vous",skin={},demo=false}={}){
    this.map=getMap(mapId); this.mode=mode; this.demo=demo; this.split=split; this.time=0; this.elapsed=0; this.hitstop=0;
    this.bullets=[]; this.grenades=[]; this.lights=[]; particles.clear(); this.layout();
    this.players=[]; this.bots.clear(); this.teamScore={1:0,2:0}; this.kothScore={1:0,2:0}; this.wave=1; this.waveT=0; this.enemies=[]; this.finished=false;
    this.p2=null; this.scoreLimit=20; this.timeLimit=300; this.cam.shake=0; this.cam.zoom=1.35; this.cam2.zoom=1.35; this.baseZoom=1.35;
    if(this.input) this.input.p2Mode=split;
    const spawns=this.map.spawns;
    const mk=(name,i,opts)=>{ const s=spawns[i%spawns.length]; const p=new Player(name,s[0],s[1],opts); this.players.push(p); return p; };
    this.local=mk(localName,0,{suit:skin.suit,hat:skin.hat,hatColor:skin.hatColor,flame:skin.flame,rank:skin.rank,beard:skin.beard,glasses:skin.glasses,team:(mode==="tdm"||mode==="ctf"||mode==="koth")?1:0});
    this.local.isLocal=true;
    if(split){ this.p2=mk("Joueur 2",1,{suit:"#2980b9",hat:"beret",hatColor:"#c0392b",flame:"#00d2ff",team:(mode==="tdm"||mode==="ctf"||mode==="koth")?1:0}); this.p2.isP2=true; }
    const names=["Rambo","Sniper","Tonton","Mémé","Kevlar","Bombe","Furtif","Général","Noob","Pro","Zorro","Viking"];
    for(let i=0;i<numBots;i++){ const team=(mode==="tdm"||mode==="ctf"||mode==="koth")?(i%2===0?1:2):0; const b=mk(names[i%names.length]+"_"+(i+1),this.players.length,{isBot:true,botDiff,team,suit:["#c0392b","#8e44ad","#d35400","#16a085","#2c3e50"][i%5],hat:["helmet","beret","bandana","viking","gas"][i%5],hatColor:["#4a6741","#c0392b","#e67e22","#8e44ad","#2c3e50"][i%5],flame:["#ff6b35","#00d2ff","#a55eea","#2ed573","#ff4757"][i%5]}); this.bots.set(b.id,new BotAI(b)); }
    if(mode==="survival") this.spawnWave();
    if(mode==="ctf"){ this.flag={x:this.map.w/2,y:this.map.h/2,carrier:null,team:0}; this.scoreLimit=3; }
    if(mode==="koth"){ this.hill={x:this.map.w/2,y:this.map.h/2,r:130,t:45,team:0}; this.scoreLimit=100; }
    if(mode==="tdm") this.scoreLimit=30;
    this.weaponSpawns=this.map.weaponSpawns.map(w=>({x:w[0],y:w[1],id:w[2],taken:false,respawn:0}));
    this.barrels=(this.map.barrels||[]).map(b=>({x:b.x,y:b.y,hp:20,alive:true}));
    this.destructibles=(this.map.destructibles||[]).map(d=>({...d}));
    this.platMoving=(this.map.moving||[]).map(m=>({...m,_x:m.x,_y:m.y}));
    this.running=true;
    if(this.ui && !demo) this.ui.onGameStart(this);
  }
  spawnWave(){
    const n=3+Math.min(9,this.wave*2);
    for(let i=0;i<n;i++){ const s=this.map.spawns[Math.floor(Math.random()*this.map.spawns.length)];
      const e=new Player("Élite V"+this.wave+"_"+i,s[0]+i*12,s[1]-i*8,{isBot:true,botDiff:Math.min(3,this.wave-1),suit:"#c0392b",hat:"gas",hatColor:"#2c3e50"});
      e.maxHp=80+this.wave*20; e.hp=e.maxHp; this.enemies.push(e); this.players.push(e); this.bots.set(e.id,new BotAI(e)); }
    if(this.wave%5===0){ const s=this.map.spawns[0]; const boss=new Player("BOSS V"+this.wave,s[0],s[1],{isBot:true,botDiff:3,suit:"#7d1128",hat:"crown",hatColor:"#f1c40f",flame:"#ff4757"});
      boss.maxHp=420+this.wave*80; boss.hp=boss.maxHp; boss.boss=true; boss.giveWeapon("minigun"); boss.score=500;
      this.enemies.push(boss); this.players.push(boss); this.bots.set(boss.id,new BotAI(boss)); if(this.ui) this.ui.toast("⚠️ BOSS BLINDÉ EN APPROCHE !"); audio.announce("Boss blindé"); }
    if(this.ui) this.ui.toast(`VAGUE ${this.wave} — ${n} ennemis !`); audio.announce(`Vague ${this.wave}`); }
  addRemote(sp,skin={},interp=true){ const p=new Player(sp.name,sp.x||600,sp.y||600,{team:sp.team||0,suit:skin.suit||"#2980b9",hat:skin.hat||"helmet",hatColor:skin.hatColor||"#2c3e50",flame:skin.flame||"#00d2ff"}); p.remote=interp; p.target={x:p.x,y:p.y,hp:100}; this.players.push(p); return p; }
  applyRemoteInput(peer,d){ let p=this.players.find(x=>x.netPeer===peer); if(!p){ p=this.addRemote({name:peer.slice(0,6),x:this.map.w/2,y:this.map.h/2}); p.netPeer=peer; }
    p.input={x:d.x||0,y:d.y||0,fire:!!d.fire,jump:!!d.jump,grenade:false,aimX:d.aimX||1,aimY:d.aimY||0,dash:0}; return p; }
  respawnPlayer(p){
    if(this.mode==="survival"){ if(p.isLocal||p.isP2){ this.endGame(); return; } return; }
    const s=this.map.spawns[Math.floor(Math.random()*this.map.spawns.length)]; p.respawnAt(s[0],s[1]); particles.burst(p.cx,p.cy,16,"#7ed6df",250,0.5,4); this.lights.push({x:p.cx,y:p.cy,r:120,life:0.2,max:0.2,color:"#7ed6df"});
  }
  start(){ this.running=true; this.last=performance.now(); const loop=(now)=>{ if(!this.running) return; const dt=Math.min(0.033,(now-this.last)/1000); this.last=now; if(this.hitstop>0) this.hitstop-=dt; else this.update(dt); this.render(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  stop(){ this.running=false; audio.setJet(false); }
  // ---------- BOUCLE ----------
  update(dt){
    this.time+=dt; this.elapsed+=dt;
    const plats=this.buildPlatforms(dt);
    this.updateLocalInput(dt);
    if(this.split) this.updateP2Input();
    // bots
    for(const [,ai] of this.bots) ai.update(dt,this.players,plats,this.map,this);
    // tous les joueurs (les morts tickent leur respawn)
    for(const p of this.players) p.update(dt,plats,this.map,this);
    // armes
    for(const p of this.players){ if(p.alive&&!p.down) this.handleWeapon(p,dt); }
    this.updateBullets(dt,plats);
    this.updateGrenades(dt,plats);
    this.updatePickups(dt);
    this.updateDestructibles();
    this.updateRevive(dt);
    this.updateShieldPush(dt);
    particles.update(dt,plats);
    this.updateMode(dt);
    this.updateCamera();
    for(let i=this.lights.length-1;i>=0;i--){ this.lights[i].life-=dt; if(this.lights[i].life<=0) this.lights.splice(i,1); }
    if(net.available && net.isHost){ this.netTick-=dt; if(this.netTick<=0){ this.netTick=0.05; net.broadcast({map:this.map.id,mode:this.mode,players:this.players.map(p=>({id:p.id,x:p.x,y:p.y,vx:p.vx,vy:p.vy,hp:p.hp,alive:p.alive,aim:p.aim,name:p.name,team:p.team,kills:p.kills,deaths:p.deaths,score:p.score,weapon:p.weapon.id})),bullets:this.bullets.map(b=>({x:b.x,y:b.y})),time:this.time}); } }
    if(this.ui && !this.demo) this.ui.updateHUD(this);
    if(!this.demo && this.elapsed>this.timeLimit) this.endGame();
    if(!this.demo && this.players.some(p=>p.kills>=this.scoreLimit) && (this.mode==="ffa"||this.mode==="tdm")) this.endGame();
  }
  buildPlatforms(dt){
    const plats=[...this.map.platforms];
    for(const m of this.platMoving){ const ph=this.time*(m.speed/60); const nx=m._x+Math.sin(ph)*(m.dx||0), ny=m._y+Math.sin(ph)*(m.dy||0); const ddx=nx-m.x, ddy=ny-m.y; m.x=nx; m.y=ny;
      for(const p of this.players){ if(p.alive && Math.abs(p.y+p.h-m.y)<8 && p.x+p.w>m.x && p.x<m.x+m.w){ p.x+=ddx; p.y+=ddy; } }
      plats.push(m); }
    for(const d of this.destructibles) plats.push(d);
    return plats;
  }
  updateLocalInput(dt){
    if(!this.local || !this.local.alive || this.demo) return;
    const L=this.local, inp=this.input;
    const ax=inp.axis();
    const aim=inp.aimAxis();
    let aimX=1, aimY=0;
    if(aim.active){ aimX=aim.x; aimY=aim.y; const l=Math.hypot(aimX,aimY)||1; aimX/=l; aimY/=l; }
    else { const wx=this.cam.x+inp.mouse.x, wy=this.cam.y+inp.mouse.y; aimX=wx-L.cx; aimY=wy-L.cy; const l=Math.hypot(aimX,aimY)||1; aimX/=l; aimY/=l; }
    // double-tap dash
    let dash=0; if(Math.abs(ax.x)>0.5){ const dir=Math.sign(ax.x); if(L.tapDir===dir && this.time-L.tapT<0.28) dash=dir; if(dir!==L.tapDir){ L.tapDir=dir; L.tapT=this.time; } }
    const shieldW=!!L.weapon.shield;
    L.shieldUp=shieldW && (inp.down("melee")||inp.mouse.rdown);
    L.input={x:ax.x,y:ax.y,fire:inp.fire(),jump:inp.jump(),grenade:!shieldW&&inp.grenadeHeld(),aimX,aimY,dash};
    // grenade cuite
    if(L.input.grenade){ L.cooking=true; L.cook=Math.min(2, L.cook+dt); }
    else if(L.cooking){ this.throwGrenade(L,L.cook); L.cooking=false; L.cook=0; }
    if(inp.down("reload") && L.ammo<L.weapon.mag && L.reloadT<=0 && L.weapon.mag!==Infinity){ L.reloadT=L.weapon.reload; audio.ui(); }
    if(inp.down("melee") && !shieldW) this.melee(L);
    if(inp.down("revive") && !this.players.some(o=>o.down&&o.team===L.team&&Math.hypot(o.cx-L.cx,o.cy-L.cy)<90)) this.tryPickup(L);
    if(inp.down("swap") && !inp.down("left")) L.switchWeapon();
    this.cam.zoom=inp.down("zoom")?2.1:this.baseZoom;
    if(net.available && !net.isHost) net.sendInput({x:ax.x,y:ax.y,fire:L.input.fire,jump:L.input.jump,aimX,aimY});
  }
  updateP2Input(){
    const P2=this.p2; if(!P2||!P2.alive||P2.down||!this.input.secondary) return;
    const s=this.input.secondary();
    let aimX=1,aimY=0;
    if(s.aim){ aimX=s.aim.x; aimY=s.aim.y; }
    else { let best=1e9,tg=null; for(const o of this.players){ if(o===P2||!o.alive||o===this.local) continue; if((this.mode==="tdm"||this.mode==="ctf"||this.mode==="koth")&&o.team===P2.team) continue; const d=Math.hypot(o.cx-P2.cx,o.cy-P2.cy); if(d<best){best=d;tg=o;} }
      if(tg && best<900){ aimX=tg.cx-P2.cx; aimY=tg.cy-P2.cy; } else aimX=P2.face; }
    const l=Math.hypot(aimX,aimY)||1; aimX/=l; aimY/=l;
    P2.input={x:s.x,y:s.y,fire:s.fire,jump:s.jump,grenade:false,aimX,aimY,dash:0};
    if(s.melee) this.melee(P2);
    if(s.reload && P2.ammo<P2.weapon.mag && P2.reloadT<=0) P2.reloadT=P2.weapon.reload;
    if(s.swap) P2.switchWeapon();
  }
  updateShieldPush(dt){
    const p=this.local; if(!p||!p.alive||!p.shieldUp) return;
    for(const o of this.players){ if(o===p||!o.alive||o.down) continue;
      if((this.mode==="tdm"||this.mode==="ctf"||this.mode==="koth")&&o.team===p.team) continue;
      const d=Math.hypot(o.cx-p.cx,o.cy-p.cy);
      if(d<46){ const a=Math.atan2(o.cy-p.cy,o.cx-p.cx); const facing=Math.abs(((a-p.aim+Math.PI*3)%(Math.PI*2))-Math.PI)<1.4;
        if(facing){ o.vx+=Math.cos(a)*520; o.vy-=160; o.takeDamage(6,p); this.cam.shake=Math.min(12,this.cam.shake+3); if(o.hp<=0) this.onKill(p,o,"CHARGE !"); } } }
  }
  tryPickup(p){
    let best=null,bd=90;
    for(const ws of this.weaponSpawns){ if(ws.taken) continue; const d=Math.hypot(p.cx-ws.x,p.cy-ws.y); if(d<bd){ bd=d; best=ws; } }
    if(best){ p.giveWeapon(best.id); best.taken=true; best.respawn=10; audio.pickup(); this.ui?.toast("Arme: "+WEAPONS[best.id].name); return true; }
    return false;
  }
  updatePickups(dt){
    for(const ws of this.weaponSpawns){ if(ws.respawn>0){ ws.respawn-=dt; if(ws.respawn<=0) ws.taken=false; } if(ws.taken) continue;
      for(const p of this.players){ if(p.alive && Math.hypot(p.cx-ws.x,p.cy-ws.y)<48){ const before=p.weapon.id; p.giveWeapon(ws.id);
          if(p===this.local) audio.pickup(); if(p===this.local||p.isP2) this.ui?.toast("Arme: "+WEAPONS[ws.id].name);
          ws.taken=true; ws.respawn=10; particles.burst(ws.x,ws.y,10,"#f1c40f",200,0.4,4); break; } } }
  }
  updateDestructibles(){
    for(let i=this.destructibles.length-1;i>=0;i--){ const d=this.destructibles[i];
      for(const bl of this.bullets){ if(bl.x>d.x&&bl.x<d.x+d.w&&bl.y>d.y&&bl.y<d.y+d.h){ d.hp-=bl.dmg; bl.dead=true;
          if(d.hp<=0){ particles.burst(d.x+d.w/2,d.y+d.h/2,24,"#8d6e63",320,0.7,6); this.lights.push({x:d.x+d.w/2,y:d.y+d.h/2,r:140,life:0.3,max:0.3,color:"#f1c40f"}); this.destructibles.splice(i,1); this.ui?.toast("Mur secret détruit !"); audio.explosion(); break; } } }
      if(i<this.destructibles.length && this.destructibles[i]!==d) continue; }
    for(let i=this.bullets.length-1;i>=0;i--) if(this.bullets[i].dead) this.bullets.splice(i,1);
  }
  updateRevive(dt){
    for(const p of this.players){ if(!p.down) continue; p.reviveT=p.reviveT||0;
      const helper=this.players.find(o=>o!==p&&o.alive&&!o.down&&o.team===p.team&&o.team!==0&&Math.hypot(o.cx-p.cx,o.cy-p.cy)<80&&(o.isBot||o.isP2||this.input.down("revive")));
      if(helper){ p.reviveT+=dt; if(p.reviveT>1.2){ p.down=false; p.downT=0; p.hp=60; p.reviveT=0; particles.text(p.cx,p.y-40,"RÉANIMÉ !","#2ed573",18); audio.pickup(); } }
      else p.reviveT=Math.max(0,p.reviveT-dt);
    }
  }
  updateCamera(){
    const follow=(cam,focus)=>{ if(!focus) return; const lead=focus.alive?110:0;
      const tx=focus.cx+Math.cos(focus.aim||0)*lead-cam.w/2/cam.zoom, ty=focus.cy+Math.sin(focus.aim||0)*lead*0.5-cam.h/2/cam.zoom;
      cam.x+=(tx-cam.x)*0.12; cam.y+=(ty-cam.y)*0.12;
      cam.x=Math.max(0,Math.min(this.map.w-cam.w/cam.zoom,cam.x)); cam.y=Math.max(0,Math.min(this.map.h-cam.h/cam.zoom,cam.y)); cam.shake=Math.max(0,cam.shake-0.5); };
    follow(this.cam,this.demo?(this.local||this.players[0]):this.local);
    if(this.split&&this.p2) follow(this.cam2,this.p2);
  }
  handleWeapon(p,dt){
    const w=p.weapon;
    if(w.shield) return;
    if(p.warmup>0){ p.warmup-=dt; if(p.warmup<=0) p.cool=0; }
    if(p.reloadT>0){ if(p.ammo>=w.mag) p.reloadT=0; return; }
    if(p.input.grenade && p.isBot){ if(Math.random()<0.02) this.throwGrenade(p,0.5); }
    if(!p.input.fire) return;
    if(p.ammo<=0){ if(w.mag!==Infinity) p.reloadT=w.reload; return; }
    if(w.warmup && p.ammo===w.mag && p.warmup<=0 && p.cool<=0 && !p.warmupDone){ p.warmup=w.warmup; p.cool=w.warmup; p.warmupDone=true; return; }
    if(p.cool>0) return;
    const hands=(p.dual&&p.weapon2&&w.dual)?[-11,11]:[0];
    p.cool=w.rate; p.ammo=Math.max(0,p.ammo-hands.length); p.shots+=w.pellets*hands.length;
    const isLocal=p===this.local;
    const pan=isLocal?0:Math.max(-1,Math.min(1,(p.cx-this.local.cx)/600)), dist=isLocal?0:Math.abs(p.cx-this.local.cx);
    audio.shoot(w.sound,pan,dist); if(isLocal||p.isP2) this.input.rumble(0.3,60);
    this.cam.shake=Math.min(22,this.cam.shake+w.shake*(isLocal?1:0.35));
    if(isLocal||p.isP2) this.lights.push({x:p.cx+Math.cos(p.aim)*30,y:p.cy+Math.sin(p.aim)*30,r:110,life:0.09,max:0.09,color:"#ffd166"});
    // recul propulsif (Spas / RPG propulsent le tireur)
    const push=w.recoil*8*0.35; p.vx-=Math.cos(p.aim)*push; p.vy-=Math.sin(p.aim)*push;
    particles.shell(p.cx+Math.cos(p.aim)*20,p.cy+Math.sin(p.aim)*20,-Math.sin(p.aim)*120,-150);
    for(const off of hands){ const px=p.cx+Math.cos(p.aim)*26-Math.sin(p.aim)*off, py=p.cy+Math.sin(p.aim)*26+Math.cos(p.aim)*off;
      for(let i=0;i<w.pellets;i++){ const a=p.aim+w.spread*(Math.random()-0.5)*2; const spd=w.speed*(0.9+Math.random()*0.2);
        this.bullets.push({x:px,y:py,vx:Math.cos(a)*spd+p.vx*0.3,vy:Math.sin(a)*spd+p.vy*0.3,dmg:w.dmg,owner:p,life:w.fire?0.5:1.7,pierce:w.pierce,bounce:w.bounce||0,fire:w.fire,slow:w.slow,rocket:!!w.explosive,hitSet:new Set(),near:false});
      }
    }
    if(w.fire) particles.flame(p.cx+Math.cos(p.aim)*30,p.cy+Math.sin(p.aim)*30,3);
    if(w.explosive){ particles.smoke(p.cx,p.cy,6); this.bullets[this.bullets.length-1].rocket=true; }
    if(p.ammo<=0 && w.mag!==Infinity) p.reloadT=w.reload;
  }
  throwGrenade(p,cook=0){ if(p.grenadeCd>0) return; p.grenadeCd=0.6; const w=WEAPONS.grenade;
    this.grenades.push({x:p.cx,y:p.cy,vx:Math.cos(p.aim)*w.speed+p.vx*0.4,vy:Math.sin(p.aim)*w.speed-120,owner:p,life:Math.max(0.3,2.2-cook),type:Math.random()<0.2?"emp":Math.random()<0.15?"gas":"frag"}); audio.shoot("grenade"); }
  melee(p){ if(p.cool>0) return; p.cool=0.4; p.expr="scream"; audio.shoot("ripper"); this.cam.shake=Math.min(14,this.cam.shake+5);
    for(const o of this.players){ if(o!==p&&o.alive&&!o.down&&Math.hypot(o.cx-p.cx,o.cy-p.cy)<58){ if(this.mode==="tdm"&&o.team===p.team) continue; o.takeDamage(35,p,{crit:true}); o.vx+=Math.cos(p.aim)*380; o.vy-=120; this.hitstop=0.03; if(o.hp<=0) this.onKill(p,o,"HUMILIATION!"); } } }
  explode(x,y,radius,owner){
    const isNearLocal=this.local?Math.hypot(this.local.cx-x,this.local.cy-y)<1200:false;
    audio.explosion(isNearLocal?Math.max(-1,Math.min(1,(x-this.local.cx)/500)):0,isNearLocal?Math.hypot(this.local.cx-x,this.local.cy-y):9999);
    this.cam.shake=Math.min(26,this.cam.shake+14); if(this.local&&Math.hypot(this.local.cx-x,this.local.cy-y)<400) this.input.rumble(0.85,220);
    particles.burst(x,y,24,"#ff6b35",520,0.8,5); particles.burst(x,y,12,"#f1c40f",420,0.6,4); particles.smoke(x,y,9);
    this.lights.push({x,y,r:radius*2,life:0.4,max:0.4,color:"#ff8c42"});
    for(const p of this.players){ if(!p.alive) continue; const d=Math.hypot(p.cx-x,p.cy-y)||1; if(d<radius){ const dmg=Math.round(90*(1-d/radius)); p.vx+=(p.cx-x)/d*520; p.vy+=(p.cy-y)/d*520-200; p.takeDamage(dmg,owner); if(p.hp<=0) this.onKill(owner,p); } }
    for(const b of this.barrels){ if(b.alive&&Math.hypot(b.x-x,b.y-y)<radius){ b.alive=false; this.timeouts=this.timeouts||[]; this.timeouts.push({t:0.08,x:b.x,y:b.y,owner}); } }
    if(owner&&owner.alive&&Math.hypot(owner.cx-x,owner.cy-y)<radius*0.8) owner.vy-=380; // rocket jump
  }
  onKill(killer,victim,extra){
    if(victim.down) return;
    if(killer&&killer!==victim){ audio.kill(); killer.streak++; killer.bestStreak=Math.max(killer.bestStreak,killer.streak);
      const m=extra?extra:killer.streak>=6?"RAMPAGE!":killer.streak>=4?"UNSTOPPABLE!":killer.streak>=2?"DOUBLE KILL!":"";
      if(m){ particles.text(victim.cx,victim.cy-60,m,"#f1c40f",26); audio.announce(m); }
      if(this.mode==="tdm"&&killer.team) this.teamScore[killer.team]++;
    }
    if(this.mode==="tdm"&&victim.team){ victim.down=true; victim.downT=8; victim.hp=30; victim.alive=true; victim.expr="hurt"; this.ui?.toast(victim.name+" est à terre — réanimez-le !"); }
  }
  updateBullets(dt,plats){
    for(let i=this.bullets.length-1;i>=0;i--){ const b=this.bullets[i]; b.life-=dt;
      if(b.life<=0){ if(b.rocket) this.explode(b.x,b.y,130,b.owner); this.bullets.splice(i,1); continue; }
      b.x+=b.vx*dt; b.y+=b.vy*dt;
      if(b.rocket) particles.smoke(b.x,b.y,1);
      if(b.fire) particles.flame(b.x,b.y,1);
      // near-miss
      if(this.local && !b.near && b.owner!==this.local && Math.hypot(b.x-this.local.cx,b.y-this.local.cy)<42){ b.near=true; audio.nearMiss(); particles.text(this.local.cx,this.local.y-20,"!","#fff",14); }
      let hitWall=false; for(const p of plats){ if(b.x>p.x&&b.x<p.x+p.w&&b.y>p.y&&b.y<p.y+p.h){ hitWall=true; break; } }
      if(hitWall){ if(b.bounce>0){ b.bounce--; b.vx*=-0.85; b.vy*=-0.85; b.x+=b.vx*dt*3; b.y+=b.vy*dt*3; particles.burst(b.x,b.y,5,"#f1c40f",180,0.3,3); audio.shoot("taser",0,400); }
        else { if(b.rocket) this.explode(b.x,b.y,130,b.owner); else { particles.burst(b.x,b.y,4,"#f1c40f",140,0.25,3); particles.smoke(b.x,b.y,1); } this.bullets.splice(i,1); continue; } }
      let dead=false;
      for(const p of this.players){ if(!p.alive||p.down||p===b.owner||b.hitSet.has(p.id)) continue; if(this.mode==="tdm"&&p.team===b.owner.team) continue;
        if(b.x>p.x&&b.x<p.x+p.w&&b.y>p.y&&b.y<p.y+p.h){ b.hitSet.add(p.id);
          if(b.rocket){ this.explode(b.x,b.y,130,b.owner); dead=true; break; }
          if(b.fire){ p.burnT=3; p.takeDamage(b.dmg,b.owner); }
          else if(b.slow){ p.slowT=b.slow; p.takeDamage(b.dmg,b.owner); }
          else { const crit=Math.random()<0.12; p.takeDamage(crit?b.dmg*2:b.dmg,b.owner,{crit}); if(crit) this.hitstop=0.03; }
          if(p.hp<=0) this.onKill(b.owner,p); if(p.isLocal) audio.hurt();
          if(!b.pierce){ dead=true; break; } } }
      if(dead){ this.bullets.splice(i,1); continue; }
      if(b.x<0||b.x>this.map.w||b.y<0||b.y>this.map.h) this.bullets.splice(i,1);
    }
  }
  updateGrenades(dt,plats=[]) {
    for(let i=this.grenades.length-1;i>=0;i--){ const g=this.grenades[i]; g.life-=dt; g.vy+=900*dt; g.x+=g.vx*dt; g.y+=g.vy*dt;
      for(const p of plats){ if(g.x>p.x&&g.x<p.x+p.w&&g.y>p.y&&g.y<p.y+p.h){ g.y=p.y-8; g.vy*=-0.5; g.vx*=0.7; if(Math.abs(g.vy)<40) g.vy=0; } }
      if(g.life<=0){ if(g.type==="emp"){ for(const p of this.players){ if(Math.hypot(p.cx-g.x,p.cy-g.y)<180) p.empT=4; } particles.burst(g.x,g.y,26,"#00cec9",360,0.7,5); this.lights.push({x:g.x,y:g.y,r:260,life:0.4,max:0.4,color:"#00cec9"}); audio.explosion(); }
        else if(g.type==="gas"){ particles.burst(g.x,g.y,22,"#2ed573",220,1.4,8); for(const p of this.players){ if(Math.hypot(p.cx-g.x,p.cy-g.y)<150){ p.slowT=3; p.takeDamage(20,g.owner); if(p.hp<=0) this.onKill(g.owner,p); } } }
        else this.explode(g.x,g.y,110,g.owner); this.grenades.splice(i,1); } }
  }
  updateMode(dt){
    if(this.mode==="ctf"){ const f=this.flag;
      if(!f.carrier){ for(const p of this.players){ if(p.alive&&!p.down&&Math.hypot(p.cx-f.x,p.cy-f.y)<42){ f.carrier=p; p.hasFlag=true; if(!p.weapon.dual) p.giveWeapon("deagle"); p.giveWeapon("deagle"); this.ui?.toast(p.name+" a le drapeau !"); } } }
      else { const c=f.carrier; f.x=c.cx; f.y=c.cy-34; particles.burst(c.cx,c.cy,1,"#f1c40f",40,0.5,4);
        if(!c.alive||c.down){ c.hasFlag=false; f.carrier=null; }
        else if(c.team===1 && c.cx<220){ this.teamScore[1]++; this.ui?.toast("DRAPEAU CAPTURÉ !"); audio.announce("Capture du drapeau"); c.hasFlag=false; f.carrier=null; f.x=this.map.w/2; f.y=this.map.h/2; }
        else if(c.team===2 && c.cx>this.map.w-220){ this.teamScore[2]++; this.ui?.toast("L'ennemi a capturé le drapeau !"); c.hasFlag=false; f.carrier=null; f.x=this.map.w/2; f.y=this.map.h/2; }
        else if(c.team===0){ this.teamScore[1]++; c.hasFlag=false; f.carrier=null; f.x=this.map.w/2; f.y=this.map.h/2; } }
      if(this.teamScore[1]>=3||this.teamScore[2]>=3){ this.endGame(); return; }
    }
    if(this.mode==="koth"){ const h=this.hill; h.t-=dt;
      if(h.t<=0){ h.t=45; h.x=200+Math.random()*(this.map.w-400); h.y=200+Math.random()*(this.map.h-500); h.team=0; this.ui?.toast("Nouvelle colline !"); }
      let c1=0,c2=0; for(const p of this.players){ if(p.alive&&!p.down&&Math.hypot(p.cx-h.x,p.cy-h.y)<h.r){ if(p.team===1)c1++; if(p.team===2)c2++; } }
      if(this.local&&this.local.team===0){ if(Math.hypot(this.local.cx-h.x,this.local.cy-h.y)<h.r) c1++; }
      if(c1>c2){ h.team=1; this.kothScore[1]+=dt*2; } else if(c2>c1){ h.team=2; this.kothScore[2]+=dt*2; }
      if(this.kothScore[1]>=100||this.kothScore[2]>=100){ this.endGame(); return; }
    }
    if(this.mode==="survival"){ const alive=this.enemies.filter(e=>e.alive).length;
      if(alive===0 && this.waveT<=0){ this.wave++; this.waveT=3; }
      if(this.waveT>0){ this.waveT-=dt; if(this.waveT<=0) this.spawnWave(); } }
    if(this.mode==="tdm"){ if(this.teamScore[1]>=this.scoreLimit||this.teamScore[2]>=this.scoreLimit){ this.endGame(); return; } }
    if(this.timeouts) for(let i=this.timeouts.length-1;i>=0;i--){ const t=this.timeouts[i]; t.t-=dt; if(t.t<=0){ this.timeouts.splice(i,1); this.explode(t.x,t.y,120,t.owner); } }
  }
  showEmote(p,e){ if(!p) return; p.emote=e||EMOTES[Math.floor(Math.random()*EMOTES.length)]; p.emoteT=2.5; audio.laugh(); net.sendEmote(p.emote,p.id,p.name); }
  endGame(){ if(!this.running||this.finished) return; this.finished=true; this.running=false; audio.setJet(false);
    const sorted=[...this.players].sort((a,b)=>b.kills-a.kills||b.score-a.score); const mvp=sorted[0]; if(this.onEnd) this.onEnd(sorted,mvp,this); }
  // ---------- RENDU ----------
  render(){
    const ctx=this.ctx; ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle="#0b0f19"; ctx.fillRect(0,0,this.canvas.width,this.canvas.height);
    if(this.split && this.p2){
      this.renderView(this.cam,{x:0,y:0,w:this.canvas.width,h:this.canvas.height/2},true);
      this.renderView(this.cam2,{x:0,y:this.canvas.height/2,w:this.canvas.width,h:this.canvas.height/2},false);
      this.drawHUDOverlay(ctx,true);
    } else {
      this.renderView(this.cam,{x:0,y:0,w:this.canvas.width,h:this.canvas.height},true);
      this.drawHUDOverlay(ctx,false);
    }
  }
  palette(){
    const id=this.map.id;
    if(id==="catacombs") return {body:"#4a3728",edge:"#241a12",top:"#6d5540",accent:"#8d6e63",mode:"stone"};
    if(id==="hightower") return {body:"#8b9899",edge:"#495456",top:"#cfd8d9",accent:"#7f8c8d",mode:"metal"};
    if(id==="volcano") return {body:"#3f3f46",edge:"#18181b",top:"#f39c12",accent:"#e67e22",mode:"metal"};
    return {body:"#6b7c5e",edge:"#3a4632",top:"#8bc34a",accent:"#55663f",mode:"grass"};
  }
  drawSky(ctx,vp){
    const map=this.map, id=map.id;
    const g=ctx.createLinearGradient(0,vp.y,0,vp.y+vp.h);
    if(id==="catacombs"){ g.addColorStop(0,"#120f1c"); g.addColorStop(1,"#2b1f17"); }
    else if(id==="volcano"){ g.addColorStop(0,"#1a0f0b"); g.addColorStop(0.55,"#6e2a12"); g.addColorStop(1,"#d95f24"); }
    else if(id==="hightower"){ g.addColorStop(0,"#6ec6ff"); g.addColorStop(0.6,"#b6e3ff"); g.addColorStop(1,"#ffe9a8"); }
    else { g.addColorStop(0,"#5fb0e8"); g.addColorStop(0.55,"#a8ddf5"); g.addColorStop(1,"#e6f7ff"); }
    ctx.fillStyle=g; ctx.fillRect(vp.x,vp.y,vp.w,vp.h);
    // soleil / lune
    if(id!=="catacombs"){
      const sx=vp.x+vp.w*0.78, sy=vp.y+vp.h*0.16;
      const rg=ctx.createRadialGradient(sx,sy,4,sx,sy,id==="volcano"?90:70);
      rg.addColorStop(0,id==="volcano"?"rgba(255,190,90,0.95)":"rgba(255,247,200,0.95)");
      rg.addColorStop(1,"rgba(255,247,200,0)");
      ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(sx,sy,id==="volcano"?90:70,0,Math.PI*2); ctx.fill();
    }
    // nuages parallaxe
    if(id!=="catacombs"){
      const off=(this.cam.x*0.25)%1600;
      for(let i=0;i<6;i++){
        const cx=vp.x+((i*260+this.time*8-off)%1600)-100, cy=vp.y+50+((i*47)%150);
        const a=id==="volcano"?0.10:0.55;
        ctx.fillStyle=`rgba(255,255,255,${a})`;
        ctx.beginPath(); ctx.arc(cx,cy,26,0,Math.PI*2); ctx.arc(cx+26,cy+6,20,0,Math.PI*2); ctx.arc(cx-26,cy+8,18,0,Math.PI*2); ctx.fill();
      }
    }
    // collines / silhouettes lointaines
    const off2=(this.cam.x*0.4);
    ctx.fillStyle=id==="volcano"?"rgba(60,20,10,0.75)":id==="catacombs"?"rgba(20,14,24,0.9)":id==="hightower"?"rgba(120,170,200,0.55)":"rgba(120,170,140,0.55)";
    for(let i=-1;i<6;i++){ const bx=vp.x+(i*340)-((off2)%340), by=vp.y+vp.h*0.72;
      ctx.beginPath(); ctx.moveTo(bx-40,by+vp.h*0.3); ctx.quadraticCurveTo(bx+120,by-vp.h*0.22,bx+300,by+vp.h*0.3); ctx.fill(); }
  }
  drawPlatform(ctx,p,pal){
    const r=Math.min(10,p.h/2);
    const rr=(x,y,w,h,rad)=>{ rad=Math.min(rad,w/2,h/2); ctx.beginPath(); ctx.moveTo(x+rad,y); ctx.lineTo(x+w-rad,y); ctx.quadraticCurveTo(x+w,y,x+w,y+rad); ctx.lineTo(x+w,y+h-rad); ctx.quadraticCurveTo(x+w,y+h,x+w-rad,y+h); ctx.lineTo(x+rad,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-rad); ctx.lineTo(x,y+rad); ctx.quadraticCurveTo(x,y,x+rad,y); ctx.closePath(); };
    ctx.fillStyle="rgba(0,0,0,0.22)"; rr(p.x+4,p.y+6,p.w,p.h,r); ctx.fill();
    ctx.fillStyle=pal.body; rr(p.x,p.y,p.w,p.h,r); ctx.fill();
    ctx.strokeStyle=pal.edge; ctx.lineWidth=3; ctx.stroke();
    ctx.fillStyle=pal.top; rr(p.x+3,p.y+3,p.w-6,Math.max(6,p.h*0.28),r*0.6); ctx.fill();
    if(pal.mode==="grass"){ ctx.strokeStyle="rgba(40,60,30,0.35)"; ctx.lineWidth=2; ctx.beginPath();
      for(let x=p.x+12;x<p.x+p.w-8;x+=26){ ctx.moveTo(x,p.y+4); ctx.lineTo(x+3,p.y-7); ctx.moveTo(x+6,p.y+4); ctx.lineTo(x+7,p.y-4); } ctx.stroke(); }
    else if(pal.mode==="stone"){ ctx.strokeStyle="rgba(0,0,0,0.3)"; ctx.lineWidth=2;
      for(let x=p.x+28;x<p.x+p.w-8;x+=48){ ctx.beginPath(); ctx.moveTo(x,p.y+4); ctx.lineTo(x,p.y+p.h-2); ctx.stroke(); }
      ctx.strokeStyle="rgba(255,255,255,0.06)"; for(let y=p.y+12;y<p.y+p.h;y+=16){ ctx.beginPath(); ctx.moveTo(p.x+4,y); ctx.lineTo(p.x+p.w-4,y); ctx.stroke(); } }
    else { ctx.fillStyle="rgba(255,255,255,0.12)"; for(let x=p.x+10;x<p.x+p.w-10;x+=34){ ctx.beginPath(); ctx.arc(x,p.y+p.h*0.65,2.2,0,Math.PI*2); ctx.fill(); }
      ctx.fillStyle=pal.accent; ctx.fillRect(p.x+3,p.y+p.h-6,p.w-6,3); }
  }
  renderView(cam,vp,isPrimary){
    const ctx=this.ctx, map=this.map, zoom=cam.zoom;
    const shx=(Math.random()-0.5)*cam.shake, shy=(Math.random()-0.5)*cam.shake;
    ctx.save(); ctx.beginPath(); ctx.rect(vp.x,vp.y,vp.w,vp.h); ctx.clip(); ctx.translate(vp.x,vp.y);
    this.drawSky(ctx,{x:0,y:0,w:vp.w,h:vp.h});
    ctx.save(); ctx.scale(zoom,zoom); ctx.translate(-cam.x+shx,-cam.y+shy);
    const pal=this.palette();
    const view={x:cam.x-60,y:cam.y-60,w:vp.w/zoom+120,h:vp.h/zoom+120};
    // décor de fond
    if(map.decor==="towers"){ ctx.fillStyle="rgba(93,109,126,0.9)"; ctx.fillRect(300,900,60,420); ctx.fillRect(2040,900,60,420); ctx.fillStyle="#f39c12"; ctx.fillRect(286,876,88,22); ctx.fillRect(2026,876,88,22); ctx.fillStyle="rgba(0,0,0,0.25)"; ctx.fillRect(300,960,60,10); ctx.fillRect(2040,960,60,10); }
    if(map.decor==="bones"){ ctx.fillStyle="rgba(236,240,241,0.35)"; for(let i=0;i<8;i++){ ctx.beginPath(); ctx.arc(200+i*250,1300,12,0,Math.PI*2); ctx.fill(); } }
    if(map.decor==="lava"){ const lg=ctx.createLinearGradient(0,1280,0,1420); lg.addColorStop(0,"#ffb142"); lg.addColorStop(0.4,"#ff6b35"); lg.addColorStop(1,"#8e1a02");
      ctx.fillStyle=lg; ctx.fillRect(800,1300,800,120);
      ctx.fillStyle="rgba(255,220,120,0.5)"; for(let i=0;i<12;i++){ const bx=820+((i*67+Math.sin(this.time*1.6+i)*14)%760); ctx.fillRect(bx,1310+((i*23)%60),26,4); }
      ctx.fillStyle="rgba(255,120,40,0.10)"; ctx.fillRect(0,900,map.w,520); }
    // plateformes
    for(const p of map.platforms) this.drawPlatform(ctx,p,pal);
    for(const m of this.platMoving){ const mp={...pal,body:map.id==="volcano"?"#7f8c8d":"#95a5a6",top:map.id==="volcano"?"#f39c12":"#dfe6e9",edge:"#3d4a4c"}; this.drawPlatform(ctx,m,mp); }
    // ventilateurs
    if(map.decor==="fans"){ for(const u of map.updrafts){ ctx.fillStyle="#7f8c8d"; ctx.fillRect(u.x,u.y+u.h-24,u.w,24); ctx.save(); ctx.translate(u.x+u.w/2,u.y+u.h-12); ctx.rotate(this.time*6); ctx.fillStyle="#bdc3c7"; ctx.fillRect(-u.w/2,-5,u.w,10); ctx.fillRect(-5,-u.w/2,10,u.w); ctx.restore(); } }
    for(const u of (map.updrafts||[])){ const ug=ctx.createLinearGradient(0,u.y+u.h,0,u.y); ug.addColorStop(0,"rgba(150,240,255,0.22)"); ug.addColorStop(1,"rgba(150,240,255,0)"); ctx.fillStyle=ug; ctx.fillRect(u.x,u.y,u.w,u.h); }
    for(const t of (map.teleporters||[])){ const tg=ctx.createLinearGradient(t.x,t.y,t.x,t.y+t.h); tg.addColorStop(0,"rgba(0,210,255,0.15)"); tg.addColorStop(0.5,"rgba(0,210,255,0.55)"); tg.addColorStop(1,"rgba(0,210,255,0.15)");
      ctx.fillStyle=tg; ctx.fillRect(t.x,t.y,t.w,t.h); ctx.strokeStyle="rgba(180,240,255,0.9)"; ctx.lineWidth=3; ctx.strokeRect(t.x,t.y,t.w,t.h); }
    // objectifs
    if(this.mode==="koth"){ const h=this.hill;
      ctx.fillStyle=h.team===1?"rgba(52,152,219,0.28)":h.team===2?"rgba(231,76,60,0.28)":"rgba(255,255,255,0.16)"; ctx.beginPath(); ctx.arc(h.x,h.y,h.r,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle=h.team===1?"#3498db":h.team===2?"#e74c3c":"#fff"; ctx.lineWidth=4; ctx.setLineDash([12,10]); ctx.beginPath(); ctx.arc(h.x,h.y,h.r,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle="#fff"; ctx.font="bold 30px Arial"; ctx.textAlign="center"; ctx.fillText("👑",h.x,h.y+10); ctx.font="bold 14px Arial"; ctx.fillText(Math.ceil(h.t)+"s",h.x,h.y+46); }
    if(this.mode==="ctf"){ const f=this.flag; ctx.fillStyle="rgba(255,255,255,0.14)"; ctx.beginPath(); ctx.arc(f.x,f.y,46,0,Math.PI*2); ctx.fill(); ctx.font="40px Arial"; ctx.textAlign="center"; ctx.fillText("🚩",f.x,f.y+12); }
    // murs destructibles
    for(const d of this.destructibles){ ctx.fillStyle="#8d6e63"; ctx.fillRect(d.x,d.y,d.w,d.h); ctx.strokeStyle="#4e342e"; ctx.lineWidth=3; ctx.strokeRect(d.x,d.y,d.w,d.h);
      ctx.strokeStyle="rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.moveTo(d.x+10,d.y); ctx.lineTo(d.x+38,d.y+d.h); ctx.lineTo(d.x+d.w-16,d.y+8); ctx.stroke(); }
    // barils
    for(const b of this.barrels){ if(!b.alive) continue; ctx.fillStyle="#c0392b"; ctx.beginPath(); ctx.roundRect?ctx.roundRect(b.x-15,b.y-22,30,40,5):ctx.rect(b.x-15,b.y-22,30,40); ctx.fill(); ctx.strokeStyle="#7f1d13"; ctx.lineWidth=3; ctx.stroke();
      ctx.fillStyle="#7f1d13"; ctx.fillRect(b.x-15,b.y-13,30,4); ctx.fillRect(b.x-15,b.y+8,30,4); ctx.fillStyle="#fff"; ctx.font="bold 15px Arial"; ctx.textAlign="center"; ctx.fillText("!",b.x,b.y+3); }
    // armes au sol
    for(const ws of this.weaponSpawns){ if(ws.taken) continue; const bob=Math.sin(this.time*3+ws.x*0.1)*4;
      const glow=ctx.createRadialGradient(ws.x,ws.y+bob,2,ws.x,ws.y+bob,34); glow.addColorStop(0,"rgba(241,196,15,0.55)"); glow.addColorStop(1,"rgba(241,196,15,0)");
      ctx.fillStyle=glow; ctx.beginPath(); ctx.arc(ws.x,ws.y+bob,34,0,Math.PI*2); ctx.fill();
      ctx.fillStyle="#f1c40f"; ctx.strokeStyle="#8d6a00"; ctx.lineWidth=2.5; ctx.beginPath(); ctx.rect(ws.x-20,ws.y-9+bob,40,18); ctx.fill(); ctx.stroke();
      ctx.fillStyle="#241a00"; ctx.font="bold 10px Arial"; ctx.textAlign="center"; ctx.fillText(WEAPONS[ws.id].name.split(" ")[0],ws.x,ws.y+3+bob); }
    // projectiles
    for(const b of this.bullets){ if(b.rocket){ ctx.fillStyle="#e74c3c"; ctx.beginPath(); ctx.arc(b.x,b.y,7,0,Math.PI*2); ctx.fill(); ctx.fillStyle="#ffd166"; ctx.beginPath(); ctx.arc(b.x,b.y,3,0,Math.PI*2); ctx.fill(); }
      else { const a=Math.atan2(b.vy,b.vx); ctx.save(); ctx.translate(b.x,b.y); ctx.rotate(a); ctx.fillStyle=b.fire?"#ff6b35":b.slow?"#00cec9":"#ffe066"; ctx.fillRect(-9,-1.8,18,3.6); if(b.pierce){ ctx.fillStyle="rgba(255,71,87,0.7)"; ctx.fillRect(-44,-1.2,44,2.4); } ctx.restore(); } }
    for(const g of this.grenades){ ctx.fillStyle="#27ae60"; ctx.beginPath(); ctx.arc(g.x,g.y,7,0,Math.PI*2); ctx.fill(); ctx.strokeStyle="#145a32"; ctx.lineWidth=2; ctx.stroke(); ctx.fillStyle=g.life<0.5?"#ff4757":"#fff"; ctx.beginPath(); ctx.arc(g.x,g.y,3,0,Math.PI*2); ctx.fill(); }
    particles.draw(ctx,{x:view.x,y:view.y,w:view.w,h:view.h,cull:true});
    // éclairage dynamique
    if(map.id==="catacombs"){
      ctx.fillStyle="rgba(2,2,10,0.42)"; ctx.fillRect(view.x,view.y,view.w,view.h);
      ctx.globalCompositeOperation="lighter";
      const srcs=[...this.lights];
      if(this.local&&this.local.alive) srcs.push({x:this.local.cx,y:this.local.cy,r:320,life:1,max:1,color:"#ffcf80"});
      for(const l of srcs){ const g2=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,l.r); const a=Math.max(0,l.life/l.max)*0.8;
        g2.addColorStop(0,`rgba(255,200,120,${a})`); g2.addColorStop(0.55,`rgba(255,150,60,${a*0.32})`); g2.addColorStop(1,"rgba(0,0,0,0)");
        ctx.fillStyle=g2; ctx.beginPath(); ctx.arc(l.x,l.y,l.r,0,Math.PI*2); ctx.fill(); }
      ctx.globalCompositeOperation="source-over";
    }
    // joueurs (toujours lisibles, au-dessus des effets)
    for(const p of this.players) p.draw(ctx,view);
    // laser sniper
    for(const p of this.players){ if(!p.alive||!p.weapon.zoom) continue; ctx.strokeStyle=p.isLocal?"rgba(255,71,87,0.55)":"rgba(255,71,87,0.3)"; ctx.lineWidth=1.5; ctx.setLineDash([10,10]); ctx.beginPath(); ctx.moveTo(p.cx,p.cy); ctx.lineTo(p.cx+Math.cos(p.aim)*900,p.cy+Math.sin(p.aim)*900); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
    // vignette
    const vg=ctx.createRadialGradient(vp.w/2,vp.h/2,Math.min(vp.w,vp.h)*0.35,vp.w/2,vp.h/2,Math.max(vp.w,vp.h)*0.75);
    vg.addColorStop(0,"rgba(0,0,0,0)"); vg.addColorStop(1,"rgba(0,0,0,0.35)");
    ctx.fillStyle=vg; ctx.fillRect(0,0,vp.w,vp.h);
    ctx.restore();
  }
  drawHUDOverlay(ctx,split){
    const w=this.canvas.width,h=this.canvas.height;
    if(split){ ctx.fillStyle="#0b0f19"; ctx.fillRect(0,h/2-4,w,8); ctx.fillStyle="#f1c40f"; ctx.font="bold 13px Arial"; ctx.textAlign="left"; ctx.fillText("J1",10,h/2-12); ctx.fillText("J2",10,h/2+22); }
    if(!this.demo&&this.local&&this.local.alive){
      const vh=split?h/2:h;
      const mx=this.input.mouse.x, my=Math.min(this.input.mouse.y, vh-6);
      const spread=7+(this.local.weapon.recoil||0)+Math.min(16,Math.hypot(this.local.vx,this.local.vy)/90);
      ctx.strokeStyle="rgba(255,255,255,0.95)"; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(mx,my,spread,0,Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx-18,my); ctx.lineTo(mx-8,my); ctx.moveTo(mx+8,my); ctx.lineTo(mx+18,my); ctx.moveTo(mx,my-18); ctx.lineTo(mx,my-8); ctx.moveTo(mx,my+8); ctx.lineTo(mx,my+18); ctx.stroke();
      ctx.fillStyle="#ff4757"; ctx.fillRect(mx-1.5,my-1.5,3,3);
    }
    this.drawMinimap(ctx);
  }
  drawMinimap(ctx){ const mw=176,mh=104,mx=this.canvas.width-mw-16,my=16;
    ctx.fillStyle="rgba(8,12,22,0.62)"; ctx.beginPath(); ctx.roundRect?ctx.roundRect(mx,my,mw,mh,10):ctx.rect(mx,my,mw,mh); ctx.fill();
    ctx.strokeStyle="rgba(255,255,255,0.75)"; ctx.lineWidth=2; ctx.stroke();
    const sx=(mw-8)/this.map.w, sy=(mh-8)/this.map.h; const ox=mx+4, oy=my+4;
    ctx.fillStyle="rgba(255,255,255,0.28)"; for(const p of this.map.platforms) ctx.fillRect(ox+p.x*sx,oy+p.y*sy,Math.max(1,p.w*sx),Math.max(1,p.h*sy));
    if(this.mode==="koth"){ ctx.strokeStyle="#f1c40f"; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(ox+this.hill.x*sx,oy+this.hill.y*sy,Math.max(4,this.hill.r*sx),0,Math.PI*2); ctx.stroke(); }
    if(this.mode==="ctf"){ ctx.fillStyle="#f1c40f"; ctx.fillRect(ox+this.flag.x*sx-2,oy+this.flag.y*sy-2,4,4); }
    for(const p of this.players){ if(!p.alive) continue; ctx.fillStyle=p.isLocal?"#2ed573":p.isP2?"#00d2ff":p.team===1?"#3498db":p.team===2?"#e74c3c":"#ff7675";
      ctx.beginPath(); ctx.arc(ox+p.cx*sx,oy+p.cy*sy,3.5,0,Math.PI*2); ctx.fill(); }
  }
}
