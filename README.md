# Atmosphere

Application météo web (PWA) construite avec React 19, TypeScript, Redux Toolkit et Tailwind CSS v4.
Pas de compte obligatoire, pas de pub, pas de clé API requise pour les prévisions, la carte ou le radar.

<p align="center">
  <img src="public/assets/brand/atmosphere-logo.png" alt="Logo Atmosphere" width="96" />
</p>

## Ce que fait l'app

- **Prévisions en temps réel** via [Open-Meteo](https://open-meteo.com/) : température, ressenti (`°C` / `°F`), min/max, humidité, pression, vent/rafales, UV, visibilité, qualité de l'air (AQI européen), vue horaire 24h et 7 jours.
- **Carte et radar** : Leaflet avec fonds de carte Esri ArcGIS Canvas (thème clair/sombre synchronisé), couches température / nuages / vent et radar pluie RainViewer.
- **Ambiance dynamique** : arrière-plan canvas réactif à la météo (soleil, nuages, brouillard, pluie, orage, neige, nuit étoilée), respecte `prefers-reduced-motion`.
- **Audio ambiant** : synthèse Web Audio API active par défaut (fonctionne hors ligne). Si vous placez des fichiers MP3 (`rain.mp3`, `wind.mp3`, `thunder.mp3`, `crickets.mp3`, `birds.mp3`) dans `public/sounds/`, ils sont détectés automatiquement au build et lus en boucle à la place.
- **Suivi solaire & alertes** : `SolarTimer` (lever/coucher, durée du jour, phase lunaire), comparateur multi-villes en favoris, bandeaux de vigilance et notifications navigateur optionnelles.
- **Assistant météo local** : moteur de règles exécuté côté client (`src/utils/aiAssistant.ts`) — aucun appel vers un LLM externe.
- **Hors ligne / PWA** : Service Worker Workbox (`vite-plugin-pwa`), cache `localStorage` et bandeau d'état réseau.
- **Support intégré** : section et modale *Signaler un problème* (avec champ anti-spam, délai entre envois, diagnostic technique optionnel, fallback `mailto:` et copie en un clic).

## Stack

- React 19, TypeScript 5.8, Vite 8
- Redux Toolkit (`weather`, `ui`, `sound`, `auth`)
- Tailwind CSS v4, Lucide Icons
- Leaflet 1.9.4 + Chart.js 4.4.8 (chargés en HTTPS avec `crossorigin="anonymous"`)
- Vitest, ESLint, Prettier
- `vite-plugin-pwa` (Workbox)

## Développement local

Prérequis : [Bun](https://bun.sh/) (lockfile principal `bun.lock`) ou Node.js 20+.

```bash
bun install
bun run dev
```

Le serveur démarre sur `http://localhost:3000`.

### Scripts utiles

```bash
bun run lint     # tsc --noEmit && eslint "src/**/*.{ts,tsx}"
bun run test     # vitest run
bun run build    # build de production dans dist/
bun run preview  # prévisualise dist/ en local
bun run format   # prettier --write "src/**/*.{ts,tsx,json,css}"
```

## Déploiement sur GitHub Pages

Le dépôt inclut déjà `.github/workflows/deploy.yml` et `public/.nojekyll`.

1. Poussez votre code sur la branche `main`.
2. Sur GitHub : **Settings → Pages → Build and deployment → Source → GitHub Actions**.
3. Le workflow vérifie le lint, exécute les tests, compile `dist/` avec le bon `base` (`/<nom-du-repo>/`) et déploie automatiquement.

### Domaine personnalisé

Si vous utilisez un domaine personnalisé (racine `/`), ajoutez une variable de dépôt dans **Settings → Secrets and variables → Actions → Variables** :

```text
VITE_BASE_PATH = /
```

## Configuration optionnelle (`.env.local`)

Aucune variable n'est nécessaire pour lancer ou utiliser l'application météo. Si vous activez des options supplémentaires, copiez `.env.example` vers `.env.local` (ignoré par Git) :

| Variable | Utilité |
|---|---|
| `VITE_FIREBASE_*` | Configuration Firebase client (uniquement si vous réactivez la synchronisation/comptes). `firebase-applet-config.json` est ignoré par Git. |
| `VITE_FORMSUBMIT_ENDPOINT` | Permet de remplacer l'email par l'URL jeton privée fournie par FormSubmit après activation. |

## Notes avant mise en ligne

- **FormSubmit** : lors du tout premier signalement envoyé depuis le formulaire, FormSubmit envoie un email de confirmation unique à `neurovaspace@gmail.com`. Cliquez dessus une fois pour activer la réception.
- **Sons Pixabay** : les MP3 ne sont pas versionnés dans le dépôt ; consultez `public/sounds/README.txt` si vous souhaitez les ajouter. En leur absence, aucune requête 404 n'est émise et Web Audio prend le relais.
- **Firebase** : les clés web Firebase ne sont pas incluses dans le build par défaut. Si vous en configurez une, restreignez-la par référent HTTP dans Google Cloud Console et conservez `firestore.rules` déployé (refus par défaut).

## Structure

```text
.github/workflows/deploy.yml   Pipeline CI/CD GitHub Pages
public/
  .nojekyll                    Désactive Jekyll sur GitHub Pages
  assets/brand/                Logo Atmosphere
  sounds/                      Emplacement optionnel des MP3 Pixabay
  pwa-*.png / favicon.png      Icônes PWA et navigateurs
src/
  components/                  Sections landing + tableau de bord météo
  firebase/                    Initialisation Firebase optionnelle via env
  hooks/                       Statut réseau & install PWA
  store/                       Store Redux Toolkit et tests des slices
  utils/                       Open-Meteo, cache, audio, assetUrl, conseiller local
firestore.rules                Règles Firestore (refus par défaut)
vite.config.ts                 Base path dynamique, PWA, détection locale des sons
```

## Droits

© 2026 Créé par Neurova Space · Tous droits réservés.
