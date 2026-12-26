# GratLab Assets

Banque francophone de modèles et de visuels à calques (**PSD, PNG, SVG, JPG, WEBP**), accompagnée de **GratLab Studio** (éditeur visuel basé sur Fabric.js) et d’une recherche de photos libres de droits (CC0 / domaine public).

**Stack :** Express (Vercel Functions) · Supabase Postgres (recherche plein texte sans accents) · Supabase Storage (CDN) · Fabric.js (Studio) · HTML/CSS/JS vanilla · Helmet (CSP).

## Fonctionnalités

- **Catalogue & Explorer** : grille masonry responsive, recherche instantanée (accents ignorés), filtres catégorie / format / tri, pagination SSR (`/explorer?page=N`) et défilement infini.
- **GratLab Studio (`/studio/new`, `/studio/:id`)** : édition de modèles en calques, export **PNG, JPEG, SVG et PDF**, historique annuler/rétablir et assistant créatif propulsé par Gemini (`/api/assistant`).
- **Photos libres (`/photos`)** : recherche proxifiée via Openverse & Wikimedia Commons (`/api/photos`, `/photos/img/:id`) avec crédits et licences claires.
- **SEO & PWA** : JSON-LD (`Organization`, `WebSite`, `ImageObject`, `FAQPage`), `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, polices auto-hébergées et mode sombre automatique.
- **Administration (`/admin`)** : vue servie depuis `views/admin.html` (hors `public/`), en-têtes de sécurité et `no-store` renforcés, envoi direct vers Supabase par URL signées, vérification des signatures binaires (fichier principal et miniature WEBP).

## Scripts

```bash
npm install
cp .env.example .env      # renseigner les variables nécessaires
npm run build             # build-assets + build-library + build-scenes
npm run dev               # http://0.0.0.0:3000 (charge .env s'il existe)
npm run check             # vérification syntaxique de tous les modules
npm test                  # tests unitaires API & photos (serveur simulé)
```

## Variables d’environnement

Voir `.env.example` :
- `SUPABASE_URL`, `SUPABASE_ANON_KEY` (lecture catalogue et compteurs)
- `SUPABASE_SERVICE_ROLE_KEY` (optionnelle, requise pour l’upload et la suppression)
- `ADMIN_TOKEN` (16 caractères minimum, jeton d’accès à `/admin`)
- `GEMINI_API_KEY` (assistant du Studio)
- `SITE_URL` (URL publique canonique pour `canonical`, `sitemap.xml` et `robots.txt`)
- `OPENVERSE_CLIENT_ID`, `OPENVERSE_CLIENT_SECRET` (optionnels)

## API principale

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/health` | Vérification de disponibilité |
| GET | `/api/meta` | Catégories, formats, totaux |
| GET | `/api/assets?q=&category=&format=&sort=&page=` | Liste paginée (24/page) |
| GET | `/api/assets/:id` | Détail + similaires |
| GET | `/api/assets/:id/download` | Compteur + redirection CDN |
| POST | `/api/assets/:id/like` | Favori (+1 / `{undo:true}`, anti-spam) |
| GET | `/api/studio/templates` / `/api/studio/template/:id` | Modèles compatibles Studio |
| POST | `/api/assistant` | Conseils & textes créatifs (Gemini, serveur uniquement) |
| GET | `/api/photos` | Recherche de photos CC0 / domaine public |
| POST/PATCH/DELETE | `/api/admin/*` | Gestion protégée par `x-admin-token` |

## Déploiement sur Vercel

1. Connecter le dépôt GitHub `gratias123/gratlab-assets` sur Vercel (`npm run build` détecté via `vercel.json`).
2. Configurer les variables d’environnement dans **Settings → Environment Variables**.
3. Déployer.
