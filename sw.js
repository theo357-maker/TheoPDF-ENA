// Nom du cache. Changez ce nom si vous mettez à jour les fichiers pour forcer la mise à jour du cache.
const CACHE_NAME = 'rapports-ena-cache-v2';

// Liste des fichiers essentiels à mettre en cache pour que l'application fonctionne hors ligne.
const urlsToCache = [
  './', // La racine du site (souvent équivalent à index.html)
  './index.html',
  './manifest.json',
  './icon-512x512.png', // Assurez-vous que cette icône existe
  './icon-192x192.png', // Ajoutez toutes les icônes que vous utilisez


'./icon-maskable-512x512.png',

  // Fichiers externes (bibliothèques JS et CSS)
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.25/jspdf.plugin.autotable.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  
  // La police utilisée par Font Awesome (très important pour que les icônes s'affichent hors ligne )
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-solid-900.woff2'
];

// --- Étape 1: Installation du Service Worker ---
// Cet événement se déclenche lorsque le Service Worker est installé.
self.addEventListener('install', event => {
  console.log('Service Worker: Installation...' );
  
  // waitUntil attend que la promesse soit résolue avant de terminer l'installation.
  event.waitUntil(
    // Ouvre le cache avec le nom que nous avons défini.
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Service Worker: Mise en cache des fichiers de l\'application');
        // Ajoute tous les fichiers de notre liste `urlsToCache` au cache.
        return cache.addAll(urlsToCache);
      })
      .catch(error => {
        console.error('Service Worker: Échec de la mise en cache', error);
      })
  );
});

// --- Étape 2: Activation du Service Worker ---
// Cet événement se déclenche après l'installation et quand le SW devient actif.
// C'est le bon moment pour nettoyer les anciens caches.
self.addEventListener('activate', event => {
  console.log('Service Worker: Activation...');
  
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          // Si un cache ne correspond pas au nom du cache actuel, on le supprime.
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: Suppression de l\'ancien cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  // Force le Service Worker à prendre le contrôle de la page immédiatement.
  return self.clients.claim();
});

// --- Étape 3: Interception des requêtes réseau (Fetch) ---
// Cet événement se déclenche pour chaque requête faite par la page (ex: charger une image, un script, etc.).
self.addEventListener('fetch', event => {
  // Nous utilisons une stratégie "Cache d'abord, puis réseau" (Cache-First).
  event.respondWith(
    // Vérifie si la requête correspond à une entrée dans le cache.
    caches.match(event.request)
      .then(response => {
        // Si une réponse est trouvée dans le cache, on la retourne directement.
        if (response) {
          // console.log('Service Worker: Ressource trouvée dans le cache', event.request.url);
          return response;
        }

        // Si la ressource n'est pas dans le cache, on effectue la requête réseau.
        // console.log('Service Worker: Ressource non trouvée, récupération via le réseau', event.request.url);
        return fetch(event.request).then(
          networkResponse => {
            // Optionnel : On peut cloner la réponse et la mettre en cache pour les futures requêtes.
            // C'est utile pour les ressources qui ne sont pas dans la liste initiale.
            return caches.open(CACHE_NAME).then(cache => {
              // Ne mettez en cache que les requêtes GET valides.
              if (event.request.method === 'GET' && networkResponse.status === 200) {
                 cache.put(event.request, networkResponse.clone());
              }
              return networkResponse;
            });
          }
        );
      })
      .catch(error => {
        // Gérer les erreurs de réseau, par exemple en affichant une page hors ligne de secours.
        console.error('Service Worker: Erreur lors de la récupération', error);
        // Vous pourriez retourner une page HTML de secours ici si nécessaire.
      })
  );
});
