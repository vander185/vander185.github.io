// KMS : petit service worker, seulement pour que la page puisse s'installer sur l'écran d'accueil.
// Il ne garde rien en cache : la page et les applis viennent toujours de la dernière version en ligne.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () {});
