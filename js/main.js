// ===== DOODLE ARMY: MINI MILITIA WEB — bootstrap =====
import { GameEngine } from "./game.js";
import { InputManager } from "./input.js";
import { UIManager } from "./ui.js";
import { audio } from "./audio.js";
import { net } from "./network.js";
import { particles } from "./particles.js";
import { HATS, SUITS, FLAMES, RANKS, EMOTES, rankFromXP } from "./config.js";

const $ = id => document.getElementById(id);
const canvas = $("game");
const input = new InputManager(canvas);
const ui = new UIManager();
const game = new GameEngine(canvas, input, ui);
game.onEnd = (sorted, mvp, g) => ui.showEnd(sorted, mvp, g);

/* ---------- préférences sauvegardées ---------- */
input.loadBinds(ui.save.binds);
input.sens = ui.save.sens ?? 1;
audio.setVolume(ui.save.vol ?? 0.7);
particles.low = ui.save.quality === "low";
particles.gore = ui.save.gore !== false;

/* ---------- écran de chargement ---------- */
let loadP = 0;
const loadTick = setInterval(() => {
  loadP = Math.min(100, loadP + 22 + Math.random() * 16);
  const fill = $("load-fill"), txt = $("load-text");
  if (fill) fill.style.width = loadP + "%";
  if (txt) txt.textContent = loadP < 40 ? "Chargement de l'arsenal…" : loadP < 75 ? "Peinture des doodles…" : "Préparation de l'arène…";
  if (loadP >= 100) {
    clearInterval(loadTick);
    const l = $("loading"); if (l) { l.style.opacity = 0; setTimeout(() => l.remove(), 450); }
    if (!game.running) startDemo();
    renderMenuStats();
  }
}, 70);

/* ---------- démo de bots derrière le menu ---------- */
function startDemo() {
  game.stop();
  game.setup({ mapId: "outpost", mode: "ffa", numBots: 8, botDiff: 2, demo: true, localName: "Démo", skin: ui.skin });
  game.start();
}
function renderMenuStats() {
  const s = ui.stats, r = rankFromXP(s.xp || 0), el = $("menu-stats");
  if (!el) return;
  el.innerHTML = `<div class="statcard"><b>${r.rank}</b><div class="xp"><div style="width:${r.pct}%"></div></div>
    <span>${s.xp || 0} XP — ${s.matches || 0} parties — K/D ${s.kills || 0}/${s.deaths || 0}</span>
    <span>Précision ${s.shots ? Math.round((s.hits || 0) / s.shots * 100) : 0}% — ${(s.jet || 0)} m en jetpack — ${s.wins || 0} victoires</span></div>`;
}

/* ---------- navigation ---------- */
const screens = ["menu", "custom", "settings", "lobby", "howto"];
function show(id) {
  for (const s of screens) { const e = $(s); if (e) e.style.display = s === id ? "block" : "none"; }
  if (id === "custom") renderCustom();
  if (id === "settings") renderSettings();
  if (id === "lobby") renderLobby();
  if (id === "menu") renderMenuStats();
}
document.querySelectorAll("[data-show]").forEach(b => b.addEventListener("click", () => {
  audio.init(); audio.resume(); audio.ui();
  if (!game.demo && game.running) { game.stop(); }
  show(b.dataset.show);
  if (b.dataset.show === "menu" && !game.running) startDemo();
}));

/* ---------- personnalisation ---------- */
function renderCustom() {
  const s = ui.save;
  const prev = $("custom-preview");
  if (prev) prev.innerHTML = `<div class="preview-avatar" style="background:${s.suit || SUITS[0]};border-color:${s.hatColor || "#4a6741"}">🪖</div>
    <div>Grade : <b>${s.rank || "Recrue"}</b> — ${ui.stats.xp || 0} XP</div>
    <div>K/D ${ui.stats.kills || 0}/${ui.stats.deaths || 0} — ${ui.stats.wins || 0} victoires</div>`;
  const suit = $("opt-suit"), hat = $("opt-hat"), flame = $("opt-flame"), rank = $("opt-rank");
  if (suit) suit.innerHTML = SUITS.map(c => `<button class="sw ${s.suit === c ? "sel" : ""}" data-k="suit" data-v="${c}" style="background:${c}"></button>`).join("");
  if (hat) hat.innerHTML = HATS.map(h => `<button class="chip ${(s.hat || "helmet") === h.id ? "sel" : ""}" data-k="hat" data-v="${h.id}" data-c="${h.color}">${h.name}</button>`).join("");
  if (flame) flame.innerHTML = FLAMES.map(c => `<button class="sw ${(s.flame || FLAMES[0]) === c ? "sel" : ""}" data-k="flame" data-v="${c}" style="background:${c}"></button>`).join("");
  if (rank) rank.innerHTML = RANKS.map(r => `<button class="chip ${(s.rank || "Recrue") === r ? "sel" : ""}" data-k="rank" data-v="${r}">${r}</button>`).join("");
  const beard = $("opt-beard"), glasses = $("opt-glasses");
  if (beard) { beard.checked = !!s.beard; beard.onchange = e => { s.beard = e.target.checked; ui.persist(); }; }
  if (glasses) { glasses.checked = !!s.glasses; glasses.onchange = e => { s.glasses = e.target.checked; ui.persist(); }; }
  document.querySelectorAll("#custom [data-k]").forEach(b => b.onclick = () => {
    s[b.dataset.k] = b.dataset.v;
    if (b.dataset.k === "hat") s.hatColor = b.dataset.c;
    ui.persist(); audio.ui(); renderCustom();
  });
}

/* ---------- réglages + remap des touches ---------- */
function renderSettings() {
  const s = ui.save;
  const vol = $("set-vol"), sens = $("set-sens"), qual = $("set-quality"), gore = $("set-gore");
  if (vol) { vol.value = s.vol ?? 0.7; vol.oninput = e => { s.vol = +e.target.value; audio.init(); audio.setVolume(s.vol); ui.persist(); }; }
  if (sens) { sens.value = s.sens ?? 1; sens.oninput = e => { s.sens = +e.target.value; input.sens = s.sens; ui.persist(); }; }
  if (qual) { qual.value = s.quality || "high"; qual.onchange = e => { s.quality = e.target.value; particles.low = s.quality === "low"; ui.persist(); }; }
  if (gore) { gore.checked = s.gore !== false; gore.onchange = e => { s.gore = e.target.checked; particles.gore = s.gore; ui.persist(); }; }
  renderBinds();
}
function renderBinds() {
  const box = $("key-binds"); if (!box) return;
  box.innerHTML = Object.keys(input.binds).map(a => `<button class="chip" data-bind="${a}">${input.label(a)} : <b>${input.keyLabel(a)}</b></button>`).join("");
  document.querySelectorAll("#key-binds [data-bind]").forEach(btn => btn.onclick = () => {
    input.capture = btn.dataset.bind;
    btn.innerHTML = `${input.label(btn.dataset.bind)} : <b>appuyez…</b>`;
  });
}
input.onCaptured = () => { ui.save.binds = input.bindsInit(); ui.persist(); renderBinds(); audio.ui(); };

/* ---------- lobby ---------- */
let lobby = { map: "outpost", mode: "ffa", bots: 5, diff: 1, split: false, name: "Vous" };
function renderLobby() {
  const name = $("lb-name"); if (name) { name.value = lobby.name; name.oninput = e => lobby.name = e.target.value || "Vous"; }
  const mapBox = $("lb-map"), modeBox = $("lb-mode");
  if (mapBox) mapBox.innerHTML = [["outpost", "OUTPOST"], ["catacombs", "CATACOMBS"], ["hightower", "HIGH TOWER"], ["volcano", "VOLCANO LAB"]].map(([v, l]) => `<button class="chip ${lobby.map === v ? "sel" : ""}" data-m="${v}">${l}</button>`).join("");
  if (modeBox) modeBox.innerHTML = [["ffa", "Free-For-All"], ["tdm", "Team Deathmatch"], ["ctf", "Capture du Drapeau"], ["koth", "King of the Hill"], ["survival", "Survie Coop"]].map(([v, l]) => `<button class="chip ${lobby.mode === v ? "sel" : ""}" data-mo="${v}">${l}</button>`).join("");
  document.querySelectorAll("#lb-map [data-m]").forEach(b => b.onclick = () => { lobby.map = b.dataset.m; audio.ui(); renderLobby(); });
  document.querySelectorAll("#lb-mode [data-mo]").forEach(b => b.onclick = () => { lobby.mode = b.dataset.mo; audio.ui(); renderLobby(); });
  const bots = $("lb-bots"), val = $("lb-bots-val"), diff = $("lb-diff"), split = $("lb-split");
  if (bots) { bots.value = lobby.bots; bots.oninput = e => { lobby.bots = +e.target.value; if (val) val.textContent = lobby.bots; }; }
  if (val) val.textContent = lobby.bots;
  if (diff) { diff.value = lobby.diff; diff.onchange = e => lobby.diff = +e.target.value; }
  if (split) { split.checked = lobby.split; split.onchange = e => lobby.split = e.target.checked; }
}
function launch() {
  audio.init(); audio.resume(); ui.chat = [];
  game.stop();
  game.setup({ mapId: lobby.map, mode: lobby.mode, numBots: lobby.bots, botDiff: lobby.diff, split: lobby.split, localName: lobby.name, skin: ui.skin });
  game.start();
  ui.toast("Bonne chance, soldat !");
}
$("btn-play").onclick = launch;
$("btn-replay").onclick = () => { $("end").style.display = "none"; launch(); };
function backToMenu() { game.stop(); $("hud").style.display = "none"; $("end").style.display = "none"; show("menu"); startDemo(); }
$("btn-quit").onclick = backToMenu;
$("btn-back-menu").onclick = backToMenu;

/* ---------- réseau ---------- */
let invited = "";
$("btn-host").onclick = async () => {
  audio.init();
  const code = await net.host(d => onNetState(d), (f, m) => onChat(f, m, true));
  const info = $("room-info");
  const real = net.available;
  invited = location.origin + location.pathname + "#" + net.roomCode;
  if (info) info.innerHTML = real
    ? `✅ Salon créé : <b>${net.roomCode}</b> — partagez le code ou <a href="#" id="invite-link">ce lien</a>.`
    : `⚠️ PeerJS indisponible (réseau bloqué) : le code <b>${net.roomCode}</b> est affiché mais la partie se jouera en local avec bots.`;
  const link = $("invite-link"); if (link) link.onclick = e => { e.preventDefault(); copy(invited); };
  ui.toast(real ? "Salon créé : " + net.roomCode : "Mode local (PeerJS indisponible)");
};
$("btn-join").onclick = async () => {
  const code = ($("join-code").value || "").trim().toUpperCase();
  if (!code) return ui.toast("Entrez un code de salon");
  const ok = await net.join(code, d => onNetState(d), (f, m) => onChat(f, m, true));
  const info = $("room-info");
  if (info) info.textContent = ok ? "✅ Connecté à " + code : "⚠️ Connexion impossible — partie locale avec bots";
  ui.toast(ok ? "Connecté au salon " + code : "Connexion impossible — bots locaux");
};
$("btn-copy").onclick = () => copy(invited || location.href);
$("btn-bots-online").onclick = () => { lobby.bots = 6; renderLobby(); ui.toast("6 bots prêts à remplir le salon"); };
function copy(txt) { try { navigator.clipboard.writeText(txt); ui.toast("Lien copié !"); } catch (e) { ui.toast(txt); } }
function onNetState(d) {
  // L'hôte fait autorité sur les projectiles/score ; le client prédit son propre soldat.
  if (!d || !d.players) return;
  if (d.map && (!game.running || (game.map.id !== d.map || game.mode !== d.mode))) {
    game.setup({ mapId: d.map, mode: d.mode, numBots: 0, botDiff: 1, localName: lobby.name, skin: ui.skin });
    game.netClient = true;
    document.getElementById("hud").style.display = "block";
  }
  for (const sp of d.players) {
    let p = game.players.find(x => x.name === sp.name);
    if (!p) p = game.addRemote(sp, { suit: "#c0392b" });
    if (p.isLocal) {
      // réconciliation : si la prédiction dérive trop, on corrige
      if (Math.hypot(p.x - sp.x, p.y - sp.y) > 260) { p.x = sp.x; p.y = sp.y; p.vx = 0; p.vy = 0; }
      continue;
    }
    p.target = { x: sp.x, y: sp.y, vx: sp.vx || 0, vy: sp.vy || 0, hp: sp.hp, aim: sp.aim };
    p.hp = sp.hp; p.alive = sp.alive; p.aim = sp.aim; p.kills = sp.kills; p.deaths = sp.deaths; p.score = sp.score;
  }
}
net.onInput = (d, peer) => game.applyRemoteInput(peer, d);
net.onJoin = (peer) => {
  if (!game.running) return;
  const p = game.addRemote({ name: "Invité-" + peer.slice(0, 4), x: game.map.w / 2, y: game.map.h / 2, team: 2 }, {}, false);
  p.netPeer = peer;
  ui.toast("Un joueur a rejoint la partie !");
};
net.onEmote = (d) => {
  const p = game.players.find(x => x.name === d.fromName);
  if (p) { p.emote = d.emote; p.emoteT = 2.5; }
};
function onChat(from, msg, local) {
  ui.pushChat(from, msg);
  const log = $("lobby-log");
  if (log) log.innerHTML = ui.chat.slice(-6).map(c => `<div><b>${c.from}:</b> ${c.msg}</div>`).join("");
  if (!local) audio.ui();
}
net.onChat = (from, msg) => onChat(from, msg, true);
// polyfill CanvasRenderingContext2D.roundRect (Safari < 16)
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r = 0) {
    const rr = Math.min(typeof r === "number" ? r : 0, Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + rr, y);
    this.lineTo(x + w - rr, y); this.quadraticCurveTo(x + w, y, x + w, y + rr);
    this.lineTo(x + w, y + h - rr); this.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    this.lineTo(x + rr, y + h); this.quadraticCurveTo(x, y + h, x, y + h - rr);
    this.lineTo(x, y + rr); this.quadraticCurveTo(x, y, x + rr, y);
    return this;
  };
}
$("btn-chat").onclick = () => sendChat($("chat-input"));
$("btn-lobby-chat").onclick = () => sendChat($("lobby-input"));
function sendChat(inp) {
  if (!inp) return;
  const v = inp.value.trim(); if (!v) return;
  inp.value = "";
  net.sendChat(v, lobby.name);          // net.onChat affiche le message localement
}

/* ---------- roue d'emotes ---------- */
let wheelOpen = false;
function buildWheel() {
  const wheel = $("emote-wheel"); if (!wheel) return;
  wheel.innerHTML = EMOTES.map((e, i) => `<button class="emote-btn" data-e="${e}"><span>${e}</span><small>${i + 1}</small></button>`).join("") + `<button class="emote-btn close" data-e="">✖</button>`;
  wheel.querySelectorAll("[data-e]").forEach(b => b.onclick = () => {
    if (game.local && !game.demo) game.showEmote(game.local, b.dataset.e || undefined);
    toggleWheel(false);
  });
}
function toggleWheel(state) {
  wheelOpen = state === undefined ? !wheelOpen : state;
  const wheel = $("emote-wheel");
  if (wheel) wheel.style.display = wheelOpen ? "grid" : "none";
}
input.onEmote = () => { if (game.running && !game.demo) toggleWheel(); };
$("btn-emote").onclick = () => { if (game.local && !game.demo) { game.showEmote(game.local); } };
buildWheel();

/* ---------- boutons tactiles ---------- */
input.virtual = {};
document.querySelectorAll("#touch-controls .tbtn").forEach(btn => {
  const act = btn.dataset.action;
  const on = e => { e.preventDefault(); if (act) input.virtual[act] = true; btn.classList.add("on"); };
  const off = e => { e.preventDefault(); if (act) input.virtual[act] = false; btn.classList.remove("on"); };
  btn.addEventListener("pointerdown", on); btn.addEventListener("pointerup", off);
  btn.addEventListener("pointercancel", off); btn.addEventListener("pointerleave", off);
});

/* ---------- clavier global ---------- */
window.addEventListener("keydown", e => {
  if (e.code === "Escape") {
    if (wheelOpen) { toggleWheel(false); return; }
    if (game.running && !game.demo) backToMenu();
    else if ($("menu") && $("menu").style.display === "none") { show("menu"); if (!game.running) startDemo(); }
  }
  if (wheelOpen && /^Digit[1-9]$/.test(e.code)) {
    const idx = +e.code.slice(5) - 1;
    if (EMOTES[idx] && game.local && !game.demo) { game.showEmote(game.local, EMOTES[idx]); toggleWheel(false); }
  }
  if (e.code === "Enter" && document.activeElement && (document.activeElement.id === "chat-input" || document.activeElement.id === "lobby-input")) {
    sendChat(document.activeElement);
  }
});
canvas.addEventListener("click", () => { audio.init(); audio.resume(); });
if (location.hash) { const c = location.hash.slice(1).toUpperCase(); const j = $("join-code"); if (j) j.value = c; invited = location.href; }

// exposition pour debug / tests
window.DOODLE = { game, ui, input, audio, net, particles, lobby };
