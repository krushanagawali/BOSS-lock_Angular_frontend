importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyABHm2A7wEN5kObRoDqeH6w9lIO4-k86oE',
  authDomain: 'cipherlock-1d1e6.firebaseapp.com',
  projectId: 'cipherlock-1d1e6',
  storageBucket: 'cipherlock-1d1e6.firebasestorage.app',
  messagingSenderId: '300738173691',
  appId: '1:300738173691:web:21861b5c83320002c6ae5e',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || 'CipherLock Security Alert';
  const options = {
    body: payload.notification?.body || 'New vault activity detected.',
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    data: payload.data || {},
  };
  self.registration.showNotification(title, options);
});