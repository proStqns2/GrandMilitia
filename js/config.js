// ===== CONFIG: Armes, Rangs, Skins, Difficultés =====
export const RANKS = ["Recrue","Soldat","Caporal","Sergent","Lieutenant","Capitaine","Major","Colonel","Général 5 Étoiles","Commandant Suprême"];
export const RANK_XP = [0,100,300,600,1000,1600,2400,3500,5000,7500];
export const HATS = [
  {id:"helmet", name:"Casque Militaire", color:"#4a6741"},
  {id:"beret", name:"Béret Rouge", color:"#c0392b"},
  {id:"bandana", name:"Bandana Rambo", color:"#e67e22"},
  {id:"viking", name:"Casque Viking", color:"#8e44ad"},
  {id:"crown", name:"Couronne", color:"#f1c40f"},
  {id:"gas", name:"Masque à Gaz", color:"#2c3e50"},
  {id:"none", name:"Aucun", color:"#f1c27d"},
];
export const SUITS = ["#4a6741","#2980b9","#c0392b","#8e44ad","#16a085","#d35400","#2c3e50","#f39c12","#e84393","#00cec9"];
export const FLAMES = ["#ff6b35","#00d2ff","#a55eea","#2ed573","#ff4757","#ffa502"];
export const EMOTES = ["GG!","Oups!","Trop lent !","Dans le mille !","😂","💀","🔥","👍","😈","🎯"];
export const BOT_DIFF = [
  {id:0,name:"Recrue",speed:0.55,aim:0.35,react:0.45,jet:0.5},
  {id:1,name:"Soldat",speed:0.75,aim:0.55,react:0.3,jet:0.7},
  {id:2,name:"Vétéran",speed:0.95,aim:0.75,react:0.18,jet:0.9},
  {id:3,name:"Terminator",speed:1.15,aim:0.92,react:0.08,jet:1.0},
];

export const WEAPONS = {
  deagle:{id:"deagle",name:"Desert Eagle",slot:"light",dual:true,dmg:34,rate:0.28,spread:0.02,recoil:9,speed:1100,pellets:1,auto:false,mag:7,reload:1.1,shake:6,weight:0.9,sound:"deagle",desc:"Magnum dévastateur"},
  uzi:{id:"uzi",name:"Uzi MAC-10",slot:"light",dual:true,dmg:11,rate:0.055,spread:0.09,recoil:2.5,speed:950,pellets:1,auto:true,mag:32,reload:1.3,shake:2,weight:0.85,sound:"uzi",desc:"Cadence infernale"},
  taser:{id:"taser",name:"Pistolet à Clous / Taser",slot:"light",dual:true,dmg:14,rate:0.18,spread:0.03,recoil:3,speed:800,pellets:1,auto:false,mag:12,reload:1.0,shake:3,weight:0.8,slow:1.2,sound:"taser",desc:"Électrocute & ralentit"},
  m4:{id:"m4",name:"Fusil d'Assaut M4A1",slot:"main",dual:false,dmg:18,rate:0.09,spread:0.035,recoil:4,speed:1150,pellets:1,auto:true,mag:30,reload:1.4,shake:3,weight:1.0,sound:"m4",desc:"Précis & polyvalent"},
  spas:{id:"spas",name:"Fusil à Pompe Spas-12",slot:"main",dual:false,dmg:13,rate:0.85,spread:0.16,recoil:22,speed:900,pellets:8,auto:false,mag:6,reload:2.0,shake:14,weight:1.15,sound:"spas",desc:"8 projectiles, recul propulsif"},
  barrett:{id:"barrett",name:"Barrett M82 (Sniper)",slot:"main",dual:false,dmg:95,rate:1.1,spread:0.002,recoil:28,speed:1800,pellets:1,auto:false,mag:5,reload:2.2,shake:16,weight:1.3,pierce:true,zoom:true,sound:"barrett",desc:"Traverse les cibles, zoom 1.6x"},
  flame:{id:"flame",name:"Lance-Flamme Infernal",slot:"main",dual:false,dmg:7,rate:0.03,spread:0.12,recoil:1,speed:420,pellets:1,auto:true,mag:100,reload:2.5,shake:1,weight:1.2,fire:true,sound:"flame",desc:"Enflamme & panique 3s"},
  minigun:{id:"minigun",name:"Minigun Vulcan",slot:"main",dual:false,dmg:10,rate:0.045,spread:0.07,recoil:3,speed:1050,pellets:1,auto:true,mag:200,reload:3.0,shake:5,weight:1.4,warmup:0.6,sound:"minigun",desc:"Pluie de balles"},
  rpg:{id:"rpg",name:"Lance-Roquettes RPG-7",slot:"main",dual:false,dmg:85,rate:1.2,spread:0.01,recoil:20,speed:750,pellets:1,auto:false,mag:1,reload:2.4,shake:20,weight:1.35,explosive:130,sound:"rpg",desc:"Rocket Jumping possible"},
  ripper:{id:"ripper",name:"Lance-Scies Ripper",slot:"main",dual:false,dmg:28,rate:0.5,spread:0.02,recoil:8,speed:900,pellets:1,auto:false,mag:8,reload:1.6,shake:7,weight:1.1,bounce:4,sound:"ripper",desc:"Disques rebondissent x4"},
  grenade:{id:"grenade",name:"Grenade Frag / EMP / Gaz",slot:"tactic",dual:false,dmg:70,rate:0.8,spread:0.02,recoil:5,speed:650,pellets:1,auto:false,mag:3,reload:1.8,shake:12,weight:0.7,explosive:110,sound:"grenade",desc:"Cuire = détonation rapide"},
  shield:{id:"shield",name:"Bouclier Anti-Émeute",slot:"tactic",dual:false,dmg:0,rate:0.4,spread:0,recoil:0,speed:0,pellets:0,auto:false,mag:Infinity,reload:0,shake:0,weight:1.2,shield:true,sound:"shield",desc:"Bloque les balles de face"},
};
export const WEAPON_LIST = Object.values(WEAPONS);
export const LIGHT_WEAPONS = WEAPON_LIST.filter(w=>w.dual);
export const MAIN_WEAPONS = WEAPON_LIST.filter(w=>w.slot==="main");
export function rankFromXP(xp){ let r=0; for(let i=0;i<RANK_XP.length;i++) if(xp>=RANK_XP[i]) r=i; const next=RANK_XP[r+1]||null; const cur=RANK_XP[r]; const pct=next?Math.min(100,((xp-cur)/(next-cur))*100):100; return {rank:RANKS[r],idx:r,pct,next}; }
