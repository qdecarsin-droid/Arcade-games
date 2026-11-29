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
| 08 | Duel (Bombes, Arène, Course) | `#duel` |
| 09 | Casse-briques | `#casse-briques` |
| 10 | Démineur | `#demineur` |
| 11 | Émulateur (EmulatorJS) | `#emulateur` |

## Fichiers

- `index.html` : la page, les styles et les jeux d'origine, avec l'assistant Arki, les comptes (Firebase), les succès et le multijoueur.
- `js/casse-briques.js`, `js/demineur.js` : les nouveaux jeux. Chacun est autonome (styles compris) et se branche sur une section vide de `index.html`.
- `blocs-styles.js` : les thèmes des Blocs.
- `coi-serviceworker.js` : active SharedArrayBuffer pour la PSP (uniquement à la demande).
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
