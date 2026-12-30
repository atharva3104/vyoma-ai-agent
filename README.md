# JARVIS — All-in-One AI Agent (Web + PWA + Android-Ready)

A personal AI Agent built with **Google Gemini API** (`@google/genai`, `gemini-helium` via Interactions API) that works for **students, working professionals, and everyday mobile users** in **Marathi, Hindi, and English**.

## Features
- **4 Smart Modes:** All-in-One JARVIS, Student Mode, Job & Office Mode, Mobile Actions Mode
- **Voice Input & Output:** Speech-to-Text + Text-to-Speech in `mr-IN`, `hi-IN`, `en-IN`
- **Permission-Based Mobile Actions:** Phone Call (`tel:`), WhatsApp (`wa.me`), Google Maps, YouTube, Gmail draft, Google Search, Focus Timer, Native Share
- **Local Tasks & Smart Notes:** Saved on-device with live countdown timer
- **Android Bridge Ready:** Includes `window.JarvisAndroid` hooks for wrapping in Capacitor / Android WebView
- **Installable PWA:** Works on Android/iPhone home screens via `manifest.json` + `sw.js`

## Quick Start (2 Minutes)
1. Open this folder in terminal:
   ```bash
   cd "C:\Users\Dell\.gemini\antigravity\scratch\jarvis-ai-agent"
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Gemini API key from https://aistudio.google.com/apikey:
   ```env
   GEMINI_API_KEY=your_real_api_key_here
   ```
3. Run the server:
   ```bash
   npm start
   ```
4. Open `http://localhost:5050` in your browser! *(Works even without an API key in Demo Mode for Voice, Notes, Reminders, Timers & Mobile Actions.)*

## Next Step: Android APK
You can wrap `public/` with **Capacitor** (`@capacitor/core`, `@capacitor/android`) just like your **CampusBite** project, keeping the Node.js backend hosted securely on Render/Railway so your `GEMINI_API_KEY` stays protected.
