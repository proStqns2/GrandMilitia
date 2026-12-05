# 🎖️ DOODLE ARMY: MINI MILITIA WEB

Jeu de tir d'arène 2D en vue latérale, dessiné à la main, nerveux et drôle — 100 % navigateur, sans build, sans dépendance de serveur.

## ▶️ Lancer

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

Déployable tel quel sur Vercel / Netlify / GitHub Pages (site statique). PeerJS est vendored dans `vendor/` (fallback CDN automatique).

## 📸 Captures

| OUTPOST | VOLCANO LAB |
|---|---|
| ![outpost](docs/screenshots/outpost.jpg) | ![volcano](docs/screenshots/volcano.jpg) |

| CATACOMBS (éclairage dynamique) | Split-screen 2 joueurs |
|---|---|
| ![catacombs](docs/screenshots/catacombs.jpg) | ![split](docs/screenshots/split-screen.jpg) |

![ctf](docs/screenshots/capture-drapeau.jpg)

> Captures rendues par le moteur (canvas seul) : le HUD, les menus et la roue d'emotes sont en HTML/CSS par-dessus.

## 🎮 Contrôles

| Action | PC | Manette | Mobile |
|---|---|---|---|
| Bouger / voler | ZQSD ou WASD | Stick gauche | Stick tactile gauche |
| Jetpack | Espace | A / LB | Stick gauche vers le haut |
| Viser | Souris (360°) | Stick droit | Stick tactile droit |
| Tirer | Clic gauche | RT / RB | Stick droit à 85 % |
| Grenade (maintenir = cuire) | Clic droit ou G | — | Bouton 💣 |
| Recharger | R | Y / B | Bouton 🔁 |
| Mêlée / bouclier | F | X | Bouton 🔪 |
| Changer de main (dual wield) | Q | — | Bouton 🔄 |
| Ramasser / réanimer | E | — | — |
| Zoom lunette | Shift | — | — |
| Taunts | T (roue) | — | 😂 |

Dash : double-tap directionnel (25 % de carburant). Split-screen : J2 = flèches + `Numpad0` (tir) / `Numpad1` (mêlée) / `Numpad2` (recharger) / `Numpad3` (arme), ou manette.

## ✨ Contenu

- **Jetpack** à jauge circulaire (vert → orange → rouge + alarme), dash, courants ascendants, Rocket Jumping (RPG/Spas propulsifs).
- **12 armes** : Desert Eagle, Uzi, Taser (ralentit), M4A1, Spas-12 (8 projectiles), Barrett M82 (laser visible, traverse, zoom 2.1x), Lance-flamme (panique 3 s), Minigun (préchauffage 0,6 s), RPG-7, Ripper (4 rebonds), Grenades Frag/EMP/Gaz (cuisson), Bouclier anti-émeute (bloque de face, charge et repousse). **Dual wield** des armes légères (tir des deux mains).
- **4 cartes** : OUTPOST (tours, téléporteurs, barils), CATACOMBS (murs secrets destructibles, éclairage dynamique), HIGH TOWER (ventilateurs, plateforme mobile, arène verticale), VOLCANO LAB (lac de lave, passerelle mobile).
- **5 modes** : FFA, Team Deathmatch (coéquipier à terre réanimable), Capture du Drapeau (porteur lumineux), King of the Hill (zone mobile 45 s), Survie (vagues infinies + boss blindé toutes les 5 vagues).
- **Bots** 4 difficultés (Recrue, Soldat, Vétéran, Terminateur) jusqu'à 11 + remplissage de salon.
- **Multijoueur P2P WebRTC** (PeerJS) : `MILITIA-XXXX`, lien d'invitation, hôte autoritaire, prédiction client + interpolation LERP + réconciliation, chat et emotes. Repli automatique en bots si le réseau bloque le signaling.
- **Split-screen local** 2 joueurs (deux caméras, deux HUD).
- **Juice** : ragdoll + casque volant, sang cartoon désactivable, douilles, fumée volumétrique, dégâts flottants (CRITIQUE), hitstop 30 ms, screen shake, flashs de bouche, expressions faciales (yeux plissés, hurlement, X_X, sourire narquois).
- **Audio 100 % procédural** (Web Audio) : synthèse par arme, jetpack modulé, explosions, near-miss, spatialisation stéréo, annonceur vocal FR (SpeechSynthesis : DOUBLE KILL!, RAMPAGE!, HUMILIATION!).
- **Progression LocalStorage** : XP, grades (Recrue → Commandant Suprême), skins (combinaison, 6 couvre-chefs, barbe, lunettes, flammes), stats (K/D, précision, distance jetpack, victoires).
- **UI** : menu animé par une bataille de bots en direct, écran de chargement, roue d'emotes, salon avec chat, remap des touches, sensibilité, volume, qualité, gore, tableau des scores + MVP.

## 🧩 Architecture

```
index.html          UI (HUD, menus, salon, réglages, fin de partie)
css/style.css       direction artistique « doodle militaire »
js/config.js        armes, rangs, skins, difficultés        (données)
js/audio.js         AudioEngine — synthèse + spatialisation
js/input.js         InputManager — clavier remappable, souris, gamepad, tactile
js/particles.js     ParticleSystem — particules, douilles, ragdoll, textes
js/player.js        Player — physique jetpack, armes, expressions, rendu
js/bot.js           BotAI — ciblage, difficulté, panique
js/maps.js          MapManager — 4 arènes, spawns, hazards
js/network.js       NetworkManager — PeerJS P2P, code de salon
js/game.js          GameEngine — boucle, projectile, modes, caméra, rendu
js/ui.js            UIManager — HUD, scores, XP, chat
js/main.js          bootstrap, menus, lobby, réglages, réseau
vendor/peerjs.min.js
```

## ✅ Tests effectués

- 20 combinaisons carte × mode simulées (18 000 frames) sans exception ni NaN.
- Parcours DOM complet (jsdom) : chargement, menus, personnalisation, remap, lobby, partie, emotes, chat, fin de partie, rejouer, tactile.
- Rendu hors-ligne de frames réelles (canvas) pour valider le jeu, le split-screen et l'éclairage — voir `docs/screenshots/`.
- Équilibrage mesuré : K/D ~1 vs Vétéran, avantage net vs Recrue.
