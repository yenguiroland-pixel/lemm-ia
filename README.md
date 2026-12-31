# LEMM Shop

Site de boutique responsive avec catalogue, panier et commandes par WhatsApp. Le site utilise des fichiers statiques et une fonction backend Vercel pour relier l’assistante LEMM IA.

## Fonctions incluses

- Fiche produit unique SUAKE avec des visuels séparés pour Marron (dunes) et Noir (nature), plus une galerie photo.
- Choix de teinte, favoris et panier enregistrés dans le navigateur.
- Assistante LEMM IA avec réponses de secours et commande préremplie sur WhatsApp.
- Mise en page responsive et navigation au clavier.

## Informations de la boutique

Les prix et le numéro WhatsApp se modifient dans `app.js`, dans l’objet `SHOP` :

- Marron : 3 500 FCFA
- Noir : 3 000 FCFA
- WhatsApp affiché : `06 904 37 55`
- WhatsApp pour le lien : `242069043755`

Le lien `wa.me` utilise le code pays `242` suivi du numéro congolais complet `06 904 37 55`, sans signe `+` ni espaces : `242069043755`. Le logo fourni par Meta AI est dans `assets/lemm-logo.jpg`.

Les prix et les favoris/paniers ont des portées différentes : les prix sont configurés dans le code; favoris et panier restent dans le navigateur de chaque visiteur. Il n’y a pas de paiement en ligne ni d’enregistrement des commandes dans une base de données.

## Configurer l’assistante IA

L’export Meta AI utilisait une API interne `actions` / `records`, qui ne fonctionne pas sur un hébergement classique. L’assistante LEMM IA répond via `https://lemm-ia.onrender.com/api/chat` avec une requête `{ "message": "…" }` et une réponse `{ "reply": "…" }`. La fonction backend Vercel relaie les échanges côté serveur, ce qui évite les restrictions CORS et ne révèle pas l’adresse du service au code navigateur.

La fonction backend limite la taille des messages, le nombre de requêtes par adresse IP (limitation indicative en environnement serverless) et le temps d’attente. Les questions sont transmises au service LEMM IA pour générer les réponses ; ne demandez pas aux clientes de communiquer des informations sensibles dans le chat.

## Prévisualiser

Ouvrez `index.html` dans un navigateur pour voir la boutique. Les fonctions de catalogue, panier, favoris et WhatsApp fonctionnent sans clé. L’assistante connectée passe par la fonction backend Vercel ; en l’absence de la fonction ou si le service est indisponible, une réponse de secours locale est affichée.
