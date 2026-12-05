// ===== MapManager: 4 arènes =====
export const MAPS = [
 { id:"outpost", name:"OUTPOST", sub:"L'Avant-Poste", w:2400,h:1400, sky:["#87ceeb","#e0f6ff"], ground:"#6b7c5e",
   platforms:[
     {x:0,y:1320,w:2400,h:80},{x:200,y:1050,w:400,h:28},{x:900,y:950,w:600,h:28},{x:1800,y:1050,w:400,h:28},
     {x:500,y:700,w:350,h:24},{x:1550,y:700,w:350,h:24},{x:1000,y:550,w:400,h:24},{x:100,y:500,w:300,h:24},{x:2000,y:500,w:300,h:24},
     {x:700,y:1150,w:200,h:20},{x:1500,y:1150,w:200,h:20},
   ],
   spawns:[[300,1200],[2100,1200],[1200,850],[600,600],[1800,600],[1200,450],[400,950],[2000,950]],
   weaponSpawns:[[1200,500,"barrett"],[600,650,"rpg"],[1800,650,"minigun"],[300,1000,"spas"],[2100,1000,"flame"],[1200,900,"m4"]],
   hazards:[], teleporters:[{x:1100,y:1250,w:60,h:70,tx:1240,ty:1250},{x:1240,y:1250,w:60,h:70,tx:1100,ty:1250}],
   barrels:[{x:800,y:1280},{x:1600,y:1280},{x:1200,y:1280}], updrafts:[], destructibles:[], moving:[],
   decor:"towers"
 },
 { id:"catacombs", name:"CATACOMBS", sub:"Les Catacombes", w:2200,h:1400, sky:["#1a1a2e","#3d2b1f"], ground:"#4a3728",
   platforms:[
     {x:0,y:1320,w:2200,h:80},{x:0,y:1000,w:700,h:30},{x:1500,y:1000,w:700,h:30},{x:700,y:1000,w:800,h:30},
     {x:200,y:700,w:500,h:26},{x:1500,y:700,w:500,h:26},{x:800,y:700,w:600,h:26},{x:500,y:400,w:1200,h:26},
     {x:100,y:1100,w:300,h:22},{x:1800,y:1100,w:300,h:22},
   ],
   spawns:[[200,1200],[2000,1200],[1100,1200],[400,600],[1800,600],[1100,300],[300,900],[1900,900]],
   weaponSpawns:[[1100,350,"ripper"],[400,650,"flame"],[1800,650,"ripper"],[1100,950,"spas"],[300,1050,"barrett"]],
   hazards:[], teleporters:[], barrels:[{x:600,y:1280},{x:1600,y:1280}],
   updrafts:[], destructibles:[{x:1050,y:980,w:100,h:40,hp:40},{x:1050,y:680,w:100,h:40,hp:40}], moving:[], decor:"bones"
 },
 { id:"hightower", name:"HIGH TOWER", sub:"La Tour Céleste", w:1600,h:2200, sky:["#aee2ff","#fff3b0"], ground:"#7f8c8d",
   platforms:[
     {x:0,y:2120,w:1600,h:80},{x:200,y:1800,w:400,h:26},{x:1000,y:1800,w:400,h:26},{x:600,y:1500,w:400,h:26},
     {x:100,y:1200,w:350,h:24},{x:1150,y:1200,w:350,h:24},{x:600,y:900,w:400,h:24},{x:300,y:600,w:1000,h:26},{x:600,y:300,w:400,h:24},
   ],
   spawns:[[800,2000],[300,1700],[1300,1700],[800,1400],[250,1100],[1350,1100],[800,800],[800,500]],
   weaponSpawns:[[800,250,"rpg"],[800,550,"barrett"],[800,850,"minigun"],[800,1450,"m4"]],
   hazards:[], teleporters:[{x:750,y:2050,w:60,h:70,tx:790,ty:2050},{x:790,y:2050,w:60,h:70,tx:750,ty:2050}],
   barrels:[{x:400,y:2080},{x:1200,y:2080}], updrafts:[{x:750,y:600,w:100,h:1500,force:-900},{x:200,y:1200,w:80,h:900,force:-700}], moving:[{x:700,y:1100,w:200,h:20,dx:300,dy:0,speed:60}], destructibles:[], decor:"fans"
 },
 { id:"volcano", name:"VOLCANO LAB", sub:"Laboratoire Volcanique", w:2400,h:1400, sky:["#2d1b0e","#ff6b35"], ground:"#3c3c3c",
   platforms:[
     {x:0,y:1320,w:820,h:80},{x:1580,y:1320,w:820,h:80},
     {x:300,y:1050,w:420,h:28},{x:1680,y:1050,w:420,h:28},{x:950,y:900,w:500,h:28},
     {x:500,y:650,w:400,h:24},{x:1500,y:650,w:400,h:24},{x:1000,y:450,w:400,h:24},
     {x:120,y:820,w:200,h:22},{x:2080,y:820,w:200,h:22},
   ],
   spawns:[[300,1200],[2100,1200],[1200,850],[600,550],[1800,550],[1200,350],[600,1200],[1800,1200]],
   weaponSpawns:[[1200,400,"barrett"],[1200,850,"rpg"],[700,600,"minigun"],[1700,600,"minigun"],[1100,1250,"flame"]],
   hazards:[{x:800,y:1300,w:800,h:100,type:"lava"}], teleporters:[], barrels:[{x:400,y:1280},{x:2000,y:1280},{x:1650,y:1280}],
   updrafts:[], destructibles:[], moving:[{x:1000,y:1250,w:380,h:18,dx:330,dy:0,speed:38,bridge:true}], decor:"lava"
 },
];
export function getMap(id){ return MAPS.find(m=>m.id===id)||MAPS[0]; }
