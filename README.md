# Crête Ultra — page de lancement

Page de lancement d’une montre GPS d’ultra-trail **fictive**, réalisée comme projet de portfolio.

- Film d’accueil lu au défilement (la montre se démonte en huit couches)
- Atelier 3D (three.js) : rotation, vues, éclatement, plan technique, points d’intérêt, configurateur en temps réel
- Terrain 3D de la course synchronisé avec la simulation
- Simulation d’une course de 170 km, calculateur d’autonomie, configurateur, cadran interactif
- Mode nuit, comparatif, galerie, compte à rebours

Site statique : `index.html`, `watch3d.js` (module three.js chargé depuis jsDelivr) et un dossier `assets/`. Aucune compilation nécessaire.

## Lancer en local

```bash
npx serve .
```

## Déployer sur Vercel

Importer le dépôt sur vercel.com, framework « Other », sans commande de build.

## Intégrer dans un portfolio

```html
<iframe src="https://VOTRE-PROJET.vercel.app" title="Crête Ultra" style="width:100%;height:90vh;border:0" loading="lazy"></iframe>
```

Produit, caractéristiques, prix et photos sont des exemples générés pour la maquette (photos et vidéos générées avec Higgsfield).
