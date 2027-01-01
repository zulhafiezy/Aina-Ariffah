/* Web Push only; keep the original network behavior; no caching of private records. */
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');
firebase.initializeApp({apiKey:'AIzaSyDdfJXNBUliiCGiPSxGpp9GKx0tisPUY5c',authDomain:'tabung-kita-5e0b7.firebaseapp.com',projectId:'tabung-kita-5e0b7',appId:'1:899076520423:web:03a92738d49e3ece5d6542',databaseURL:'https://tabung-kita-5e0b7-default-rtdb.asia-southeast1.firebasedatabase.app',messagingSenderId:'899076520423'});
firebase.messaging();
/* FCM webpush.notification displays the notice; do not add a duplicate showNotification handler. */
