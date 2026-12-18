"use client";

import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDocFromServer,
  Firestore,
} from "firebase/firestore";
import { getStorage } from "firebase/storage";
import {
  getAnalytics,
  isSupported,
  logEvent,
  Analytics,
} from "firebase/analytics";

export const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyBLP3AKonDJKxxWkaBT4yCb5aQOvs-eTM4",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "stailor-it-ltd.firebaseapp.com",
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "stailor-it-ltd",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "stailor-it-ltd.firebasestorage.app",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "408592899050",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:408592899050:web:4235abea9af3cfc2203093",
  measurementId:
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-FW39HQCH8P",
};

const isNewApp = getApps().length === 0;
const app: FirebaseApp = isNewApp ? initializeApp(firebaseConfig) : getApp();

function createFirestoreClient(firebaseApp: FirebaseApp): Firestore {
  try {
    return initializeFirestore(firebaseApp, {
      experimentalAutoDetectLongPolling: true,
    });
  } catch {
    return getFirestore(firebaseApp);
  }
}

export const db: Firestore = createFirestoreClient(app);
export const storage = getStorage(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

let analyticsInstance: Analytics | null = null;

export async function initAnalytics(): Promise<Analytics | null> {
  if (typeof window === "undefined") return null;
  if (analyticsInstance) return analyticsInstance;
  try {
    const supported = await isSupported();
    if (supported) {
      analyticsInstance = getAnalytics(app);
    }
  } catch {
    // Non-blocking analytics
  }
  return analyticsInstance;
}

export async function logFirebaseEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): Promise<void> {
  try {
    const analytics = await initAnalytics();
    if (analytics) {
      logEvent(analytics, eventName, params);
    }
  } catch {
    // Non-blocking analytics
  }
}

let connectionTested = false;
let lastConnectionResult = true;

export async function testConnection(): Promise<boolean> {
  if (typeof window === "undefined") return true;
  if (connectionTested) return lastConnectionResult;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    lastConnectionResult = true;
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes("the client is offline") ||
        error.message.includes("unavailable") ||
        error.message.includes("NOT_FOUND"))
    ) {
      console.warn(
        "Firestore database (default) is currently unreachable or not yet created in Firebase Console for project:",
        firebaseConfig.projectId
      );
      lastConnectionResult = false;
      return false;
    }
    // Permission error or missing test doc still confirms server reachability
    lastConnectionResult = true;
    return true;
  }
}

export { app };
