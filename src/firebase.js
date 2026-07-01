// ═══════════════════════════════════════════════════════════════
// firebase.js — Real Google Sign-In + Firestore Sync
// Replace FIREBASE_CONFIG values with your own project (free)
// Setup guide: see SyncScreen in App.jsx or FIREBASE_SETUP.md
// ═══════════════════════════════════════════════════════════════
import { initializeApp } from "firebase/app";
import {
  getAuth, GoogleAuthProvider, signInWithPopup,
  signInWithCredential, onAuthStateChanged, signOut as fbSignOut
} from "firebase/auth";
import { getFirestore, doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { Capacitor } from "@capacitor/core";

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyC2DMoiPN0xzPOwOtgkyofzfOd_98zLV_A",
  authDomain: "lifecareapp-630f3.firebaseapp.com",
  projectId: "lifecareapp-630f3",
  storageBucket: "lifecareapp-630f3.firebasestorage.app",
  messagingSenderId: "23947518073",
  appId: "1:23947518073:web:1bd8476345b35880a7b4a8",
};

export const FIREBASE_READY = FIREBASE_CONFIG.apiKey !== "YOUR_API_KEY";

let app, auth, db;
if (FIREBASE_READY) {
  app = initializeApp(FIREBASE_CONFIG);
  auth = getAuth(app);
  db = getFirestore(app);
}

// ── Google Sign-In (web popup; on native Android this opens Chrome Custom Tab) ──
export async function signInGoogle() {
  if (!FIREBASE_READY) throw new Error("Firebase not configured yet");
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user; // { uid, email, displayName, photoURL }
}

export function watchAuthState(callback) {
  if (!FIREBASE_READY) return () => {};
  return onAuthStateChanged(auth, callback);
}

export async function signOutGoogle() {
  if (!FIREBASE_READY) return;
  await fbSignOut(auth);
}

// ── Push local data to Firestore (call when user taps "Sync Now") ──
export async function pushToCloud(uid, appData) {
  if (!FIREBASE_READY || !uid) throw new Error("Not signed in or Firebase not configured");
  const ref = doc(db, "users", uid);
  await setDoc(ref, { ...appData, updatedAt: serverTimestamp() }, { merge: false });
  return true;
}

// ── Pull cloud data down (call on login to restore data on a new device) ──
export async function pullFromCloud(uid) {
  if (!FIREBASE_READY || !uid) throw new Error("Not signed in or Firebase not configured");
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const data = snap.data();
    delete data.updatedAt;
    return data;
  }
  return null;
}
