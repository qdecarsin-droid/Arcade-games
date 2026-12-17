# Arkade

Site de jeux rapides dans le navigateur, plus un émulateur pour tes propres ROMs.
Aucune compilation : ce sont des fichiers statiques, à ouvrir ou à héberger tels quels.

## Jeux

| Onglet | Jeu | Lien direct |
|---|---|---|
| 01 | Snake | `#snake` |
| 02 | Morpion (ordinateur ou en ligne) | `#morpion` |
| 03 | Memory | `#memory` |
| 04 | Poker d'Arki | `#poker` |
| 05 | 2048 | `#2048` |
| 06 | Blocs | `#blocs` |
| 07 | Puissance 4 (ordinateur, à deux, en ligne) | `#puissance4` |
| 08 | Duel (Arène de combat, Bombes, Course de kart) | `#duel` |
| 09 | Casse-briques | `#casse-briques` |
| 10 | Démineur | `#demineur` |
| 11 | Attrape-peluches (machine à pince, 24 peluches à collectionner) | `#peluches` |
| 12 | Émulateur (EmulatorJS) | `#emulateur` |
| 13 | Party (2 à 4 joueurs sur le même écran, un bouton chacun) | `#party` |

## Fichiers

- `index.html` : la page, les styles et les jeux d'origine, avec l'assistant Arki, les comptes (Firebase), les succès et le multijoueur.
- `js/casse-briques.js`, `js/demineur.js`, `js/peluches.js`, `js/party.js` : les nouveaux jeux. Chacun est autonome (styles compris) et se branche sur une section vide de `index.html`.
- `js/party.js` : la Party (voir plus bas). Les persos viennent de `js/arene.js` (`window.ArkiChars`).
- `js/emu-online.js` : le jeu en ligne de l'émulateur (voir plus bas).
- `blocs-styles.js` : les thèmes des Blocs.
- `sw.js` : service worker. Il garde le site en cache pour jouer hors ligne ou sur une connexion lente, et il active le mode PSP (`sw.js?coi=1`) à la demande.
- `emulatorjs/` : EmulatorJS 4.2.3 hébergé avec le site, avec les moteurs des consoles proposées. L'émulateur marche donc même sur un réseau qui bloque les CDN.
- `manifest.webmanifest`, `icons/` : installation comme application (écran d'accueil).

## Ajouter un jeu

1. Dans `index.html`, ajoute un bouton dans `<nav id="tabs">` et une `<section id="xxx"><div id="xxxRoot"></div></section>`.
2. Crée `js/xxx.js` sur le modèle de `js/demineur.js`, et charge-le en bas de `index.html`.
3. En fin de partie, appelle `helper.event('xxxend', {...})`. Ensuite :
   - pour qu'Arki réagisse, ajoute un cas dans `event()` de l'assistant ;
   - pour les succès, ajoute un cas dans le bloc « accueil, succès » (liste `ACH`).
4. Ajoute le jeu à `GAMES` (commande « lance le … »), à `tabTip` et au lien direct (`H`).

## Données

Les records sont gardés dans le `localStorage` du navigateur (clés `arki_*`). Avec un compte, ils sont aussi synchronisés sur Firebase.

## Marche sur tous les réseaux

- **Hors ligne** : après une première visite, tous les jeux (sauf le jeu en ligne et les comptes) marchent sans connexion, grâce à `sw.js`.
- **Réseau filtré** (école, travail, contrôle parental) : le site n'a besoin que de son propre hébergement. Les polices Google sont facultatives et Firebase ne sert qu'aux comptes et au jeu en ligne (avec un délai maximum de 15 s). L'émulateur charge ses moteurs dans cet ordre : le site d'abord, puis jsDelivr, puis le CDN officiel.
- **À chaque mise en ligne**, change `VERSION` en haut de `sw.js` : les anciens fichiers en cache sont alors remplacés partout.
- Pour ajouter une console à l'émulateur, place son moteur (`<moteur>-legacy-wasm.data`, depuis le paquet npm `@emulatorjs/core-<moteur>@4.2.3`) et son fichier `reports/<moteur>.json` dans `emulatorjs/cores/`. Sans ça, il est simplement téléchargé depuis un CDN de secours.

## Sécurité

- `database.rules.json` : les règles de la base Firebase (Realtime Database). **Elles ne s'appliquent que si elles sont publiées dans la console Firebase** : projet `arkade-3d02b` → Realtime Database → onglet Règles → coller le contenu du fichier → Publier.
  Elles ont été vérifiées sur 65 scénarios avec l'émulateur Firebase. Chacun ne lit et ne modifie que ses propres données. Les messages sont réservés aux deux amis concernés. Pas de score au nom d'un autre ni de score absurde. Un joueur bloqué ne peut plus écrire ni inviter.
- Comptes : mot de passe de 8 caractères minimum à l'inscription (les mots trop courants sont refusés), bouton pour l'afficher, option « Rester connecté », e-mail de vérification, et « Mon compte » pour changer le mot de passe ou supprimer le compte et toutes ses données.
- Chat : bloquer un joueur, anti-spam, filtre de gros mots, conseils de prudence.
- Le SDK Firebase est hébergé dans `vendor/firebase/` (gstatic en secours) : aucun script de connexion n'est chargé depuis un autre serveur.
- La clé IA d'Arki est oubliée à la fermeture du navigateur, sauf si on choisit de la mémoriser.

## Jouer en ligne à l'émulateur

Dans l'onglet Émulateur, encadré « Jouer en ligne » (compte Arkade obligatoire) :

- **Hôte** : lance un jeu, puis « Créer une salle ». Il obtient un code à 5 caractères.
- **Invités** (3 au maximum) : écrivent le code, sans lancer de jeu. Ils deviennent les joueurs 2, 3 et 4.

L'hôte fait tourner le jeu et diffuse l'image et le son aux invités (WebRTC, de navigateur à navigateur). Les invités renvoient leurs touches (clavier, manette ou manette tactile), que l'hôte applique comme les manettes 2 à 4. Les invités n'ont besoin ni de la ROM ni d'une sauvegarde, et la partie ne peut pas se désynchroniser. La mise en relation passe par Firebase (nœud `erooms`).

À savoir :
- il faut publier `database.rules.json` dans la console Firebase (Realtime Database → Règles) pour que les salles marchent ;
- la liaison est directe (serveurs STUN publics, pas de relais TURN) : elle peut échouer si les deux joueurs sont en 4G/5G ou sur un réseau très fermé ;
- ça sert aux jeux à plusieurs manettes sur une console (Mario Party 1 à 3 sur N64, SNES, NES, Mega Drive, PlayStation). Les jeux DS n'ont qu'un joueur par console.

## Party

Party game local, inspiré des jeux à un bouton : **2 à 4 joueurs sur le même écran**, les places libres sont jouées par l'ordinateur (Facile, Moyen, Difficile).

- **Un seul bouton par joueur** : en tactile, son coin de l'écran (multi-touch) ; au clavier, **Q**, **P**, **Z** (ou W) et **M**. Échap met en pause.
- **Persos** : les 6 du Duel (Nova, Brute, Flash, Mochi, Spectre, Rocco), dessinés en stickmen animés (visages qui clignent et changent d'humeur, accessoires qui bougent) avec chacun son style : jetpack de Nova, Brute plus costaud, traînées de vitesse de Flash, joues de Mochi, traîne fantôme de Spectre, casquette étoilée de Rocco. Chaque perso a sa phrase de victoire (résultats et podium). Chaque joueur choisit le sien.
- **Soirée** : 5 ou 10 manches. Les mini-jeux sont tirés au hasard (jamais deux fois le même de suite) ; la dernière manche est toujours **Infection**, qui compte double. Avant chaque manche : titre, règle et 3-2-1. Après : classement, points gagnés, couronne 👑 sur le leader. À la fin : podium, « Rejouer » ou « Changer les joueurs ».
- **Points** d'une manche : 3, 2, 1, 0 selon le classement (ex aequo à égalité). Infection : 3 points par survivant, 1 point par contamination, +3 au patient zéro s'il a contaminé tout le monde, puis ×2.
- **Mini-jeux** :
  - *Infection* (vue de dessus) : un joueur tiré au hasard est infecté et démarre 2 s après les autres ; il contamine ceux qu'il touche. Les infectés vont un peu plus vite, un bouclier rare protège d'une contamination, et l'arène rétrécit dans les 10 dernières secondes (45 s en tout).
  - *Sol fragile* (vue de dessus) : les dalles se fissurent puis tombent ~1 s après le passage d'un joueur. Deux étages : on tombe du premier sur le second, puis dans le vide. Dalles glacées (on glisse), on peut pousser les autres, et les bords s'effondrent après 30 s. Le dernier debout gagne.
  - *Réflexe* : rouge, puis vert après un délai au hasard ; le premier qui appuie gagne, appuyer trop tôt fait rater l'essai. À partir du 2e essai, un piège orange peut s'afficher avant le vert. 3 essais.
  - *Tanks* : le tank tourne sur lui-même ; maintenir = avancer, relâcher = tirer (avec un temps de recharge). Les obus rebondissent une fois. Une caisse ⭐ apparaît de temps en temps : 3 tirs triples. 3 vies, le dernier tank en vie gagne.
  - *Sprint* (vue de côté) : on martèle son bouton pour courir le 100 m ; la vitesse retombe si on arrête. 22 s maximum, classement à l'arrivée puis à la distance.
  - *Tourniquet* (vue de dessus) : une barre tourne au ras du sol, appuyer = sauter. Elle accélère, change parfois de sens (elle clignote avant), et une deuxième barre arrive après 22 s. Le dernier debout gagne.
- Effets : secousses d'écran, textes « INFECTÉ ! », « DÉTRUIT ! », « FAUCHÉ ! », dalles qui s'effondrent, chenilles et traînées d'obus.
- Dans Infection et Sol fragile, le perso avance tout seul et tourne en continu ; un appui inverse le sens de rotation.
- Les records sont gardés dans `localStorage` (clé `arki_party` : soirées jouées, meilleur score, champions), les réglages dans `arki_party_cfg`.
- Événements envoyés à Arki : `partyround`, `partyinfect`, `partytank`, `partyfall` et `partyend` (`{winner, human, score, rounds, players}`). Succès : Première soirée, Champion de la Party, Patient zéro, Dernier debout.
