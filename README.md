# Life Care — Setup Guide

This folder is a complete, ready-to-build Android app. Follow START_HERE.md
(or the chat instructions you were given) for the exact click-by-click steps to:

1. Get a real installable APK (works fully offline, alarms ring with no internet)
2. Turn on real Google Sign-In + cloud backup/restore (free, Firebase)

## What's inside

- `src/App.jsx` — the entire app (UI, 100+ diseases, medicines, vitals, labs, etc.)
- `src/firebase.js` — Google Sign-In + Firestore cloud sync (needs your free Firebase keys)
- `src/alarms.js` — real native offline alarm scheduling (Android AlarmManager)
- `src/network.js` — online/offline detection
- `android/` — the real native Android project (this is what makes offline alarms possible)
- `.github/workflows/build-apk.yml` — tells GitHub's free cloud robot how to compile your APK

## Three things you need to do (all free, all in a browser)

1. **Firebase** (10 min) — gets you real Google Sign-In + sync. See FIREBASE_SETUP.md
2. **GitHub** (10 min) — uploads this code and gets your APK built automatically
3. **Install APK on phone** (5 min) — via Google Drive

No software installation required on your computer.
