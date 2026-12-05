// ===== UIManager: menus, HUD, lobby, customization, scoreboard =====
import { RANKS, HATS, SUITS, FLAMES, EMOTES, rankFromXP } from "./config.js";
import { audio } from "./audio.js";
import { net } from "./network.js";

export class UIManager {
  constructor(game){ this.game=game; this.save=this.load(); this.chat=[]; this.toastT=0; }
  load(){ try{ return JSON.parse(localStorage.getItem("doodlearmy")||"{}"); }catch(e){ return {}; } }
  persist(){ localStorage.setItem("doodlearmy",JSON.stringify(this.save)); }
  get skin(){ return { suit:this.save.suit||SUITS[0], hat:this.save.hat||"helmet", hatColor:this.save.hatColor||"#4a6741", flame:this.save.flame||FLAMES[0], rank:this.save.rank||"Recrue", beard:!!this.save.beard, glasses:!!this.save.glasses }; }
  get stats(){ return this.save.stats||{xp:0,kills:0,deaths:0,shots:0,hits:0,jet:0,matches:0,wins:0}; }
  addXP(n){ this.save.stats=this.stats; this.save.stats.xp+=n; this.save.stats.matches=(this.save.stats.matches||0)+1; const r=rankFromXP(this.save.stats.xp); this.save.rank=r.rank; this.persist(); return r; }
  toast(msg){ const el=document.getElementById("toast"); if(!el) return; el.textContent=msg; el.style.opacity=1; clearTimeout(this.toastT); this.toastT=setTimeout(()=>el.style.opacity=0,2500); }
  onGameStart(g){ document.getElementById("hud").style.display="block"; document.getElementById("menu").style.display="none"; document.getElementById("lobby").style.display="none"; document.getElementById("end").style.display="none"; this.updateHUD(g); }
  updateHUD(g){ const p=g.local; if(!p) return; const set=(id,v)=>{ const e=document.getElementById(id); if(e) e.textContent=v; };
    set("hud-hp",Math.max(0,Math.min(p.maxHp,Math.round(p.hp)))+" / "+p.maxHp); document.getElementById("hp-bar").style.width=(p.hp/p.maxHp*100)+"%";
    set("hud-fuel",Math.round(p.fuel)+"%"); document.getElementById("fuel-bar").style.width=p.fuel+"%";
    set("hud-ammo",p.ammo+" / "+(p.weapon.mag===Infinity?"∞":p.weapon.mag)); set("hud-weapon",p.weapon.name+(p.dual?" + "+p.weapon2.name:""));
    set("hud-kills",p.kills); set("hud-deaths",p.deaths); set("hud-score",p.score); set("hud-streak",p.streak>1?("🔥 x"+p.streak):"");
    set("hud-mode",g.mode.toUpperCase()+" — "+g.map.name); set("hud-time",Math.max(0,Math.ceil(g.timeLimit-g.elapsed))+"s");
    set("hud-wave",g.mode==="survival"?("Vague "+g.wave+" — "+g.enemies.filter(e=>e.alive).length+" ennemis"):"");
    set("hud-team",g.mode==="tdm"?(`🔵 ${g.teamScore[1]} — ${g.teamScore[2]} 🔴`):g.mode==="ctf"?(`🚩 ${g.teamScore[1]} — ${g.teamScore[2]}`):g.mode==="koth"?(`👑 ${Math.round(g.kothScore[1])} — ${Math.round(g.kothScore[2])}`):"");
    // chat (immédiat à chaque nouveau message)
    if(this._chatN!==this.chat.length){ this._chatN=this.chat.length; const chat=document.getElementById("chat-log"); if(chat) chat.innerHTML=this.chat.slice(-6).map(c=>`<div><b>${c.from}:</b> ${c.msg}</div>`).join(""); }
    // tableaux rafraîchis 3x/s (les valeurs critiques restent à 60 fps)
    const now=(typeof performance!=="undefined"?performance.now():Date.now());
    if(now-(this._tbl||0)<320) return; this._tbl=now;
    // scoreboard live
    const tb=document.getElementById("score-rows"); if(tb){ const sorted=[...g.players].sort((a,b)=>b.kills-a.kills); tb.innerHTML=sorted.map(pl=>`<tr class="${pl.isLocal?"me":""}"><td>${pl.name}${pl.isLocal?" (Vous)":""}</td><td>${pl.team===1?"🔵":pl.team===2?"🔴":"—"}</td><td>${pl.kills}</td><td>${pl.deaths}</td><td>${pl.score}</td><td>${pl.hp>0?Math.round(pl.hp):"💀"}</td></tr>`).join(""); }
  }
  showEnd(sorted,mvp,g){ document.getElementById("hud").style.display="none"; const el=document.getElementById("end"); el.style.display="block";
    const p=g.local; const xpGain=120+p.kills*35+p.score/5+(mvp===p?220:0)+(g.mode==="survival"?g.wave*40:0); const r=this.addXP(Math.round(xpGain));
    this.save.stats.kills+=p.kills; this.save.stats.deaths+=p.deaths; this.save.stats.shots+=p.shots; this.save.stats.hits+=p.hits; this.save.stats.jet+=Math.round(p.jetDist); if(mvp===p) this.save.stats.wins++; this.persist();
    document.getElementById("end-title").textContent=mvp===p?"🏆 VICTOIRE !":"💀 DÉFAITE — MVP: "+mvp.name;
    document.getElementById("end-stats").innerHTML=`XP gagnée: +${Math.round(xpGain)} — Grade: <b>${r.rank}</b> (${Math.round(r.pct)}%)<br>K/D: ${p.kills}/${p.deaths} — Précision: ${p.shots?Math.round(p.hits/p.shots*100):0}% — Jetpack: ${Math.round(p.jetDist)}m — Série max: x${p.bestStreak}`;
    document.getElementById("end-rows").innerHTML=sorted.map((pl,i)=>`<tr class="${i===0?"mvp":""}"><td>${i+1}. ${pl.name}</td><td>${pl.kills}</td><td>${pl.deaths}</td><td>${pl.score}</td><td>${pl.bestStreak}</td></tr>`).join("");
    audio.announce(mvp===p?"Victoire":"Défaite");
  }
  pushChat(from,msg){ this.chat.push({from,msg}); if(this.chat.length>30) this.chat.shift(); }
}
