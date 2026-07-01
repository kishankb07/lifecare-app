// ═══════════════════════════════════════════════════════════════
// firebase.js — Real Google Sign-In + Firestore Sync
// FIXED: Uses signInWithRedirect (works on Android Chrome)
//        instead of signInWithPopup (breaks on mobile)
// ═══════════════════════════════════════════════════════════════
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithRedirect,
  getRedirectResult,
  onAuthStateChanged,
  signOut as fbSignOut
} from "firebase/auth";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  serverTimestamp
} from "firebase/firestore";

// ── PASTE YOUR FIREBASE CONFIG VALUES HERE ──
export const FIREBASE_CONFIG = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
};
// ────────────────────────────────────────────

export const FIREBASE_READY = FIREBASE_CONFIG.apiKey !== "YOUR_API_KEY";

let app, auth, db;
if (FIREBASE_READY) {
  app = initializeApp(FIREBASE_CONFIG);
  auth = getAuth(app);
  db = getFirestore(app);
}

// ── Trigger Google redirect sign-in (works on Android Chrome without popup errors) ──
export async function signInGoogle() {
  if (!FIREBASE_READY) throw new Error("Firebase not configured yet");
  const provider = new GoogleAuthProvider();
  provider.addScope("email");
  provider.addScope("profile");
  // signInWithRedirect does NOT open a popup — it redirects the whole page
  // to Google, user signs in, then Google redirects back to the app
  // This avoids ALL the sessionStorage/popup/partitioned-storage errors on mobile
  await signInWithRedirect(auth, provider);
  // Note: this function doesn't return a user — it redirects the page.
  // The user is retrieved via checkRedirectResult() when the app loads after redirect.
}

// ── Call this ONCE when the app first loads — it catches the user coming back from Google ──
// Returns the signed-in user object if coming back from a redirect, or null otherwise
export async function checkRedirectResult() {
  if (!FIREBASE_READY) return null;
  try {
    const result = await getRedirectResult(auth);
    if (result && result.user) {
      return result.user; // { uid, email, displayName, photoURL }
    }
  } catch (e) {
    console.error("Redirect result error:", e.message);
  }
  return null;
}

// ── Watch auth state changes (user stays logged in across app restarts) ──
export function watchAuthState(callback) {
  if (!FIREBASE_READY) return () => {};
  return onAuthStateChanged(auth, callback);
}

// ── Sign out from Google account ──
export async function signOutGoogle() {
  if (!FIREBASE_READY) return;
  await fbSignOut(auth);
}

// ── Push all local data to Firestore (call when user taps "Backup Now") ──
export async function pushToCloud(uid, appData) {
  if (!FIREBASE_READY || !uid) throw new Error("Not signed in or Firebase not configured");
  const ref = doc(db, "users", uid);
  // Remove null/undefined before saving
  const clean = JSON.parse(JSON.stringify(appData));
  await setDoc(ref, { ...clean, updatedAt: serverTimestamp() }, { merge: false });
  return true;
}

// ── Pull cloud data to phone (call to restore data on a new device) ──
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
