// Firebase Web Push configuration.
//
// IMPORTANT — this could not be tested end-to-end: FCM token retrieval
// and message delivery require a real, live Firebase project, which
// isn't something that exists in a dev sandbox. Everything here
// follows Firebase's documented Web Push pattern, and the code paths
// that DON'T need live infrastructure (the "not configured yet"
// fallback, the build itself) are verified — but the actual
// getToken()/push-delivery path is unverified until you plug in a
// real project and try it.
//
// Fill these in via .env (copy from .env.example) — values come from
// Firebase Console -> Project Settings -> General (the app config)
// and Cloud Messaging -> Web configuration (the VAPID key).
//
// Until VITE_FIREBASE_API_KEY is set, push notifications are simply
// disabled: nothing crashes, "Enable Notifications" just explains
// that it isn't set up yet.

import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;

export const isPushConfigured = Boolean(firebaseConfig.apiKey && VAPID_KEY);

let messagingInstance = null;

function getMessagingInstance() {
  if (!isPushConfigured) return null;
  if (!messagingInstance) {
    const app = initializeApp(firebaseConfig);
    messagingInstance = getMessaging(app);
  }
  return messagingInstance;
}

/**
 * Requests notification permission and returns an FCM device token, or
 * null if push isn't configured, permission was denied, or the
 * browser doesn't support it. Never throws — callers can treat a null
 * return as "couldn't enable notifications" without try/catch.
 */
export async function requestPushToken() {
  if (!isPushConfigured) return null;

  const supported = await isSupported().catch(() => false);
  if (!supported) return null;

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return null;

  try {
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const messaging = getMessagingInstance();
    return await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  } catch (err) {
    console.error('Failed to get FCM token:', err);
    return null;
  }
}
