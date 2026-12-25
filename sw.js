// Offline PWA shell for Household expenses.
// Precache the three app files; serve them cache-first so the app opens with no network.
// If you change index.html or apple-touch-icon.png later, bump CACHE below (v1 -> v2)
// so iPhones that already installed the app pick up the new version.
var CACHE = 'household-expenses-shell-v1';
var FILES = ['./index.html', './sw.js', './apple-touch-icon.png'];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return c.addAll(FILES);
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if(k !== CACHE && k.indexOf('household-expenses-') === 0) return caches.delete(k);
        return null;
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url;
  try{ url = new URL(req.url); }catch(err){ return; }
  if(url.origin !== self.location.origin) return;

  e.respondWith(
    caches.open(CACHE).then(function(c){
      return c.match(req, {ignoreSearch: true}).then(function(hit){
        if(hit) return hit;
        return fetch(req).then(function(res){
          if(res && res.ok && res.type === 'basic') c.put(req, res.clone());
          return res;
        }).catch(function(){
          if(req.mode === 'navigate') return c.match('./index.html');
          return new Response('', {status: 504, statusText: 'Offline'});
        });
      });
    })
  );
});
