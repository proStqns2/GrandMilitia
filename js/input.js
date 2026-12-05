// ===== InputManager: clavier (rebindable), souris, gamepad, tactile dual-stick =====
export const DEFAULT_BINDS = {
  left:["KeyA","KeyQ"], right:["KeyD"], up:["KeyW","KeyZ"], down:["KeyS"],
  jet:["Space"], melee:["KeyF"], reload:["KeyR"], grenade:["KeyG"], swap:["KeyQ"],
  zoom:["ShiftLeft","ShiftRight"], revive:["KeyE"], emote:["KeyT"]
};
const LABELS = { left:"Gauche", right:"Droite", up:"Haut", down:"Bas", jet:"Jetpack", melee:"Mêlée", reload:"Recharger", grenade:"Grenade", swap:"Échanger main", zoom:"Zoom", revive:"Réanimer", emote:"Taunt" };

export class InputManager {
  constructor(canvas){
    this.canvas=canvas; this.p2Mode=false; this.sens=1;
    this.binds={}; for(const k in DEFAULT_BINDS) this.binds[k]=[...DEFAULT_BINDS[k]];
    this.keys={}; this.mouse={x:0,y:0,down:false,rdown:false}; this.padIndex=null;
    this.touch={left:{id:null,x:0,y:0,dx:0,dy:0},right:{id:null,x:0,y:0,dx:0,dy:0}};
    this.capture=null; this.onEmote=null; this.onCaptured=null;
    this._hook();
  }
  loadBinds(saved){ if(!saved) return; for(const k in saved){ if(this.binds[k]) this.binds[k]=saved[k]; } }
  keyLabel(a){ const c=this.binds[a]?.[0]; return c?c.replace("Key","").replace("Arrow","").replace("Left","G").replace("Right","D"):"—"; }
  label(a){ return LABELS[a]||a; }
  setBind(action,code){ this.binds[action]=[code]; if(this.onCaptured) this.onCaptured(action,code); }
  get capturing(){ return this.capture; }
  set captureAction(a){ this.capture=a; }
  bindsInit(){ return { ...this.binds }; }
  _hook(){
    const cap=e=>{ if(this.capture){ e.preventDefault(); this.setBind(this.capture,e.code); this.capture=null; return true; } return false; };
    window.addEventListener("keydown",e=>{
      if(cap(e)) return;
      const ae=document.activeElement, typing=ae && (ae.tagName==="INPUT"||ae.tagName==="TEXTAREA");
      if(typing && e.code!=="Escape" && e.code!=="Enter") return;
      if(e.repeat) { this.keys[e.code]=true; return; }
      this.keys[e.code]=true;
      if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Tab"].includes(e.code)) e.preventDefault();
      if(this.onEmote && this.down("emote")) this.onEmote();
    });
    window.addEventListener("keyup",e=>{ this.keys[e.code]=false; });
    window.addEventListener("blur",()=>{ this.keys={}; this.mouse.down=false; this.mouse.rdown=false; });
    this.canvas.addEventListener("mousemove",e=>{ const r=this.canvas.getBoundingClientRect(); this.mouse.x=e.clientX-r.left; this.mouse.y=e.clientY-r.top; });
    this.canvas.addEventListener("mousedown",e=>{ if(e.button===0) this.mouse.down=true; if(e.button===2) this.mouse.rdown=true; });
    window.addEventListener("mouseup",e=>{ if(e.button===0) this.mouse.down=false; if(e.button===2) this.mouse.rdown=false; });
    this.canvas.addEventListener("contextmenu",e=>e.preventDefault());
    window.addEventListener("gamepadconnected",e=>{ this.padIndex=e.gamepad.index; });
    window.addEventListener("gamepaddisconnected",()=>{ this.padIndex=null; });
    // tactile: 2 sticks flottants
    this.canvas.addEventListener("touchstart",e=>{
      const r=this.canvas.getBoundingClientRect();
      for(const t of e.changedTouches){ const x=t.clientX-r.left,y=t.clientY-r.top;
        if(x<r.width*0.45 && this.touch.left.id===null) this.touch.left={id:t.identifier,x,y,dx:0,dy:0};
        else if(this.touch.right.id===null) this.touch.right={id:t.identifier,x,y,dx:0,dy:0}; }
      e.preventDefault();
    },{passive:false});
    this.canvas.addEventListener("touchmove",e=>{
      const r=this.canvas.getBoundingClientRect();
      for(const t of e.changedTouches){ const x=t.clientX-r.left,y=t.clientY-r.top;
        if(t.identifier===this.touch.left.id){ this.touch.left.dx=Math.max(-70,Math.min(70,x-this.touch.left.x)); this.touch.left.dy=Math.max(-70,Math.min(70,y-this.touch.left.y)); }
        if(t.identifier===this.touch.right.id){ this.touch.right.dx=Math.max(-70,Math.min(70,x-this.touch.right.x)); this.touch.right.dy=Math.max(-70,Math.min(70,y-this.touch.right.y)); } }
      e.preventDefault();
    },{passive:false});
    const end=e=>{ for(const t of e.changedTouches){
      if(t.identifier===this.touch.left.id) this.touch.left={id:null,x:0,y:0,dx:0,dy:0};
      if(t.identifier===this.touch.right.id) this.touch.right={id:null,x:0,y:0,dx:0,dy:0}; } };
    this.canvas.addEventListener("touchend",end); this.canvas.addEventListener("touchcancel",end);
  }
  down(action){ if(this.virtual && this.virtual[action]) return true; const list=this.binds[action]; if(!list) return false; for(const c of list) if(this.keys[c]) return true; return false; }
  pressed(code){ return !!this.keys[code]; }
  get pad(){ if(this.padIndex===null) return null; return navigator.getGamepads?.()[this.padIndex]||null; }
  axis(){
    let x=0,y=0;
    if(this.down("left")) x-=1; if(this.down("right")) x+=1;
    if(this.down("up")) y-=1; if(this.down("down")) y+=1;
    if(this.p2Mode){ // en split-screen, les flèches appartiennent au joueur 2
      const k=this.keys; x=0; y=0;
      if(this.binds.left.some(c=>k[c])) x-=1; if(this.binds.right.some(c=>k[c])) x+=1;
      if(this.binds.up.some(c=>k[c])) y-=1; if(this.binds.down.some(c=>k[c])) y+=1;
    }
    if(this.touch.left.id!==null){ x+=this.touch.left.dx/70; y+=this.touch.left.dy/70; }
    const gp=this.pad;
    if(gp){ const dz=0.18; if(Math.abs(gp.axes[0])>dz) x+=gp.axes[0]; if(Math.abs(gp.axes[1])>dz) y+=gp.axes[1]; }
    return {x:Math.max(-1,Math.min(1,x)), y:Math.max(-1,Math.min(1,y))};
  }
  aimAxis(){
    if(this.touch.right.id!==null && (Math.abs(this.touch.right.dx)>8||Math.abs(this.touch.right.dy)>8)) return {x:this.touch.right.dx/70,y:this.touch.right.dy/70,active:true};
    const gp=this.pad;
    if(gp){ let ax=gp.axes[2]||0, ay=gp.axes[3]||0;
      if(Math.abs(ax)<0.22 && Math.abs(ay)<0.22 && (Math.abs(gp.axes[0])>0.3||Math.abs(gp.axes[1])>0.3)){ ax=gp.axes[0]; ay=gp.axes[1]; }
      if(Math.abs(ax)>0.22||Math.abs(ay)>0.22) return {x:ax,y:ay,active:true}; }
    return {active:false};
  }
  fire(){
    if(this.mouse.down) return true;
    if(this.touch.right.id!==null && Math.hypot(this.touch.right.dx,this.touch.right.dy)>60) return true;
    const gp=this.pad; if(gp && (gp.buttons[7]?.pressed||gp.buttons[5]?.pressed)) return true;
    return false;
  }
  grenadeHeld(){
    if(this.mouse.rdown) return true;
    if(this.touch.right.id!==null && Math.hypot(this.touch.right.dx,this.touch.right.dy)>66) return false;
    return this.down("grenade");
  }
  jump(){
    if(this.down("jet")) return true;
    const gp=this.pad; if(gp && (gp.buttons[0]?.pressed||gp.buttons[4]?.pressed)) return true;
    return false;
  }
  rumble(intensity=0.5,dur=100){ const gp=this.pad; const act=gp&&gp.vibrationActuator;
    if(act) act.playEffect("dual-rumble",{duration:dur,strongMagnitude:intensity,weakMagnitude:intensity*0.5}).catch(()=>{}); }
  secondary(){ const k=this.keys;
    const st={ x:(k["ArrowRight"]?1:0)-(k["ArrowLeft"]?1:0), y:(k["ArrowUp"]?1:0)-(k["ArrowDown"]?1:0),
      fire:!!k["Numpad0"]||!!k["NumpadDecimal"]||!!k["ControlRight"], jump:!!k["ArrowUp"]||!!k["NumpadAdd"],
      melee:!!k["Numpad1"], reload:!!k["Numpad2"], swap:!!k["Numpad3"], aim:null };
    const gp=this.pad;
    if(gp){ if(Math.abs(gp.axes[0])>0.2) st.x=gp.axes[0]; if(Math.abs(gp.axes[1])>0.2) st.y=gp.axes[1];
      if(Math.abs(gp.axes[2])>0.25||Math.abs(gp.axes[3])>0.25) st.aim={x:gp.axes[2],y:gp.axes[3]};
      if(gp.buttons[7]?.pressed) st.fire=true; if(gp.buttons[0]?.pressed) st.jump=true;
      if(gp.buttons[2]?.pressed) st.melee=true; if(gp.buttons[1]?.pressed) st.reload=true; if(gp.buttons[3]?.pressed) st.swap=true; }
    return st;
  }
  reset(){ this.keys={}; this.mouse.down=false; this.mouse.rdown=false; }
}
