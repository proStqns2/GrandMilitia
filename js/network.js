// ===== NetworkManager: PeerJS WebRTC P2P + fallback local =====
export class NetworkManager {
  constructor(){ this.peer=null; this.conns=new Map(); this.isHost=false; this.roomCode=""; this.onState=null; this.onInput=null; this.onChat=null; this.onJoin=null; this.available=false; }
  genCode(){ const n=Math.floor(1000+Math.random()*9000); return `MILITIA-${n}`; }
  async host(onState,onChat){ this.isHost=true; this.roomCode=this.genCode(); this.onState=onState; this.onChat=onChat;
    try{ if(typeof Peer==="undefined") throw new Error("PeerJS non chargé"); this.peer=new Peer("doodlearmy-"+this.roomCode); this.available=true;
      await new Promise((res,rej)=>{ this.peer.on("open",res); this.peer.on("error",rej); setTimeout(()=>rej(new Error("timeout")),6000); });
      this.peer.on("connection",c=>{ this.conns.set(c.peer,c); c.on("data",d=>this.handleData(d,c.peer));
        c.on("open",()=>{ if(this.onJoin) this.onJoin(c.peer); if(this.onChat) this.onChat("Système",`Un soldat a rejoint le salon`); });
        c.on("close",()=>{ this.conns.delete(c.peer); if(this.onChat) this.onChat("Système","Un soldat a quitté le salon"); }); });
      return this.roomCode;
    }catch(e){ this.available=false; return this.roomCode+" (mode local/bots — PeerJS indisponible)"; }
  }
  async join(code,onState,onChat){ this.roomCode=code.trim().toUpperCase(); this.onState=onState; this.onChat=onChat;
    try{ if(typeof Peer==="undefined") throw new Error("PeerJS non chargé"); this.peer=new Peer(); this.available=true;
      await new Promise((res,rej)=>{ this.peer.on("open",res); this.peer.on("error",rej); setTimeout(()=>rej(new Error("timeout")),6000); });
      const conn=this.peer.connect("doodlearmy-"+this.roomCode,{reliable:true}); this.conns.set("host",conn);
      await new Promise((res,rej)=>{ conn.on("open",res); conn.on("error",rej); setTimeout(()=>rej(new Error("timeout")),6000); });
      conn.on("data",d=>this.handleData(d,"host")); return true;
    }catch(e){ this.available=false; return false; }
  }
  handleData(d,peer){ if(!d||!d.t) return; if(d.t==="state"&&this.onState) this.onState(d); if(d.t==="input"&&this.onInput) this.onInput(d,peer); if(d.t==="chat"&&this.onChat) this.onChat(d.from,d.msg); if(d.t==="emote"){ if(this.onEmote) this.onEmote(d); } }
  sendInput(inp){ if(!this.available||this.isHost) return; const c=this.conns.get("host"); if(c&&c.open) c.send({t:"input",...inp}); }
  broadcast(state){ if(!this.available||!this.isHost) return; for(const c of this.conns.values()) if(c.open) c.send({t:"state",...state}); }
  sendChat(msg,from){ const d={t:"chat",msg,from}; for(const c of this.conns.values()) if(c.open) c.send(d); if(this.onChat) this.onChat(from,msg); }
  sendEmote(emote,fromId,fromName){ const d={t:"emote",emote,fromId,fromName}; for(const c of this.conns.values()) if(c.open) c.send(d); }
  disconnect(){ try{ this.peer?.destroy(); }catch(e){} this.conns.clear(); this.available=false; }
}
export const net = new NetworkManager();
