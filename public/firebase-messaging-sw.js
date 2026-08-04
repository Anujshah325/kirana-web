// Handles push notifications while the app isn't in the foreground.
// Must live at the site root (not under /src) so its scope covers the
// whole origin — Vite serves everything in /public at the root as-is.
//
// Service workers can't read import.meta.env, so the Firebase config
// has to be duplicated here manually — EDIT THE VALUES BELOW to match
// src/firebase.js / your .env before push notifications will work.
// This file is loaded via importScripts with Firebase's "compat"
// build since service workers can't use ES module imports.

importScripts('https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const { title, body } = payload.notification || {};
  self.registration.showNotification(title || 'New notification', {
    body: body || '',
    icon: '/icons/icon-192.png',
  });
});
