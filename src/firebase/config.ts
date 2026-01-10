/**
 * MST Firebase Configuration
 * 
 * Centrální konfigurace Firebase služeb.
 * Projekt: vykazy-prace
 */

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { getAnalytics, type Analytics } from 'firebase/analytics';

/**
 * Firebase konfigurace
 * Priorita: env variables > hardcoded config
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDcE-klbgLBaPDA-RPPF4oYlrSr36nk9XM",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "vykazy-prace.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "vykazy-prace",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "vykazy-prace.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "513316043274",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:513316043274:web:2d958423630cdd8aa4fdf3",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-6V42YCLH72"
};

/**
 * Singleton instance
 */
let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let firestore: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let analytics: Analytics | null = null;

/**
 * Kontrola zda je Firebase nakonfigurován
 */
export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.authDomain
  );
}

/**
 * Inicializace Firebase
 */
export function initializeFirebase(): FirebaseApp {
  if (!isFirebaseConfigured()) {
    console.warn('[Firebase] Not configured. Set VITE_FIREBASE_* env variables.');
    throw new Error('Firebase not configured');
  }

  if (app) {
    return app;
  }

  // Použít existující app pokud existuje
  const existingApps = getApps();
  if (existingApps.length > 0) {
    app = existingApps[0];
  } else {
    app = initializeApp(firebaseConfig);
  }

  console.log('[Firebase] Initialized:', firebaseConfig.projectId);
  return app;
}

/**
 * Získat Firebase App instanci
 */
export function getFirebaseApp(): FirebaseApp {
  if (!app) {
    return initializeFirebase();
  }
  return app;
}

/**
 * Získat Auth instanci
 */
export function getFirebaseAuth(): Auth {
  if (!auth) {
    auth = getAuth(getFirebaseApp());
  }
  return auth;
}

/**
 * Získat Firestore instanci
 */
export function getFirebaseFirestore(): Firestore {
  if (!firestore) {
    firestore = getFirestore(getFirebaseApp());
  }
  return firestore;
}

/**
 * Získat Storage instanci
 */
export function getFirebaseStorage(): FirebaseStorage {
  if (!storage) {
    storage = getStorage(getFirebaseApp());
  }
  return storage;
}

/**
 * Získat Analytics instanci
 */
export function getFirebaseAnalytics(): Analytics | null {
  if (typeof window !== 'undefined' && !analytics) {
    analytics = getAnalytics(getFirebaseApp());
  }
  return analytics;
}

/**
 * Firebase status
 */
export interface FirebaseStatus {
  isConfigured: boolean;
  isInitialized: boolean;
  projectId: string | null;
}

/**
 * Získat aktuální status Firebase
 */
export function getFirebaseStatus(): FirebaseStatus {
  return {
    isConfigured: isFirebaseConfigured(),
    isInitialized: app !== null,
    projectId: firebaseConfig.projectId || null,
  };
}
